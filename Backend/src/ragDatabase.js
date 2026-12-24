import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CAPGEMINI_SEED_QUESTIONS } from './capgeminiBank.js';
import { FALLBACK_QUESTIONS } from './fallbackBank.js';
import { cosineSimilarity } from './geminiClient.js';
import {
  isMongoReady,
  getMongoStatus,
  RagQuestionModel,
  AttemptModel,
  GameRunModel,
} from './mongoDb.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const QUESTIONS_DB_FILE = path.join(DATA_DIR, 'questions_db.json');
const ATTEMPTS_DB_FILE = path.join(DATA_DIR, 'attempts_db.json');
const GAME_RUNS_DB_FILE = path.join(DATA_DIR, 'game_runs_db.json');

const STOP_WORDS = new Set([
  'the', 'is', 'in', 'at', 'of', 'a', 'an', 'and', 'or', 'to', 'for', 'on', 'with', 'as', 'by',
  'that', 'this', 'from', 'are', 'be', 'it', 'which', 'what', 'when', 'where', 'how', 'can', 'will',
]);

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Read-only filesystem (e.g. Vercel serverless) — MongoDB is primary storage
  }
}

function tokenize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9_+#]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

function buildSearchText(moduleId, subType, topic, title, questionData) {
  const parts = [moduleId, subType, topic, title];
  if (questionData?.statement) parts.push(questionData.statement);
  if (questionData?.description) parts.push(questionData.description);
  if (questionData?.scenario) parts.push(questionData.scenario);
  if (Array.isArray(questionData?.questions)) {
    questionData.questions.forEach((q) => {
      parts.push(q.topic, q.question, q.code || '');
    });
  }
  return parts.filter(Boolean).join(' ').slice(0, 4000);
}

function safeReadJson(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

function safeWriteJson(filePath, data) {
  try {
    ensureDataDir();
    const tmp = `${filePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, filePath);
  } catch {
    // Read-only filesystem on Vercel serverless — MongoDB handles persistence
  }
}

function loadQuestionsLocal() {
  const list = safeReadJson(QUESTIONS_DB_FILE, []);
  return Array.isArray(list) ? list : [];
}

function saveQuestionsLocal(list) {
  safeWriteJson(QUESTIONS_DB_FILE, list);
}

function loadAttemptsLocal() {
  const list = safeReadJson(ATTEMPTS_DB_FILE, []);
  return Array.isArray(list) ? list : [];
}

function saveAttemptsLocal(list) {
  safeWriteJson(ATTEMPTS_DB_FILE, list);
}

function loadGameRunsLocal() {
  const list = safeReadJson(GAME_RUNS_DB_FILE, []);
  return Array.isArray(list) ? list : [];
}

function saveGameRunsLocal(list) {
  safeWriteJson(GAME_RUNS_DB_FILE, list);
}

function lexicalScore(queryTokens, docTokens) {
  if (!queryTokens.length || !docTokens.length) return 0;
  const freq = new Map();
  for (const t of docTokens) freq.set(t, (freq.get(t) || 0) + 1);
  let matches = 0;
  for (const qt of queryTokens) {
    const count = freq.get(qt) || 0;
    if (count > 0) {
      matches += 1 + Math.log1p(count);
    } else {
      for (const dk of freq.keys()) {
        if (dk.includes(qt) || qt.includes(dk)) {
          matches += 0.35;
          break;
        }
      }
    }
  }
  return Number((matches / Math.sqrt(queryTokens.length * Math.max(1, docTokens.length / 8))).toFixed(4));
}

function buildSeedRecords() {
  const seeds = [];
  for (const item of CAPGEMINI_SEED_QUESTIONS) {
    const searchText = buildSearchText(item.moduleId, item.subType, item.topic, item.title, item.questionData);
    seeds.push({
      id: item.id,
      moduleId: item.moduleId,
      subType: item.subType || 'general',
      topic: item.topic || 'General',
      difficulty: item.difficulty || 'Medium',
      title: item.title,
      source: 'seeded-pattern',
      questionData: item.questionData,
      searchText,
      tokens: tokenize(searchText).slice(0, 180),
      embedding: null,
      timesServed: 0,
      createdAt: new Date().toISOString(),
      lastServedAt: null,
    });
  }
  for (const mod of ['english', 'adaptive']) {
    for (const q of FALLBACK_QUESTIONS[mod] || []) {
      const title = q.title || `${mod} pattern`;
      const searchText = buildSearchText(mod, mod, title, title, q);
      seeds.push({
        id: q.id,
        moduleId: mod,
        subType: mod,
        topic: mod === 'english' ? 'Communication & Grammar' : 'System Design & Panel',
        difficulty: q.difficulty || 'Medium',
        title,
        source: 'seeded-pattern',
        questionData: q,
        searchText,
        tokens: tokenize(searchText).slice(0, 180),
        embedding: null,
        timesServed: 0,
        createdAt: new Date().toISOString(),
        lastServedAt: null,
      });
    }
  }
  return seeds;
}

// Keep a fast local mirror synchronized with MongoDB Atlas
export function ensureSeededQuestions() {
  ensureDataDir();
  const current = loadQuestionsLocal();
  const existingIds = new Set(current.map((q) => q.id));
  let added = 0;

  for (const rec of buildSeedRecords()) {
    if (!existingIds.has(rec.id)) {
      current.push(rec);
      existingIds.add(rec.id);
      added += 1;
    }
  }

  if (added > 0 || !fs.existsSync(QUESTIONS_DB_FILE)) {
    saveQuestionsLocal(current);
  }
  return { total: current.length, added };
}

export async function syncSeededToMongo() {
  const localInfo = ensureSeededQuestions();
  if (!isMongoReady()) return { ...localInfo, mongoSynced: false };

  try {
    const localList = loadQuestionsLocal();
    const ops = localList.map((doc) => ({
      updateOne: {
        filter: { qId: doc.id },
        update: {
          $setOnInsert: {
            qId: doc.id,
            moduleId: doc.moduleId,
            subType: doc.subType || 'general',
            topic: doc.topic || 'General',
            difficulty: doc.difficulty || 'Medium',
            title: doc.title,
            source: doc.source || 'seeded-pattern',
            questionData: doc.questionData,
            searchText: doc.searchText || '',
            tokens: doc.tokens || [],
            embedding: Array.isArray(doc.embedding) ? doc.embedding : null,
            timesServed: doc.timesServed || 0,
          },
        },
        upsert: true,
      },
    }));

    if (ops.length > 0) {
      await RagQuestionModel.bulkWrite(ops, { ordered: false });
    }
    const mongoTotal = await RagQuestionModel.countDocuments();
    return { total: mongoTotal, added: localInfo.added, mongoSynced: true };
  } catch (err) {
    console.warn('MongoDB seed sync warning:', err.message);
    return { ...localInfo, mongoSynced: false };
  }
}

export async function storeGeneratedQuestion({
  moduleId,
  subType = 'general',
  topic = 'General',
  difficulty = 'Medium',
  questionData,
  source = 'genai-rag',
  embedding = null,
}) {
  const list = loadQuestionsLocal();
  const title = questionData?.title || `${moduleId} ${subType} set`;
  const id =
    questionData?.id && !list.some((x) => x.id === questionData.id)
      ? questionData.id
      : `${moduleId}-${subType}-${crypto.randomBytes(4).toString('hex')}`;

  const searchText = buildSearchText(moduleId, subType, topic, title, questionData);
  const tokens = tokenize(searchText).slice(0, 180);
  const record = {
    id,
    moduleId,
    subType,
    topic: topic || subType || 'Capgemini Pattern',
    difficulty,
    title,
    source,
    questionData: { ...questionData, id },
    searchText,
    tokens,
    embedding: Array.isArray(embedding) ? embedding : null,
    timesServed: 1,
    createdAt: new Date().toISOString(),
    lastServedAt: new Date().toISOString(),
  };

  // Persist to local cache
  list.unshift(record);
  if (list.length > 500) list.length = 500;
  saveQuestionsLocal(list);

  // Persist to MongoDB Atlas RagBaseAI collection!
  let totalInDb = list.length;
  if (isMongoReady()) {
    try {
      await RagQuestionModel.create({
        qId: id,
        moduleId,
        subType,
        topic: record.topic,
        difficulty,
        title,
        source,
        questionData: record.questionData,
        searchText,
        tokens,
        embedding: record.embedding,
        timesServed: 1,
        lastServedAt: new Date(),
      });
      totalInDb = await RagQuestionModel.countDocuments();
    } catch (err) {
      console.warn('MongoDB storeGeneratedQuestion warning:', err.message);
    }
  }

  return { record, totalInDb };
}

export function markQuestionServed(id) {
  if (!id) return;
  const list = loadQuestionsLocal();
  const target = list.find((q) => q.id === id);
  if (target) {
    target.timesServed = (target.timesServed || 0) + 1;
    target.lastServedAt = new Date().toISOString();
    saveQuestionsLocal(list);
  }
  if (isMongoReady()) {
    RagQuestionModel.updateOne(
      { qId: id },
      { $inc: { timesServed: 1 }, $set: { lastServedAt: new Date() } }
    ).catch(() => {});
  }
}

async function getAllQuestionsForRag() {
  if (isMongoReady()) {
    try {
      const docs = await RagQuestionModel.find({}).sort({ createdAt: -1 }).limit(500).lean();
      if (docs.length > 0) {
        return docs.map((d) => ({
          id: d.qId,
          moduleId: d.moduleId,
          subType: d.subType,
          topic: d.topic,
          difficulty: d.difficulty,
          title: d.title,
          source: d.source,
          questionData: d.questionData,
          searchText: d.searchText,
          tokens: d.tokens,
          embedding: d.embedding,
          timesServed: d.timesServed || 0,
          createdAt: d.createdAt,
        }));
      }
    } catch {
      // fall through to local mirror
    }
  }
  ensureSeededQuestions();
  return loadQuestionsLocal();
}

export async function retrieveRagContext({
  moduleId = null,
  subType = null,
  topic = '',
  difficulty = '',
  queryText = '',
  queryEmbedding = null,
  topK = 3,
}) {
  const list = await getAllQuestionsForRag();
  const queryTokens = tokenize([moduleId, subType, topic, difficulty, queryText].filter(Boolean).join(' '));

  const scored = list.map((doc) => {
    let score = lexicalScore(queryTokens, doc.tokens || tokenize(doc.searchText));
    let usedEmbedding = false;

    if (queryEmbedding && Array.isArray(doc.embedding) && doc.embedding.length === queryEmbedding.length) {
      const cos = cosineSimilarity(queryEmbedding, doc.embedding);
      if (typeof cos === 'number') {
        score = score * 0.4 + Math.max(0, cos) * 3.0;
        usedEmbedding = true;
      }
    }

    if (moduleId && doc.moduleId === moduleId) score += 1.4;
    if (subType && subType !== 'all' && doc.subType === subType) score += 1.6;
    if (difficulty && doc.difficulty === difficulty) score += 0.35;

    return { doc, score: Number(score.toFixed(4)), usedEmbedding };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, topK);

  return {
    retrievalMode: top.some((x) => x.usedEmbedding)
      ? isMongoReady() ? 'mongodb-vector+tfidf-rag' : 'hybrid-vector+tfidf'
      : isMongoReady() ? 'mongodb-tfidf-rag' : 'tfidf-pattern-rag',
    storageBackend: isMongoReady() ? 'mongodb' : 'local-json',
    dbTotalCount: list.length,
    matches: top.map((t) => ({
      id: t.doc.id,
      moduleId: t.doc.moduleId,
      subType: t.doc.subType,
      topic: t.doc.topic,
      difficulty: t.doc.difficulty,
      title: t.doc.title,
      source: t.doc.source,
      score: t.score,
      hasEmbedding: Array.isArray(t.doc.embedding),
      excerpt: (t.doc.searchText || '').slice(0, 320),
      questionData: t.doc.questionData,
    })),
  };
}

export async function searchQuestionsDb({ q = '', moduleId = '', subType = '', difficulty = '', source = '', limit = 30 }) {
  let list = await getAllQuestionsForRag();

  if (moduleId && moduleId !== 'all') list = list.filter((x) => x.moduleId === moduleId);
  if (subType && subType !== 'all') list = list.filter((x) => x.subType === subType);
  if (difficulty && difficulty !== 'all') list = list.filter((x) => x.difficulty === difficulty);
  if (source && source !== 'all') list = list.filter((x) => x.source === source);

  const trimmed = String(q || '').trim();
  if (trimmed) {
    const qTokens = tokenize(trimmed);
    const low = trimmed.toLowerCase();
    list = list
      .map((doc) => {
        const lex = lexicalScore(qTokens, doc.tokens || tokenize(doc.searchText));
        const exact =
          (doc.title || '').toLowerCase().includes(low) || (doc.topic || '').toLowerCase().includes(low) ? 1.5 : 0;
        return { doc, score: lex + exact };
      })
      .filter((x) => x.score > 0.1)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.doc);
  }

  return list.slice(0, Math.min(100, Number(limit) || 30)).map((x) => ({
    id: x.id,
    moduleId: x.moduleId,
    subType: x.subType,
    topic: x.topic,
    difficulty: x.difficulty,
    title: x.title,
    source: x.source,
    hasEmbedding: Array.isArray(x.embedding),
    timesServed: x.timesServed || 0,
    createdAt: x.createdAt,
    questionCount: Array.isArray(x.questionData?.questions)
      ? x.questionData.questions.length
      : Array.isArray(x.questionData?.grammarItems)
        ? x.questionData.grammarItems.length
        : 1,
    questionData: x.questionData,
  }));
}

export async function getDbStats() {
  const questions = await getAllQuestionsForRag();
  const byModule = {};
  let genaiCount = 0;
  let embeddedCount = 0;

  for (const q of questions) {
    byModule[q.moduleId] = (byModule[q.moduleId] || 0) + 1;
    if (q.source === 'genai-rag') genaiCount += 1;
    if (Array.isArray(q.embedding)) embeddedCount += 1;
  }

  let totalAttempts = loadAttemptsLocal().length;
  let totalGameRuns = loadGameRunsLocal().length;
  if (isMongoReady()) {
    try {
      [totalAttempts, totalGameRuns] = await Promise.all([
        AttemptModel.countDocuments(),
        GameRunModel.countDocuments(),
      ]);
    } catch {
      // keep local counts
    }
  }

  return {
    totalQuestions: questions.length,
    seededCount: questions.length - genaiCount,
    genaiStoredCount: genaiCount,
    embeddedCount,
    totalAttempts,
    totalGameRuns,
    byModule,
    mongo: getMongoStatus(),
  };
}

// ======================= ATTEMPTS & ANALYTICS (MongoDB + Fallback) =======================

export async function recordAttempt({
  userId,
  moduleId,
  subType = 'general',
  topic = '',
  difficulty = 'Easy',
  score = 0,
  correctCount = 0,
  totalCount = 0,
  timeSpentSec = 0,
  weakTopics = [],
  questionId = null,
}) {
  if (!userId) return null;
  const entry = {
    id: `att-${crypto.randomBytes(5).toString('hex')}`,
    userId,
    moduleId,
    subType,
    topic: topic || subType || moduleId,
    difficulty,
    score: Math.min(100, Math.max(0, Math.round(Number(score) || 0))),
    correctCount: Number(correctCount) || 0,
    totalCount: Number(totalCount) || 0,
    timeSpentSec: Number(timeSpentSec) || 0,
    weakTopics: Array.isArray(weakTopics) ? weakTopics.slice(0, 8) : [],
    questionId,
    createdAt: new Date().toISOString(),
  };

  const local = loadAttemptsLocal();
  local.unshift(entry);
  if (local.length > 2000) local.length = 2000;
  saveAttemptsLocal(local);

  if (isMongoReady()) {
    try {
      await AttemptModel.create({
        attemptId: entry.id,
        ...entry,
      });
    } catch (err) {
      console.warn('MongoDB recordAttempt warning:', err.message);
    }
  }
  return entry;
}

const PORTION_ORDER = [
  { key: 'aptitude', label: 'Aptitude & CS', target: 75 },
  { key: 'cognitive', label: 'Cognitive Games', target: 75 },
  { key: 'ai-coding', label: 'AI Coding Lab', target: 75 },
  { key: 'debugging', label: 'Debugging IDE', target: 75 },
  { key: 'english', label: 'English Comm.', target: 75 },
  { key: 'adaptive', label: 'Technical Panel', target: 75 },
];

export async function getUserAnalytics(userId) {
  let mine = [];
  if (isMongoReady()) {
    try {
      const docs = await AttemptModel.find({ userId }).sort({ createdAt: -1 }).limit(300).lean();
      mine = docs.map((d) => ({
        id: d.attemptId,
        userId: d.userId,
        moduleId: d.moduleId,
        subType: d.subType,
        topic: d.topic,
        difficulty: d.difficulty,
        score: d.score,
        correctCount: d.correctCount,
        totalCount: d.totalCount,
        timeSpentSec: d.timeSpentSec,
        weakTopics: d.weakTopics,
        questionId: d.questionId,
        createdAt: d.createdAt,
      }));
    } catch {
      mine = loadAttemptsLocal().filter((a) => a.userId === userId);
    }
  } else {
    mine = loadAttemptsLocal().filter((a) => a.userId === userId);
  }

  const byPortion = {};
  const topicErrors = {};
  const subTypeStats = {};

  for (const p of PORTION_ORDER) {
    byPortion[p.key] = {
      key: p.key,
      label: p.label,
      attempts: 0,
      bestScore: null,
      avgScore: 0,
      totalScore: 0,
      latestScore: null,
      lastPracticed: null,
    };
  }

  for (const a of mine) {
    const mappedKey = a.moduleId === 'technical' ? 'aptitude' : a.moduleId;
    if (byPortion[mappedKey]) {
      const slot = byPortion[mappedKey];
      slot.attempts += 1;
      slot.totalScore += a.score;
      slot.bestScore = slot.bestScore === null ? a.score : Math.max(slot.bestScore, a.score);
      if (slot.latestScore === null) {
        slot.latestScore = a.score;
        slot.lastPracticed = a.createdAt;
      }
      slot.avgScore = Math.round(slot.totalScore / slot.attempts);
    }

    const subKey = `${mappedKey}:${a.subType || 'general'}`;
    if (!subTypeStats[subKey]) {
      subTypeStats[subKey] = { moduleId: mappedKey, subType: a.subType || 'general', attempts: 0, total: 0, best: 0 };
    }
    subTypeStats[subKey].attempts += 1;
    subTypeStats[subKey].total += a.score;
    subTypeStats[subKey].best = Math.max(subTypeStats[subKey].best, a.score);

    for (const wt of a.weakTopics || []) {
      topicErrors[wt] = (topicErrors[wt] || 0) + 1;
    }
  }

  const portions = PORTION_ORDER.map((p) => {
    const data = byPortion[p.key];
    const effective = data.bestScore;
    let status = 'not-started';
    if (typeof effective === 'number') {
      if (effective >= 80) status = 'strong';
      else if (effective >= 60) status = 'moderate';
      else status = 'critical';
    }
    return { ...data, status };
  });

  const attemptedPortions = portions.filter((p) => p.bestScore !== null);
  const overallScore = attemptedPortions.length
    ? Math.round(attemptedPortions.reduce((s, p) => s + p.bestScore, 0) / attemptedPortions.length)
    : 0;

  const weakestStarted = [...attemptedPortions].sort((a, b) => a.bestScore - b.bestScore).slice(0, 3);
  const unstarted = portions.filter((p) => p.bestScore === null);
  const topWeakTopics = Object.entries(topicErrors)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([topic, count]) => ({ topic, count }));

  const readinessTier =
    overallScore >= 82
      ? 'Exceller SP Track (7.5+ LPA)'
      : overallScore >= 68
        ? 'Senior Analyst (5.75 LPA)'
        : overallScore >= 50
          ? 'Analyst Track (4.25 LPA)'
          : 'Foundation Builder';

  const daySet = new Set(mine.map((a) => String(a.createdAt || '').slice(0, 10)).filter(Boolean));

  return {
    overallScore,
    readinessTier,
    totalAttempts: mine.length,
    activeDays: daySet.size,
    completedPortions: attemptedPortions.length,
    totalPortions: PORTION_ORDER.length,
    portions,
    subTypes: Object.values(subTypeStats).map((s) => ({
      ...s,
      avg: Math.round(s.total / Math.max(1, s.attempts)),
    })),
    focusAreas: weakestStarted.map((w) => ({
      key: w.key,
      label: w.label,
      score: w.bestScore,
      status: w.status,
      reason:
        w.bestScore < 60
          ? `Below 60% cutoff — prioritize drilling ${w.label} before moving ahead.`
          : `At ${w.bestScore}% — push past 80% to lock in Exceller SP readiness.`,
    })),
    nextToStart: unstarted.slice(0, 2).map((u) => ({ key: u.key, label: u.label })),
    topWeakTopics,
    recentAttempts: mine.slice(0, 12),
    dbStats: await getDbStats(),
  };
}

// ======================= PUBLIC GAMING LEADERBOARD (MongoDB game_runs) =======================

export function computeTier(levelsCleared) {
  if (levelsCleared >= 12) return 'Master';
  if (levelsCleared >= 7) return 'Hard';
  if (levelsCleared >= 3) return 'Medium';
  return 'Low';
}

export async function recordGameRun({
  userId,
  userName,
  college = '',
  gameId,
  mode = '1min',
  levelsCleared = 0,
  highestLevel = 1,
  highestTier = null,
  score = 0,
  bestStreak = 0,
  durationSec = 60,
}) {
  const cleanGame = String(gameId || 'motion').toLowerCase();
  const cleared = Math.max(0, Number(levelsCleared) || 0);
  const entry = {
    runId: `run-${crypto.randomBytes(5).toString('hex')}`,
    userId: String(userId || 'guest'),
    userName: String(userName || 'Anonymous').trim().slice(0, 48),
    college: String(college || '').trim().slice(0, 64),
    gameId: cleanGame,
    mode: mode === '6min' ? '6min' : '1min',
    levelsCleared: cleared,
    highestLevel: Math.max(1, Number(highestLevel) || cleared + 1),
    highestTier: highestTier || computeTier(cleared),
    score: Math.max(0, Math.round(Number(score) || 0)),
    bestStreak: Math.max(0, Number(bestStreak) || 0),
    durationSec: Math.max(1, Number(durationSec) || 60),
    createdAt: new Date().toISOString(),
  };

  // Local backup
  const local = loadGameRunsLocal();
  local.unshift(entry);
  if (local.length > 2000) local.length = 2000;
  saveGameRunsLocal(local);

  // MongoDB primary write
  if (isMongoReady()) {
    try {
      await GameRunModel.create(entry);
    } catch (err) {
      console.warn('MongoDB recordGameRun warning:', err.message);
    }
  }
  return entry;
}

const GAME_IDS = ['motion', 'switch', 'grid', 'inductive', 'deductive'];

export async function getPublicLeaderboard({ gameId = 'all', mode = 'all', q = '', limit = 50 } = {}) {
  let runs = [];
  if (isMongoReady()) {
    try {
      const filter = {};
      if (mode && mode !== 'all') filter.mode = mode;
      const docs = await GameRunModel.find(filter)
        .sort({ levelsCleared: -1, score: -1, bestStreak: -1, createdAt: 1 })
        .limit(500)
        .lean();
      runs = docs.map((d) => ({
        runId: d.runId,
        userId: d.userId,
        userName: d.userName,
        college: d.college || '',
        gameId: d.gameId,
        mode: d.mode,
        levelsCleared: d.levelsCleared,
        highestLevel: d.highestLevel,
        highestTier: d.highestTier,
        score: d.score,
        bestStreak: d.bestStreak,
        durationSec: d.durationSec,
        createdAt: d.createdAt,
      }));
    } catch {
      runs = loadGameRunsLocal();
    }
  } else {
    runs = loadGameRunsLocal();
  }

  if (mode && mode !== 'all') {
    runs = runs.filter((r) => r.mode === mode);
  }

  // Champions per game (Top #1 cracker on each game!)
  const championsByGame = {};
  for (const gid of GAME_IDS) {
    const gameRuns = runs
      .filter((r) => r.gameId === gid)
      .sort((a, b) => b.levelsCleared - a.levelsCleared || b.score - a.score || b.bestStreak - a.bestStreak);
    championsByGame[gid] = gameRuns[0] || null;
  }

  // Per-player cross-game profiles (so ANY user can check ANY user's gaming levels across ALL 5 games!)
  const playerMap = new Map();
  for (const r of runs) {
    const key = r.userId || r.userName.toLowerCase();
    if (!playerMap.has(key)) {
      playerMap.set(key, {
        userId: r.userId,
        userName: r.userName,
        college: r.college || '',
        totalRuns: 0,
        totalLevelsCleared: 0,
        bestLevelsInOneRun: 0,
        bestStreak: 0,
        highestTier: 'Low',
        bestScore: 0,
        byGame: {},
        lastPlayedAt: r.createdAt,
      });
    }
    const p = playerMap.get(key);
    p.totalRuns += 1;
    p.totalLevelsCleared += r.levelsCleared;
    p.bestStreak = Math.max(p.bestStreak, r.bestStreak || 0);
    p.bestScore = Math.max(p.bestScore, r.score || 0);
    if (r.levelsCleared > p.bestLevelsInOneRun) {
      p.bestLevelsInOneRun = r.levelsCleared;
      p.highestTier = r.highestTier || computeTier(r.levelsCleared);
    }
    const prevGame = p.byGame[r.gameId];
    if (!prevGame || r.levelsCleared > prevGame.levelsCleared || (r.levelsCleared === prevGame.levelsCleared && r.score > prevGame.score)) {
      p.byGame[r.gameId] = {
        levelsCleared: r.levelsCleared,
        highestLevel: r.highestLevel,
        highestTier: r.highestTier,
        score: r.score,
        bestStreak: r.bestStreak,
        mode: r.mode,
      };
    }
    if (new Date(r.createdAt) > new Date(p.lastPlayedAt)) {
      p.lastPlayedAt = r.createdAt;
    }
  }

  const tierRank = { Master: 4, Hard: 3, Medium: 2, Low: 1 };
  let playerSummaries = [...playerMap.values()].sort(
    (a, b) =>
      b.bestLevelsInOneRun - a.bestLevelsInOneRun ||
      (tierRank[b.highestTier] || 0) - (tierRank[a.highestTier] || 0) ||
      b.totalLevelsCleared - a.totalLevelsCleared ||
      b.bestScore - a.bestScore
  );

  // Filter for leaderboard table
  let filteredRuns = gameId && gameId !== 'all' ? runs.filter((r) => r.gameId === gameId) : [...runs];
  const lowQ = String(q || '').trim().toLowerCase();
  if (lowQ) {
    filteredRuns = filteredRuns.filter(
      (r) =>
        r.userName.toLowerCase().includes(lowQ) ||
        (r.college || '').toLowerCase().includes(lowQ) ||
        r.gameId.toLowerCase().includes(lowQ)
    );
    playerSummaries = playerSummaries.filter(
      (p) => p.userName.toLowerCase().includes(lowQ) || (p.college || '').toLowerCase().includes(lowQ)
    );
  }

  filteredRuns.sort(
    (a, b) => b.levelsCleared - a.levelsCleared || b.score - a.score || b.bestStreak - a.bestStreak
  );

  // Return strictly public non-PII fields
  const rankings = filteredRuns.slice(0, Math.min(100, Number(limit) || 50)).map((r, i) => ({
    rank: i + 1,
    runId: r.runId,
    userName: r.userName,
    college: r.college,
    gameId: r.gameId,
    mode: r.mode,
    levelsCleared: r.levelsCleared,
    highestLevel: r.highestLevel,
    highestTier: r.highestTier,
    score: r.score,
    bestStreak: r.bestStreak,
    durationSec: r.durationSec,
    createdAt: r.createdAt,
  }));

  return {
    topOverall: playerSummaries[0] || null,
    championsByGame,
    rankings,
    players: playerSummaries.slice(0, 40).map((p, i) => ({ rank: i + 1, ...p })),
    totalRunsRecorded: runs.length,
    totalPlayers: playerMap.size,
    mongo: getMongoStatus(),
  };
}

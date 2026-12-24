import express from 'express';
import cors from 'cors';
import { config, loadRuntimeKeys, saveRuntimeKeys, maskKey } from './config.js';
import {
  generateJson,
  generateText,
  generateChatTurn,
  generateEmbedding,
  computeSemanticSimilarity,
  getKeyPoolStatus,
  resetKeyPool,
  isDuplicateQuestion,
  rememberQuestionEmbedding,
} from './geminiClient.js';
import { runJavaScriptTests } from './codeRunner.js';
import { pickFallbackQuestion, scoreHeuristicFallback } from './fallbackBank.js';
import {
  signupUser,
  loginUser,
  verifyToken,
  getUserById,
  ensureDemoUserInMongo,
  requestSignupOtp,
  verifySignupOtpAndCreate,
  requestPasswordReset,
  resetPasswordWithCode,
} from './authStore.js';
import { connectMongo, getMongoStatus } from './mongoDb.js';
import {
  syncSeededToMongo,
  storeGeneratedQuestion,
  markQuestionServed,
  retrieveRagContext,
  searchQuestionsDb,
  getDbStats,
  recordAttempt,
  getUserAnalytics,
  recordGameRun,
  getPublicLeaderboard,
} from './ragDatabase.js';

const app = express();
const startedAt = Date.now();
let requestCounter = 0;

app.use(
  cors({
    origin: config.corsOrigins === '*' ? true : config.corsOrigins.split(',').map((s) => s.trim()),
    credentials: true,
    exposedHeaders: ['X-Backend-Node', 'X-Gemini-Key-Slot', 'X-AI-Mode', 'X-Generation-Model', 'X-Embedding-Model'],
  })
);
app.use(express.json({ limit: '2mb' }));

let initPromise = null;
function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectMongo();
      await syncSeededToMongo();
      await ensureDemoUserInMongo();
    })().catch((err) => {
      console.warn('Initialization warning:', err.message);
      initPromise = null;
    });
  }
  return initPromise;
}

app.use(async (req, res, next) => {
  requestCounter += 1;
  res.setHeader('X-Backend-Node', config.nodeId);
  res.setHeader('X-Generation-Model', config.generationModel);
  res.setHeader('X-Embedding-Model', config.embeddingModel);
  try {
    await ensureInitialized();
  } catch {
    // keep serving gracefully with local fallback
  }
  next();
});

app.get('/', (req, res) => {
  res.json({
    ok: true,
    service: 'CapPrep AI Backend (RagBaseAI + MongoDB)',
    health: '/api/health',
    leaderboard: '/api/leaderboard',
  });
});

async function getOptionalUser(req) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload) return null;
  return (await getUserById(payload.sub)) || {
    id: payload.sub,
    name: payload.name,
    email: payload.email,
    college: '',
    targetTrack: 'Exceller SP (7.5+ LPA)',
  };
}

function attachMeta(res, meta, extra = {}) {
  if (meta?.keySlotUsed) {
    res.setHeader('X-Gemini-Key-Slot', String(meta.keySlotUsed));
  }
  res.setHeader('X-AI-Mode', meta?.aiMode || 'demo-fallback');
  return {
    backendId: config.nodeId,
    port: config.port,
    generationModel: config.generationModel,
    embeddingModel: config.embeddingModel,
    requestNumber: requestCounter,
    timestamp: new Date().toISOString(),
    ...meta,
    ...extra,
  };
}

// 1. Health & RagBaseAI MongoDB Status
app.get('/api/health', async (req, res) => {
  const keyPool = getKeyPoolStatus();
  const dbStats = await getDbStats();
  res.json({
    ok: true,
    status: 'healthy',
    nodeId: config.nodeId,
    port: config.port,
    uptimeSec: Math.round((Date.now() - startedAt) / 1000),
    requestsServed: requestCounter,
    models: {
      generation: config.generationModel,
      embedding: config.embeddingModel,
    },
    aiMode: keyPool.aiMode,
    geminiKeys: keyPool,
    mongo: getMongoStatus(),
    ragDb: dbStats,
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/keys/reset', (req, res) => {
  resetKeyPool();
  res.json({ ok: true, geminiKeys: getKeyPoolStatus() });
});

// Runtime Gemini API Key & Model Management
app.get('/api/config/gemini-status', (req, res) => {
  const runtimeKeys = loadRuntimeKeys();
  const keyPool = getKeyPoolStatus();
  res.json({
    ok: true,
    generationModel: config.generationModel,
    embeddingModel: config.embeddingModel,
    runtimeKeyCount: runtimeKeys.length,
    runtimeMasked: runtimeKeys.map((k, i) => ({ slot: i + 1, masked: maskKey(k) })),
    totalActiveKeys: keyPool.configuredCount,
    aiMode: keyPool.aiMode,
    slots: keyPool.slots,
    mongo: getMongoStatus(),
  });
});

app.post('/api/config/gemini-key', (req, res) => {
  const { apiKey, apiKeys, generationModel, replace = false } = req.body || {};
  const current = replace ? [] : loadRuntimeKeys();
  const incoming = [];
  if (apiKey) incoming.push(String(apiKey).trim());
  if (Array.isArray(apiKeys)) incoming.push(...apiKeys.map((x) => String(x || '').trim()));

  if (incoming.length === 0 && !generationModel) {
    return res.status(400).json({ ok: false, error: 'Provide a Gemini API key or model name.' });
  }

  const saved = saveRuntimeKeys([...current, ...incoming], generationModel || null);
  resetKeyPool();
  const keyPool = getKeyPoolStatus();
  res.json({
    ok: true,
    message: `Saved ${saved.length} runtime key(s). Live Gemini RAG generation is now active.`,
    runtimeKeyCount: saved.length,
    runtimeMasked: saved.map((k, i) => ({ slot: i + 1, masked: maskKey(k) })),
    generationModel: config.generationModel,
    geminiKeys: keyPool,
  });
});

app.delete('/api/config/gemini-key', (req, res) => {
  saveRuntimeKeys([], null);
  resetKeyPool();
  res.json({ ok: true, message: 'Runtime keys cleared.', geminiKeys: getKeyPoolStatus() });
});

// --- Authentication Routes ---

app.post('/api/auth/signup', async (req, res) => {
  try {
    const { user, token } = await signupUser(req.body || {});
    res.status(201).json({ ok: true, user, token, backendId: config.nodeId });
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message });
  }
});

app.post('/api/auth/signup/send-otp', async (req, res) => {
  try {
    const result = await requestSignupOtp(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message });
  }
});

app.post('/api/auth/signup/verify-otp', async (req, res) => {
  try {
    const { user, token } = await verifySignupOtpAndCreate(req.body || {});
    res.status(201).json({ ok: true, user, token, backendId: config.nodeId });
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { user, token } = await loginUser(req.body || {});
    res.json({ ok: true, user, token, backendId: config.nodeId });
  } catch (err) {
    res.status(err.status || 401).json({ ok: false, error: err.message });
  }
});

app.get('/api/auth/me', async (req, res) => {
  const user = await getOptionalUser(req);
  if (!user) return res.status(401).json({ ok: false, error: 'Session expired or invalid token.' });
  res.json({ ok: true, user, backendId: config.nodeId });
});

app.post('/api/auth/logout', (req, res) => {
  res.json({ ok: true });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const result = await requestPasswordReset(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message });
  }
});

app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const result = await resetPasswordWithCode(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(err.status || 400).json({ ok: false, error: err.message });
  }
});

// --- PUBLIC Gaming Leaderboard & Game Runs (MongoDB game_runs) ---

app.get('/api/leaderboard', async (req, res) => {
  const { gameId = 'all', mode = 'all', q = '', limit = 50 } = req.query || {};
  const data = await getPublicLeaderboard({ gameId, mode, q, limit });
  res.json({ ok: true, ...data });
});

app.post('/api/games/run', async (req, res) => {
  const user = await getOptionalUser(req);
  const body = req.body || {};
  const entry = await recordGameRun({
    userId: user?.id || body.userId || `guest-${body.playerName || 'anon'}`,
    userName: user?.name || body.playerName || 'Guest Player',
    college: user?.college || body.college || '',
    gameId: body.gameId || 'motion',
    mode: body.mode || '1min',
    levelsCleared: body.levelsCleared || 0,
    highestLevel: body.highestLevel || 1,
    highestTier: body.highestTier || null,
    score: body.score || 0,
    bestStreak: body.bestStreak || 0,
    durationSec: body.durationSec || 60,
  });

  // Also record inside user's attempts analytics if logged in
  if (user) {
    await recordAttempt({
      userId: user.id,
      moduleId: 'cognitive',
      subType: `${entry.gameId}-${entry.mode}`,
      topic: `${entry.gameId} (${entry.highestTier})`,
      difficulty: entry.highestTier === 'Master' ? 'Hard' : entry.highestTier,
      score: Math.min(100, entry.score),
      correctCount: entry.levelsCleared,
      totalCount: Math.max(1, entry.levelsCleared),
      timeSpentSec: entry.durationSec,
    });
  }

  const board = await getPublicLeaderboard({ gameId: entry.gameId, mode: entry.mode, limit: 10 });
  const myRank = board.rankings.find((r) => r.runId === entry.runId)?.rank || null;

  res.status(201).json({
    ok: true,
    run: entry,
    rank: myRank,
    topOne: board.championsByGame[entry.gameId] || null,
    mongo: getMongoStatus(),
  });
});

// Gemini AI Tactical Helper Hint for any Cognitive Game Level
app.post('/api/games/hint', async (req, res) => {
  const { gameId = 'motion', level = 1, tier = 'Low', context = '' } = req.body || {};

  const fallbackHints = {
    motion: 'Clear the vertical blocker that sits directly in the ball’s column/row first, then create a straight lane to the black hole in minimal slides.',
    switch: 'Track the single most distinctive symbol (like ▲ or %) from top to bottom to eliminate 2 wrong code chips instantly!',
    grid: 'Say row-column coordinates quietly in your head (e.g. "1-3, 4-2") while checking the symmetry grid — verbal chunking protects working memory.',
    inductive: 'Count shapes first (diagonal, corners, rows, center) before checking colors — 80% of Capgemini inductive rules are count or symmetry based.',
    deductive: 'List the shapes missing from the target row first, then cross out shapes already present in the target column.',
  };

  try {
    const { text, meta } = await generateText({
      prompt: `Give a crisp 1-2 sentence pro tip for a candidate playing Capgemini "${gameId}" Challenge at Level ${level} (${tier} tier). Context: ${context || 'speed sprint'}. No fluff.`,
      systemInstruction: 'You are CapPrep AI Game Coach. Give ultra-fast actionable cognitive strategy hints.',
      temperature: 0.4,
      maxOutputTokens: 160,
      operationName: `game_hint_${gameId}`,
    });
    res.json({ ok: true, hint: text, geminiMeta: attachMeta(res, meta) });
  } catch (err) {
    res.json({
      ok: true,
      hint: fallbackHints[gameId] || fallbackHints.motion,
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// --- User Attempts & Real Performance Analytics (MongoDB) ---

app.post('/api/attempts', async (req, res) => {
  const user = await getOptionalUser(req);
  if (!user) return res.status(401).json({ ok: false, error: 'Login required to save attempt.' });
  const entry = await recordAttempt({ userId: user.id, ...(req.body || {}) });
  const analytics = await getUserAnalytics(user.id);
  res.status(201).json({ ok: true, attempt: entry, analytics });
});

app.get('/api/analytics/me', async (req, res) => {
  const user = await getOptionalUser(req);
  if (!user) return res.status(401).json({ ok: false, error: 'Login required.' });
  const analytics = await getUserAnalytics(user.id);
  res.json({ ok: true, analytics, backendId: config.nodeId, mongo: getMongoStatus() });
});

// --- RagBaseAI Question Bank & Coach Endpoints (MongoDB) ---

app.get('/api/rag/stats', async (req, res) => {
  const stats = await getDbStats();
  res.json({
    ok: true,
    stats,
    mongo: getMongoStatus(),
    aiMode: getKeyPoolStatus().aiMode,
    generationModel: config.generationModel,
    embeddingModel: config.embeddingModel,
  });
});

app.get('/api/rag/questions', async (req, res) => {
  const { q = '', moduleId = '', subType = '', difficulty = '', source = '', limit = 30 } = req.query || {};
  const results = await searchQuestionsDb({ q, moduleId, subType, difficulty, source, limit });
  const stats = await getDbStats();
  res.json({ ok: true, count: results.length, stats, mongo: getMongoStatus(), questions: results });
});

app.post('/api/rag/ask', async (req, res) => {
  const { query = '' } = req.body || {};
  const cleanQuery = String(query || '').trim();
  if (!cleanQuery) return res.status(400).json({ ok: false, error: 'Please enter a question or Capgemini topic.' });

  const user = await getOptionalUser(req);
  const analytics = user ? await getUserAnalytics(user.id) : null;

  let queryEmbedding = null;
  if (config.getGeminiKeys().length > 0) {
    try {
      const emb = await generateEmbedding(cleanQuery, { taskType: 'RETRIEVAL_QUERY' });
      queryEmbedding = emb.values || null;
    } catch {
      queryEmbedding = null;
    }
  }

  const rag = await retrieveRagContext({ queryText: cleanQuery, queryEmbedding, topK: 4 });
  const contextBlock = rag.matches
    .map((m, i) => `[Doc ${i + 1} | ${m.moduleId}/${m.subType} | ${m.difficulty} | ${m.source}] ${m.title}: ${m.excerpt}`)
    .join('\n');

  const perfSummary = analytics
    ? `Candidate readiness: ${analytics.overallScore}%, Tier: ${analytics.readinessTier}, Attempts: ${analytics.totalAttempts}, Focus Areas: ${analytics.focusAreas.map((f) => `${f.label} (${f.score}%)`).join(', ') || 'None yet'}.`
    : 'Candidate is browsing without active attempt history.';

  const ragPrompt = `Answer the candidate's Capgemini Exceller preparation question using the retrieved MongoDB RagBaseAI context and candidate stats.
CANDIDATE STATS:
${perfSummary}

RETRIEVED RAG QUESTION BANK CONTEXT:
${contextBlock}

USER QUESTION:
${cleanQuery}`;

  try {
    const { text, meta } = await generateText({
      prompt: ragPrompt,
      systemInstruction: 'You are CapPrep AI RagBaseAI Coach connected to MongoDB. Ground answers strictly in retrieved Capgemini exam patterns.',
      temperature: 0.4,
      maxOutputTokens: 1200,
      operationName: 'rag_ask',
    });

    res.json({
      ok: true,
      answer: text,
      ragSources: rag.matches.map((m) => ({
        id: m.id,
        title: m.title,
        moduleId: m.moduleId,
        subType: m.subType,
        difficulty: m.difficulty,
        source: m.source,
        score: m.score,
      })),
      retrievalMode: rag.retrievalMode,
      storageBackend: rag.storageBackend,
      dbTotalCount: rag.dbTotalCount,
      geminiMeta: attachMeta(res, meta),
    });
  } catch (err) {
    const topTitles = rag.matches.map((m) => `• **${m.title}** (${m.moduleId} • ${m.difficulty})`).join('\n');
    const focusNote = analytics?.focusAreas?.length
      ? `\n\n**Your Priority Focus Today:** ${analytics.focusAreas.map((f) => `${f.label} (${f.score}%)`).join(', ')}.`
      : '';
    res.json({
      ok: true,
      answer: `Retrieved **${rag.matches.length} matching Capgemini sets** from **${rag.storageBackend.toUpperCase()}** (${rag.dbTotalCount} stored):\n\n${topTitles}${focusNote}\n\n*Tip: Check your Gemini API key/model in **API Key & RAG** for live generation.*`,
      ragSources: rag.matches.map((m) => ({
        id: m.id,
        title: m.title,
        moduleId: m.moduleId,
        subType: m.subType,
        difficulty: m.difficulty,
        source: m.source,
        score: m.score,
      })),
      retrievalMode: rag.retrievalMode,
      storageBackend: rag.storageBackend,
      dbTotalCount: rag.dbTotalCount,
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// Deep Step-by-Step AI Explanation for ANY Wrong Question (Aptitude, PYQ, Future SWE, Games)
app.post('/api/questions/explain', async (req, res) => {
  const { question = '', yourAnswer = '', correctAnswer = '', baseExplanation = '', topic = '' } = req.body || {};
  if (!question) {
    return res.status(400).json({ ok: false, error: 'Question text is required.' });
  }

  const prompt = `A Capgemini candidate answered this question WRONG. Teach them clearly and encouragingly like a senior software engineer mentor.
Topic: ${topic || 'Capgemini Exam'}
Question: ${question}
Candidate's Wrong Answer: ${yourAnswer || '(Skipped)'}
Correct Answer: ${correctAnswer}
Existing Short Explanation: ${baseExplanation}

Return ONLY concise plain-text structured in 3 short blocks:
1. Why the correct answer is right (step-by-step trace/math)
2. Why the candidate's answer was wrong (common trap)
3. Software engineering / exam shortcut tip for next time`;

  try {
    const { text, meta } = await generateText({
      prompt,
      systemInstruction: 'You are CapPrep AI Senior SWE Tutor. Explain wrong answers crisply with exact math/code tracing.',
      temperature: 0.3,
      maxOutputTokens: 500,
      operationName: 'explain_wrong_answer',
    });
    res.json({ ok: true, explanation: text, geminiMeta: attachMeta(res, meta) });
  } catch (err) {
    res.json({
      ok: true,
      explanation: `**Step-by-Step Solution:**\n${baseExplanation || 'Review the core concept carefully.'}\n\n**Your Pick:** ${yourAnswer || 'Skipped'}\n**Correct Answer:** ${correctAnswer}\n\n*Exam Tip: Pause 5 seconds to double-check boundary conditions, signs, or bitwise truth tables before submitting.*`,
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// 2. RAG-Augmented Question Generator (Stores every newly generated question into MongoDB!)
app.post('/api/questions/generate', async (req, res) => {
  const {
    moduleId = 'ai-coding',
    subType = 'all',
    difficulty = 'Medium',
    topic = '',
    language = 'javascript',
    weakAreas = [],
    seedIndex = 0,
  } = req.body || {};

  const normalizedModule = moduleId === 'technical' ? 'aptitude' : moduleId;
  const effectiveSubType =
    subType && subType !== 'all' ? subType : moduleId === 'technical' ? 'pseudocode' : 'all';

  let queryEmbedding = null;
  if (config.getGeminiKeys().length > 0) {
    try {
      const emb = await generateEmbedding(
        `Capgemini ${normalizedModule} ${effectiveSubType} ${topic} ${difficulty}`,
        { taskType: 'RETRIEVAL_QUERY' }
      );
      queryEmbedding = emb.values || null;
    } catch {
      queryEmbedding = null;
    }
  }

  const ragContext = await retrieveRagContext({
    moduleId: normalizedModule,
    subType: effectiveSubType !== 'all' ? effectiveSubType : null,
    topic,
    difficulty,
    queryText: `${normalizedModule} ${effectiveSubType} ${topic}`,
    queryEmbedding,
    topK: 2,
  });

  const ragExemplarsText = ragContext.matches
    .map((m, i) => `EXAM EXEMPLAR ${i + 1} (${m.moduleId}/${m.subType}, ${m.difficulty}):\n${m.excerpt}`)
    .join('\n\n');

  const aptitudeFocusMap = {
    quantitative: 'Quantitative Aptitude (PYQ favorites: Time & Work, Profit & Loss, CI/SI, Pipes & Cisterns, Mixtures, Speed/Distance, Probability)',
    logical: 'Logical Reasoning (Number Series, Coding-Decoding, Syllogisms, Blood Relations, Seating Arrangement, Direction Sense)',
    verbal: 'Verbal Ability (Subject-Verb Agreement, Sentence Correction, Error Spotting, Synonyms/Antonyms, Para Jumbles, Prepositions)',
    pseudocode: 'Capgemini Pseudocode Output Tracing (Bitwise XOR/AND/OR, left/right shifts, nested loops, recursion, array index math)',
    'cs-core': 'Core CS Technical MCQs (DSA Big-O, DBMS/SQL GROUP BY/HAVING/JOINs, OOPs Polymorphism, OS Deadlocks, HTTP codes, Cloud & GenAI RAG)',
    'pyq-swe': 'Exact Previous Year Capgemini Questions (PYQ 2023-2025: bitwise XOR, recursion traces, static/loop output, SQL NULL/COUNT traps)',
    'future-swe': 'Future Expected Capgemini Software Engineering Questions (2026-2027: System Design, Microservices resilience, MongoDB ESR indexing, Idempotency keys, Docker/Serverless, Hybrid RAG & LLM security)',
    all: 'Balanced Capgemini Set mixing PYQs (Quantitative, Logical, Pseudocode) AND Expected Future SWE (System Design, SQL, Cloud, AI/RAG)',
  };

  const prompts = {
    aptitude: `Generate an authentic Capgemini Exceller assessment set (${difficulty} difficulty) matching the EXACT real exam pattern in the RAG exemplars below.
Section: ${aptitudeFocusMap[effectiveSubType] || aptitudeFocusMap.all}
Extra topic hint: ${topic || 'Balanced high-frequency campus placement questions'}
RAG PATTERN EXEMPLARS:
${ragExemplarsText}
Return ONLY valid JSON:
{
  "id": "apt-unique",
  "subType": "${effectiveSubType}",
  "title": "Concise set title",
  "durationSec": 600,
  "questions": [
    {
      "id": "q1",
      "topic": "Short topic label",
      "difficulty": "${difficulty}",
      "question": "Crisp unambiguous question text",
      "code": "Optional pseudocode or SQL snippet, or empty string",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "correctIndex": 0,
      "explanation": "Exact step-by-step explanation"
    }
  ]
}
Include exactly 6 distinct, verified questions.`,

    english: `Generate a realistic Capgemini Exceller English Communication set (${difficulty}).
RAG EXEMPLARS:
${ragExemplarsText}
Return ONLY valid JSON matching schema: { "id", "mode", "title", "passage", "scenario", "speakingPrompt", "grammarItems": [{"id","question","options","correctIndex","explanation"}], "rubricFocus", "referenceAnswer" }. Include 4 grammarItems.`,

    debugging: `Generate an authentic Capgemini Exceller Debugging problem (${difficulty}) in JavaScript with 2 realistic bugs.
RAG EXEMPLARS:
${ragExemplarsText}
Return ONLY valid JSON: { "id", "title", "difficulty", "language":"javascript", "functionName", "description", "buggyCode", "fixedCode", "hints", "testCases": [{"id","label","input","args","expected","hidden"}], "bugsExplanation" }. Provide 5 testCases.`,

    'ai-coding': `Generate a Capgemini Exceller AI-Assisted Coding Lab problem (${difficulty}).
RAG EXEMPLARS:
${ragExemplarsText}
Return ONLY valid JSON: { "id", "title", "difficulty", "language":"${language}", "functionName", "estimatedMinutes":25, "statement", "inputFormat", "outputFormat", "constraints", "examples", "starterCode":{"javascript","python","java","cpp"}, "testCases", "referenceSolution", "idealPrompt" }.`,

    adaptive: `Generate a Capgemini Round 6 Adaptive Technical Assessment for weak areas: ${weakAreas.join(', ') || 'SQL Indexing, API Failover, Complexity'}.
Return ONLY valid JSON: { "id", "title", "focusAreas", "scenarioChallenge":{"prompt","referenceAnswer"}, "openingQuestion" }.`,
  };

  const prompt = prompts[normalizedModule] || prompts.aptitude;

  try {
    const { data, meta } = await generateJson({
      prompt,
      systemInstruction: 'You are a senior Capgemini Exceller assessment author using MongoDB RAG grounding. Output strictly valid JSON.',
      temperature: 0.65,
      operationName: `rag_generate_${normalizedModule}_${effectiveSubType}`,
    });

    let dedupMeta = null;
    const summaryText = data.title || data.scenario || JSON.stringify(data).slice(0, 400);
    const dedup = await isDuplicateQuestion(normalizedModule, summaryText);
    if (dedup.vector) {
      rememberQuestionEmbedding(normalizedModule, dedup.vector);
      dedupMeta = {
        dedupChecked: true,
        duplicateFlag: dedup.duplicate,
        maxSimilarity: dedup.maxSimilarity,
        embeddingModel: config.embeddingModel,
      };
    }

    const stored = await storeGeneratedQuestion({
      moduleId: normalizedModule,
      subType: effectiveSubType,
      topic: topic || effectiveSubType,
      difficulty,
      questionData: data,
      source: 'genai-rag',
      embedding: dedup.vector || null,
    });

    res.json({
      ok: true,
      moduleId,
      subType: effectiveSubType,
      question: stored.record.questionData,
      ragMeta: {
        storedInDb: true,
        storageBackend: ragContext.storageBackend,
        questionDbId: stored.record.id,
        dbTotalCount: stored.totalInDb,
        retrievalMode: ragContext.retrievalMode,
        retrievedCount: ragContext.matches.length,
        retrievedIds: ragContext.matches.map((m) => m.id),
      },
      geminiMeta: attachMeta(res, meta, { dedup: dedupMeta }),
    });
  } catch (err) {
    const dbMatches = await searchQuestionsDb({
      moduleId: normalizedModule,
      subType: effectiveSubType !== 'all' ? effectiveSubType : '',
      limit: 20,
    });

    let chosenQuestion = null;
    let chosenId = null;
    if (dbMatches.length > 0) {
      const pick = dbMatches[Math.abs(Number(seedIndex) || 0) % dbMatches.length];
      chosenQuestion = pick.questionData;
      chosenId = pick.id;
      markQuestionServed(pick.id);
    } else {
      chosenQuestion = pickFallbackQuestion(moduleId, Number(seedIndex) || 0);
    }

    const stats = await getDbStats();
    res.json({
      ok: true,
      moduleId,
      subType: effectiveSubType,
      question: chosenQuestion,
      ragMeta: {
        storedInDb: true,
        storageBackend: ragContext.storageBackend,
        questionDbId: chosenId,
        dbTotalCount: stats.totalQuestions,
        retrievalMode: ragContext.retrievalMode,
        retrievedCount: ragContext.matches.length,
        retrievedIds: ragContext.matches.map((m) => m.id),
      },
      geminiMeta: attachMeta(res, {
        aiMode: 'demo-fallback',
        fallbackReason: err.message,
        attempts: err.attempts || [],
      }),
    });
  }
});

// 3. Evaluate User Submission
app.post('/api/evaluate', async (req, res) => {
  const { moduleId = 'english', payload = {} } = req.body || {};
  const userTextForEmbedding =
    payload.writtenAnswer ||
    payload.spokenTranscript ||
    (moduleId === 'ai-coding'
      ? (payload.chatHistory || []).filter((m) => m.role === 'user').map((m) => m.content).join('\n')
      : payload.answer || payload.code || '');
  const referenceTextForEmbedding =
    payload.referenceAnswer || payload.idealPrompt || payload.referenceSolution || '';

  let semanticPromise = Promise.resolve({ score: null, rawCosine: null });
  if (userTextForEmbedding && referenceTextForEmbedding && config.getGeminiKeys().length > 0) {
    semanticPromise = computeSemanticSimilarity(userTextForEmbedding, referenceTextForEmbedding);
  }

  let evalPrompt = '';
  if (moduleId === 'english') {
    evalPrompt = `Evaluate this Capgemini English response. Prompt: ${payload.scenario || ''}. Written: ${payload.writtenAnswer || ''}. Spoken: ${payload.spokenTranscript || ''}. Grammar: ${payload.grammarCorrect || 0}/${payload.grammarTotal || 0}. Return ONLY JSON: {"totalScore":0-100,"verdict":"","breakdown":{"grammar":0,"structure":0,"vocabularyTone":0,"conciseness":0},"wordCount":0,"strengths":[],"improvements":[],"modelAnswer":""}`;
  } else if (moduleId === 'ai-coding') {
    const userPrompts = (payload.chatHistory || []).filter((m) => m.role === 'user').map((m, i) => `P${i + 1}: ${m.content}`).join('\n');
    evalPrompt = `Evaluate Capgemini AI-Assisted Coding Lab submission. Problem: ${payload.problemTitle || ''}. Tests: ${payload.testSummary?.passed ?? 0}/${payload.testSummary?.total ?? 0}. Code:\n${payload.code || ''}\nPrompts:\n${userPrompts}\nReturn ONLY JSON: {"totalScore":0-100,"verdict":"","breakdown":{"correctness":0,"promptEngineering":0,"codeQuality":0,"complexityEfficiency":0},"promptFeedback":"","complexityAnalysis":"","strengths":[],"improvements":[]}`;
  } else if (moduleId === 'debugging') {
    evalPrompt = `Evaluate Capgemini Debugging fix. Problem: ${payload.problemTitle || ''}. Tests: ${payload.testSummary?.passed ?? 0}/${payload.testSummary?.total ?? 0}. Buggy:\n${payload.buggyCode || ''}\nFixed:\n${payload.code || ''}\nReturn ONLY JSON: {"totalScore":0-100,"verdict":"","breakdown":{"accuracy":0,"reasoning":0,"edgeCases":0,"clarity":0},"bugsCaught":[],"strengths":[],"improvements":[]}`;
  } else {
    evalPrompt = `Evaluate Capgemini Adaptive Round 6 answer. Q: ${payload.question || ''}. A: ${payload.answer || ''}. Return ONLY JSON: {"totalScore":0-100,"verdict":"","breakdown":{"accuracy":0,"reasoning":0,"edgeCases":0,"clarity":0},"strengths":[],"improvements":[],"modelAnswer":""}`;
  }

  try {
    const [{ data, meta }, semantic] = await Promise.all([
      generateJson({
        prompt: evalPrompt,
        systemInstruction: 'Fair, rigorous Capgemini technical evaluator. Strictly valid JSON.',
        temperature: 0.3,
        operationName: `evaluate_${moduleId}`,
      }),
      semanticPromise,
    ]);
    res.json({
      ok: true,
      evaluation: { ...data, semanticSimilarity: semantic?.score ?? null, semanticRawCosine: semantic?.rawCosine ?? null },
      geminiMeta: attachMeta(res, meta, { embeddingUsed: semantic?.score !== null }),
    });
  } catch (err) {
    res.json({
      ok: true,
      evaluation: scoreHeuristicFallback(moduleId, payload),
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// 4. AI-Assisted Coding Lab Chat
app.post('/api/assistant/chat', async (req, res) => {
  const { problem, language = 'javascript', currentCode = '', messages = [] } = req.body || {};
  const lastUserMsg = [...messages].reverse().find((m) => m.role === 'user')?.content || '';
  const systemInstruction = `Integrated AI Coding Assistant inside Capgemini AI-Assisted Coding Lab. Problem: ${problem?.title || ''}. Statement: ${problem?.statement || ''}. Language: ${language}. Code:\n${currentCode}`;
  const contents = messages.slice(-10).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: String(m.content || '') }],
  }));

  try {
    const { text, meta } = await generateChatTurn({ contents, systemInstruction, temperature: 0.4, maxOutputTokens: 2048, operationName: 'coding_assistant_chat' });
    const promptTips = [];
    if (!/edge|empty|null|zero|single|duplicate|bound/i.test(lastUserMsg)) promptTips.push('Mention edge cases');
    if (!/complex|o\(|time|space/i.test(lastUserMsg)) promptTips.push('Specify complexity target');
    res.json({ ok: true, reply: text, promptTips, geminiMeta: attachMeta(res, meta) });
  } catch (err) {
    const refSol = problem?.referenceSolution || problem?.starterCode?.[language] || '// Add code';
    res.json({
      ok: true,
      reply: `Here is a reference **${language}** approach (demo fallback):\n\n\`\`\`${language}\n${refSol}\n\`\`\``,
      promptTips: ['Check Gemini API key/model in API Key & RAG'],
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// 5. Run Test Cases
app.post('/api/code/run', async (req, res) => {
  const { language = 'javascript', code = '', functionName = 'solve', testCases = [], problemTitle = '' } = req.body || {};
  if (language.toLowerCase() === 'javascript') {
    const result = runJavaScriptTests({ code, functionName, testCases });
    return res.json({ ok: true, ...result, geminiMeta: attachMeta(res, { aiMode: 'local-js-vm', totalLatencyMs: 0 }) });
  }
  try {
    const { data, meta } = await generateJson({
      prompt: `Act as strict ${language} compiler/runner for "${problemTitle}". Code:\n${code}\nTests:\n${JSON.stringify(testCases)}\nReturn ONLY JSON: {"compiled":true,"error":null,"passed":0,"total":${testCases.length},"results":[]}`,
      temperature: 0.1,
      operationName: 'ai_code_runner',
    });
    res.json({ ok: true, runner: 'gemini-trace-runner', ...data, geminiMeta: attachMeta(res, meta) });
  } catch (err) {
    res.json({
      ok: true,
      runner: 'manual-note',
      compiled: true,
      error: null,
      passed: 0,
      total: testCases.length,
      results: testCases.map((tc, i) => ({
        id: tc.id || i + 1,
        label: tc.label || `Test ${i + 1}`,
        input: tc.hidden ? '[Hidden]' : tc.input,
        expected: tc.hidden ? '[Hidden]' : tc.expected,
        actual: 'Switch to JavaScript for native execution or configure working Gemini API key.',
        passed: false,
        hidden: Boolean(tc.hidden),
        error: null,
        timeMs: 0,
      })),
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// 6. Round 6 Panel Interview
app.post('/api/interview/turn', async (req, res) => {
  const { history = [], weakAreas = [], roundScores = {} } = req.body || {};
  try {
    const { data, meta } = await generateJson({
      prompt: `Transcript:\n${history.map((m) => `${m.role}: ${m.content}`).join('\n')}\nWeak: ${weakAreas.join(', ')}. Scores: ${JSON.stringify(roundScores)}. Respond as Capgemini Senior Architect. Return ONLY JSON: {"feedback":"","turnScore":0-100,"followUpQuestion":"","topicTag":""}`,
      temperature: 0.5,
      operationName: 'interview_turn',
    });
    res.json({ ok: true, turn: data, geminiMeta: attachMeta(res, meta) });
  } catch (err) {
    res.json({
      ok: true,
      turn: {
        feedback: 'Good explanation! Mentioning concrete metrics (p95 latency, retry budget) boosts senior panel scores.',
        turnScore: 79,
        followUpQuestion: 'How would your MongoDB-backed RagBaseAI prevent duplicate questions under heavy concurrent campus traffic?',
        topicTag: 'MongoDB & RAG Architecture',
      },
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// 7. Adaptive Plan
app.post('/api/adaptive/plan', async (req, res) => {
  const { scores = {} } = req.body || {};
  const entries = Object.entries(scores).filter(([, v]) => typeof v === 'number');
  const avg = entries.length ? Math.round(entries.reduce((s, [, v]) => s + v, 0) / entries.length) : 0;
  try {
    const { data, meta } = await generateJson({
      prompt: `Analyze Capgemini scores ${JSON.stringify(scores)}. Return ONLY JSON: {"readinessTier":"","overallScore":${avg},"recommendedAdditionalRound":true,"rationale":"","weakAreas":[],"sevenDayPlan":[{"day":"","focus":"","task":""}]}`,
      temperature: 0.4,
      operationName: 'adaptive_plan',
    });
    res.json({ ok: true, plan: data, geminiMeta: attachMeta(res, meta) });
  } catch (err) {
    res.json({
      ok: true,
      plan: {
        readinessTier: avg >= 82 ? 'Exceller SP Track (7.5+ LPA)' : avg >= 68 ? 'Senior Analyst (5.75 LPA)' : 'Analyst Track (4.25 LPA)',
        overallScore: avg,
        recommendedAdditionalRound: avg < 80,
        rationale: 'Focus on your lowest-scoring portions and complete daily 1-minute speed sprints across all 5 cognitive games.',
        weakAreas: ['Speed & Accuracy under 1-min timer'],
        sevenDayPlan: [
          { day: 'Day 1', focus: 'Quantitative & Logical', task: 'Complete 2 RAG-grounded Aptitude sets.' },
          { day: 'Day 2', focus: 'Motion & Switch Sprints', task: 'Push 1-Min Sprint tier to Hard (7+ levels).' },
          { day: 'Day 3', focus: 'Grid & Deductive Sprints', task: 'Hit 10+ Geo-Sudoku matrices under 60s.' },
          { day: 'Day 4', focus: 'Debugging Drills', task: 'Solve 3 bug-fix problems without hints.' },
          { day: 'Day 5', focus: 'AI Coding Lab', task: 'Score ≥ 80% on both tests & prompt rigor.' },
          { day: 'Day 6', focus: 'English & Panel R6', task: 'Finish 1 client email + 6-turn panel.' },
          { day: 'Day 7', focus: 'Full Mock & Leaderboard', task: 'Climb into Top #1 on the Public Leaderboard!' },
        ],
      },
      geminiMeta: attachMeta(res, { aiMode: 'demo-fallback', fallbackReason: err.message }),
    });
  }
});

// 8. Semantic Similarity
app.post('/api/embeddings/similarity', async (req, res) => {
  const { textA = '', textB = '' } = req.body || {};
  const result = await computeSemanticSimilarity(textA, textB);
  res.json({ ok: true, ...result, embeddingModel: config.embeddingModel, backendId: config.nodeId });
});

app.use((req, res) => {
  res.status(404).json({ ok: false, error: `Endpoint not found: ${req.method} ${req.originalUrl}`, backendId: config.nodeId });
});

async function startServer() {
  await ensureInitialized();
  const kp = getKeyPoolStatus();
  const mongo = getMongoStatus();

  app.listen(config.port, () => {
    console.log(`\n🚀 CapPrep AI Backend [${config.nodeId}] listening on http://localhost:${config.port}`);
    console.log(`   RagBaseAI DB     : ${mongo.connected ? `MongoDB (${mongo.database}) ✅` : 'Local JSON Fallback'}`);
    console.log(`   Generation Model : ${config.generationModel}`);
    console.log(`   Embedding Model  : ${config.embeddingModel}`);
    console.log(`   Gemini API Keys  : ${kp.configuredCount} configured (${kp.aiMode})\n`);
  });
}

// Export Express app for Vercel Serverless Functions; run app.listen() only outside Vercel
if (!process.env.VERCEL) {
  startServer();
}

export default app;

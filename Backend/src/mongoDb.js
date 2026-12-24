import mongoose from 'mongoose';

let isConnected = false;
let connectionError = null;
let lastConnectedAt = null;

// ======================= MONGOOSE SCHEMAS (RagBaseAI System) =======================

const ragQuestionSchema = new mongoose.Schema(
  {
    qId: { type: String, required: true, unique: true, index: true },
    moduleId: { type: String, required: true, index: true },
    subType: { type: String, default: 'general', index: true },
    topic: { type: String, default: 'General' },
    difficulty: { type: String, default: 'Medium', index: true },
    title: { type: String, required: true },
    source: { type: String, default: 'seeded-pattern', index: true }, // 'seeded-pattern' | 'genai-rag'
    questionData: { type: mongoose.Schema.Types.Mixed, required: true },
    searchText: { type: String, default: '' },
    tokens: { type: [String], default: [] },
    embedding: { type: [Number], default: null },
    timesServed: { type: Number, default: 0 },
    lastServedAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'capprep_rag_questions' }
);

const attemptSchema = new mongoose.Schema(
  {
    attemptId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    moduleId: { type: String, required: true, index: true },
    subType: { type: String, default: 'general' },
    topic: { type: String, default: '' },
    difficulty: { type: String, default: 'Easy' },
    score: { type: Number, required: true },
    correctCount: { type: Number, default: 0 },
    totalCount: { type: Number, default: 0 },
    timeSpentSec: { type: Number, default: 0 },
    weakTopics: { type: [String], default: [] },
    questionId: { type: String, default: null },
  },
  { timestamps: true, collection: 'capprep_attempts' }
);

const gameRunSchema = new mongoose.Schema(
  {
    runId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    userName: { type: String, required: true },
    college: { type: String, default: '' },
    gameId: { type: String, required: true, index: true }, // motion | switch | grid | inductive | deductive
    mode: { type: String, default: '1min', index: true }, // '1min' | '6min'
    levelsCleared: { type: Number, default: 0, index: true },
    highestLevel: { type: Number, default: 1 },
    highestTier: { type: String, default: 'Low' }, // 'Low' | 'Medium' | 'Hard' | 'Master'
    score: { type: Number, default: 0, index: true },
    bestStreak: { type: Number, default: 0 },
    durationSec: { type: Number, default: 60 },
  },
  { timestamps: true, collection: 'capprep_game_runs' }
);

const appUserSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    college: { type: String, default: '' },
    targetTrack: { type: String, default: 'Exceller SP (7.5+ LPA)' },
    passwordHash: { type: String, required: true },
    resetCodeHash: { type: String, default: null },
    resetCodeExpiresAt: { type: Date, default: null },
  },
  { timestamps: true, collection: 'capprep_users' }
);

export const RagQuestionModel =
  mongoose.models.RagQuestion || mongoose.model('RagQuestion', ragQuestionSchema);
export const AttemptModel =
  mongoose.models.Attempt || mongoose.model('Attempt', attemptSchema);
export const GameRunModel =
  mongoose.models.GameRun || mongoose.model('GameRun', gameRunSchema);
export const AppUserModel =
  mongoose.models.AppUser || mongoose.model('AppUser', appUserSchema);

const pendingSignupOtpSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, index: true },
    name: { type: String, required: true },
    college: { type: String, default: '' },
    targetTrack: { type: String, default: 'Exceller SP (7.5+ LPA)' },
    passwordHash: { type: String, required: true },
    otpHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true, collection: 'capprep_pending_signup_otps' }
);

export const PendingSignupOtpModel =
  mongoose.models.PendingSignupOtp || mongoose.model('PendingSignupOtp', pendingSignupOtpSchema);

export async function connectMongo() {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) {
    isConnected = false;
    connectionError = 'MONGODB_URI not set in Backend/.env';
    return false;
  }

  if (mongoose.connection.readyState === 1) {
    isConnected = true;
    return true;
  }

  try {
    mongoose.set('strictQuery', false);
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000,
      socketTimeoutMS: 20000,
      maxPoolSize: 10,
    });
    isConnected = true;
    connectionError = null;
    lastConnectedAt = new Date().toISOString();
    console.log(`   MongoDB Connected: ${mongoose.connection.name} (RagBaseAI active)`);
    return true;
  } catch (err) {
    isConnected = false;
    connectionError = err.message || 'MongoDB connection failed';
    console.warn(`   MongoDB Unavailable (${connectionError}) — using local JSON fallback`);
    return false;
  }
}

export function isMongoReady() {
  return isConnected && mongoose.connection.readyState === 1;
}

export function getMongoStatus() {
  return {
    configured: Boolean((process.env.MONGODB_URI || '').trim()),
    connected: isMongoReady(),
    database: isMongoReady() ? mongoose.connection.name : null,
    host: isMongoReady() ? mongoose.connection.host : null,
    error: isMongoReady() ? null : connectionError,
    lastConnectedAt,
  };
}

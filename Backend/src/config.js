import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const RUNTIME_KEYS_FILE = path.join(DATA_DIR, 'runtime_keys.json');

function ensureDataDir() {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
  } catch {
    // Read-only filesystem (Vercel serverless)
  }
}

export function loadRuntimeKeys() {
  try {
    if (!fs.existsSync(RUNTIME_KEYS_FILE)) return [];
    const parsed = JSON.parse(fs.readFileSync(RUNTIME_KEYS_FILE, 'utf8'));
    if (!Array.isArray(parsed?.keys)) return [];
    return parsed.keys
      .map((k) => String(k || '').trim())
      .filter((k) => k && !k.startsWith('YOUR_GEMINI_API_KEY'));
  } catch {
    return [];
  }
}

export function saveRuntimeKeys(keys = [], generationModel = null) {
  ensureDataDir();
  const clean = [];
  const seen = new Set();
  for (const raw of keys) {
    const val = String(raw || '').trim();
    if (!val || val.startsWith('YOUR_GEMINI_API_KEY') || seen.has(val)) continue;
    seen.add(val);
    clean.push(val);
  }
  const payload = {
    keys: clean,
    generationModel: generationModel || loadRuntimeModelOverride() || null,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(RUNTIME_KEYS_FILE, JSON.stringify(payload, null, 2), 'utf8');
  return clean;
}

export function loadRuntimeModelOverride() {
  try {
    if (!fs.existsSync(RUNTIME_KEYS_FILE)) return null;
    const parsed = JSON.parse(fs.readFileSync(RUNTIME_KEYS_FILE, 'utf8'));
    return parsed?.generationModel ? String(parsed.generationModel).trim() : null;
  } catch {
    return null;
  }
}

function parseArg(name) {
  const prefix = `--${name}=`;
  const found = process.argv.find((arg) => arg.startsWith(prefix));
  if (found) return found.slice(prefix.length);
  const idx = process.argv.indexOf(`--${name}`);
  if (idx !== -1 && process.argv[idx + 1] && !process.argv[idx + 1].startsWith('--')) {
    return process.argv[idx + 1];
  }
  return undefined;
}

function collectGeminiKeys() {
  const keys = [];
  const seen = new Set();

  const addKey = (raw, label) => {
    const val = (raw || '').trim();
    if (!val || val.startsWith('YOUR_GEMINI_API_KEY')) return;
    if (seen.has(val)) return;
    seen.add(val);
    keys.push({ slot: keys.length + 1, label, value: val });
  };

  // Runtime keys saved via UI settings take highest priority (slot 1+)
  loadRuntimeKeys().forEach((k, idx) => {
    addKey(k, `UI_RUNTIME_KEY_${idx + 1}`);
  });

  // Numbered env keys in strict order: GEMINI_API_KEY_1, _2, _3, ...
  const numbered = Object.keys(process.env)
    .filter((k) => /^GEMINI_API_KEY_\d+$/.test(k))
    .sort((a, b) => Number(a.split('_').pop()) - Number(b.split('_').pop()));

  for (const envName of numbered) {
    addKey(process.env[envName], envName);
  }

  // Optional single GEMINI_API_KEY
  if (process.env.GEMINI_API_KEY) {
    addKey(process.env.GEMINI_API_KEY, 'GEMINI_API_KEY');
  }

  // Optional comma-separated GEMINI_API_KEYS
  if (process.env.GEMINI_API_KEYS) {
    process.env.GEMINI_API_KEYS.split(',').forEach((k, idx) => {
      addKey(k, `GEMINI_API_KEYS[${idx + 1}]`);
    });
  }

  return keys;
}

const portArg = parseArg('port');
const nodeIdArg = parseArg('node-id');

export const config = {
  port: Number(portArg || process.env.PORT || 5001),
  nodeId: nodeIdArg || process.env.NODE_ID || `backend-${portArg || process.env.PORT || 5001}`,
  corsOrigins: process.env.CORS_ORIGINS || '*',
  get generationModel() {
    return loadRuntimeModelOverride() || process.env.GEMINI_GENERATION_MODEL || 'gemini-2.5-flash';
  },
  embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
  geminiTimeoutMs: Number(process.env.GEMINI_TIMEOUT_MS || 25000),
  geminiKeyCooldownMs: Number(process.env.GEMINI_KEY_COOLDOWN_MS || 30000),
  maxOutputTokens: Number(process.env.GEMINI_MAX_OUTPUT_TOKENS || 4096),
  temperature: Number(process.env.GEMINI_TEMPERATURE || 0.6),
  apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  getGeminiKeys: collectGeminiKeys,
};

export function maskKey(key) {
  if (!key || key.length < 10) return 'unconfigured';
  return `${key.slice(0, 6)}...${key.slice(-4)}`;
}

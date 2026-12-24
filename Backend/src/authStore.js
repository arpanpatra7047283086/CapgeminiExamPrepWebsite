import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, '../data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

// Shared default secret across local backend instances (:5001, :5002, :5003) so Round-Robin LB
// validates tokens seamlessly on any node. Override AUTH_SECRET in Backend/.env for production!
const AUTH_SECRET = process.env.AUTH_SECRET || 'capprep-ai-local-cluster-dev-secret-change-in-prod';
const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function sanitizeUser(u) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    college: u.college || '',
    targetTrack: u.targetTrack || 'Exceller SP (7.5+ LPA)',
    createdAt: u.createdAt,
  };
}

function loadUsers() {
  ensureDataDir();
  if (!fs.existsSync(USERS_FILE)) {
    const demoUser = {
      id: 'usr-demo-capprep',
      name: 'Demo Candidate',
      email: 'demo@capprep.ai',
      college: 'Capgemini Exceller Prep',
      targetTrack: 'Exceller SP (7.5+ LPA)',
      passwordHash: hashPassword('Demo@1234'),
      createdAt: new Date().toISOString(),
    };
    fs.writeFileSync(USERS_FILE, JSON.stringify([demoUser], null, 2), 'utf8');
    return [demoUser];
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2), 'utf8');
}

function base64UrlEncode(input) {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function signToken(user) {
  const payload = {
    sub: user.id,
    email: user.email,
    name: user.name,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const headerB64 = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const payloadB64 = base64UrlEncode(JSON.stringify(payload));
  const data = `${headerB64}.${payloadB64}`;
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');
  return `${data}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, payloadB64, sigB64] = parts;
  const data = `${headerB64}.${payloadB64}`;
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(data).digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }

  try {
    const payload = JSON.parse(base64UrlDecode(payloadB64));
    if (!payload.exp || Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

export function signupUser({ name, email, password, college = '', targetTrack = 'Exceller SP (7.5+ LPA)' }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (cleanName.length < 2) {
    throw Object.assign(new Error('Please enter your full name (at least 2 characters).'), { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw Object.assign(new Error('Please enter a valid email address.'), { status: 400 });
  }
  if (cleanPassword.length < 6) {
    throw Object.assign(new Error('Password must be at least 6 characters long.'), { status: 400 });
  }

  const users = loadUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    throw Object.assign(new Error('An account with this email already exists. Please log in.'), { status: 409 });
  }

  const newUser = {
    id: `usr-${crypto.randomUUID()}`,
    name: cleanName,
    email: cleanEmail,
    college: String(college || '').trim(),
    targetTrack: String(targetTrack || 'Exceller SP (7.5+ LPA)').trim(),
    passwordHash: hashPassword(cleanPassword),
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  saveUsers(users);

  const safe = sanitizeUser(newUser);
  const token = signToken(safe);
  return { user: safe, token };
}

export function loginUser({ email, password }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const cleanPassword = String(password || '');

  if (!cleanEmail || !cleanPassword) {
    throw Object.assign(new Error('Please enter both email and password.'), { status: 400 });
  }

  const users = loadUsers();
  const found = users.find((u) => u.email === cleanEmail);
  if (!found || !verifyPassword(cleanPassword, found.passwordHash)) {
    throw Object.assign(new Error('Invalid email or password.'), { status: 401 });
  }

  const safe = sanitizeUser(found);
  const token = signToken(safe);
  return { user: safe, token };
}

export function getUserById(id) {
  const users = loadUsers();
  const found = users.find((u) => u.id === id);
  return found ? sanitizeUser(found) : null;
}

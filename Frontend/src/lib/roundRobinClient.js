// Smart Multi-Backend Round-Robin & Load Balancer Client
// Supports TWO modes seamlessly:
// 1. "loadbalancer" mode: Frontend -> LoadBalancer URL (http://localhost:4000) -> Round-Robin across backend pool
// 2. "direct-rr" mode: Frontend directly cycles Round-Robin across user-provided Backend URLs with instant failover

const STORAGE_KEY = 'capprep_cluster_config_v1';
const AUTH_TOKEN_KEY = 'capprep_auth_token_v1';
const AUTH_USER_KEY = 'capprep_auth_user_v1';

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function getStoredAuthUser() {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveAuthSession({ token, user }) {
  try {
    if (token) localStorage.setItem(AUTH_TOKEN_KEY, token);
    if (user) localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
  } catch {
    // ignore
  }
}

export function clearAuthSession() {
  try {
    localStorage.removeItem(AUTH_TOKEN_KEY);
    localStorage.removeItem(AUTH_USER_KEY);
  } catch {
    // ignore
  }
}

// Direct Backend URL default (NO LoadBalancer required!)
const ENV_SINGLE_API = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_BACKEND_URL ||
  ''
).trim().replace(/\/+$/, '');

const ENV_LB_URL = (import.meta.env.VITE_LOAD_BALANCER_URL || '').trim().replace(/\/+$/, '');
const ENV_BACKEND_URLS = (
  import.meta.env.VITE_BACKEND_URLS ||
  ENV_SINGLE_API ||
  'http://localhost:5001'
)
  .split(',')
  .map((u) => u.trim().replace(/\/+$/, ''))
  .filter(Boolean);

export const DEFAULT_CLUSTER_CONFIG = {
  routingMode: ENV_LB_URL ? 'loadbalancer' : 'direct-rr', // Direct Backend by default — NO LoadBalancer required!
  loadBalancerUrl: ENV_LB_URL,
  backendUrls: ENV_BACKEND_URLS,
  disabledUrls: [],
  timeoutMs: 28000,
};

let directCursor = 0;
let listeners = new Set();

function isOnlyLocalhost(urls = []) {
  return urls.length > 0 && urls.every((u) => /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(String(u).trim()));
}

export function loadClusterConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_CLUSTER_CONFIG);
    const parsed = JSON.parse(raw);
    const savedUrls = Array.isArray(parsed.backendUrls) ? parsed.backendUrls : [];

    // If a live cloud API URL is set in env and localStorage only holds stale localhost defaults, prefer env!
    if (ENV_SINGLE_API && isOnlyLocalhost(savedUrls)) {
      return structuredClone(DEFAULT_CLUSTER_CONFIG);
    }

    // Never force LoadBalancer mode if no LoadBalancer URL exists
    const effectiveMode =
      parsed.routingMode === 'loadbalancer' && !parsed.loadBalancerUrl && !ENV_LB_URL
        ? 'direct-rr'
        : parsed.routingMode || DEFAULT_CLUSTER_CONFIG.routingMode;

    return {
      ...DEFAULT_CLUSTER_CONFIG,
      ...parsed,
      routingMode: effectiveMode,
      backendUrls: savedUrls.length > 0 ? savedUrls : [...DEFAULT_CLUSTER_CONFIG.backendUrls],
      disabledUrls: Array.isArray(parsed.disabledUrls) ? parsed.disabledUrls : [],
    };
  } catch {
    return structuredClone(DEFAULT_CLUSTER_CONFIG);
  }
}

export function saveClusterConfig(cfg) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
  listeners.forEach((fn) => fn(cfg));
}

export function normalizeUrl(url) {
  let u = String(url || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`;
  return u.replace(/\/+$/, '');
}

let traceHistory = [];
export function getTraceHistory() {
  return traceHistory;
}

export function subscribeClusterEvents(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function recordTrace(entry) {
  traceHistory = [
    { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time: new Date().toLocaleTimeString(), ...entry },
    ...traceHistory,
  ].slice(0, 40);
  listeners.forEach((fn) => fn({ __trace: entry, traceHistory }));
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 20000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Core API dispatcher with Round-Robin routing & automatic failover across healthy backends.
 */
export async function apiRequest(path, { method = 'GET', body } = {}) {
  const cfg = loadClusterConfig();
  const token = getStoredAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const fetchOpts = {
    method,
    headers,
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  };

  const startAll = Date.now();

  // Mode 1: Route through dedicated LoadBalancer service (fallback to direct RR if LB itself is unreachable)
  if (cfg.routingMode === 'loadbalancer' && cfg.loadBalancerUrl) {
    const lbUrl = normalizeUrl(cfg.loadBalancerUrl);
    try {
      const res = await fetchWithTimeout(`${lbUrl}${path}`, fetchOpts, cfg.timeoutMs);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      const totalMs = Date.now() - startAll;
      const meta = data.geminiMeta || {};
      const lbInfo = data._lb || {};
      recordTrace({
        mode: 'LB → RR',
        path,
        method,
        via: lbUrl,
        backend: lbInfo.selectedNodeId || lbInfo.selectedBackend || meta.backendId || 'unknown',
        backendUrl: lbInfo.selectedBackend || '',
        keySlot: meta.keySlotUsed || null,
        aiMode: meta.aiMode || 'ok',
        failovers: (lbInfo.failoverCount || 0) + (meta.failoverOccurred ? 1 : 0),
        latencyMs: totalMs,
        ok: true,
      });
      return data;
    } catch (lbErr) {
      // Automatic fallback to Direct Frontend Round-Robin across configured backend URLs
      recordTrace({
        mode: 'LB Fallback',
        path,
        method,
        via: lbUrl,
        backend: 'LB unreachable -> trying direct RR',
        error: lbErr.message,
        latencyMs: Date.now() - startAll,
        ok: false,
      });
    }
  }

  // Mode 2: Direct Frontend Round-Robin across user-provided backend URLs
  const enabledUrls = cfg.backendUrls
    .map(normalizeUrl)
    .filter((u) => u && !cfg.disabledUrls.includes(u));

  if (enabledUrls.length === 0) {
    throw new Error('No enabled Backend URLs configured. Open Cluster Settings to add backend links.');
  }

  const startIdx = directCursor % enabledUrls.length;
  directCursor = (directCursor + 1) % 1000000;
  const ordered = [];
  for (let i = 0; i < enabledUrls.length; i++) {
    ordered.push(enabledUrls[(startIdx + i) % enabledUrls.length]);
  }

  const attempts = [];
  for (let i = 0; i < ordered.length; i++) {
    const baseUrl = ordered[i];
    const t0 = Date.now();
    try {
      const res = await fetchWithTimeout(`${baseUrl}${path}`, fetchOpts, cfg.timeoutMs);
      const data = await res.json().catch(() => ({}));
      if (res.status >= 400 && res.status < 500) {
        const clientErr = new Error(data?.error || `Request failed (HTTP ${res.status})`);
        clientErr.isClientError = true;
        throw clientErr;
      }
      if (!res.ok) {
        throw new Error(data?.error || `HTTP ${res.status}`);
      }
      const latencyMs = Date.now() - t0;
      const meta = data.geminiMeta || {};
      attempts.push({ url: baseUrl, ok: true, latencyMs });
      data._lb = {
        algorithm: 'frontend-direct-round-robin',
        selectedBackend: baseUrl,
        selectedNodeId: meta.backendId || baseUrl,
        latencyMs,
        failoverCount: i,
        attempts,
      };
      recordTrace({
        mode: 'Direct RR',
        path,
        method,
        via: 'Browser',
        backend: meta.backendId || baseUrl,
        backendUrl: baseUrl,
        keySlot: meta.keySlotUsed || null,
        aiMode: meta.aiMode || 'ok',
        failovers: i,
        latencyMs,
        ok: true,
      });
      return data;
    } catch (err) {
      if (err?.isClientError) {
        throw err;
      }
      attempts.push({ url: baseUrl, ok: false, error: err.message, latencyMs: Date.now() - t0 });
    }
  }

  recordTrace({
    mode: 'Direct',
    path,
    method,
    via: 'Browser',
    backend: 'Backend unreachable',
    latencyMs: Date.now() - startAll,
    ok: false,
  });
  const detail = attempts.map((a) => `${a.url} (${a.error})`).join(', ');
  throw new Error(`Unable to reach Backend API: ${detail}. Make sure your Backend server is running and updated.`);
}

export async function probeBackendDirect(url) {
  const clean = normalizeUrl(url);
  const start = Date.now();
  try {
    const res = await fetchWithTimeout(`${clean}/api/health`, { method: 'GET' }, 4500);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { url: clean, status: 'healthy', latencyMs: Date.now() - start, health: data };
  } catch (err) {
    return { url: clean, status: 'offline', latencyMs: null, error: err.name === 'AbortError' ? 'Timeout' : err.message };
  }
}

export async function fetchLbStatus(lbUrl) {
  const clean = normalizeUrl(lbUrl);
  const start = Date.now();
  try {
    const res = await fetchWithTimeout(`${clean}/lb/status`, { method: 'GET' }, 4500);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return { ok: true, latencyMs: Date.now() - start, data };
  } catch (err) {
    return { ok: false, error: err.name === 'AbortError' ? 'Timeout' : err.message };
  }
}

export async function syncBackendsToLb(lbUrl, urls) {
  const clean = normalizeUrl(lbUrl);
  const res = await fetchWithTimeout(
    `${clean}/lb/backends`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ urls }),
    },
    6000
  );
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error || `Failed to sync pool (HTTP ${res.status})`);
  }
  return res.json();
}

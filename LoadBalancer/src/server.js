import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const PORT = Number(process.env.PORT || 4000);
const CORS_ORIGINS = process.env.CORS_ORIGINS || '*';
const HEALTH_CHECK_INTERVAL_MS = Number(process.env.HEALTH_CHECK_INTERVAL_MS || 15000);
const UPSTREAM_TIMEOUT_MS = Number(process.env.UPSTREAM_TIMEOUT_MS || 30000);

const app = express();
app.use(
  cors({
    origin: CORS_ORIGINS === '*' ? true : CORS_ORIGINS.split(',').map((s) => s.trim()),
    credentials: true,
    exposedHeaders: [
      'X-LoadBalancer',
      'X-Upstream-Backend',
      'X-Upstream-Node',
      'X-RR-Index',
      'X-Failover-Count',
      'X-Backend-Node',
      'X-Gemini-Key-Slot',
    ],
  })
);
app.use(express.json({ limit: '3mb' }));

// Dynamic Backend Node Registry
let backends = [];
let roundRobinCursor = 0;
let totalProxied = 0;
let totalFailovers = 0;
let totalErrors = 0;
const routingLog = [];
const MAX_LOGS = 80;

function normalizeUrl(raw) {
  let u = String(raw || '').trim();
  if (!u) return '';
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`;
  u = u.replace(/\/+$/, '');
  return u;
}

function makeBackendEntry(url, index) {
  return {
    id: `node-${index + 1}-${Date.now().toString(36).slice(-4)}`,
    url: normalizeUrl(url),
    enabled: true,
    status: 'unknown', // 'healthy' | 'offline' | 'unknown'
    nodeId: null,
    latencyMs: null,
    requestsServed: 0,
    failures: 0,
    activeGeminiSlot: null,
    geminiKeysConfigured: 0,
    aiMode: null,
    lastCheckedAt: null,
    lastUsedAt: null,
    lastError: null,
  };
}

function initPoolFromEnv() {
  const raw = process.env.BACKEND_URLS || 'http://localhost:5001,http://localhost:5002,http://localhost:5003';
  const urls = raw
    .split(',')
    .map(normalizeUrl)
    .filter(Boolean);
  const unique = [...new Set(urls)];
  backends = unique.map((url, idx) => makeBackendEntry(url, idx));
}

function pushLog(entry) {
  routingLog.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...entry,
  });
  if (routingLog.length > MAX_LOGS) routingLog.length = MAX_LOGS;
}

async function probeBackend(node) {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`${node.url}/api/health`, { signal: controller.signal });
    const latencyMs = Date.now() - start;
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    const data = await res.json();
    node.status = 'healthy';
    node.latencyMs = latencyMs;
    node.nodeId = data.nodeId || node.url;
    node.activeGeminiSlot = data.geminiKeys?.activeSlot ?? null;
    node.geminiKeysConfigured = data.geminiKeys?.configuredCount ?? 0;
    node.aiMode = data.aiMode || null;
    node.lastError = null;
    node.lastCheckedAt = new Date().toISOString();
    return true;
  } catch (err) {
    node.status = 'offline';
    node.latencyMs = null;
    node.lastError = err.name === 'AbortError' ? 'Health check timeout' : err.message;
    node.lastCheckedAt = new Date().toISOString();
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function probeAllBackends() {
  await Promise.all(backends.map((node) => probeBackend(node)));
}

/**
 * Selects candidates in strict Round-Robin order:
 * Enabled & healthy nodes rotated fairly first, followed by enabled non-healthy nodes as fallback
 * (in case a backend just came online between health probes).
 */
function getRoundRobinOrder() {
  const enabled = backends.filter((b) => b.enabled);
  if (enabled.length === 0) return [];

  const healthy = enabled.filter((b) => b.status === 'healthy');
  const pool = healthy.length > 0 ? healthy : enabled;

  const startIdx = roundRobinCursor % pool.length;
  roundRobinCursor = (roundRobinCursor + 1) % 1000000;

  const rotatedHealthy = [];
  for (let i = 0; i < pool.length; i++) {
    rotatedHealthy.push(pool[(startIdx + i) % pool.length]);
  }

  // Append any remaining enabled nodes not in rotatedHealthy as last-resort failover
  const seenIds = new Set(rotatedHealthy.map((n) => n.id));
  const fallbackNodes = enabled.filter((n) => !seenIds.has(n.id));
  return [...rotatedHealthy, ...fallbackNodes];
}

// --- Load Balancer Management API ---

app.get('/lb/status', (req, res) => {
  const healthyCount = backends.filter((b) => b.enabled && b.status === 'healthy').length;
  res.json({
    ok: true,
    service: 'CapPrep Round-Robin Load Balancer',
    algorithm: 'round-robin-with-auto-failover',
    port: PORT,
    healthyCount,
    totalCount: backends.length,
    nextCursor: roundRobinCursor,
    stats: {
      totalProxied,
      totalFailovers,
      totalErrors,
    },
    backends,
    recentLogs: routingLog.slice(0, 20),
    timestamp: new Date().toISOString(),
  });
});

app.post('/lb/health-check', async (req, res) => {
  await probeAllBackends();
  res.json({
    ok: true,
    healthyCount: backends.filter((b) => b.enabled && b.status === 'healthy').length,
    backends,
  });
});

app.post('/lb/backends', async (req, res) => {
  const url = normalizeUrl(req.body?.url);
  if (!url) return res.status(400).json({ ok: false, error: 'Valid backend URL required' });
  if (backends.some((b) => b.url === url)) {
    return res.status(409).json({ ok: false, error: 'Backend URL already exists in pool' });
  }
  const node = makeBackendEntry(url, backends.length);
  backends.push(node);
  await probeBackend(node);
  pushLog({ type: 'pool', message: `Added backend ${url} (${node.status})` });
  res.status(201).json({ ok: true, backend: node, backends });
});

// Replace entire backend pool from Frontend UI (multi-backend sync!)
app.put('/lb/backends', async (req, res) => {
  const urls = Array.isArray(req.body?.urls) ? req.body.urls : [];
  const clean = [...new Set(urls.map(normalizeUrl).filter(Boolean))];
  if (clean.length === 0) {
    return res.status(400).json({ ok: false, error: 'Provide at least one valid backend URL.' });
  }

  const existingByUrl = new Map(backends.map((b) => [b.url, b]));
  backends = clean.map((url, idx) => existingByUrl.get(url) || makeBackendEntry(url, idx));
  await probeAllBackends();
  pushLog({ type: 'pool', message: `Synced ${backends.length} backend URL(s) from Frontend` });
  res.json({ ok: true, backends });
});

app.patch('/lb/backends/:id', (req, res) => {
  const node = backends.find((b) => b.id === req.params.id);
  if (!node) return res.status(404).json({ ok: false, error: 'Backend not found' });
  if (typeof req.body?.enabled === 'boolean') {
    node.enabled = req.body.enabled;
  }
  pushLog({ type: 'pool', message: `${node.enabled ? 'Enabled' : 'Disabled'} ${node.url}` });
  res.json({ ok: true, backend: node, backends });
});

app.delete('/lb/backends/:id', (req, res) => {
  const idx = backends.findIndex((b) => b.id === req.params.id);
  if (idx === -1) return res.status(404).json({ ok: false, error: 'Backend not found' });
  const [removed] = backends.splice(idx, 1);
  pushLog({ type: 'pool', message: `Removed backend ${removed.url}` });
  res.json({ ok: true, removed, backends });
});

// --- Round-Robin Reverse Proxy for ALL /api/* requests ---

app.all('/api/*', async (req, res) => {
  const candidates = getRoundRobinOrder();
  if (candidates.length === 0) {
    totalErrors += 1;
    return res.status(503).json({
      ok: false,
      error: 'No enabled backend nodes configured in LoadBalancer pool.',
    });
  }

  const attempts = [];

  for (let i = 0; i < candidates.length; i++) {
    const node = candidates[i];
    const targetUrl = `${node.url}${req.originalUrl}`;
    const start = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

    try {
      const hasBody = !['GET', 'HEAD'].includes(req.method.toUpperCase());
      const upstreamRes = await fetch(targetUrl, {
        method: req.method,
        headers: {
          'Content-Type': req.headers['content-type'] || 'application/json',
          'X-Forwarded-By': 'CapPrep-RR-LoadBalancer',
          ...(req.headers.authorization ? { Authorization: req.headers.authorization } : {}),
        },
        ...(hasBody ? { body: JSON.stringify(req.body || {}) } : {}),
        signal: controller.signal,
      });

      const latencyMs = Date.now() - start;
      const contentType = upstreamRes.headers.get('content-type') || 'application/json';
      const rawBody = await upstreamRes.text();

      // Fail over on upstream 5xx server failures
      if (upstreamRes.status >= 500) {
        throw new Error(`Upstream HTTP ${upstreamRes.status}`);
      }

      node.status = 'healthy';
      node.latencyMs = latencyMs;
      node.requestsServed += 1;
      node.lastUsedAt = new Date().toISOString();
      node.lastError = null;
      node.nodeId = upstreamRes.headers.get('x-backend-node') || node.nodeId || node.url;
      const keySlot = upstreamRes.headers.get('x-gemini-key-slot');
      if (keySlot) node.activeGeminiSlot = Number(keySlot);

      totalProxied += 1;
      if (i > 0) totalFailovers += 1;

      attempts.push({
        url: node.url,
        nodeId: node.nodeId,
        ok: true,
        status: upstreamRes.status,
        latencyMs,
      });

      pushLog({
        type: i > 0 ? 'failover' : 'proxy',
        method: req.method,
        path: req.originalUrl,
        backendUrl: node.url,
        nodeId: node.nodeId,
        status: upstreamRes.status,
        latencyMs,
        failovers: i,
        keySlot: keySlot ? Number(keySlot) : null,
      });

      res.setHeader('X-LoadBalancer', 'CapPrep-RR');
      res.setHeader('X-Upstream-Backend', node.url);
      res.setHeader('X-Upstream-Node', node.nodeId || node.url);
      res.setHeader('X-Failover-Count', String(i));
      if (keySlot) res.setHeader('X-Gemini-Key-Slot', keySlot);

      if (contentType.includes('application/json')) {
        try {
          const parsed = JSON.parse(rawBody);
          parsed._lb = {
            algorithm: 'round-robin',
            selectedBackend: node.url,
            selectedNodeId: node.nodeId,
            latencyMs,
            failoverCount: i,
            attempts,
          };
          return res.status(upstreamRes.status).json(parsed);
        } catch {
          // send raw
        }
      }

      res.setHeader('Content-Type', contentType);
      return res.status(upstreamRes.status).send(rawBody);
    } catch (err) {
      const latencyMs = Date.now() - start;
      node.status = 'offline';
      node.failures += 1;
      node.lastError = err.name === 'AbortError' ? 'Timeout' : err.message;
      attempts.push({
        url: node.url,
        nodeId: node.nodeId,
        ok: false,
        error: node.lastError,
        latencyMs,
      });
      pushLog({
        type: 'retry',
        method: req.method,
        path: req.originalUrl,
        backendUrl: node.url,
        error: node.lastError,
      });
    } finally {
      clearTimeout(timer);
    }
  }

  totalErrors += 1;
  return res.status(503).json({
    ok: false,
    error: 'All configured backend nodes are currently unreachable.',
    attempts,
  });
});

app.get('/', (req, res) => {
  res.json({
    ok: true,
    service: 'CapPrep Round-Robin Load Balancer',
    endpoints: ['/lb/status', '/lb/backends', '/lb/health-check', '/api/*'],
  });
});

initPoolFromEnv();
probeAllBackends();
setInterval(probeAllBackends, HEALTH_CHECK_INTERVAL_MS);

app.listen(PORT, () => {
  console.log(`\n⚖️  CapPrep Round-Robin Load Balancer running on http://localhost:${PORT}`);
  console.log(`   Initial Pool (${backends.length}): ${backends.map((b) => b.url).join(', ')}`);
  console.log(`   Health Checks    : every ${Math.round(HEALTH_CHECK_INTERVAL_MS / 1000)}s\n`);
});

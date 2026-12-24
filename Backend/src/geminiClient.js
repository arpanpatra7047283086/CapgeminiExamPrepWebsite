import { config, maskKey } from './config.js';

const keyStates = new Map();
const recentEvents = [];
const MAX_EVENTS = 60;

function ensureKeyState(keyObj) {
  if (!keyStates.has(keyObj.slot)) {
    keyStates.set(keyObj.slot, {
      slot: keyObj.slot,
      label: keyObj.label,
      masked: maskKey(keyObj.value),
      requests: 0,
      successes: 0,
      failures: 0,
      consecutiveFailures: 0,
      cooldownUntil: 0,
      lastStatus: 'ready',
      lastError: null,
      lastUsedAt: null,
      totalLatencyMs: 0,
    });
  }
  const st = keyStates.get(keyObj.slot);
  st.label = keyObj.label;
  st.masked = maskKey(keyObj.value);
  return st;
}

function pushEvent(evt) {
  recentEvents.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    ...evt,
  });
  if (recentEvents.length > MAX_EVENTS) recentEvents.length = MAX_EVENTS;
}

export function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || a.length !== b.length) {
    return null;
  }
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (!denom) return 0;
  return dot / denom;
}

export function getKeyPoolStatus() {
  const keys = config.getGeminiKeys();
  const now = Date.now();
  const slots = keys.map((k) => {
    const st = ensureKeyState(k);
    const inCooldown = st.cooldownUntil > now;
    return {
      slot: st.slot,
      label: st.label,
      masked: st.masked,
      status: inCooldown ? 'cooldown' : st.lastStatus,
      cooldownRemainingSec: inCooldown ? Math.ceil((st.cooldownUntil - now) / 1000) : 0,
      requests: st.requests,
      successes: st.successes,
      failures: st.failures,
      consecutiveFailures: st.consecutiveFailures,
      avgLatencyMs: st.successes > 0 ? Math.round(st.totalLatencyMs / st.successes) : 0,
      lastError: st.lastError,
      lastUsedAt: st.lastUsedAt,
    };
  });

  const activeSlot = slots.find((s) => s.status !== 'cooldown')?.slot || (slots[0]?.slot ?? null);
  const totalFailovers = recentEvents.filter((e) => e.type === 'failover').length;

  return {
    configuredCount: keys.length,
    minimumRecommended: 3,
    meetsMinimum: keys.length >= 3,
    activeSlot,
    generationModel: config.generationModel,
    embeddingModel: config.embeddingModel,
    aiMode: keys.length > 0 ? 'live-gemini' : 'demo-fallback',
    totalFailovers,
    slots,
    recentEvents: recentEvents.slice(0, 15),
  };
}

export function resetKeyPool() {
  keyStates.clear();
  pushEvent({ type: 'reset', message: 'Key pool cooldowns and metrics reset.' });
}

function getOrderedKeys() {
  const keys = config.getGeminiKeys();
  if (keys.length === 0) return [];
  const now = Date.now();
  // Strict priority order: Key 1 -> Key 2 -> Key 3 ...
  // Healthy (non-cooldown) keys tried first in ascending slot order;
  // cooldown keys appended at end as last-resort fallback so no request fails unnecessarily.
  const ready = [];
  const cooled = [];
  for (const k of keys) {
    const st = ensureKeyState(k);
    if (st.cooldownUntil > now) {
      cooled.push(k);
    } else {
      ready.push(k);
    }
  }
  return [...ready, ...cooled];
}

function buildAbortSignal(timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

/**
 * Core strict sequential failover executor:
 * Tries Key 1; if it fails, immediately tries Key 2; if Key 2 fails, tries Key 3, etc.
 */
async function executeWithFailover(operationName, model, buildRequest) {
  const orderedKeys = getOrderedKeys();
  if (orderedKeys.length === 0) {
    const err = new Error('NO_GEMINI_KEYS_CONFIGURED');
    err.code = 'NO_GEMINI_KEYS';
    throw err;
  }

  const attempts = [];

  for (let i = 0; i < orderedKeys.length; i++) {
    const keyObj = orderedKeys[i];
    const st = ensureKeyState(keyObj);
    const start = Date.now();
    st.requests += 1;
    st.lastUsedAt = new Date().toISOString();

    const { url, body } = buildRequest(keyObj.value);
    const { signal, clear } = buildAbortSignal(config.geminiTimeoutMs);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal,
      });

      const latencyMs = Date.now() - start;
      const rawText = await response.text();
      let payload = null;
      try {
        payload = rawText ? JSON.parse(rawText) : null;
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const apiMsg = payload?.error?.message || rawText.slice(0, 220) || `HTTP ${response.status}`;
        throw Object.assign(new Error(`HTTP ${response.status}: ${apiMsg}`), {
          status: response.status,
          latencyMs,
        });
      }

      if (!payload) {
        throw Object.assign(new Error('Empty or invalid JSON payload from Gemini API'), {
          status: 502,
          latencyMs,
        });
      }

      // Success!
      st.successes += 1;
      st.consecutiveFailures = 0;
      st.cooldownUntil = 0;
      st.lastStatus = 'healthy';
      st.lastError = null;
      st.totalLatencyMs += latencyMs;

      attempts.push({
        slot: keyObj.slot,
        label: keyObj.label,
        masked: st.masked,
        ok: true,
        status: response.status,
        latencyMs,
      });

      if (i > 0) {
        pushEvent({
          type: 'failover',
          operation: operationName,
          model,
          fromSlot: orderedKeys[i - 1].slot,
          toSlot: keyObj.slot,
          message: `Key #${orderedKeys[i - 1].slot} failed; succeeded on Key #${keyObj.slot} (${latencyMs}ms)`,
        });
      } else {
        pushEvent({
          type: 'success',
          operation: operationName,
          model,
          slot: keyObj.slot,
          latencyMs,
          message: `Key #${keyObj.slot} served ${operationName} (${latencyMs}ms)`,
        });
      }

      return {
        payload,
        meta: {
          backendId: config.nodeId,
          port: config.port,
          operation: operationName,
          model,
          generationModel: config.generationModel,
          embeddingModel: config.embeddingModel,
          keySlotUsed: keyObj.slot,
          keyLabelUsed: keyObj.label,
          keyMasked: st.masked,
          failoverOccurred: i > 0,
          attemptsCount: attempts.length,
          attempts,
          totalLatencyMs: attempts.reduce((sum, a) => sum + (a.latencyMs || 0), 0),
          aiMode: 'live-gemini',
        },
      };
    } catch (err) {
      const latencyMs = err.latencyMs || Date.now() - start;
      const errMsg = err.name === 'AbortError'
        ? `Request timed out after ${config.geminiTimeoutMs}ms`
        : err.message;

      st.failures += 1;
      st.consecutiveFailures += 1;
      st.lastError = errMsg.slice(0, 240);
      st.lastStatus = err.status === 429 ? 'rate-limited' : 'error';

      // Cool down rate-limited or repeatedly failing keys so subsequent calls jump immediately
      if (err.status === 429 || err.status === 401 || err.status === 403 || st.consecutiveFailures >= 2) {
        st.cooldownUntil = Date.now() + config.geminiKeyCooldownMs;
      }

      attempts.push({
        slot: keyObj.slot,
        label: keyObj.label,
        masked: st.masked,
        ok: false,
        status: err.status || 0,
        error: errMsg.slice(0, 180),
        latencyMs,
      });

      const nextKey = orderedKeys[i + 1];
      pushEvent({
        type: nextKey ? 'failover-step' : 'error',
        operation: operationName,
        model,
        slot: keyObj.slot,
        nextSlot: nextKey?.slot ?? null,
        message: nextKey
          ? `Key #${keyObj.slot} failed (${errMsg.slice(0, 90)}) -> failing over to Key #${nextKey.slot}`
          : `All ${orderedKeys.length} Gemini key(s) failed for ${operationName}: ${errMsg.slice(0, 120)}`,
      });
    } finally {
      clear();
    }
  }

  const allErr = new Error(`All ${orderedKeys.length} Gemini API key(s) failed for ${operationName}.`);
  allErr.code = 'ALL_KEYS_FAILED';
  allErr.attempts = attempts;
  throw allErr;
}

function extractTextFromCandidate(payload) {
  const parts = payload?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((p) => typeof p.text === 'string' && !p.thought)
    .map((p) => p.text)
    .join('')
    .trim();
}

export function extractJsonFromText(text) {
  if (!text) return null;
  const cleaned = text.trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    // Strip markdown code fences if present
    const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenceMatch) {
      try {
        return JSON.parse(fenceMatch[1].trim());
      } catch {
        // continue
      }
    }
    const startObj = cleaned.indexOf('{');
    const endObj = cleaned.lastIndexOf('}');
    if (startObj !== -1 && endObj > startObj) {
      try {
        return JSON.parse(cleaned.slice(startObj, endObj + 1));
      } catch {
        // continue
      }
    }
    const startArr = cleaned.indexOf('[');
    const endArr = cleaned.lastIndexOf(']');
    if (startArr !== -1 && endArr > startArr) {
      try {
        return JSON.parse(cleaned.slice(startArr, endArr + 1));
      } catch {
        // continue
      }
    }
  }
  return null;
}

export async function generateText({
  prompt,
  systemInstruction,
  temperature = config.temperature,
  maxOutputTokens = config.maxOutputTokens,
  jsonMode = false,
  operationName = 'generateText',
}) {
  const model = config.generationModel;
  const { payload, meta } = await executeWithFailover(operationName, model, (apiKey) => ({
    url: `${config.apiBaseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    body: {
      ...(systemInstruction
        ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
        : {}),
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens,
        ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    },
  }));

  const text = extractTextFromCandidate(payload);
  return { text, meta };
}

export async function generateJson({
  prompt,
  systemInstruction,
  temperature = 0.5,
  maxOutputTokens = config.maxOutputTokens,
  operationName = 'generateJson',
}) {
  const { text, meta } = await generateText({
    prompt,
    systemInstruction,
    temperature,
    maxOutputTokens,
    jsonMode: true,
    operationName,
  });

  const data = extractJsonFromText(text);
  if (data === null) {
    throw Object.assign(new Error('Gemini returned non-JSON text'), {
      code: 'INVALID_JSON',
      rawText: text.slice(0, 400),
      meta,
    });
  }
  return { data, meta };
}

export async function generateChatTurn({
  contents,
  systemInstruction,
  temperature = 0.45,
  maxOutputTokens = 2048,
  operationName = 'chat',
}) {
  const model = config.generationModel;
  const { payload, meta } = await executeWithFailover(operationName, model, (apiKey) => ({
    url: `${config.apiBaseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
    body: {
      ...(systemInstruction
        ? { systemInstruction: { parts: [{ text: systemInstruction }] } }
        : {}),
      contents,
      generationConfig: {
        temperature,
        maxOutputTokens,
      },
    },
  }));

  const text = extractTextFromCandidate(payload);
  return { text, meta };
}

export async function generateEmbedding(text, { outputDimensionality = 768, taskType = 'SEMANTIC_SIMILARITY' } = {}) {
  const model = config.embeddingModel;
  const input = String(text || '').trim().slice(0, 6000);
  if (!input) {
    return { values: null, meta: null };
  }

  const { payload, meta } = await executeWithFailover('embedContent', model, (apiKey) => ({
    url: `${config.apiBaseUrl}/models/${encodeURIComponent(model)}:embedContent?key=${encodeURIComponent(apiKey)}`,
    body: {
      model: `models/${model}`,
      content: { parts: [{ text: input }] },
      taskType,
      outputDimensionality,
    },
  }));

  const values = payload?.embedding?.values || null;
  return { values, meta };
}

export async function computeSemanticSimilarity(textA, textB) {
  try {
    const [embA, embB] = await Promise.all([
      generateEmbedding(textA),
      generateEmbedding(textB),
    ]);
    if (!embA.values || !embB.values) return { score: null, meta: embA.meta || embB.meta };
    const sim = cosineSimilarity(embA.values, embB.values);
    return {
      score: sim !== null ? Math.round(Math.max(0, Math.min(1, sim)) * 100) : null,
      rawCosine: sim !== null ? Number(sim.toFixed(4)) : null,
      meta: embA.meta,
    };
  } catch (err) {
    return { score: null, rawCosine: null, error: err.message };
  }
}

// In-memory recent question embeddings store for deduplication using gemini-embedding-001
const questionEmbeddingCache = new Map();

export async function isDuplicateQuestion(moduleId, questionSummary, threshold = 0.88) {
  try {
    const emb = await generateEmbedding(questionSummary, { taskType: 'SEMANTIC_SIMILARITY' });
    if (!emb.values) return { duplicate: false, vector: null };
    const existing = questionEmbeddingCache.get(moduleId) || [];
    let maxSim = 0;
    for (const prev of existing) {
      const sim = cosineSimilarity(emb.values, prev);
      if (sim > maxSim) maxSim = sim;
    }
    return { duplicate: maxSim >= threshold, maxSimilarity: Number(maxSim.toFixed(4)), vector: emb.values, meta: emb.meta };
  } catch {
    return { duplicate: false, vector: null };
  }
}

export function rememberQuestionEmbedding(moduleId, vector) {
  if (!vector) return;
  const list = questionEmbeddingCache.get(moduleId) || [];
  list.push(vector);
  if (list.length > 30) list.shift();
  questionEmbeddingCache.set(moduleId, list);
}

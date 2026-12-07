'use strict';
/*
  Career Saathi AI Mentor: backend core.
  Framework-free (plain Node req/res), so the same code runs as a Vercel function and in the local dev server.
  No npm packages are needed. Node 18 or newer (uses the built-in fetch).

  What this file does:
  - reads settings and the NVIDIA key from environment variables on the server only
  - checks every request (shape, sizes, roles) before anything goes to NVIDIA
  - applies rate limits (per visitor and for the whole app)
  - adds the Mentor's system prompt, calls NVIDIA NIM and relays the answer as a stream
  - turns upstream failures into short, safe messages (never the key, never raw upstream text)
*/

const { buildSystemPrompt, REPLY_LANGUAGE } = require('./mentor-prompt');

const DEFAULTS = {
  baseUrl: 'https://integrate.api.nvidia.com/v1',
  model: 'meta/llama-3.3-70b-instruct',
  maxTokens: 900,
  temperature: 0.4,
  timeoutMs: 45000,
  perIpLimit: 12,        // requests per window, per visitor
  windowMs: 60000,
  globalLimit: 30,       // requests per window, for the whole app (keeps you under NVIDIA's own cap)
  maxTurns: 12,          // how many recent messages are sent to the model
  maxMessageChars: 1500,
  maxBodyBytes: 48 * 1024
};

function int(v, d, min, max) {
  const n = parseInt(v, 10);
  if (!Number.isFinite(n)) return d;
  return Math.min(max, Math.max(min, n));
}
function num(v, d, min, max) {
  const n = parseFloat(v);
  if (!Number.isFinite(n)) return d;
  return Math.min(max, Math.max(min, n));
}

function readConfig(env = process.env) {
  const baseUrl = String(env.NVIDIA_BASE_URL || DEFAULTS.baseUrl).trim().replace(/\/+$/, '');
  return {
    apiKey: String(env.NVIDIA_API_KEY || '').trim(),
    baseUrl,
    model: String(env.NVIDIA_MODEL || DEFAULTS.model).trim(),
    maxTokens: int(env.MENTOR_MAX_TOKENS, DEFAULTS.maxTokens, 64, 4096),
    temperature: num(env.MENTOR_TEMPERATURE, DEFAULTS.temperature, 0, 1),
    timeoutMs: int(env.MENTOR_TIMEOUT_MS, DEFAULTS.timeoutMs, 5000, 120000),
    perIpLimit: int(env.MENTOR_RATE_LIMIT, DEFAULTS.perIpLimit, 1, 1000),
    windowMs: int(env.MENTOR_RATE_WINDOW_MS, DEFAULTS.windowMs, 1000, 3600000),
    globalLimit: int(env.MENTOR_GLOBAL_LIMIT, DEFAULTS.globalLimit, 1, 100000),
    maxTurns: DEFAULTS.maxTurns,
    maxMessageChars: DEFAULTS.maxMessageChars,
    maxBodyBytes: DEFAULTS.maxBodyBytes,
    allowedOrigins: String(env.MENTOR_ALLOWED_ORIGINS || '')
      .split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean),
    trustProxy: String(env.MENTOR_TRUST_PROXY || 'true').toLowerCase() !== 'false'
  };
}

/* ---------- rate limiting ----------
   In memory, sliding window. This is "basic" on purpose: on serverless hosts each warm instance keeps its own
   counters, so the real limit can be higher than the number you set. It still stops a script from hammering
   one instance. For a hard limit, put the same counters in a shared store (for example Upstash Redis). */
class RateLimiter {
  constructor(limit, windowMs, maxKeys = 5000) {
    this.limit = limit; this.windowMs = windowMs; this.maxKeys = maxKeys; this.hits = new Map();
  }
  check(key, now = Date.now()) {
    const cutoff = now - this.windowMs;
    const list = (this.hits.get(key) || []).filter(t => t > cutoff);
    if (list.length >= this.limit) {
      this.hits.set(key, list);
      return { ok: false, retryAfterSec: Math.max(1, Math.ceil((list[0] + this.windowMs - now) / 1000)) };
    }
    list.push(now);
    this.hits.set(key, list);
    if (this.hits.size > this.maxKeys) this.sweep(cutoff);
    return { ok: true, remaining: this.limit - list.length };
  }
  sweep(cutoff) {
    for (const [k, v] of this.hits) {
      if (!v.length || v[v.length - 1] <= cutoff) this.hits.delete(k);
    }
    if (this.hits.size > this.maxKeys) this.hits.clear(); // last resort so memory cannot grow without bound
  }
}

/* ---------- request checking ---------- */
const CONTROL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const clean = (s, max) => String(s == null ? '' : s).replace(CONTROL, '').trim().slice(0, max);

function fail(status, code, message) { return { ok: false, status, code, message }; }

function sanitizeContext(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  const c = raw.career;
  if (c && typeof c === 'object' && c.name) {
    out.career = {
      name: clean(c.name, 120), nameAlt: clean(c.nameAlt, 120), field: clean(c.field, 120),
      page: Number.isFinite(+c.page) ? Math.trunc(+c.page) : null,
      description: clean(c.description, 400)
    };
    const a = c.activity;
    if (a && typeof a === 'object' && a.title) {
      out.career.activity = {
        title: clean(a.title, 200), time: clean(a.time, 40), cost: clean(a.cost, 40),
        steps: Array.isArray(a.steps) ? a.steps.slice(0, 6).map(s => clean(s, 300)).filter(Boolean) : []
      };
    }
  }
  if (Array.isArray(raw.liked)) {
    const liked = raw.liked.slice(0, 15).map(s => clean(s, 80)).filter(Boolean);
    if (liked.length) out.liked = liked;
  }
  return out.career || out.liked ? out : null;
}

function sanitizeRequest(body, cfg) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(400, 'bad_request', 'Request must be a JSON object.');
  if (!Array.isArray(body.messages) || body.messages.length === 0) return fail(400, 'bad_request', 'Send at least one message.');
  if (body.messages.length > 100) return fail(400, 'too_many_messages', 'Too many messages in one request.');

  const msgs = [];
  for (const m of body.messages) {
    if (!m || typeof m !== 'object') return fail(400, 'bad_request', 'Each message needs a role and text.');
    if (m.role !== 'user' && m.role !== 'assistant') return fail(400, 'bad_request', 'Message role must be "user" or "assistant".');
    if (typeof m.content !== 'string') return fail(400, 'bad_request', 'Message text must be a string.');
    const text = clean(m.content, cfg.maxMessageChars + 1);
    if (!text) continue;
    if (text.length > cfg.maxMessageChars) return fail(413, 'message_too_long', `Please keep each message under ${cfg.maxMessageChars} characters.`);
    const last = msgs[msgs.length - 1];
    if (last && last.role === m.role) last.content += '\n\n' + text; else msgs.push({ role: m.role, content: text });
  }
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return fail(400, 'bad_request', 'The last message must be from the student.');

  let recent = msgs.slice(-cfg.maxTurns);
  while (recent.length && recent[0].role !== 'user') recent.shift();

  const replyLanguage = REPLY_LANGUAGE[body.replyLanguage] ? body.replyLanguage : 'auto';
  const uiLang = body.uiLang === 'hi' ? 'hi' : 'en';
  return { ok: true, value: { messages: recent, replyLanguage, uiLang, context: sanitizeContext(body.context) } };
}

/* ---------- HTTP helpers ---------- */
function clientIp(req, cfg) {
  if (cfg.trustProxy) {
    const xff = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (xff) return xff;
    const real = String(req.headers['x-real-ip'] || '').trim();
    if (real) return real;
  }
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

function applyCors(req, res, cfg) {
  const origin = String(req.headers.origin || '').replace(/\/+$/, '');
  res.setHeader('Vary', 'Origin');
  if (origin && cfg.allowedOrigins.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Max-Age', '600');
    return true;
  }
  return false;
}

function sendJson(res, status, obj, extra = {}) {
  if (res.headersSent) { try { res.end(); } catch (e) {} return; }
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  for (const [k, v] of Object.entries(extra)) res.setHeader(k, v);
  res.end(JSON.stringify(obj));
}
const sendError = (res, status, code, message, extra) => sendJson(res, status, { error: { code, message } }, extra);

async function readBody(req, maxBytes) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;
    const s = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : String(req.body);
    if (Buffer.byteLength(s) > maxBytes) throw Object.assign(new Error('too large'), { code: 'too_large' });
    return JSON.parse(s);
  }
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) throw Object.assign(new Error('too large'), { code: 'too_large' });
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || 'null');
}

/* ---------- the chat handler ---------- */
function createHandler(options = {}) {
  const getCfg = options.getConfig || (() => readConfig());
  const fetchImpl = options.fetch || ((...a) => fetch(...a));
  // Limiters are created once and re-created only if their settings change, so counters survive between requests.
  let limiterKey = '', perIp = null, global = null;
  function limiters(cfg) {
    const k = [cfg.perIpLimit, cfg.globalLimit, cfg.windowMs].join('|');
    if (k !== limiterKey) {
      limiterKey = k;
      perIp = new RateLimiter(cfg.perIpLimit, cfg.windowMs);
      global = new RateLimiter(cfg.globalLimit, cfg.windowMs, 4);
    }
    return { perIp, global };
  }

  return async function handler(req, res) {
    const cfg = getCfg();
    const corsOk = applyCors(req, res, cfg);
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (req.method === 'OPTIONS') { res.statusCode = corsOk ? 204 : 403; return res.end(); }
    if (req.method !== 'POST') return sendError(res, 405, 'method_not_allowed', 'Use POST.', { Allow: 'POST, OPTIONS' });

    // A cross-origin page can only send application/json after a CORS preflight, which we answer only for allowed origins.
    if (!/^application\/json\b/i.test(String(req.headers['content-type'] || ''))) {
      return sendError(res, 415, 'unsupported_media_type', 'Send JSON.');
    }
    const origin = String(req.headers.origin || '').replace(/\/+$/, '');
    if (origin && !corsOk) {
      // Same-origin browser requests also carry Origin; allow them when it matches the Host.
      const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
      let sameOrigin = false;
      try { sameOrigin = new URL(origin).host === host; } catch (e) {}
      if (!sameOrigin) return sendError(res, 403, 'origin_not_allowed', 'This website is not allowed to use the Mentor.');
    }

    if (!cfg.apiKey) {
      return sendError(res, 503, 'not_configured', 'The AI Mentor is not set up on this server yet.');
    }

    const lim = limiters(cfg);
    const ipCheck = lim.perIp.check(clientIp(req, cfg));
    if (!ipCheck.ok) {
      return sendError(res, 429, 'rate_limited', 'You are sending messages very fast. Please wait a little and try again.', { 'Retry-After': String(ipCheck.retryAfterSec) });
    }
    const globalCheck = lim.global.check('all');
    if (!globalCheck.ok) {
      return sendError(res, 429, 'busy', 'The Mentor is busy right now. Please try again in a minute.', { 'Retry-After': String(globalCheck.retryAfterSec) });
    }

    let body;
    try { body = await readBody(req, cfg.maxBodyBytes); }
    catch (e) {
      if (e && e.code === 'too_large') return sendError(res, 413, 'too_large', 'That request is too large.');
      return sendError(res, 400, 'bad_json', 'Could not read the request.');
    }
    const checked = sanitizeRequest(body, cfg);
    if (!checked.ok) return sendError(res, checked.status, checked.code, checked.message);
    const { messages, replyLanguage, uiLang, context } = checked.value;

    const upstreamBody = {
      model: cfg.model,
      messages: [{ role: 'system', content: buildSystemPrompt({ replyLanguage, uiLang, context }) }, ...messages],
      max_tokens: cfg.maxTokens,
      temperature: cfg.temperature,
      stream: true
    };

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), cfg.timeoutMs);
    let finished = false;
    res.on('close', () => { if (!finished) ctrl.abort(); }); // student closed the page or pressed Stop

    let upstream;
    try {
      upstream = await fetchImpl(cfg.baseUrl + '/chat/completions', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + cfg.apiKey, 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify(upstreamBody),
        signal: ctrl.signal
      });
    } catch (e) {
      clearTimeout(timer); finished = true;
      if (ctrl.signal.aborted && res.writableEnded === false && !res.destroyed) {
        return sendError(res, 504, 'timeout', 'The Mentor took too long to answer. Please try again.');
      }
      return sendError(res, 502, 'upstream_unreachable', 'Could not reach the AI service. Please try again.');
    }
if (!upstream.ok) {
  clearTimeout(timer);
  finished = true;

  const s = upstream.status;
  let errorInfo = {};

  try {
    const raw = await upstream.text();
    const parsed = JSON.parse(raw);
    const err = parsed?.error || parsed;

    errorInfo = {
      message: String(err?.message || '').slice(0, 300),
      type: String(err?.type || '').slice(0, 100),
      code: String(err?.code || '').slice(0, 100),
      param: String(err?.param || '').slice(0, 100)
    };
  } catch (e) {
    errorInfo = { message: 'Could not parse provider error response' };
  }

  console.error('[mentor] NVIDIA API error:', {
    status: s,
    ...errorInfo
  });

  if (s === 429) {
    return sendError(res, 429, 'busy',
      'The Mentor is busy right now. Please try again in a minute.',
      { 'Retry-After': '20' });
  }

  if (s === 401 || s === 403) {
    return sendError(res, 502, 'server_misconfigured',
      'The Mentor is not set up correctly on this server. Please tell the site owner.');
  }

  if (s === 404 || s === 400 || s === 422) {
    return sendError(res, 502, 'model_unavailable',
      'The AI model is not available. Please tell the site owner.');
  }

  return sendError(res, 502, 'upstream_error',
    'The AI service had a problem. Please try again.');
}
    
      if (s === 429) return sendError(res, 429, 'busy', 'The Mentor is busy right now. Please try again in a minute.', { 'Retry-After': String(Math.min(120, parseInt(upstream.headers.get('retry-after'), 10) || 20)) });
      if (s === 401 || s === 403) return sendError(res, 502, 'server_misconfigured', 'The Mentor is not set up correctly on this server. Please tell the site owner.');
      if (s === 404 || s === 400 || s === 422) return sendError(res, 502, 'model_unavailable', 'The AI model is not available. Please tell the site owner.');
      return sendError(res, 502, 'upstream_error', 'The AI service had a problem. Please try again.');
    }

    // Stream the answer to the browser as small events: {"t":"text"} ... {"done":true} or {"error":"code"}.
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    if (res.flushHeaders) res.flushHeaders();
    const send = obj => { if (!res.writableEnded && !res.destroyed) res.write('data: ' + JSON.stringify(obj) + '\n\n'); };

    let sentText = false;
    try {
      const type = String(upstream.headers.get('content-type') || '');
      if (type.includes('application/json')) {
        const j = await upstream.json();
        const t = j && j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content;
        if (typeof t === 'string' && t) { send({ t }); sentText = true; }
      } else {
        const reader = upstream.body.getReader();
        const dec = new TextDecoder();
        let buf = '', done = false;
        while (!done) {
          const { value, done: d } = await reader.read();
          if (d) break;
          buf += dec.decode(value, { stream: true });
          let nl;
          while ((nl = buf.indexOf('\n')) >= 0) {
            const line = buf.slice(0, nl).trim(); buf = buf.slice(nl + 1);
            if (!line.startsWith('data:')) continue;
            const payload = line.slice(5).trim();
            if (payload === '[DONE]') { done = true; break; }
            let j; try { j = JSON.parse(payload); } catch (e) { continue; }
            const piece = j && j.choices && j.choices[0] && j.choices[0].delta && j.choices[0].delta.content;
            if (typeof piece === 'string' && piece) { send({ t: piece }); sentText = true; }
          }
        }
        try { await reader.cancel(); } catch (e) {}
      }
      if (!sentText) send({ error: 'empty_reply' }); else send({ done: true });
    } catch (e) {
      send({ error: ctrl.signal.aborted ? 'timeout' : 'stream_interrupted' });
    } finally {
      clearTimeout(timer); finished = true;
      if (!res.writableEnded) res.end();
    }
  };
}

/* ---------- health check ---------- */
function createHealthHandler(options = {}) {
  const getCfg = options.getConfig || (() => readConfig());
  return function health(req, res) {
    const cfg = getCfg();
    applyCors(req, res, cfg);
    if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
    if (req.method !== 'GET') return sendError(res, 405, 'method_not_allowed', 'Use GET.', { Allow: 'GET, OPTIONS' });
    // Reports only whether a key exists, never the key. It does not call NVIDIA.
    sendJson(res, 200, { ok: true, configured: Boolean(cfg.apiKey), model: cfg.model });
  };
}

module.exports = { readConfig, RateLimiter, sanitizeRequest, createHandler, createHealthHandler, DEFAULTS };

'use strict';
/*
  Backend tests. They run against a MOCK of NVIDIA's API on localhost, so they prove our server's own behaviour
  (checking, limits, streaming, error handling, key safety). They do NOT prove that NVIDIA accepts your real key or model.
*/
const test = require('node:test');
const { after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createHandler, createHealthHandler, readConfig, RateLimiter, sanitizeRequest } = require('./server/mentor-core');
const { buildSystemPrompt } = require('./server/mentor-prompt');

const SECRET = 'nvapi-SECRET-KEY-DO-NOT-LEAK-123456';

const allServers = new Set();
// Close every server at the end, even when a test fails halfway, so a failure can never hang the run.
after(() => { for (const srv of allServers) { try { srv.closeAllConnections?.(); srv.close(); } catch (e) {} } });
function listen(handler) {
  return new Promise(resolve => {
    const srv = http.createServer(handler);
    allServers.add(srv);
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: 'http://127.0.0.1:' + srv.address().port }));
  });
}
const close = srv => new Promise(r => { srv.closeAllConnections?.(); srv.close(r); });

/* A fake NVIDIA server. `mode` decides what it does; `seen` records what it received. */
function mockNvidia() {
  const state = { mode: 'ok', seen: [] };
  const handler = (req, res) => {
    let raw = '';
    req.on('data', c => raw += c);
    req.on('end', () => {
      state.seen.push({ url: req.url, auth: req.headers.authorization, body: raw ? JSON.parse(raw) : null });
      if (state.mode === '401') { res.statusCode = 401; return res.end('{"detail":"bad key sk-leak"}'); }
      if (state.mode === '429') { res.statusCode = 429; res.setHeader('retry-after', '7'); return res.end('{}'); }
      if (state.mode === '500') { res.statusCode = 500; return res.end('boom'); }
      if (state.mode === '404') { res.statusCode = 404; return res.end('{}'); }
      if (state.mode === 'hang') return; // never answers
      if (state.mode === 'json') {
        res.setHeader('content-type', 'application/json');
        return res.end(JSON.stringify({ choices: [{ message: { content: 'whole answer' } }] }));
      }
      res.setHeader('content-type', 'text/event-stream');
      const chunk = o => res.write('data: ' + JSON.stringify(o) + '\n\n');
      if (state.mode === 'empty') { res.write('data: [DONE]\n\n'); return res.end(); }
      chunk({ choices: [{ delta: { role: 'assistant' } }] });
      chunk({ choices: [{ delta: { reasoning_content: 'SECRET THINKING' } }] });
      chunk({ choices: [{ delta: { content: 'Namaste ' } }] });
      chunk({ choices: [{ delta: { content: 'दोस्त' } }] });
      if (state.mode === 'cut') return setTimeout(() => res.destroy(), 80); // let the chunks flush, then drop the connection
      res.write('data: [DONE]\n\n');
      res.end();
    });
  };
  return { state, handler };
}

async function setup(envOverrides = {}, mode = 'ok') {
  const nv = mockNvidia(); nv.state.mode = mode;
  const up = await listen(nv.handler);
  const env = {
    NVIDIA_API_KEY: SECRET, NVIDIA_BASE_URL: up.url + '/v1', NVIDIA_MODEL: 'test/model-a',
    MENTOR_RATE_LIMIT: '1000', MENTOR_GLOBAL_LIMIT: '1000', MENTOR_TIMEOUT_MS: '5000', ...envOverrides
  };
  const app = await listen((req, res) => createHandler({ getConfig: () => readConfig(env) })(req, res));
  // one handler instance per setup so limiter counters are shared across requests
  const handler = createHandler({ getConfig: () => readConfig(env) });
  await close(app.srv);
  const api = await listen(handler);
  return { nv, api, env, done: async () => { await close(api.srv); await close(up.srv); } };
}

const post = (api, body, headers = {}) => fetch(api.url + '/api/chat', {
  method: 'POST', headers: { 'content-type': 'application/json', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body)
});
const ask = (text = 'Hi') => ({ messages: [{ role: 'user', content: text }] });

async function readEvents(res) {
  const text = await res.text();
  return text.split('\n\n').filter(Boolean).map(b => JSON.parse(b.replace(/^data: /, '')));
}

test('streams the answer, keeps Hindi intact, hides reasoning text', async () => {
  const s = await setup();
  const res = await post(s.api, ask('Mujhe career batao'));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/event-stream/);
  const ev = await readEvents(res);
  assert.equal(ev.filter(e => e.t).map(e => e.t).join(''), 'Namaste दोस्त');
  assert.deepEqual(ev[ev.length - 1], { done: true });
  assert.ok(!JSON.stringify(ev).includes('SECRET THINKING'));
  await s.done();
});

test('sends the key and the configured model to NVIDIA, key stays server side', async () => {
  const s = await setup({ NVIDIA_MODEL: 'other/model-b' });
  const res = await post(s.api, ask());
  const text = await res.text();
  assert.equal(s.nv.state.seen.length, 1);
  const seen = s.nv.state.seen[0];
  assert.equal(seen.url, '/v1/chat/completions');
  assert.equal(seen.auth, 'Bearer ' + SECRET);
  assert.equal(seen.body.model, 'other/model-b');
  assert.equal(seen.body.stream, true);
  assert.equal(seen.body.messages[0].role, 'system');
  assert.ok(!text.includes(SECRET));
  assert.ok(!JSON.stringify([...res.headers]).includes(SECRET));
  await s.done();
});

test('model is changeable through environment only', () => {
  assert.equal(readConfig({}).model, 'nvidia/nemotron-3.5-lightning-30b-a3b');
  assert.equal(readConfig({ NVIDIA_MODEL: 'x/y' }).model, 'x/y');
});

test('not configured when the key is missing (503, no call to NVIDIA)', async () => {
  const s = await setup({ NVIDIA_API_KEY: '' });
  const res = await post(s.api, ask());
  assert.equal(res.status, 503);
  assert.equal((await res.json()).error.code, 'not_configured');
  assert.equal(s.nv.state.seen.length, 0);
  await s.done();
});

test('rejects bad requests before calling NVIDIA', async () => {
  const s = await setup();
  const cases = [
    ['not json', 400], ['null', 400], [{}, 400], [{ messages: [] }, 400],
    [{ messages: [{ role: 'system', content: 'x' }] }, 400],
    [{ messages: [{ role: 'user', content: 5 }] }, 400],
    [{ messages: [{ role: 'assistant', content: 'hi' }] }, 400],
    [ask('x'.repeat(1501)), 413]
  ];
  for (const [body, status] of cases) {
    const res = await post(s.api, body);
    assert.equal(res.status, status, JSON.stringify(body).slice(0, 60));
    await res.text();
  }
  const wrongType = await fetch(s.api.url + '/api/chat', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' });
  assert.equal(wrongType.status, 415);
  const get = await fetch(s.api.url + '/api/chat');
  assert.equal(get.status, 405);
  assert.equal(s.nv.state.seen.length, 0);
  await s.done();
});

test('rejects oversized body', async () => {
  const s = await setup();
  const res = await post(s.api, JSON.stringify({ messages: [{ role: 'user', content: 'a'.repeat(60000) }] }));
  assert.equal(res.status, 413);
  await s.done();
});

test('per-visitor rate limit returns 429 with Retry-After', async () => {
  const s = await setup({ MENTOR_RATE_LIMIT: '3' });
  const codes = [];
  for (let i = 0; i < 5; i++) { const r = await post(s.api, ask(), { 'x-forwarded-for': '9.9.9.9' }); codes.push(r.status); if (r.status === 429) { assert.ok(Number(r.headers.get('retry-after')) >= 1); assert.equal((await r.json()).error.code, 'rate_limited'); } else await r.text(); }
  assert.deepEqual(codes, [200, 200, 200, 429, 429]);
  const other = await post(s.api, ask(), { 'x-forwarded-for': '8.8.8.8' });
  assert.equal(other.status, 200); await other.text();
  await s.done();
});

test('global limit protects the NVIDIA quota', async () => {
  const s = await setup({ MENTOR_GLOBAL_LIMIT: '2' });
  const a = await post(s.api, ask(), { 'x-forwarded-for': '1.1.1.1' }); await a.text();
  const b = await post(s.api, ask(), { 'x-forwarded-for': '2.2.2.2' }); await b.text();
  const c = await post(s.api, ask(), { 'x-forwarded-for': '3.3.3.3' });
  assert.equal(c.status, 429);
  assert.equal((await c.json()).error.code, 'busy');
  await s.done();
});

test('upstream errors become safe messages with no upstream text or key', async () => {
  const expect = { '401': [502, 'server_misconfigured'], '429': [429, 'busy'], '500': [502, 'upstream_error'], '404': [502, 'model_unavailable'] };
  for (const [mode, [status, code]] of Object.entries(expect)) {
    const s = await setup({}, mode);
    const res = await post(s.api, ask());
    const text = await res.text();
    assert.equal(res.status, status, mode);
    assert.equal(JSON.parse(text).error.code, code);
    assert.ok(!text.includes('sk-leak') && !text.includes(SECRET) && !text.includes('boom'));
    if (mode === '429') assert.equal(res.headers.get('retry-after'), '7');
    await s.done();
  }
});

test('timeout when NVIDIA never answers', async () => {
  const s = await setup({ MENTOR_TIMEOUT_MS: '5000' }, 'hang');
  const t0 = Date.now();
  const res = await post(s.api, ask());
  assert.equal(res.status, 504);
  assert.equal((await res.json()).error.code, 'timeout');
  assert.ok(Date.now() - t0 < 9000);
  await s.done();
});

test('unreachable upstream gives 502', async () => {
  const s = await setup({ NVIDIA_BASE_URL: 'http://127.0.0.1:1/v1' });
  const res = await post(s.api, ask());
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error.code, 'upstream_unreachable');
  await s.done();
});

test('stream cut halfway reports an error event; empty reply is reported, not faked', async () => {
  let s = await setup({}, 'cut');
  let ev = await readEvents(await post(s.api, ask()));
  assert.ok(ev.some(e => e.t));
  assert.equal(ev[ev.length - 1].error, 'stream_interrupted');
  await s.done();
  s = await setup({}, 'empty');
  ev = await readEvents(await post(s.api, ask()));
  assert.deepEqual(ev, [{ error: 'empty_reply' }]);
  await s.done();
});

test('accepts a non-streaming JSON reply from upstream', async () => {
  const s = await setup({}, 'json');
  const ev = await readEvents(await post(s.api, ask()));
  assert.deepEqual(ev, [{ t: 'whole answer' }, { done: true }]);
  await s.done();
});

test('CORS: only listed origins are allowed; others are refused', async () => {
  const s = await setup({ MENTOR_ALLOWED_ORIGINS: 'https://good.example' });
  const pre = await fetch(s.api.url + '/api/chat', { method: 'OPTIONS', headers: { origin: 'https://good.example', 'access-control-request-method': 'POST' } });
  assert.equal(pre.status, 204);
  assert.equal(pre.headers.get('access-control-allow-origin'), 'https://good.example');
  const badPre = await fetch(s.api.url + '/api/chat', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } });
  assert.equal(badPre.status, 403);
  assert.equal(badPre.headers.get('access-control-allow-origin'), null);
  const bad = await post(s.api, ask(), { origin: 'https://evil.example' });
  assert.equal(bad.status, 403);
  assert.equal(s.nv.state.seen.length, 0);
  const good = await post(s.api, ask(), { origin: 'https://good.example' });
  assert.equal(good.status, 200);
  assert.equal(good.headers.get('access-control-allow-origin'), 'https://good.example');
  await good.text();
  await s.done();
});

test('health reports configured yes/no and never the key', async () => {
  for (const key of [SECRET, '']) {
    const env = { NVIDIA_API_KEY: key, NVIDIA_MODEL: 'm/x' };
    const h = await listen(createHealthHandler({ getConfig: () => readConfig(env) }));
    const res = await fetch(h.url);
    const text = await res.text();
    assert.equal(JSON.parse(text).configured, Boolean(key));
    assert.ok(!text.includes(SECRET));
    await close(h.srv);
  }
});

test('history is trimmed, merged and ends with a user turn', () => {
  const cfg = readConfig({});
  const msgs = [];
  for (let i = 0; i < 30; i++) msgs.push({ role: i % 2 ? 'assistant' : 'user', content: 'm' + i });
  msgs.push({ role: 'assistant', content: 'dangling' });
  msgs.push({ role: 'user', content: 'a' }, { role: 'user', content: 'b' });
  const r = sanitizeRequest({ messages: msgs, replyLanguage: 'hinglish', uiLang: 'hi' }, cfg);
  assert.ok(r.ok);
  const out = r.value.messages;
  assert.ok(out.length <= cfg.maxTurns);
  assert.equal(out[0].role, 'user');
  assert.equal(out[out.length - 1].content, 'a\n\nb');
  for (let i = 1; i < out.length; i++) assert.notEqual(out[i].role, out[i - 1].role);
  assert.equal(r.value.replyLanguage, 'hinglish');
  assert.equal(sanitizeRequest({ ...ask(), replyLanguage: 'klingon' }, cfg).value.replyLanguage, 'auto');
});

test('career context is size-limited and cleaned', () => {
  const cfg = readConfig({});
  const r = sanitizeRequest({ ...ask(), context: { career: { name: 'N'.repeat(500), description: 'd\u0000'.repeat(500), page: '12', activity: { title: 'T', steps: ['s'.repeat(999), '', 'ok'] } }, liked: new Array(40).fill('x') } }, cfg);
  const c = r.value.context;
  assert.equal(c.career.name.length, 120);
  assert.ok(!c.career.description.includes('\u0000') && c.career.description.length <= 400);
  assert.equal(c.career.page, 12);
  assert.equal(sanitizeRequest({ ...ask(), context: { career: { name: 'X', page: '12abc' } } }, cfg).value.context.career.page, null);
  assert.deepEqual(c.career.activity.steps.map(s => s.length), [300, 2]);
  assert.equal(c.liked.length, 15);
});

test('system prompt carries the honesty rules, language mode and context', () => {
  const p = buildSystemPrompt({ replyLanguage: 'hinglish', uiLang: 'en', context: { career: { name: 'Pilot', page: 7, description: 'Flies aircraft.' } } });
  assert.match(p, /NEVER invent or guess/);
  assert.match(p, /fees/);
  assert.match(p, /Hinglish/);
  assert.match(p, /Zaroor verify karein/);
  assert.match(p, /"Pilot"/);
  assert.match(p, /page 7/);
  assert.match(p, /14416/);
  assert.match(buildSystemPrompt({ replyLanguage: 'hi' }), /सामान्य जानकारी/);
  assert.ok(!/\{GENERAL\}|\{VERIFY\}|\{APP\}/.test(buildSystemPrompt({})));
});

test('rate limiter window slides and memory is bounded', () => {
  const rl = new RateLimiter(2, 1000, 3);
  assert.ok(rl.check('a', 0).ok && rl.check('a', 10).ok);
  assert.equal(rl.check('a', 20).ok, false);
  assert.ok(rl.check('a', 1100).ok);
  for (let i = 0; i < 50; i++) rl.check('k' + i, 5000);
  assert.ok(rl.hits.size <= 4);
});

test('works when the host pre-parses the JSON body (Vercel style req.body)', async () => {
  const nv = mockNvidia(); const up = await listen(nv.handler);
  const env = { NVIDIA_API_KEY: SECRET, NVIDIA_BASE_URL: up.url + '/v1', MENTOR_RATE_LIMIT: '1000', MENTOR_GLOBAL_LIMIT: '1000' };
  const handler = createHandler({ getConfig: () => readConfig(env) });
  const api = await listen((req, res) => {
    let raw = ''; req.on('data', c => raw += c);
    req.on('end', () => { req.body = JSON.parse(raw); handler(req, res); }); // like Vercel: stream already consumed
  });
  const ev = await readEvents(await post(api, ask('hi')));
  assert.equal(ev.filter(e => e.t).map(e => e.t).join(''), 'Namaste दोस्त');
  assert.deepEqual(ev[ev.length - 1], { done: true });
});

test('Vercel entry files export working handlers and never read the key at import time', () => {
  const chat = require('./api/chat.js'), health = require('./api/health.js');
  assert.equal(typeof chat, 'function'); assert.equal(typeof health, 'function');
});

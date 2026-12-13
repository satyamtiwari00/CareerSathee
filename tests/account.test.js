'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { randomBytes } = require('node:crypto');
const { createAccountHandler, readConfig } = require('../server/account-core');
const origin = 'https://careersathee.vercel.app';
const env = { CAREER_GOOGLE_CLIENT_ID: '1234567890-example.apps.googleusercontent.com', CAREER_SESSION_SECRET: randomBytes(32).toString('hex'), CAREER_AUTH_ORIGIN: origin };
const headers = { origin, 'content-type': 'application/json' };
const token = 'hdr.jwt.sgn';
async function call(handler, method = 'GET', body, custom = {}) {
  const h = {};
  return new Promise(resolve => handler({ method, headers: custom, body }, {
    setHeader: (k, v) => { h[k.toLowerCase()] = v; },
    end: function (data) { resolve({ status: this.statusCode, body: JSON.parse(data), headers: h }); }
  }));
}
const raw = r => r.headers['set-cookie'][0].split(';')[0];
test('disabled by default, malformed secrets and exact HTTPS origins fail closed', async () => {
  const handler = createAccountHandler({ env: {} });
  assert.deepEqual((await call(handler)).body, { signedIn: false, enabled: false });
  assert.equal((await call(handler, 'POST', { action: 'start', adult: true }, headers)).status, 503);
  assert.equal(readConfig({ ...env, CAREER_SESSION_SECRET: 'missing' }), null);
  assert.equal(readConfig({ ...env, CAREER_AUTH_ORIGIN: origin + '/' }), null);
  assert.equal(readConfig({ ...env, CAREER_AUTH_ORIGIN: 'http://localhost:3000' }), null);
});
test('strict origin, JSON, and explicit adult self-attestation precede any Google exchange', async () => {
  const handler = createAccountHandler({ env, verify: () => { assert.fail('must not exchange token'); } });
  assert.equal((await call(handler, 'POST', { action: 'start', adult: true }, { ...headers, origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await call(handler, 'POST', { action: 'start', adult: true }, { origin })).status, 415);
  assert.equal((await call(handler, 'POST', { action: 'start' }, headers)).status, 400);
  assert.equal((await call(handler, 'POST', { action: 'finish', credential: token }, headers)).status, 400);
});
test('valid nonce produces opaque first-party session, no exposed account claims; logout clears it', async () => {
  let t = 1000; let id;
  const handler = createAccountHandler({ env, now: () => t, verify: (credential, audience) => {
    assert.equal(credential, token); assert.equal(audience, env.CAREER_GOOGLE_CLIENT_ID); return id;
  } });
  const start = await call(handler, 'POST', { action: 'start', adult: true }, headers);
  assert.equal(start.status, 200);
  assert.match(start.headers['cache-control'], /private, no-store/);
  assert.match(start.headers['set-cookie'][0], /__Host-cs-google-tx=.*Max-Age=300; Path=\/; Secure; HttpOnly; SameSite=Strict/);
  id = { sub: '12345', nonce: start.body.nonce, aud: env.CAREER_GOOGLE_CLIENT_ID, exp: t + 200, iat: t, iss: 'https://accounts.google.com', email: 'not-stored@example.test' };
  t += 20;
  const result = await call(handler, 'POST', { action: 'finish', credential: token }, { ...headers, cookie: raw(start) });
  assert.deepEqual(result.body, { signedIn: true });
  const [clear, session] = result.headers['set-cookie'];
  assert.match(clear, /^__Host-cs-google-tx=; Max-Age=0/);
  assert.match(session, /^__Host-cs-account=.*Max-Age=28800; Path=\/; Secure; HttpOnly; SameSite=Strict/);
  const signed = session.split(';')[0];
  const encoded = signed.slice(signed.indexOf('=') + 1).split('.')[0];
  const claims = JSON.parse(Buffer.from(encoded, 'base64url'));
  assert.deepEqual(Object.keys(claims).sort(), ['exp', 'uid']);
  assert.notEqual(claims.uid, id.sub);
  assert.equal((await call(handler, 'GET', null, { cookie: signed })).body.signedIn, true);
  assert.equal((await call(handler, 'GET', null, { cookie: signed + 'a' })).body.signedIn, false);
  assert.equal((await call(handler, 'GET', null, { cookie: signed + '; ' + signed })).body.signedIn, false);
  const logout = await call(handler, 'POST', { action: 'logout' }, headers);
  assert.equal(logout.status, 200);
  assert.match(logout.headers['set-cookie'][1], /^__Host-cs-account=; Max-Age=0/);
  t += 28800;
  assert.equal((await call(handler, 'GET', null, { cookie: signed })).body.signedIn, false);
});
test('nonce mismatch, stale ID token, expired transaction and failed Google verification are refused', async () => {
  let t = 8000; let result;
  const handler = createAccountHandler({ env, now: () => t, verify: () => { if (!result) throw new Error('signature invalid'); return result; } });
  const begin = async () => call(handler, 'POST', { action: 'start', adult: true }, headers);
  const finish = async tx => call(handler, 'POST', { action: 'finish', credential: token }, { ...headers, cookie: raw(tx) });
  const tx = await begin();
  const payload = { sub: '125', nonce: tx.body.nonce, aud: env.CAREER_GOOGLE_CLIENT_ID, exp: t + 150, iat: t, iss: 'accounts.google.com' };
  for (const invalid of [{ nonce: 'wrong' }, { exp: t - 1 }, { iat: t - 500 }, { aud: 'different' }, { iss: 'evil.example' }]) {
    result = { ...payload, ...invalid };
    const attempt = await finish(tx);
    assert.equal(attempt.status, 401);
    assert.equal(attempt.headers['set-cookie'].length, 1);
  }
  result = null;
  assert.equal((await finish(tx)).status, 401);
  result = payload;
  t += 301;
  assert.equal((await finish(tx)).status, 400);
});
test('HTTP integration: same handler works on real Node request/response', async () => {
  const handler = createAccountHandler({ env });
  const server = http.createServer(async (req, res) => {
    const raw = [];
    for await (const chunk of req) raw.push(chunk);
    req.body = Buffer.concat(raw);
    await handler(req, res);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/api/account';
    const status = await fetch(url);
    assert.deepEqual(await status.json(), { enabled: true, signedIn: false });
    const tx = await fetch(url, { method: 'POST', headers, body: JSON.stringify({ action: 'start', adult: true }) });
    assert.equal(tx.status, 200);
    assert.match(tx.headers.get('set-cookie'), /__Host-cs-google-tx=/);
    assert.match((await tx.json()).nonce, /^[a-zA-Z0-9_-]{43}$/);
  } finally {
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
  }
});

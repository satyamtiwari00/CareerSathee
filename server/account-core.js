'use strict';
const { createHmac, randomBytes, timingSafeEqual } = require('node:crypto');
const TX = '__Host-cs-google-tx';
const SESSION = '__Host-cs-account';
const TTL = 300;
const SESSION_TTL = 8 * 3600;

function readConfig(env) {
  const clientId = env.CAREER_GOOGLE_CLIENT_ID || '';
  const secret = env.CAREER_SESSION_SECRET || '';
  const origin = env.CAREER_AUTH_ORIGIN || '';
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.origin !== origin) return null;
  } catch { return null; }
  if (!/^[a-z0-9][a-z0-9_-]{8,200}\.apps\.googleusercontent\.com$/i.test(clientId) ||
      !/^[a-f0-9]{64}$/i.test(secret)) return null;
  return { clientId, key: Buffer.from(secret, 'hex'), origin };
}
function equals(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const x = Buffer.from(a); const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
function mac(key, purpose, payload) {
  return createHmac('sha256', key).update(purpose + ':' + payload).digest('base64url');
}
function seal(key, purpose, value) {
  const body = Buffer.from(JSON.stringify(value)).toString('base64url');
  return body + '.' + mac(key, purpose, body);
}
function unseal(key, purpose, value, t) {
  if (typeof value !== 'string' || value.length > 3072) return null;
  const [body, signature, extra] = value.split('.');
  if (!body || !signature || extra !== undefined || !equals(mac(key, purpose, body), signature)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return Number.isSafeInteger(data.exp) && data.exp > t ? data : null;
  } catch { return null; }
}
function cookieHeader(name, value, age) {
  return name + '=' + value + '; Max-Age=' + age + '; Path=/; Secure; HttpOnly; SameSite=Strict';
}
function readCookie(req, name) {
  const raw = req.headers.cookie || '';
  if (typeof raw !== 'string' || raw.length > 12000) return undefined;
  const matches = raw.split(';').map(x => x.trim()).filter(x => x.startsWith(name + '='));
  return matches.length === 1 ? matches[0].slice(name.length + 1) : undefined;
}
function isSignedIn(req, cfg = readConfig(process.env), time = Math.floor(Date.now() / 1000)) {
  const session = cfg && unseal(cfg.key, 'session:' + cfg.origin, readCookie(req, SESSION), time);
  return Boolean(session && typeof session.uid === 'string' && /^[A-Za-z0-9_-]{43}$/.test(session.uid));
}
function put(res, status, body, cookies) {
  res.statusCode = status;
  if (cookies) res.setHeader('Set-Cookie', cookies);
  res.end(JSON.stringify(body));
}
let googleClient;
async function verifyGoogle(credential, clientId) {
  if (!googleClient) {
    const { OAuth2Client } = require('google-auth-library');
    googleClient = new OAuth2Client();
  }
  const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: clientId });
  return ticket.getPayload();
}
function createAccountHandler({ env = process.env, verify = verifyGoogle, now = () => Math.floor(Date.now() / 1000) } = {}) {
  return async function account(req, res) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'private, no-store, max-age=0');
    res.setHeader('Vary', 'Cookie');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const cfg = readConfig(env);
    if (req.method === 'GET') {
      return put(res, 200, { enabled: Boolean(cfg), signedIn: isSignedIn(req, cfg, now()) });
    }
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'GET, POST');
      return put(res, 405, { code: 'METHOD' });
    }
    if (!cfg) return put(res, 503, { code: 'DISABLED' });
    if (req.headers.origin !== cfg.origin) return put(res, 403, { code: 'ORIGIN' });
    if (String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase() !== 'application/json') return put(res, 415, { code: 'CONTENT_TYPE' });
    let body = req.body;
    try {
      if (typeof body === 'string' || Buffer.isBuffer(body)) {
        if (Buffer.byteLength(body) > 12000) return put(res, 413, { code: 'TOO_LARGE' });
        body = JSON.parse(String(body));
      }
    } catch { return put(res, 400, { code: 'BODY' }); }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return put(res, 400, { code: 'BODY' });
    const transactionPurpose = 'transaction:' + cfg.origin;
    const clearTx = cookieHeader(TX, '', 0);
    if (body.action === 'logout') return put(res, 200, { signedIn: false }, [clearTx, cookieHeader(SESSION, '', 0)]);
    if (body.action === 'start' && body.adult === true) {
      const nonce = randomBytes(32).toString('base64url');
      return put(res, 200, { clientId: cfg.clientId, nonce }, [
        cookieHeader(TX, seal(cfg.key, transactionPurpose, { nonce, exp: now() + TTL }), TTL)
      ]);
    }
    if (body.action !== 'finish') return put(res, 400, { code: 'CONFIRM_ADULT' });
    const t = now();
    const transaction = unseal(cfg.key, transactionPurpose, readCookie(req, TX), t);
    const credential = body.credential;
    if (!transaction || typeof credential !== 'string' || credential.length > 10000 ||
      !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(credential)) {
      return put(res, 400, { code: 'RESTART' }, [clearTx]);
    }
    try {
      const id = await verify(credential, cfg.clientId);
      if (!id || id.aud !== cfg.clientId || !['accounts.google.com', 'https://accounts.google.com'].includes(id.iss) ||
        !Number.isSafeInteger(id.exp) || id.exp <= now() || !Number.isSafeInteger(id.iat) || id.iat > now() + 60 || id.iat < t - TTL - 60 ||
        typeof id.sub !== 'string' || !/^[A-Za-z0-9_-]{1,255}$/.test(id.sub) || !equals(id.nonce, transaction.nonce)) {
        return put(res, 401, { code: 'INVALID_SIGN_IN' }, [clearTx]);
      }
      const uid = mac(cfg.key, 'google-sub:' + cfg.origin, id.sub);
      const session = seal(cfg.key, 'session:' + cfg.origin, { uid, exp: now() + SESSION_TTL });
      return put(res, 200, { signedIn: true }, [clearTx, cookieHeader(SESSION, session, SESSION_TTL)]);
    } catch { return put(res, 401, { code: 'INVALID_SIGN_IN' }, [clearTx]); }
  };
}
module.exports = { createAccountHandler, readConfig, isSignedIn };

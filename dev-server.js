'use strict';
/*
  Local server: serves the app files and the two API routes, like Vercel does.
  Run:  node server/dev-server.js     (or: npm start)
  Reads settings from a .env file in the project folder if there is one (see .env.example).
  Real environment variables win over .env.
*/
const http = require('http');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');

function loadEnvFile(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return; }
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 1) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = val;
  }
}

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml'
};
// Only these are served as static files. Server code, .env and tests are never reachable over HTTP.
const STATIC_OK = new Set(['index.html', 'mentor.js', 'mentor.css', 'sw.js', 'manifest.webmanifest']);

function createServer(env) {
  if (env) Object.assign(process.env, env);
  const { createHandler, createHealthHandler } = require('./mentor-core');
  const chat = createHandler();
  const health = createHealthHandler();

  return http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch (e) { res.statusCode = 400; return res.end('Bad request'); }

    if (pathname === '/api/chat') return chat(req, res).catch(() => { try { res.statusCode = 500; res.end(); } catch (e) {} });
    if (pathname === '/api/health') return health(req, res);

    if (pathname === '/') pathname = '/index.html';
    const rel = pathname.replace(/^\/+/, '');
    const ok = STATIC_OK.has(rel) || /^(fonts|icons)\/[A-Za-z0-9._-]+$/.test(rel);
    const file = path.join(ROOT, rel);
    if (!ok || !file.startsWith(ROOT + path.sep)) { res.statusCode = 404; return res.end('Not found'); }
    fs.readFile(file, (err, data) => {
      if (err) { res.statusCode = 404; return res.end('Not found'); }
      res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.end(data);
    });
  });
}

if (require.main === module) {
  loadEnvFile(path.join(ROOT, '.env'));
  const port = parseInt(process.env.PORT, 10) || 3000;
  const { readConfig } = require('./mentor-core');
  const cfg = readConfig();
  createServer().listen(port, () => {
    console.log(`Career Saathi running at http://localhost:${port}`);
    console.log(cfg.apiKey
      ? `AI Mentor: key found, model ${cfg.model}`
      : 'AI Mentor: NVIDIA_API_KEY is not set, so the Mentor will say it is not set up. See .env.example.');
  });
}

module.exports = { createServer, loadEnvFile };

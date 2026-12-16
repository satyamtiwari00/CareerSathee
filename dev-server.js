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

const ROOT = __dirname;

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
  '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml'
};
// Only these are served as static files. Server code, .env and tests are never reachable over HTTP.
const STATIC_OK = new Set(['index.html', 'graphic-design-task.html', 'graphic-design-task.css', 'graphic-design-task.js', 'mentor.js', 'mentor.css', 'sw.js', 'manifest.webmanifest', 'roadmap.js', 'career-trials.js', 'career-trials.css', 'guidance-core.js', 'guidance.js', 'guidance.css', 'account.html', 'account.css', 'account.js', 'landing.css', 'public-site.css', 'public-careers.js', 'workspace.js', 'workspace.css']);

function createServer(env) {
  if (env) Object.assign(process.env, env);
  const { createHealthHandler } = require('./server/mentor-core');
  const chat = require('./api/chat');
  const workspace = require('./api/workspace');
  const health = createHealthHandler();

  return http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
    catch (e) { res.statusCode = 400; return res.end('Bad request'); }

    if (pathname === '/api/account') {
      const handle = require('./api/account');
      if (req.method !== 'POST') return handle(req, res);
      const chunks = [];
      let size = 0;
      for (const name of ['error','aborted']) req.on(name, () => { if (!res.headersSent) { res.statusCode = 400; res.end(); } });
      req.on('data', chunk => {
        size += chunk.length;
        if (size > 12000) { if (!res.headersSent) { res.statusCode = 413; res.end(); } return; }
        chunks.push(chunk);
      });
      req.on('end', () => { if (!res.writableEnded) { req.body = Buffer.concat(chunks); handle(req, res); } });
      return;
    }
    if (['/workspace','/workspace/','/workspace.html'].includes(pathname)) return workspace(req, res, 'workspace');
    if (pathname === '/guidance.html') return workspace(req, res, 'guidance');
    if (pathname === '/api/workspace') return workspace(req, res);
    if (pathname === '/api/chat') return chat(req, res).catch(() => { try { res.statusCode = 500; res.end(); } catch (e) {} });
    if (pathname === '/api/health') return health(req, res);

    // The public career directory is static output, identical to the Vercel build.
    if (pathname === '/careers.html') {
      return fs.readFile(path.join(ROOT, 'public-dist', 'careers.html'), (err, data) => {
        if (err) { res.statusCode = 503; return res.end('Run node build-public.js to generate the career directory.'); }
        res.setHeader('Content-Type', TYPES['.html']);
        res.setHeader('Cache-Control', 'no-cache');
        return res.end(data);
      });
    }
    if (pathname === '/') pathname = '/index.html';
    const rel = pathname.replace(/^\/+/, '');
    const ok = STATIC_OK.has(rel) || /^(fonts|icons|brand)\/[A-Za-z0-9._-]+$/.test(rel);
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
  const { readConfig } = require('./server/mentor-core');
  const cfg = readConfig();
  createServer().listen(port, () => {
    console.log(`Career Saathi running at http://localhost:${port}`);
    console.log(cfg.apiKey
      ? `AI Mentor: key found, model ${cfg.model}`
      : 'AI Mentor: NVIDIA_API_KEY is not set, so the Mentor will say it is not set up. See .env.example.');
  });
}

module.exports = { createServer, loadEnvFile };

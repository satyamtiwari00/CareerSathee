'use strict';
const {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
const out = join(__dirname, 'public-dist');
rmSync(out, {recursive:true,force:true});
mkdirSync(out);
const files = [
  'index.html','landing.css','account.html','account.css','account.js','workspace.js','workspace.css',
  'mentor.js','mentor.css','roadmap.js','career-trials.js','career-trials.css','guidance.js','guidance.css','guidance-core.js',
  'sw.js','manifest.webmanifest','fonts','icons','brand'
];
for (const file of files) cpSync(join(__dirname,file),join(out,file),{recursive:true});

// Only consider HTML actually published by this build. Server-rendered private
// routes and source-only pages are never in this list.
const origin = 'https://careersathee.vercel.app';
const excluded = /^(?:admin|account|auth|sign[-_]?in|sign[-_]?up|log[-_]?in|log[-_]?out|register|thank[-_]?you|tests?|workspace|guidance|preview|draft|404|500)(?:$|[-_])/i;
const escapeXml = value => value.replace(/[&<>"']/g, ch => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
})[ch]);

const urls = new Set();
for (const file of files) {
  if (!file.endsWith('.html')) continue;
  const segments = file.slice(0, -5).split('/');
  if (segments.some(segment => excluded.test(segment))) continue;
  const html = readFileSync(join(out, file), 'utf8');
  const head = html.match(/<head\b[^>]*>([\s\S]*?)<\/head\s*>/i)?.[1] ?? '';
  const metaTags = head.match(/<meta\b[^>]*>/gi) ?? [];
  if (metaTags.some(tag =>
    /\sname\s*=\s*(?:"(?:robots|googlebot)"|'(?:robots|googlebot)'|(?:robots|googlebot)(?=\s|\/?>))/i.test(tag) &&
    /\scontent\s*=\s*(?:"[^"]*\b(?:noindex|none)\b[^"]*"|'[^']*\b(?:noindex|none)\b[^']*'|(?:noindex|none)(?=\s|\/?>))/i.test(tag)
  )) continue;
  const path = file.split('/').map(encodeURIComponent).join('/').replace(/(^|\/)index\.html$/, '$1');
  urls.add(new URL('/' + path, origin).href);
}

writeFileSync(join(out, 'sitemap.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...urls].sort().map(url => '  <url><loc>' + escapeXml(url) + '</loc></url>'),
  '</urlset>',
  ''
].join('\n'));
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');

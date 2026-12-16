'use strict';
const {cpSync, mkdirSync, readFileSync, rmSync, writeFileSync} = require('node:fs');
const {join} = require('node:path');
const out = join(__dirname, 'public-dist');
rmSync(out, {recursive:true,force:true});
mkdirSync(out);
const files = [
  'index.html','graphic-design-task.html','graphic-design-task.css','graphic-design-task.js','landing.css','careers.html','public-site.css','public-careers.js','account.html','account.css','account.js','workspace.js','workspace.css',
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
const titles = new Set();
const descriptions = new Set();
const attribute = (tag, name) => {
  const match = tag.match(new RegExp('\\s' + name + '\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\'|([^\\s>]+))', 'i'));
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? '').trim();
};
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
  const url = new URL('/' + path, origin).href;
  const title = head.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1].trim();
  const description = attribute(metaTags.find(tag => attribute(tag, 'name').toLowerCase() === 'description') || '', 'content');
  const canonical = (head.match(/<link\b[^>]*>/gi) || [])
    .filter(tag => attribute(tag, 'rel').toLowerCase().split(/\s+/).includes('canonical'));
  if (canonical.length !== 1 || attribute(canonical[0], 'href') !== url) {
    throw new Error(file + ': expected one canonical link to ' + url);
  }
  const uniqueKey = value => value?.replace(/\s+/g, ' ').toLowerCase();
  if (!title || titles.has(uniqueKey(title)) || !description || descriptions.has(uniqueKey(description))) {
    throw new Error(file + ': expected a unique title and description');
  }
  titles.add(uniqueKey(title));
  descriptions.add(uniqueKey(description));
  urls.add(url);
}

writeFileSync(join(out, 'sitemap.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...[...urls].sort().map(url => '  <url><loc>' + escapeXml(url) + '</loc></url>'),
  '</urlset>',
  ''
].join('\n'));
writeFileSync(join(out, 'robots.txt'), 'User-agent: *\nAllow: /\nSitemap: ' + origin + '/sitemap.xml\n');


// Render only the English public reference fields; do not copy workspace HTML,
// practice submissions, auth code, or any student data into the directory.
const workspace = readFileSync(join(__dirname, 'private', 'workspace.html'), 'utf8');
const source = workspace.match(/\bconst DATA=(\[[^\r\n]+\]);/);
if (!source) throw new Error('Missing career catalog data');
const fields = {
  eng:'Engineering', govt:'Government services', it:'IT and technology', mgmt:'Management',
  ops:'Operations, logistics and hospitality', law:'Public policy, law and security',
  research:'Research and development', trades:'Skilled trades and services'
};
const aliases = {c029:'marine engineering nautical engineering ship machinery',c077:'nautical science nautical engineering navigation deck officer',c082:'AI engineer AI engineering machine learning'};
const careers = JSON.parse(source[1]).sort((a,b)=>a.n.en.localeCompare(b.n.en,'en'));
if (!careers.length || new Set(careers.map(role=>role.id)).size !== careers.length ||
    careers.some(role=>!fields[role.s] || !role.n?.en || !role.w?.en)) {
  throw new Error('Invalid career catalog data');
}
const fieldOptions = Object.entries(fields)
  .sort((a,b)=>a[1].localeCompare(b[1],'en'))
  .map(([key, title])=>'<option value="'+key+'">'+escapeXml(title)+'</option>').join('');
const rows = careers.map(role=>
  '<details class="career-entry" data-field="'+role.s+'" data-aliases="'+escapeXml(aliases[role.id] || '')+'">'+
  '<summary><span><strong>'+escapeXml(role.n.en)+'</strong><small>'+escapeXml(fields[role.s])+'</small></span><span aria-hidden="true">+</span></summary>'+
  '<p>'+escapeXml(role.w.en)+'</p>'+
  (role.id === 'c024' ? '<p><a href="/graphic-design-task.html">Try a graphic design task</a></p>' : '')+'</details>'
).join('\n');
const directory = join(out, 'careers.html');
writeFileSync(directory, readFileSync(directory,'utf8')
  .replace('<!-- CAREER_FIELDS -->',()=>fieldOptions)
  .replace('<!-- CAREER_COUNT -->',()=>String(careers.length))
  .replace('<!-- CAREER_ROWS -->',()=>rows));

'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const root = join(__dirname, '..');
const read = file => readFileSync(join(root, file), 'utf8');
const origin = 'https://careersathee.vercel.app';

test('built public pages use one HTTPS canonical and keep private pages out of the sitemap', () => {
  execFileSync(process.execPath, ['build-public.js'], { cwd: root });
  const sitemap = read('public-dist/sitemap.xml');
  const robots = read('public-dist/robots.txt');
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]));
  assert.ok(urls.some(url => url.pathname === '/'));
  assert.ok(urls.some(url => url.pathname === '/careers.html'));
  assert.equal(new Set(urls.map(url => url.href)).size, urls.length);
  for (const url of urls) {
    assert.equal(url.origin, origin);
    assert.equal(url.search + url.hash, '');
    assert.doesNotMatch(url.pathname, /account|auth|workspace|guidance|admin|thank-you|test/i);
    const file = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const html = read('public-dist/' + file);
    assert.ok(html.includes('rel="canonical" href="' + url.href + '"'));
    assert.match(html, /<title>[^<]+<\/title>/);
  }
  assert.ok(robots.includes('Sitemap: ' + origin + '/sitemap.xml\n'));
  assert.match(read('public-dist/index.html'), /<meta name="google-site-verification" content="[^"]+" \/>/);
});

test('sign-in and protected HTML responses are not indexable', () => {
  const config = JSON.parse(read('vercel.json'));
  const account = config.headers.find(header => header.source === '/account.html');
  assert.equal(account.headers.find(header => header.key === 'X-Robots-Tag').value, 'noindex');
  const handler = require('../api/workspace');
  const headers = new Map();
  const response = { setHeader: (key, value) => headers.set(key, value), end() {} };
  handler({ method: 'GET', headers: {}, url: '/workspace' }, response);
  assert.equal(response.statusCode, 303);
  assert.equal(headers.get('Location'), '/account.html');
  assert.equal(headers.get('X-Robots-Tag'), 'noindex');
});

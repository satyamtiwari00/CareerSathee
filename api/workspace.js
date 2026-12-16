'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { isSignedIn } = require('../server/account-core');
const paths = {
  workspace: path.join(__dirname, '..', 'private', 'workspace.html'),
  guidance: path.join(__dirname, '..', 'private', 'guidance.html')
};
module.exports = function workspace(req, res, selected) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0');
  res.setHeader('Vary', 'Cookie');
  res.setHeader('X-Robots-Tag', 'noindex');
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    res.statusCode = 405;
    return res.end('Method not allowed');
  }
  if (!isSignedIn(req)) {
    res.statusCode = 303;
    res.setHeader('Location', '/account.html');
    return res.end();
  }
  const url = new URL(req.url, 'http://localhost');
  const template = (selected || req.query?.page || url.searchParams.get('page')) === 'guidance' ? paths.guidance : paths.workspace;
  return fs.readFile(template, (err, data) => {
    if (err) { res.statusCode = 500; return res.end('Workspace unavailable'); }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    return res.end(req.method === 'HEAD' ? undefined : data);
  });
};

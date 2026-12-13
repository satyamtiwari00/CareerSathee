'use strict';
const {cpSync, mkdirSync, rmSync} = require('node:fs');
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

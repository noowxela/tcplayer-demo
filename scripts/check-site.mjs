#!/usr/bin/env node
// Repo check for tcplayer-demo. Fails when:
//  1. index.html or tv.html references a local file (src/href) that is not in the repo
//     (index.html shipped a reference to ./icons8-media-96.114a71ee.png, which was never committed: 404 on GitHub Pages);
//  2. an inline <script> in index.html or tv.html has a syntax error;
//  3. tv-m3u.js fails to parse, or tv-m3u.test.mjs fails.
// Usage: node scripts/check-site.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const errors = [];
for (const file of ['index.html', 'tv.html']) {
  const html = fs.readFileSync(file, 'utf8');
  const stripped = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const m of stripped.matchAll(/(?:src|href)\s*=\s*["']([^"'#?]+)["']/g)) {
    const u = m[1];
    if (/^(https?:)?\/\//.test(u) || /^(data:|mailto:|javascript:)/.test(u) || u.includes('$'+'{')) continue;
    const target = u.startsWith('/') ? u.slice(1) : path.join(path.dirname(file), u);
    if (!fs.existsSync(target)) errors.push(file + ': references "' + u + '", which is not in the repo');
  }
  let i = 0;
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/g)) {
    i++;
    const attrs = m[1] || '';
    if (/\ssrc=/.test(attrs) || !m[2].trim()) continue;
    const ext = /type\s*=\s*["']module["']/.test(attrs) ? 'mjs' : 'js';
    const tmp = path.join(os.tmpdir(), 'check-site-' + process.pid + '-' + i + '.' + ext);
    fs.writeFileSync(tmp, m[2]);
    const res = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8' });
    fs.rmSync(tmp, { force: true });
    if (res.status !== 0) errors.push(file + ': inline script #' + i + ' has a syntax error: ' + ((res.stderr.match(/SyntaxError:.*/) || [res.stderr.trim()])[0]));
  }
}

const syntax = spawnSync(process.execPath, ['--check', 'tv-m3u.js'], { encoding: 'utf8' });
if (syntax.status !== 0) errors.push('tv-m3u.js: ' + syntax.stderr.trim());
const tests = spawnSync(process.execPath, ['tv-m3u.test.mjs'], { encoding: 'utf8' });
if (tests.status !== 0) errors.push('tv-m3u.test.mjs failed:\n' + (tests.stdout + tests.stderr).trim());

if (errors.length) {
  console.error('check-site: ' + errors.length + ' problem(s)');
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}
console.log('check-site OK: local references exist, inline scripts parse, tv-m3u tests pass');

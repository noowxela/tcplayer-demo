#!/usr/bin/env node
// Verification helper for tcplayer-demo (static TCPlayer pages: index.html URL player, tv.html iptv-org web TV).
//
//   node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs launch
//   node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs doctor
//   node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs drive <player|tv-list|tv-search-fav|tv-play|checks>
//   node .cursor/skills/verify-tcplayer-demo/scripts/verify.mjs cleanup
//
// Serves the repo root with python3 -m http.server on 127.0.0.1:4420 and drives headless Chrome (Playwright).
// Env: PORT (default 4420), PLAYWRIGHT (path to playwright index.mjs), TEST_STREAM (HLS URL for drive player).
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../../../..');
const RUN = '/tmp/verify-tcplayer-demo-run';
const EV = '/tmp/verify-tcplayer-demo-evidence';
const PORT = Number(process.env.PORT || 4420);
const BASE = `http://127.0.0.1:${PORT}/`;
const TEST_STREAM = process.env.TEST_STREAM || 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8';
const [cmd, arg] = process.argv.slice(2);
const log = (...a) => console.log(...a);
const fail = (m) => { console.error('FAIL:', m); process.exitCode = 1; };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const portOpen = (port) => new Promise((res) => { const s = net.connect(port, '127.0.0.1'); s.on('connect', () => { s.destroy(); res(true); }); s.on('error', () => res(false)); });

async function loadChromium() {
  const tries = [process.env.PLAYWRIGHT, 'playwright', '/workspace/verify-tools/node_modules/playwright/index.mjs'].filter(Boolean);
  for (const t of tries) {
    try {
      let spec = t;
      if (!t.startsWith('/') && !t.startsWith('file:')) { try { spec = createRequire(path.join(ROOT, 'package.json')).resolve(t); } catch {} }
      const m = await import(spec.startsWith('/') ? pathToFileURL(spec).href : spec);
      const c = m.chromium || m.default?.chromium;
      if (c) return c;
    } catch {}
  }
  throw new Error('Playwright not found; set PLAYWRIGHT=/path/to/playwright/index.mjs');
}

async function launch() {
  fs.mkdirSync(RUN, { recursive: true });
  fs.mkdirSync(EV, { recursive: true });
  if (await portOpen(PORT)) throw new Error(`port ${PORT} busy; run cleanup or set PORT`);
  const fd = fs.openSync(path.join(RUN, 'server.log'), 'w');
  const p = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { detached: true, stdio: ['ignore', fd, fd] });
  p.unref();
  fs.writeFileSync(path.join(RUN, 'server.pid'), String(p.pid));
  for (let i = 0; i < 40 && !(await portOpen(PORT)); i++) await sleep(250);
  log(`static server pid ${p.pid} on ${BASE}`);
}

async function withPage(fn) {
  const chromium = await loadChromium();
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  const rec = { consoleErrors: [], failed: [], dialogs: [] };
  page.on('console', (m) => { if (m.type() === 'error') rec.consoleErrors.push(m.text().slice(0, 200)); });
  page.on('pageerror', (e) => rec.consoleErrors.push('pageerror: ' + e.message.slice(0, 200)));
  page.on('response', (r) => { if (r.status() >= 400 && !r.url().endsWith('/favicon.ico')) rec.failed.push(`${r.status()} ${r.url()}`); });
  page.on('dialog', async (d) => { rec.dialogs.push(d.message()); await d.dismiss(); });
  try { return await fn(page, rec); } finally { await browser.close(); }
}
const shot = (page, name) => page.screenshot({ path: path.join(EV, `${name}.png`) });
const save = (name, data) => fs.writeFileSync(path.join(EV, `${name}.json`), JSON.stringify(data, null, 2));
const txt = async (loc) => ((await loc.count()) ? (await loc.first().innerText()) : '').replace(/\s+/g, ' ').trim();
async function openTv(page) {
  await page.goto(BASE + 'tv.html');
  await page.locator('#list .ch').first().waitFor({ timeout: 30000 });
  await page.waitForTimeout(500);
}
const rows = (page) => page.locator('#list .ch').evaluateAll((els) => els.map((e) => (e.innerText || '').replace(/\s+/g, ' ').trim()));
const videoState = (page, sel) => page.locator(sel).first().evaluate((v) => ({ src: v.currentSrc || v.src || v.getAttribute('src') || '', paused: v.paused, currentTime: Number(v.currentTime.toFixed(2)), readyState: v.readyState, error: v.error ? v.error.code : null })).catch(() => null);

async function doctor() {
  if (!(await portOpen(PORT))) return fail(`nothing on ${PORT}; run launch`);
  for (const p of ['index.html', 'tv.html', 'tv-m3u.js']) {
    const r = await fetch(BASE + p);
    log(`GET /${p} -> ${r.status}`);
    if (r.status !== 200) fail(`${p} not served`);
  }
  await withPage(async (page, rec) => {
    await page.goto(BASE + 'index.html');
    await page.waitForTimeout(2500);
    const tc = await page.evaluate(() => typeof window.TCPlayer);
    log(`index: TCPlayer=${tc}; input #${await page.locator('#videoSource').count()}; button "${await txt(page.locator('#updateButton'))}"`);
    if (tc !== 'function') fail('TCPlayer SDK did not load (CDN?)');
    await shot(page, 'doctor-index');
    await openTv(page);
    log(`tv: ${(await rows(page)).length} channels; count "${await txt(page.locator('#count'))}"`);
    if (rec.failed.length) log('failed requests:', rec.failed.join('; '));
    if (rec.consoleErrors.length) log('console errors:', rec.consoleErrors.join(' | '));
    save('doctor', { tcplayer: tc, tvRows: (await rows(page)).length, failed: rec.failed, consoleErrors: rec.consoleErrors });
    await shot(page, 'doctor-tv');
  });
  if (!process.exitCode) log('doctor OK');
}

const drives = {
  async player(page, rec) {
    await page.goto(BASE + 'index.html');
    await page.waitForTimeout(2000);
    const overlayBefore = await page.locator('#player-video-before').isVisible();
    await shot(page, 'player-initial');
    await page.locator('#updateButton').click(); // empty input -> alert
    await page.waitForTimeout(300);
    const emptyDialogs = [...rec.dialogs];
    await page.fill('#videoSource', TEST_STREAM);
    await page.locator('#updateButton').click();
    await page.waitForTimeout(8000);
    const button = await txt(page.locator('#updateButton'));
    const overlayAfter = await page.locator('#player-video-before').isVisible();
    const video = await videoState(page, 'video');
    await shot(page, 'player-playing');
    const out = { overlayBefore, emptyDialogs, stream: TEST_STREAM, buttonAfterPlay: button, overlayAfter, video, failed: rec.failed, consoleErrors: rec.consoleErrors };
    save('player', out); log(JSON.stringify(out));
    if (!emptyDialogs.some((d) => /valid video URL/i.test(d))) fail('empty input did not show the alert');
    if (overlayAfter) fail('placeholder overlay still visible after Play');
    if (!video || !(video.currentTime > 0)) fail('video did not start playing');
  },
  async 'tv-list'(page, rec) {
    await openTv(page);
    const my = await rows(page);
    const count = await txt(page.locator('#count'));
    await shot(page, 'tv-my');
    await page.locator('.tab[data-tab="category"]').click();
    await page.waitForTimeout(300);
    await page.locator('.chip[data-list="news"]').click();
    await page.locator('#list .ch').first().waitFor({ timeout: 30000 });
    await page.waitForTimeout(500);
    const news = await rows(page);
    const newsCount = await txt(page.locator('#count'));
    await shot(page, 'tv-news');
    await page.locator('.tab[data-tab="language"]').click();
    await page.waitForTimeout(300);
    await page.locator('.chip[data-list="zho"]').click();
    await page.locator('#list .ch').first().waitFor({ timeout: 30000 });
    const zho = await rows(page);
    const stored = await page.evaluate(() => localStorage.getItem('tv.list'));
    const out = { malaysia: { rows: my.length, count, first: my.slice(0, 5) }, news: { rows: news.length, count: newsCount, first: news.slice(0, 5) }, chinese: { rows: zho.length }, storedList: stored, failed: rec.failed, consoleErrors: rec.consoleErrors };
    save('tv-list', out); log(JSON.stringify(out));
    if (!my.length || !news.length || !zho.length) fail('a list came back empty');
  },
  async 'tv-search-fav'(page, rec) {
    await openTv(page);
    const all = await rows(page);
    const target = (await page.locator('#list .ch').first().innerText()).split('\n')[0].trim();
    const q = target.slice(0, Math.min(6, target.length));
    await page.fill('#q', q);
    await page.waitForTimeout(400);
    const filtered = await rows(page);
    await shot(page, 'tv-search');
    await page.fill('#q', 'zzzz-no-such-channel');
    await page.waitForTimeout(400);
    const none = { rows: (await rows(page)).length, empty: await txt(page.locator('#list .empty')) };
    await page.fill('#q', '');
    await page.waitForTimeout(400);
    const restored = (await rows(page)).length;
    // favourite the first channel by playing it, then starring it
    await page.locator('#list .ch').first().click();
    await page.waitForTimeout(1500);
    const favBtn = page.locator('button[data-act="fav"]');
    const favBefore = await txt(favBtn);
    await favBtn.click();
    await page.waitForTimeout(300);
    const favAfter = await txt(favBtn);
    const storedFavs = await page.evaluate(() => JSON.parse(localStorage.getItem('tv.favs') || '[]').map((f) => f.name));
    await page.locator('.tab[data-tab="fav"]').click();
    await page.waitForTimeout(400);
    const favTab = await rows(page);
    await shot(page, 'tv-fav');
    await page.locator('.tab[data-tab="recent"]').click();
    await page.waitForTimeout(400);
    const recentTab = await rows(page);
    const out = { query: q, total: all.length, filtered: filtered.length, filteredNames: filtered.slice(0, 8), noMatch: none, restored, favBefore, favAfter, storedFavs, favTab, recentTab, failed: rec.failed, consoleErrors: rec.consoleErrors };
    save('tv-search-fav', out); log(JSON.stringify(out));
    if (!(filtered.length > 0 && filtered.length < all.length)) fail('search did not narrow the list');
    if (none.rows !== 0) fail('nonsense search still shows channels');
    if (restored !== all.length) fail('clearing search did not restore the list');
    if (!storedFavs.length || !favTab.length) fail('favourite was not saved or not listed');
  },
  async 'tv-play'(page, rec) {
    await openTv(page);
    const names = await rows(page);
    await page.locator('#list .ch').first().click();
    await page.waitForTimeout(12000);
    const now = await txt(page.locator('#now'));
    const status = await txt(page.locator('#status'));
    const video = await videoState(page, 'video');
    await shot(page, 'tv-play-first');
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(6000);
    const nowAfterDown = await txt(page.locator('#now'));
    await shot(page, 'tv-play-next');
    const out = { firstRow: names[0], now, status, video, nowAfterArrowDown: nowAfterDown, note: 'Live IPTV streams may be geo-blocked or offline; the UI state (now playing, status, source fallback) is the proof, not playback.', failed: rec.failed.slice(0, 10), consoleErrors: rec.consoleErrors.slice(0, 10) };
    save('tv-play', out); log(JSON.stringify(out));
    if (!now) fail('no "now playing" panel after choosing a channel');
  },
  async checks() {
    const r = spawnSync('node', ['scripts/check-site.mjs'], { cwd: ROOT, encoding: 'utf8' });
    const t = spawnSync('node', ['tv-m3u.test.mjs'], { cwd: ROOT, encoding: 'utf8' });
    const out = { 'node scripts/check-site.mjs': { exit: r.status, output: (r.stdout + r.stderr).trim() }, 'node tv-m3u.test.mjs': { exit: t.status, output: (t.stdout + t.stderr).trim().split('\n').slice(-3) } };
    log(JSON.stringify(out, null, 2));
    if (r.status !== 0 || t.status !== 0) fail('checks failed');
    save('checks', out);
  },
};

async function cleanup() {
  const f = path.join(RUN, 'server.pid');
  if (fs.existsSync(f)) { const pid = Number(fs.readFileSync(f, 'utf8')); try { process.kill(-pid, 'SIGTERM'); } catch { try { process.kill(pid, 'SIGTERM'); } catch {} } }
  await sleep(800);
  fs.rmSync(RUN, { recursive: true, force: true });
  log(`cleanup: port ${PORT} open=${await portOpen(PORT)}; evidence kept: ${fs.existsSync(EV) ? fs.readdirSync(EV).join(', ') : '(none)'}`);
}

try {
  if (cmd === 'launch') await launch();
  else if (cmd === 'doctor') await doctor();
  else if (cmd === 'cleanup') await cleanup();
  else if (cmd === 'drive' && drives[arg]) {
    if (arg === 'checks') await drives.checks();
    else await withPage((p, rec) => drives[arg](p, rec));
    if (!process.exitCode) log(`drive ${arg} OK`);
  } else { console.error('usage: verify.mjs launch | doctor | drive <player|tv-list|tv-search-fav|tv-play|checks> | cleanup'); process.exitCode = 2; }
} catch (e) { fail(e.stack || e.message); }

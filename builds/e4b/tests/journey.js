require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// E4c0 journey runner (from the E4c0 audit's /tmp/e4c0/journey.js): the whole player journey front to back in one page, one window per
// scene, main-thread ms per second (CDP TaskDuration) per window. usage: node tests/journey.js <game.html> <desktop|phone> <count|time> <out.json>
// E4c0 builds run with the frame cap locked at 60 (same draw rate as the before build); count mode adds per-frame canvas counters.
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const path = require('path');
const [gameArg, vp, mode, outArg] = process.argv.slice(2);
const GAME = 'file://' + path.resolve(gameArg);
const skip = false, dprS = '';
const phone = vp === 'phone';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(phone
    ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: dprS ? +dprS : 3, isMobile: true, hasTouch: true }
    : { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  await ctx.addInitScript({ content: 'window.__E4C0 = ' + JSON.stringify({ mode, skip }) + ';' });
  await ctx.addInitScript({ path: path.join(__dirname, 'journey_inst.js') });
  await ctx.addInitScript({ content: '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();' });
  await ctx.addInitScript({ path: path.join(__dirname, 'bot.js') });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const metrics = async () => { const m = (await cdp.send('Performance.getMetrics')).metrics; const o = {}; for (const x of m) o[x.name] = x.value; return o; };
  const windows = [];
  async function win(name, ms, during) {
    await page.evaluate((n) => window.__mark(n), name);
    const m0 = await metrics(); const t0 = Date.now();
    if (during) await during();
    const left = ms - (Date.now() - t0); if (left > 0) await sleep(left);
    const m1 = await metrics(); const sec = (Date.now() - t0) / 1000;
    await page.evaluate((n) => window.__mark('end:' + n), name);
    windows.push({ name, sec: +sec.toFixed(2), taskMsPerS: +((m1.TaskDuration - m0.TaskDuration) * 1000 / sec).toFixed(1), scriptMsPerS: +((m1.ScriptDuration - m0.ScriptDuration) * 1000 / sec).toFixed(1), layoutMsPerS: +(((m1.LayoutDuration - m0.LayoutDuration) + (m1.RecalcStyleDuration - m0.RecalcStyleDuration)) * 1000 / sec).toFixed(1), heapMB: +(m1.JSHeapUsedSize / 1048576).toFixed(1), docs: m1.Documents, nodes: m1.Nodes });
  }
  const ev = (f, a) => page.evaluate(f, a);
  async function css(x, y) { return ev(([x, y]) => { const r = document.getElementById('c').getBoundingClientRect(); return { x: r.left + x * r.width / 416, y: r.top + y * r.height / 208 }; }, [x, y]); }
  async function tap(x, y) { const c = await css(x, y); if (phone) await page.touchscreen.tap(c.x, c.y); else await page.mouse.click(c.x, c.y); }
  async function tapRect(b) { await tap(b.x + b.w / 2, b.y + b.h / 2); }
  const state = () => ev(() => { const c = window.__game.core; return { s: c.G.state, k: c.room.kind, next: c.G.cardNext, ci: c.G.ci, paused: c.G.paused, hearts: c.G.hearts }; });
  async function waitState(pred, ms) { const t = Date.now(); while (Date.now() - t < ms) { const s = await state(); if (pred(s)) return s; await sleep(100); } return state(); }
  async function confirmCard() { await sleep(500); if (phone) await tap(208, 104); else await page.keyboard.press('Enter'); }
  async function jumpTo(kind) {
    return ev((k) => { const c = window.__game.core; let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== k) i++; c.G.ci = i - 1; c.goNext('next'); return c.room.kind; }, kind);
  }
  async function eraseRed() {
    // erase red pieces (state jump, as the bot does) so test and lock are accepted
    await ev(() => { const c = window.__game.core, G = c.G; for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } });
  }
  async function lockFlow() {
    await ev(() => { const c = window.__game.core, G = c.G; for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } });
    const ui = await ev(() => window.__game.core.ui);
    await tapRect(ui.lock);
    return waitState((s) => s.s === 'card', 3000);
  }
  async function frozen(name, ms) { if (mode !== 'time' || skip) return; await ev(() => { window.__freeze = true; }); await win(name, ms); await ev(() => { window.__freeze = false; }); await sleep(100); }
  const log = [];
  const t00 = Date.now();
  await page.goto(GAME);
  await page.waitForFunction(() => window.__game && window.__game.art().state !== 'loading' && window.__game.ui().state !== 'loading', null, { timeout: 20000 });
  const load = await ev(() => ({ readyMs: Math.round(performance.now()), art: window.__game.art().state, ui: window.__game.ui().state, pfx: window.__game.ui().pfx.state }));
  log.push(['load', load]);
  await ev(() => { window.__bot = window.makeBot(window.__game.core, { skill: 'good', seed: 1 }); });
  await win('title', 5000);
  await frozen('title-frozen', 5000);
  await tap(208, 150);
  await waitState((s) => s.s === 'build', 3000);
  await sleep(300);
  await win('build-idle', 5000);
  await frozen('build-frozen', 5000);
  const ui = await ev(() => window.__game.core.ui);
  const g = ui.grid, BT = 14;
  // place: tool 0 (spikes) and tool 1 (turret) on a few cells, hovering across the grid between taps
  await win('build-hover', 6000, async () => {
    const cells = [[5, 3], [8, 5], [11, 7], [14, 4], [17, 8], [6, 9], [12, 2], [16, 6]];
    for (let n = 0; n < cells.length; n++) {
      if (n === 0) await tapRect(ui.tools[0]);
      if (n === 4) await tapRect(ui.tools[1]);
      const [c, r] = cells[n];
      const tx = g.ox + c * BT + 7, ty = g.oy + r * BT + 7;
      if (phone) {
        const a = await css(tx, ty + 10), b = await css(tx, ty + 20);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: b.x, y: b.y, id: 1 }] });
        for (let s = 0; s <= 6; s++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: b.x + s * 3, y: b.y - s * (b.y - a.y) / 6, id: 1 }] }); await sleep(40); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } else {
        const p = await css(tx, ty);
        for (let s = 0; s < 8; s++) { await page.mouse.move(p.x - 40 + s * 5, p.y - 20 + s * 2.5); await sleep(40); }
        await page.mouse.click(p.x, p.y);
      }
      await sleep(150);
    }
  });
  await eraseRed(); await sleep(100);
  await tapRect(ui.test);
  let ts = await waitState((s) => s.s === 'test', 1500);
  if (ts.s !== 'test') { log.push(['TEST centre tap missed', ts.s]); await tap(ui.test.x + ui.test.w / 2, ui.test.y + ui.test.h - 4); ts = await waitState((s) => s.s === 'test', 1500); }
  log.push(['test entered', ts.s]);
  await win('test', 6000);
  let tb = await waitState((s) => s.s === 'build' || s.s === 'card', 8000);
  log.push(['after test', tb.s + ':' + tb.next]);
  if (tb.s === 'card') { await win('card-test', 3000); await confirmCard(); tb = await waitState((s) => s.s === 'build', 3000); }
  await sleep(300);
  const lk = await lockFlow();
  log.push(['lock', lk.s + ':' + lk.next]);
  await win('card-betrayal', 5000);
  await confirmCard();
  const r1 = await waitState((s) => s.s === 'room', 3000);
  log.push(['room1', r1.k]);
  await ev(() => { window.__botOn = true; });
  await win('plain', 8000);
  let st = await state();
  if (st.s !== 'room' || st.k !== 'remix') { await ev(() => { window.__game.core.G.state = 'room'; }); log.push(['jump remix', await jumpTo('remix'), 'from ' + st.s + ':' + st.k]); }
  await win('remix', 8000);
  // pause (P / pause button) then resume
  if (phone) await tap(405, 8); else await page.keyboard.press('KeyP');
  await sleep(200);
  log.push(['paused', (await state()).paused]);
  await win('paused', 4000);
  await frozen('paused-frozen', 4000);
  if (phone) await tap(208, 104); else await page.keyboard.press('KeyP');
  await sleep(200);
  // hidden-tab handler (document.hidden faked for one event; headless cannot hide a tab)
  const hid = await ev(() => { const G = window.__game.core.G, was = G.paused; Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); const now = G.paused; delete document.hidden; G.paused = was; return { before: was, after: now }; });
  log.push(['hidden handler', hid]);
  log.push(['jump boss1', await jumpTo('boss1')]);
  await ev(() => { window.__game.core.player.inv = 99; });
  await win('boss1', 10000);
  st = await state();
  if (st.s !== 'room' || st.k !== 'boss2') { await ev(() => { window.__game.core.G.state = 'room'; }); log.push(['jump boss2', await jumpTo('boss2'), 'from ' + st.s + ':' + st.k]); }
  await ev(() => { window.__game.core.player.inv = 99; });
  await win('boss2', 10000);
  // victory: Hero hp forced low, Kaymuse slashes next to him (state jump as tests/browser.js does)
  await ev(() => { window.__botOn = false; });
  for (let n = 0; n < 60; n++) {
    const s = await ev(() => { const c = window.__game.core, h = c.hero, p = c.player; if (c.G.state === 'room' && h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; p.inv = 99; c.input.slash = true; } return c.G.state; });
    if (s !== 'room') break; await sleep(50);
  }
  st = await state(); log.push(['victory', st.s + ':' + st.next]);
  await win('victory-card', 5000);
  await confirmCard();
  st = await waitState((s) => s.s === 'build' || s.s === 'card', 3000);
  if (st.s === 'card') { await confirmCard(); st = await waitState((s) => s.s === 'build', 3000); }
  log.push(['after victory', st.s]);
  await sleep(500);
  const lk2 = await lockFlow(); log.push(['lock2', lk2.s + ':' + lk2.next]);
  await confirmCard();
  await waitState((s) => s.s === 'room', 3000);
  await ev(() => { window.__botOn = true; });
  await win('plain-2', 6000);
  // death: bot off, one heart, no i-frames; stand still, then walk into enemies / Hero if nothing kills
  await ev(() => { window.__botOn = false; const c = window.__game.core; c.G.hearts = 1; c.player.inv = 0; });
  let dead = await waitState((s) => s.s === 'over' || s.s === 'card', 4000);
  if (dead.s === 'room') {
    for (let n = 0; n < 100 && dead.s === 'room'; n++) {
      await ev(() => { const c = window.__game.core, p = c.player; c.G.hearts = 1; p.inv = 0; p.dashInv = 0; const F = c.F, T = c.cfg.TILE, C = c.cfg.COLS; let hit = -1; for (let i = 0; i < c.room.hazCount; i++) { const idx = c.hazList[i]; if (c.map[idx] & (F.SPA | F.SPB)) { hit = idx; break; } } if (hit >= 0) { p.x = (hit % C + 0.5) * T; p.y = (((hit / C) | 0) + 0.5) * T; } else { const e = c.enemies.find((x) => x.on); if (e) { p.x = e.x; p.y = e.y; } } });
      await sleep(100); dead = await state();
    }
  }
  log.push(['death', dead.s + ':' + dead.next]);
  await win('death-card', 5000);
  await frozen('death-card-frozen', 5000);
  await confirmCard();
  st = await waitState((s) => s.s === 'build', 3000); log.push(['after death', st.s]);
  await sleep(500);
  const lk3 = await lockFlow(); log.push(['lock3', lk3.s + ':' + lk3.next]);
  await confirmCard();
  await waitState((s) => s.s === 'room', 3000);
  await ev(() => { window.__botOn = true; });
  await win('plain-3', 6000);
  const out = await ev(() => window.__export());
  out.windows = windows; out.log = log; out.errors = errors.concat(await ev(() => window.__game.getError() ? [window.__game.getError()] : [])); out.totalSec = (Date.now() - t00) / 1000;
  out.k = await ev(() => document.getElementById('c').width / 416);
  fs.writeFileSync(outArg, JSON.stringify(out));
  console.log('done', vp, mode, skip ? 30 : 60, 'frames', out.frames.length, 'k', out.k, 'errors', out.errors.length, JSON.stringify(log).slice(0, 900));
  await browser.close();
})().catch(async (e) => { console.error('FAIL', e && e.stack || e); process.exit(1); });

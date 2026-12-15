require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// Browser smoke test: real page, real render path. Software GPU, so frame times are correctness only, not real fps.
// Usage: node tests/browser.js
// Batch 7a: the open Hall shape is gone; setups pin shape 0 (Zigzag) and use tiles that are legal in it.
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
// E4a: optional game file argument (to prove new checks fail cleanly on game_before_E4a.html)
const fs = require('fs');
// kid1 (owner 2026-12-03 18:13): the checks below were written for one betrayal card, the 0.4 s entry grace, the full death card and an empty
// rebuild; they run on a copy of the game with the six kid1 switches off (as run.js does). GAME_REAL (the build as shipped) runs the iframe,
// touch and kid1 checks. A build without the kid1 switches is copied unchanged
// it1 (2026-12-04): default = the shipped build index.html (thronefall.html is a stale working copy; the gate1 suite ran on it by mistake)
const GAME_REAL = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
console.log('testing ' + GAME_REAL + ' sha256 ' + require('crypto').createHash('sha256').update(require('fs').readFileSync(GAME_REAL)).digest('hex').slice(0, 12));
// audit1 (owner 2026-12-03 23:27, audit Q16 "fix them"): every flow runs the build AS SHIPPED; GAME_KID0 (kid1 switches off) is kept only for
// a check that asks for it by name
const GAME_KID0 = path.join(path.dirname(GAME_REAL), '__legacy_' + path.basename(GAME_REAL));
const GAME = GAME_REAL;
fs.writeFileSync(GAME_KID0, fs.readFileSync(GAME_REAL, 'utf8').replace('safeStart: true, sideTag: true, seenBanner: true, splitCards: true, plainDeath: true, keepBuild: true,', 'safeStart: false, sideTag: false, seenBanner: false, splitCards: false, plainDeath: false, keepBuild: false,'));
process.on('exit', () => { try { fs.unlinkSync(GAME_KID0); } catch (e) { /* already gone */ } });
const FILE = 'file://' + GAME;
const os = require('os');
const BOT = path.join(__dirname, 'bot.js');
// E4a: the figure scene shared with tools/shots.js
const { spawnAllFigures } = require('./figures_scene.js');
// E4b: build screen, HUD, touch and effects checks
const uiChecks = require('./ui_checks.js');
const results = [];
const CAP_LOCK = 'window.__noFrontEnd = true; (function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const T0 = Date.now();
function check(name, ok, detail) { results.push({ name, ok, detail: ok ? '' : detail }); if (process.env.TRACE) console.log('[' + ((Date.now() - T0) / 1000).toFixed(1) + 's] ' + (ok ? 'ok ' : 'FAIL ') + name.slice(0, 60) + (ok ? '' : ' :: ' + String(detail).slice(0, 1500))); }

(async () => {
  const tr = (m) => { if (process.env.TRACE) console.log('[' + ((Date.now() - T0) / 1000).toFixed(1) + 's] ' + m); };
  tr('launch');
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  // E4c0: every page runs with the frame cap locked at 60 (game default 'auto' picks by measured frame time; builds without the hook ignore it)
  const newCtx = browser.newContext.bind(browser);
  browser.__rawNewContext = newCtx;
  browser.newContext = async (o) => { const c = await newCtx(o); await c.addInitScript(CAP_LOCK); return c; };
  const errors = [];
  // perf1 diagnostics: with TRACE set, every page error is printed with its time as it arrives, between the traced steps and checks
  // fix1: printed only when something is pushed (errors.push(...errs) with an empty errs printed a blank PAGE ERROR line)
  if (process.env.TRACE) errors.push = function () { if (arguments.length) console.log('[' + ((Date.now() - T0) / 1000).toFixed(1) + 's] PAGE ERROR ' + Array.prototype.join.call(arguments, ' | ').slice(0, 400)); return Array.prototype.push.apply(this, arguments); };
  async function page(opts) {
    const ctx = await browser.newContext(opts);
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push(String(e)));
    pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    tr('goto'); await pg.goto(FILE); tr('loaded');
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    return pg;
  }
  const state = (pg) => pg.evaluate(() => ({ s: window.__game.core.G.state, c: window.__game.core.G.cycle, err: window.__game.getError(), rects: window.__game.stats.rects, max: window.__game.stats.maxRects }));
  async function toCss(pg, x, y) {
    const b = await pg.locator('canvas').boundingBox();
    return { x: b.x + x * b.width / 416, y: b.y + y * b.height / 208 };
  }

  // ---- desktop: keyboard + mouse, full journey with bot at 8x ----
  const d = await page({ viewport: { width: 1280, height: 720 } });
  tr('enter'); await d.keyboard.press('Enter');
  await d.waitForFunction(() => window.__game.core.G.state === 'build'); tr('build');
  // E4e3 (owner 2026-12-03 01:22, the new single-route shapes put walls under this check's fixed tiles): its reference room is the pre-E4e3 Zigzag, written into this page's shape 0
  await d.evaluate(() => { (function (k) { const m = k.shapeMask[0]; m.fill(0); [[8, 1, 9, 7], [16, 4, 17, 10]].forEach(function (q) { for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; }); for (let i = 0; i < 6; i++) k.setShape(i, 0); })(window.__game.core); });
  const ui = await d.evaluate(() => window.__game.core.ui);
  const BT = 14;
  const tileCss = (pg, c, r) => toCss(pg, ui.grid.ox + (c + 0.5) * BT, ui.grid.oy + (r + 0.5) * BT);
  const plan = [[0, 0, 6, 5], [0, 1, 14, 2], [1, 2, 10, 6], [1, 4, 12, 3], [1, 3, 14, 5]];
  for (const [room, tool, c, r] of plan) {
    let q = await toCss(d, ui.tabs[room].x + 10, ui.tabs[room].y + 10); await d.mouse.click(q.x, q.y);
    q = await toCss(d, ui.tools[tool].x + 10, ui.tools[tool].y + 10); await d.mouse.click(q.x, q.y);
    q = await tileCss(d, c, r); await d.mouse.move(q.x, q.y); await d.mouse.click(q.x, q.y);
  }
  try { await d.waitForFunction(() => window.__game.core.layouts[1].np === 2, null, { timeout: 2000 }); } catch (e) { }
  const placed = await d.evaluate(() => [0, 1].map(i => { const L = window.__game.core.layouts[i]; return L.pieces.slice(0, L.np).map(p => p.type + '@' + p.c + ',' + p.r).join(' ') + ' pillars ' + L.npl; }).join(' | '));
  check('desktop: mouse places pieces and a pillar on the room grids (tabs, tools, tiles)', placed === 'spike@6,5 turret@14,2 pillars 0 | skeleton@10,6 tar@14,5 pillars 1', placed);
  const lk = await toCss(d, ui.lock.x + 20, ui.lock.y + 10); await d.mouse.click(lk.x, lk.y);
  await d.waitForFunction(() => window.__game.core.G.state === 'card');
  // ask1 (owner 2026-12-03 14:28): the click opens the confirm window on KEEP BUILDING; Enter there goes back, then 1 + Enter locks
  const ask = await d.evaluate(() => { const G = window.__game.core.G; return G.cardNext + ' ' + G.choiceKind + ' ' + G.choice + ' ' + G.cardLines[0]; });
  await d.waitForTimeout(500); await d.keyboard.press('Enter'); await d.waitForTimeout(100);
  const back = await d.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.layouts[1].np);
  await d.mouse.click(lk.x, lk.y); await d.waitForTimeout(500); await d.keyboard.press('Digit1'); await d.keyboard.press('Enter');
  await d.waitForFunction(() => window.__game.core.G.state !== 'build' && window.__game.core.G.choiceKind === '');
  check('desktop: LOCK & ARM opens a confirm window on KEEP BUILDING (Enter goes back, nothing lost); 1 + Enter locks', ask === 'choice lock 1 LOCK & ARM? After this you cannot build.' && back === 'build 2', ask + ' / ' + back);
  // audit1 (shipped settings): the betrayal is up to 3 short cards (kid1); Enter through them
  for (let i = 0; i < 6 && await d.evaluate(() => window.__game.core.G.state) !== 'room'; i++) { await d.waitForTimeout(500); await d.keyboard.press('Enter'); }
  await d.waitForFunction(() => window.__game.core.G.state === 'room');
  const p0 = await d.evaluate(() => window.__game.core.player.x);
  await d.keyboard.down('KeyD'); await d.waitForTimeout(400); await d.keyboard.up('KeyD');
  const p1 = await d.evaluate(() => window.__game.core.player.x);
  check('desktop: D key moves the Demon Lord right', p1 > p0 + 10, p0 + ' -> ' + p1);
  await d.keyboard.press('KeyP');
  const t0 = await d.evaluate(() => window.__game.core.room.t); await d.waitForTimeout(300);
  const t1 = await d.evaluate(() => window.__game.core.room.t);
  check('desktop: P pauses (room clock frozen)', t0 === t1, t0 + ' vs ' + t1);
  await d.keyboard.press('KeyP');
  await d.addScriptTag({ path: BOT });
  await d.evaluate(() => {
    const core = window.__game.core, bot = window.makeBot(core, { skill: 'good', seed: 1 }), orig = core.update;
    // flow check (7d2b): hearts stay full so the real page must get through build > climb > bosses > cycle 2; bot skill is measured headless (run.js journey + sweep).
    // It used to fail on ~3-7% of random seeds from bot deaths (headless replay of this setup: 56-58/60), never from page errors.
    // fix1 invariant: the first non-finite bot input, player or live shot (a NaN player once reached the shot draw as a crash) is kept with its game time
    window.__finite = ''; const fin = Number.isFinite, inp = core.input, p = core.player;
    const watch = function () { if (window.__finite) return; let w = ''; if (!fin(inp.mx) || !fin(inp.my)) w = 'input'; else if (core.G.state === 'room' && (!fin(p.x) || !fin(p.y))) w = 'player'; else for (let i = 0; i < core.shots.length; i++) { const s = core.shots[i]; if (s.on && !(fin(s.vx) && fin(s.vy) && fin(s.x) && fin(s.y))) { w = 'shot ' + s.name; break; } } if (w) window.__finite = w + ' at room t ' + core.room.t.toFixed(2) + ' in ' + core.G.state + '/' + core.room.kind; };
    core.update = function (dt) { bot(dt); orig(dt); watch(); if (core.G.state === 'room') core.G.hearts = core.cfg.HEARTS; };
    window.__builds = []; core.G.onEvent = function (n, a) { if (n === 'build') window.__builds.push(a); };
    window.__game.setTimeScale(8);
  });
  let ok = true;
  try { await d.waitForFunction(() => window.__builds.indexOf(2) >= 0 || window.__game.core.G.state === 'over', null, { timeout: 120000, polling: 100 }); } catch (e) { ok = false; }
  const sd = await state(d);
  const reached = await d.evaluate(() => window.__builds.indexOf(2) >= 0), finD = await d.evaluate(() => window.__finite);
  check('desktop (flow, hearts kept full): real page plays build > climb > midway boss > throne > cycle 2 build with no errors, input / player / shots finite every step', ok && reached && !sd.err && !finD, JSON.stringify(sd) + ' reached ' + reached + ' non-finite: ' + (finD || 'none'));

  // ---- heaviest scene: throne fight with all 3 rings, 20 s real time at 1x ----
  await d.evaluate(() => {
    const core = window.__game.core;
    window.__game.setTimeScale(1);
    core.G.state = 'build'; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
    // 7c: your pieces pop up in the throne arena; the heaviest is a lantern-only dungeon (8 lanterns, the pool cap, 24 ring dots each)
    // exact1 (cause: earlier climbs in this page reach cycle 2+, where keep1 restores last cycle's dungeon; its kept pieces shared the 9
    // arena draws: 5-7 lanterns in 38 of 60 seeds, probe lan3.js; game right, keep1 on purpose): the kept pieces are erased first
    for (let room = 0; room < core.G.nRooms; room++) { const L = core.layouts[room]; while (L.np) { const q = L.pieces[L.np - 1]; core.placeAt(room, 'erase', q.c, q.r); if (L.np && L.pieces[L.np - 1] === q) break; } }
    for (let room = 0; room < core.G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
    core.lockBuild(); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(1 / 60); }
  });
  await d.waitForFunction(() => window.__game.core.G.state === 'room');
  await d.evaluate(() => {
    const core = window.__game.core;
    let i = 0; while (core.chambers[i].kind !== 'boss2') i++;
    core.G.ci = i - 1; core.player.x = 26 * 16;
  });
  await d.waitForFunction(() => window.__game.core.room.kind === 'boss2');
  // rg: the heaviest throne fight is Red's (rings, waves, every move) with six powers on (the most a climb gives)
  await d.evaluate(() => { const core = window.__game.core; core.setRangerTo(4); core.setupRoom(core.G.ci); for (let k = 0; k < 12; k += 2) core.rc.lv[k] = 3; core.rc.any = 6; const h = core.hero; h.armor = 0; h.ringT = 0; h.hp = 1e9; });
  // rg: the settling plays at 4x, so every move has run before the window (cause: V8 compiling each move's code in the window, 303 KB; the
  // object-by-object growth in perf_gate_checks, code left out, is 17-25 KB over 30 s)
  await d.evaluate(() => window.__game.setTimeScale(4));
  await d.waitForTimeout(6000);
  await d.evaluate(() => window.__game.setTimeScale(1));
  const perf = await d.evaluate(() => new Promise(res => {
    if (window.gc) window.gc();
    const m0 = performance.memory ? performance.memory.usedJSHeapSize : 0;
    const dts = []; let last = 0, maxR = 0; const end = performance.now() + 20000;
    function f(now) {
      if (last) dts.push(now - last); last = now;
      if (window.__game.stats.rects > maxR) maxR = window.__game.stats.rects;
      if (now < end) requestAnimationFrame(f);
      else { if (window.gc) window.gc(); const m1 = performance.memory ? performance.memory.usedJSHeapSize : 0;
        dts.sort((a, b) => a - b);
        res({ frames: dts.length, p50: dts[dts.length >> 1], p95: dts[Math.floor(dts.length * 0.95)], worst: dts[dts.length - 1], maxRects: maxR, rings: window.__game.core.hero.rings, lanterns: window.__game.core.lanterns.filter(o => o.on).length, kind: window.__game.core.room.kind, heap0: m0, heap1: m1, err: window.__game.getError() }); }
    }
    requestAnimationFrame(f);
  }));
  const heapGrowKB = (perf.heap1 - perf.heap0) / 1024;
  check('heaviest scene (throne, 3 rings, lantern-only dungeon so 8 lanterns pop up in the arena): no errors, draws per frame under 400', !perf.err && perf.kind === 'boss2' && perf.rings === 3 && perf.lanterns >= 8 && perf.maxRects < 400, JSON.stringify(perf));
  check('heaviest scene: JS heap flat over 20 s (growth under 256 KB after GC)', heapGrowKB < 256, heapGrowKB.toFixed(0) + ' KB');
  // E4a: the same heaviest scene with the art drawn (atlases loaded): draws per frame under the 400 budget, heap flat
  const artHeavy = await d.evaluate(() => window.__game.art ? window.__game.art() : null);
  check('E4a art: heaviest scene drawn with the art (atlases loaded): draws per frame under 400 (' + perf.maxRects + '), heap growth under 256 KB (' + heapGrowKB.toFixed(0) + ' KB)', !!artHeavy && artHeavy.state === 'loaded' && !perf.err && perf.maxRects < 400 && heapGrowKB < 256, JSON.stringify(artHeavy) + ' maxRects ' + perf.maxRects);

  // E4b: the same heaviest scene with the UI on (HUD), then touch controls and effects for 3 s
  await uiChecks.heavy(d, check, perf);

  // ---- batch 7d1: the longest betrayal card (cycle 6 roll call, "kept notes", full learned bag, Hero fill) fits the canvas ----
  const card = await d.evaluate(() => {
    const core = window.__game.core, G = core.G;
    // worst case (7c): cycle 6 roll call + "kept notes", full learned bag, the greed line (one room with 2 pieces), and Hero fill for 5 empty rooms
    G.cycle = 6; core.startBuild(); (function (k) { const m = k.shapeMask[0]; m.fill(0); [[8, 1, 9, 7], [16, 4, 17, 10]].forEach(function (q) { for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; }); for (let i = 0; i < 6; i++) k.setShape(i, 0); })(core);
    for (const k of core.LEARN_KEYS) core.learnBag[k] = core.cfg.LEARN_CAP - 1;
    // room 0 gets spikes until its cruelty reaches GREED_STEP (so the greed line shows); the other 5 rooms stay empty for Hero fill
    for (let r = 1; r < 11 && G.cruelty < core.cfg.GREED_STEP; r++) for (let c = 3; c < 23 && G.cruelty < core.cfg.GREED_STEP; c++) if (core.placeAt(0, 'spike', c, r) === '') { const L = core.layouts[0]; if (!L.pieces[L.np - 1].ok) core.placeAt(0, 'erase', c, r); }
    core.lockBuild();
    const cx = document.createElement('canvas').getContext('2d'); cx.font = '8px monospace';
    // audit1 (shipped settings): the same lines in up to 3 short cards (kid1): every card is measured, n counts all their lines
    const groups = [G.cardLines].concat(G.cardQ || []);
    let widest = 0, line = '', nAll = 0, top = 208, bottom = 0, sp = 14;
    for (const g of groups) {
      for (const s of g) { const w = cx.measureText(s).width; if (w > widest) { widest = w; line = s; } }
      const nl = g.length, gsp = nl > 13 ? Math.floor(190 / nl) : 14; nAll += nl; sp = Math.min(sp, gsp);
      top = Math.min(top, 208 / 2 - (nl - 1) * gsp / 2); bottom = Math.max(bottom, 208 / 2 + (nl - 1) * gsp / 2);
    }
    // T1 batch 4 (owner 2026-12-09 "Betrayal: scene only", game changed on purpose): learned, greed and fill now go to the Hero's taunts
    // (their fit in his box: t1d_browser_checks); here they must all be said: learned, greed, and one fill taunt per filled room
    const tx = G.tauntTx || [], T0 = core.TAUNT0;
    const out = { n: nAll, cards: groups.length, sp, greed: G.greedN, widest: Math.round(widest), line, top, bottom, first: G.cardLines[0], second: G.cardLines[1], story: core.text.betrayalAgain, col: core.ranger.col,
      taunts: core.cfg.FEATURES.taunts, learned: !!tx[core.T_LEARN - T0], greedT: !!tx[core.T_GREED - T0], fills: tx.slice(core.T_FILL - T0, core.KAY0 - T0).filter(Boolean).length };
    for (const k of core.LEARN_KEYS) core.learnBag[k] = 0;
    return out;
  });
  check('betrayal card (cycle 6, learned bag, greed line, Hero fill for 5 rooms): every line under 410 px wide and inside the screen, story line first and the Blue roll call second (E4b3 panel 2026-12-02 m5; Brutal loop 2)', card.widest < 410 && card.top >= 8 && card.bottom <= 200 && card.greed > 0 && (card.taunts ? card.learned && card.greedT && card.fills === 5 : card.n >= 14) && card.first === card.story && /BLUE RANGER/.test(card.second), JSON.stringify(card));

  // ---- phone landscape 844x390, touch ----
  const m = await page({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  let c = await toCss(m, 208, 140); await m.touchscreen.tap(c.x, c.y);
  await m.waitForFunction(() => window.__game.core.G.state === 'build');
  await m.evaluate(() => { (function (k) { const m = k.shapeMask[0]; m.fill(0); [[8, 1, 9, 7], [16, 4, 17, 10]].forEach(function (q) { for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; }); for (let i = 0; i < 6; i++) k.setShape(i, 0); })(window.__game.core); });
  const mui = await m.evaluate(() => window.__game.core.ui);
  const minBtn = await m.evaluate(() => { const b = document.querySelector('canvas').getBoundingClientRect(); return b.height / 208; });
  c = await toCss(m, mui.tools[3].x + 10, mui.tools[3].y + 10); await m.touchscreen.tap(c.x, c.y);
  for (let room = 0; room < 4; room++) {
    c = await toCss(m, mui.tabs[room].x + 10, mui.tabs[room].y + 10); await m.touchscreen.tap(c.x, c.y);
    for (const col of [6, 14]) { c = await toCss(m, mui.grid.ox + (col + 0.5) * 14, mui.grid.oy + 5.5 * 14); await m.touchscreen.tap(c.x, c.y); }
  }
  await m.waitForTimeout(200);
  const tars = await m.evaluate(() => window.__game.core.layouts.slice(0, 4).map(L => L.np).join(','));
  check('phone: touch builds 2 tar pits in each of 4 rooms', tars === '2,2,2,2', tars);
  c = await toCss(m, mui.lock.x + 20, mui.lock.y + 10); await m.touchscreen.tap(c.x, c.y);
  // ask1: the confirm window; tap SEND HIM IN
  await m.waitForTimeout(600);
  c = await toCss(m, mui.choice[0].x + 60, mui.choice[0].y + 15); await m.touchscreen.tap(c.x, c.y);
  await m.waitForTimeout(600);
  c = await toCss(m, 208, 100);
  for (let i = 0; i < 6 && await m.evaluate(() => window.__game.core.G.state) !== 'room'; i++) { await m.touchscreen.tap(c.x, c.y); await m.waitForTimeout(600); }
  await m.waitForFunction(() => window.__game.core.G.state === 'room');
  const s0 = await m.evaluate(() => window.__game.core.player.slashId);
  c = await toCss(m, 416 - 34, 208 - 34); await m.touchscreen.tap(c.x, c.y);
  await m.waitForTimeout(100);
  const s1 = await m.evaluate(() => window.__game.core.player.slashId);
  const cdb = await m.evaluate(() => window.__game.core.player.dashCd);
  c = await toCss(m, 416 - 76, 208 - 24); await m.touchscreen.tap(c.x, c.y);
  await m.waitForTimeout(100);
  const cda = await m.evaluate(() => window.__game.core.player.dashCd);
  const ms = await state(m);
  check('phone 844x390 touch: lock, betrayal card, SLASH and DASH buttons fire, no errors', s1 === s0 + 1 && cda > cdb && !ms.err && ms.s === 'room', 'slash ' + s0 + '->' + s1 + ' dashCd ' + cdb + '->' + cda + ' ' + JSON.stringify(ms));
  const targets = { slash: 34 * minBtn, dash: 30 * minBtn, lock: 26 * minBtn, tools: 24 * minBtn, roomTabs: 24 * minBtn, pause: 26 * minBtn, endingButtons: mui.choice[0].h * minBtn, pactButtons: mui.pact[0].h * minBtn, pactSeal: mui.pactGo.h * minBtn };
  const small = Object.entries(targets).filter(([k, v]) => v < 44).map(([k, v]) => k + ' ' + v.toFixed(0) + 'px');
  check('phone: every touch target at least 44 CSS px', small.length === 0, small.join(', '));

  // ---- phone portrait ----
  await m.setViewportSize({ width: 390, height: 844 });
  await m.waitForTimeout(300);
  const pp = await m.evaluate(() => ({ paused: window.__game.core.G.paused, err: window.__game.getError() }));
  check('phone portrait: game pauses and asks to turn the phone', pp.paused === true && !pp.err, JSON.stringify(pp));

  // ---- batch 7d1b: on the phone, beat Red at the throne and tap END HERE ----
  await m.setViewportSize({ width: 844, height: 390 });
  await m.waitForTimeout(300);
  const win = await m.evaluate(() => {
    const core = window.__game.core, G = core.G, p = core.player, h = core.hero, S = 1 / 60;
    G.paused = false;
    // 7d1c: Red is the 5th ranger; start a cycle-5 dungeon and enter it
    G.cycle = 5; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0); core.lockBuild(); while (G.state === 'card') { G.cardT = 1; core.input.confirm = true; core.update(S); }
    let idx = 0; while (core.chambers[idx].kind !== 'boss2') idx++;
    G.ci = idx - 1; p.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(S);
    for (let n = 0; n < 600 && G.state === 'room'; n++) {
      if (h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; }
      p.inv = 99; if (p.slashCd <= 0) { core.input.slash = true; core.input.mx = 0.3; core.input.my = 0; }
      core.update(S);
    }
    return G.state + ' ' + G.cardNext;
  });
  await m.waitForTimeout(600);
  const eb = mui.choice[1];
  c = await toCss(m, eb.x + eb.w / 2, eb.y + eb.h / 2); await m.touchscreen.tap(c.x, c.y);
  await m.waitForTimeout(200);
  const ended = await m.evaluate(() => { const G = window.__game.core.G; return G.state + ' ' + G.cardNext + ' ' + G.cardLines[0] + ' err:' + window.__game.getError(); });
  check('phone: beating Red (cycle 5) shows the ending choice and a tap on END HERE shows the end card', win === 'card choice' && ended === 'card title THE END err:', win + ' / ' + ended);

  // owner 2026-12-02 23:12: desktop keys after the PC layout reference (tests/keys_checks.js)
  await require('./keys_checks.js')({ browser, errors, check, GAME });
  await artChecks(browser, errors, page);
  await uiChecks({ browser, errors, page, check, GAME, pixelDiff });
  // E4c0b item 7 gate (tests/e4c0b_checks.js): a frame-time measurement, so it runs last, with this suite's browser and its open pages
  // closed first (control /tmp/e4c0b/crowd.js: 7 other live game pages on this 2-core runner push entries to 4.2-5.5 ms, none 2.7 ms)
  await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]);
  // PART=1 / PART=2 (a session that restarts every 20 minutes): the suite in two runs on the same build; unset = all of it
  const PART = process.env.PART || '';
  let e4c2Cpu = 'PART 2: not run';
  if (PART !== '2') {
  // E4c2 front end and music (tests/e4c2_checks.js): its own browser, pages over http, without the __noFrontEnd flag
  await require('./e4c2_checks.js')({ errors, check, GAME });
  // gate4 (owner 2026-12-05 "keep it, add CPU line"): the same journey traced once more, reported beside the gate, not gated
  e4c2Cpu = await require('./e4c2_cpu.js')(GAME);
  // E4d tutorial, ambush scenes and ending (tests/e4d_checks.js): its own browser, pages over http, without the __noFrontEnd flag
  await require('./e4d_checks.js')({ errors, check, GAME });
  // E4e1 panel 3 fixes (tests/e4e1_checks.js): Test on Hero HUD, guard banner + line, line minimum time, her build box, pause text, end card, failed requests
  await require('./e4e1_checks.js')({ errors, check, GAME });
  // E4e2 sound effects (tests/sfx_checks.js): every event plays, quiet room, one strike per beat, nodes, pause, effects volume
  await require('./sfx_checks.js')({ errors, check, GAME });
  // render audit (lead 2026-12-03, bug hunt): no canvas repainted before shown or left unshown outside the by-design list (tests/render_audit_checks.js)
  await require('./render_audit_checks.js')({ errors, check, GAME });
  // lead 2026-12-02 22:40: pixel rebuild / upload rate per moving window (tests/rebuild_checks.js)
  await require('./rebuild_checks.js')({ errors, check, GAME });
  // perf1 (audit 2026-12-05, owner 10:18): runtime perf gate in the throne fight as real play, desktop and phone (tests/perf_gate_checks.js)
  await require('./perf_gate_checks.js')({ errors, check, GAME: GAME_REAL });
  }
  if (PART !== '1') {
  // E4f continue (tests/cont_checks.js, owner 2026-12-03 12:21-12:23): device save, title resume, NEW RUN, malformed save, death-card buttons
  await require('./cont_checks.js')({ errors, check, GAME });
  // keys1 (tester 2026-12-03, keys dead on laptop): the game inside an itch-style cross-origin iframe (tests/iframe_checks.js)
  await require('./iframe_checks.js')({ errors, check, GAME: GAME_REAL });
  // ask1 (owner video 2026-12-03 14:31): phone taps turn / erase the piece under the finger (tests/touch_checks.js)
  await require('./touch_checks.js')({ errors, check, GAME: GAME_REAL });
  // kid1: the shipped settings end to end on a phone (tests/kid_checks.js)
  await require('./kid_checks.js')({ errors, check, GAME: GAME_REAL });
  // audit1 (owner 23:27): the build screen through real pointer events
  await require('./audit1_checks.js')({ errors, check, GAME: GAME_REAL });
  // it1 (owner 2026-12-04 08:51): the turn preview of an aimed piece in its own line colour (real hover, canvas pixels)
  await require('./it1_checks.js')({ errors, check, GAME: GAME_REAL });
  // fix2 (owner 2026-12-05): strip mini grid line colour; a held stick through a 0 x 0 window (tests/fix2_checks.js)
  await require('./fix2_checks.js')({ errors, check, GAME: GAME_REAL });
  // fire2 (owner 2026-12-06 21:5x): the shader fire on three.js (tests/fire2_checks.js)
  await require('./fire2_checks.js')({ errors, check, GAME: GAME_REAL });
  // fx1 (owner 2026-12-05 20:5x): trap fire flash drawn on the strike frame only (tests/fx1_checks.js)
  await require('./fx1_checks.js')({ errors, check, GAME: GAME_REAL });
  // b1 (owner 2026-12-07 22:01): the death card survives SLASH / E pressed through the death; other cards keep CARD_MIN (tests/b1_checks.js)
  await require('./b1_checks.js')({ errors, check, GAME: GAME_REAL });
  // b2 (owner 2026-12-07 22:01): the light pool darkens the room away from lights, the foot shadow, repaint only on change (tests/b2_checks.js)
  await require('./b2_checks.js')({ errors, check, GAME: GAME_REAL });
  // b5 (owner 2026-12-08 07:47): the light map on the GPU = the Canvas2D light pool's pixels; no repaint while she walks (tests/b5_checks.js)
  await require('./b5_checks.js')({ errors, check, GAME: GAME_REAL });
  // b8 (owner 2026-12-08 10:08): the approved looks: placement pop, kill flash, wall face, chamber grade, fire look + embers (tests/b8_checks.js)
  await require('./b8_checks.js')({ errors, check, GAME: GAME_REAL });
  // c5 (owner 2026-12-08 12:39 "mixed"): the corruption look A swap + B creep + C takeover on every corrupted kind (tests/c5_checks.js)
  await require('./c5_checks.js')({ errors, check, GAME: GAME_REAL });
  // P6 (2026-12-08): the menu entry uploads no texture; a menu change still repaints (tests/p6_checks.js)
  await require('./p6_checks.js')({ errors, check, GAME: GAME_REAL });
  // T1 batch 1 (owner 2026-12-09 grill): room stepper < > on the real page, desktop + phone (tests/rs1_browser_checks.js)
  await require('./rs1_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // T1 batch 3 (owner 2026-12-09): hit tint drawn exactly on the hit map (tests/t1c_browser_checks.js)
  await require('./t1c_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // T1 batch 4 (owner 2026-12-09 "Betrayal: scene only"): no card after the ambush; Hero taunts fit his box (tests/t1d_browser_checks.js)
  await require('./t1d_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // VFX passes 1-3 (T1, 2026-12-09): tells above the decoration, the betrayal throw and pit fall, the throne retake (tests/vfx1_browser_checks.js)
  await require('./vfx1_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // f1 (owner 2026-12-10): the build bark's strip, the refusal cross, her rim (tests/f1_browser_checks.js)
  await require('./f1_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // art pass integration (batch C, 2026-12-10): atlas, room layer, one strip, switch off (tests/art2_checks.js)
  await require('./art2_checks.js')({ errors, check, GAME: GAME_REAL });
  // c1 (owner 2026-12-05 22:0x): Mana Corruption drawn (a corrupted laser on his beat) (tests/c1_checks.js)
  await require('./c1_checks.js')({ errors, check, GAME: GAME_REAL });
  // c2 (owner 2026-12-05 22:0x): the Hero's Smite square drawn while it warns and burns (tests/c2_checks.js)
  await require('./c2_checks.js')({ errors, check, GAME: GAME_REAL });
  // c3 (owner 2026-12-05 22:0x): throne phase 3 holes and cracks drawn (tests/c3_checks.js)
  await require('./c3_checks.js')({ errors, check, GAME: GAME_REAL });
  // ret1 (owner 2026-12-06 00:56): Kaymuse back on her throne after each ranger, before the next build (tests/ret1_checks.js)
  await require('./ret1_checks.js')({ errors, check, GAME: GAME_REAL });
  // fp2 (owner 2026-12-10 10:28): pits, lifted floor, rim, stains, slash number, the revenge scene (tests/fp2_browser_checks.js)
  await require('./fp2_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // rg (owner 2026-12-10 15:24): the take-one-back card on a phone, the rangers' fights drawn (tests/rg_browser_checks.js)
  await require('./rg_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // hook1 (owner 2026-12-10 20:53): the five visual fixes (tests/hook1_browser_checks.js)
  await require('./hook1_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // fix1 (owner 2026-12-10 22:52): her turret never over her, the spike line fits (tests/fix1_browser_checks.js)
  await require('./fix1_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // you1 (owner 2026-12-11 00:00): a real mouse click slashes toward the pointer (tests/you1_browser_checks.js)
  await require('./you1_browser_checks.js')({ errors, check, GAME: GAME_REAL });
  // arrow1 (owner 2026-12-13 15:10): the arrow on a free path tile with its label, the Cruelty header counting down (tests/arrow1_browser.js)
  await require('./arrow1_browser.js')({ errors, check, GAME: GAME_REAL });
  // tune2 (owner 2026-12-06): a refused 3x3 tap says the rule and flashes the 3x3 frame (tests/tune2_checks.js)
  await require('./tune2_checks.js')({ errors, check, GAME: GAME_REAL });
  // 3js2: E4c0 frame cap, auto mode in real time: own browser, no other page open (tests/e4c0_checks.js frameCapAuto)
  await require('./e4c0_checks.js').frameCapAuto({ errors, check, GAME });
  await require('./e4c0b_checks.js')({ errors, check, GAME });
  }

  check('no page errors or console errors in any run', errors.length === 0, errors.slice(0, 5).join(' | '));
  let pass = 0;
  for (const r of results) { if (r.ok) pass++; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name); if (!r.ok && r.detail) console.log('     ' + r.detail); }
  console.log('E4C2 CPU (reported, not gated): ' + e4c2Cpu);
  console.log('PERF (software GPU, counts only, not real fps): ' + JSON.stringify({ frames: perf.frames, p50ms: +perf.p50.toFixed(1), p95ms: +perf.p95.toFixed(1), worstms: +perf.worst.toFixed(1), maxDrawsPerFrame: perf.maxRects, heapGrowKB: +heapGrowKB.toFixed(0) }));
  console.log('\n' + pass + ' of ' + results.length + ' browser checks pass');
  process.exitCode = pass === results.length ? 0 : 1;
  await Promise.race([browser.close(), new Promise(r => setTimeout(r, 5000))]);
  process.exit(process.exitCode);
})().catch(e => { console.error('RUNNER ERROR', e.stack); process.exit(2); });

// ---- E4a art checks. Each fails cleanly on game_before_E4a.html (no __game.art hook, no FEATURES.art switch) ----
const ART_PIECES = [['spike', 6, 5], ['turret', 14, 2], ['tar', 10, 8], ['lantern', 18, 4], ['skeleton', 12, 6], ['glyph', 20, 8], ['saw', 8, 9], ['laser', 16, 9]];
// build screen without the clock (works with time scale 0): Zigzag shape everywhere, a few pieces per room, Lock & Arm
async function lockWithPieces(pg) {
  await pg.evaluate((tries) => {
    const core = window.__game.core;
    core.G.state = 'build'; core.startBuild();
    for (let i = 0; i < 6; i++) core.setShape(i, 0);
    for (let room = 0; room < core.G.nRooms; room++) for (const [t, c, r] of tries) if (core.placeAt(room, t, c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
    core.lockBuild();
  }, ART_PIECES);
}
async function gotoKind(pg, kind) {
  await pg.evaluate((k) => {
    const c = window.__game.core;
    if (k === 'plain') { c.goNext('climb'); return; }
    let i = 0; while (c.chambers[i].kind !== k) i++;
    c.G.ci = i - 1; c.goNext('next');
  }, kind);
}
async function pixelDiff(browser, a, b) {
  const ctx = await browser.newContext();
  const pg = await ctx.newPage();
  const n = await pg.evaluate(async ([a64, b64]) => {
    async function px(s) { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }
    const A = await px(a64), B = await px(b64);
    if (A.length !== B.length) return -1;
    let d = 0; for (let i = 0; i < A.length; i += 4) if (A[i] !== B[i] || A[i + 1] !== B[i + 1] || A[i + 2] !== B[i + 2]) d++;
    return d;
  }, [a.toString('base64'), b.toString('base64')]);
  await ctx.close();
  return n;
}
async function artChecks(browser, errors, page) {
  // 1. art loads and draws a chamber, the midway boss arena and the throne
  const a = await page({ viewport: { width: 1248, height: 624 } });
  await a.waitForFunction(() => !window.__game.art || window.__game.art().state !== 'loading', null, { timeout: 60000 });
  await lockWithPieces(a);
  const seen = [];
  for (const kind of ['plain', 'boss1', 'boss2']) {
    await gotoKind(a, kind);
    await a.waitForTimeout(600);
    seen.push(await a.evaluate(() => ({ kind: window.__game.core.room.kind, spr: window.__game.stats.spr, err: window.__game.getError() })));
  }
  const ast = await a.evaluate(() => window.__game.art ? window.__game.art() : null);
  check('E4a art: all atlases load and a chamber, the midway boss and the throne draw sprites with no errors (sprites per frame: ' + seen.map(x => x.kind + ' ' + x.spr).join(', ') + ')',
    !!ast && ast.state === 'loaded' && seen.map(x => x.kind).join() === 'plain,boss1,boss2' && seen.every(x => x.spr >= 2 && !x.err), JSON.stringify(ast) + ' ' + JSON.stringify(seen));

  // 2. switch off: same canvas pixels as game_before_E4a.html for the same frozen scenes (chamber 1 and the throne after 1.5 s of game time)
  const src = fs.readFileSync(GAME, 'utf8');
  // E4b added FEATURES.ui after art: with it on the climb HUD is the E3 one, so this E4a comparison turns both switches off
  // (the E4b checks compare ui off against game_before_E4b.html on their own)
  // E4e1 fix 9 (owner 2026-12-03 00:42, game changed on purpose): monsters no longer spawn on covered tiles (the throne's ring moves its arena
  // pieces), so the old spawn tiles are switched back here too (CONFIG.SPAWN_SAFE); this check is about the art switch
  const offSrc = require('./cmp_copy.js').spawnOff(src).replace('art: true }', 'art: false }').replace('art: true, ui: true }', 'art: false, ui: false }').replace('art: true, ui: false }', 'art: false, ui: false }').replace('SPAWN_SAFE: true,', 'SPAWN_SAFE: false,');
  const offOk = offSrc !== src;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e4a-'));
  // 3js1: copies staged here load lib/three.min.js like the real build (without it a GL build falls back to Canvas2D and logs a missing file)
  if (fs.existsSync(path.join(path.dirname(GAME), 'lib'))) fs.symlinkSync(path.join(path.dirname(GAME), 'lib'), path.join(tmp, 'lib'));
  const offFile = path.join(tmp, 'art_off.html');
  fs.writeFileSync(offFile, offSrc);
  async function frozen(file) {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    // the game seeds its dice from Math.random when the seed is 0: pin it so both pages roll the same rooms
    await ctx.addInitScript(() => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push(String(e)));
    pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await pg.goto('file://' + file);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await pg.waitForFunction(() => !window.__game.art || window.__game.art().state !== 'loading', null, { timeout: 60000 });
    await pg.evaluate(() => window.__game.setTimeScale(0));
    await lockWithPieces(pg);
    const out = [];
    for (const kind of ['plain', 'boss2']) {
      await gotoKind(pg, kind);
      await pg.evaluate(() => {
        const c = window.__game.core;
        for (let n = 0; n < 90; n++) c.update(c.cfg.STEP);
        for (const o of [c.player, c.hero].concat(c.enemies, c.shots)) { o.px = o.x; o.py = o.y; }
      });
      await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
      out.push(await pg.locator('canvas').screenshot());
    }
    await ctx.close();
    return out;
  }
  const offShots = offOk ? await frozen(offFile) : [];
  const befA = fs.existsSync(path.join(__dirname, '..', 'game_before_E4a.html')) ? path.join(__dirname, '..', 'game_before_E4a.html') : path.join(__dirname, 'game_before_E4a.html');
  // E4e3: the old build with the new shapes and the retuned values swapped in (tests/cmp_copy.js)
  const befAFile = path.join(tmp, 'before_e4a.html');
  fs.writeFileSync(befAFile, require('./cmp_copy.js').oldWithNew(fs.readFileSync(befA, 'utf8'), src));
  const befShots = await frozen(befAFile);
  const diffs = [];
  for (let i = 0; i < offShots.length; i++) diffs.push(offShots[i].equals(befShots[i]) ? 0 : await pixelDiff(browser, offShots[i], befShots[i]));
  // control: the same frozen chamber with the art on must differ, or the comparison proves nothing
  const onShots = offOk ? await frozen(GAME) : [];
  const ctrl = onShots.length ? await pixelDiff(browser, onShots[0], befShots[0]) : 0;
  check('E4a art: switch off draws exactly what game_before_E4a.html draws (chamber 1 and the throne, frozen scene, canvas pixels; control: art on differs by ' + ctrl + ' px)', offOk && diffs.length === 2 && diffs.every(x => x === 0) && ctrl > 1000,
    offOk ? 'differing px per scene: ' + diffs.join(', ') + ' control ' + ctrl : 'no FEATURES.art switch in ' + path.basename(GAME));

  // 3. one atlas blocked: retry, then the old boxes for that load, no errors, the game plays
  const BLOCK = 'tiles_c_atlas.png';
  const bdir = path.join(tmp, 'blocked');
  fs.mkdirSync(path.join(bdir, 'assets'), { recursive: true });
  fs.copyFileSync(GAME, path.join(bdir, 'game.html'));
  if (fs.existsSync(path.join(path.dirname(GAME), 'lib'))) fs.symlinkSync(path.join(path.dirname(GAME), 'lib'), path.join(bdir, 'lib'));
  const adir = path.join(path.dirname(GAME), 'assets');
  // E4c2: assets/ now holds the scene/ folder too: folders are copied whole (fs.cpSync), files as before
  if (fs.existsSync(adir)) for (const f of fs.readdirSync(adir)) if (f !== BLOCK) fs.cpSync(path.join(adir, f), path.join(bdir, 'assets', f), { recursive: true });
  const bctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const bp = await bctx.newPage();
  const berr = [];
  bp.on('pageerror', e => berr.push(String(e)));
  bp.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) berr.push(m.text()); });
  await bp.goto('file://' + path.join(bdir, 'game.html'));
  await bp.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  const bst = await bp.waitForFunction(() => window.__game.art && window.__game.art().state !== 'loading', null, { timeout: 60000 }).then(() => bp.evaluate(() => window.__game.art())).catch(() => null);
  await bp.keyboard.press('Enter');
  await bp.waitForFunction(() => window.__game.core.G.state === 'build');
  await bp.evaluate(() => { const core = window.__game.core; core.lockBuild(); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(1 / 60); } });
  await bp.waitForFunction(() => window.__game.core.G.state === 'room');
  await bp.waitForTimeout(300);
  const bx0 = await bp.evaluate(() => window.__game.core.player.x);
  await bp.keyboard.down('KeyD'); await bp.waitForTimeout(500); await bp.keyboard.up('KeyD');
  const bfin = await bp.evaluate(() => ({ x: window.__game.core.player.x, spr: window.__game.stats.spr, rects: window.__game.stats.rects, s: window.__game.core.G.state, err: window.__game.getError() }));
  await bctx.close();
  check('E4a art: one atlas blocked (' + BLOCK + '): retried, then the old boxes for that load, no errors, game playable (D moves the Demon Lord)',
    !!bst && bst.state === 'fallback' && /tiles_c/.test(bst.failed) && bfin.spr === 0 && bfin.rects > 10 && !bfin.err && bfin.x > bx0 + 10 && berr.length === 0,
    JSON.stringify(bst) + ' ' + JSON.stringify(bfin) + ' x0 ' + bx0 + ' ' + berr.slice(0, 3).join(' | '));

  // 4. figures: every guard model (plus warn, flash, the faded Wraith, the broken Crusader and the Grabber cage) drawn from the figures atlas, no boxes
  const f = await page({ viewport: { width: 1248, height: 624 } });
  await f.waitForFunction(() => !window.__game.art || window.__game.art().state !== 'loading', null, { timeout: 60000 });
  await lockWithPieces(f);
  await gotoKind(f, 'plain');
  await f.waitForTimeout(300);
  await f.evaluate(spawnAllFigures);
  await f.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const fs4 = await f.evaluate(() => ({ art: window.__game.art ? window.__game.art() : null, on: window.__game.core.enemies.filter(e => e.on).length, fig: window.__game.stats.fig, spr: window.__game.stats.spr, kind: window.__game.core.room.kind, err: window.__game.getError() }));
  check('E4a art: figures drawn from the figures atlas in a chamber with guards (every model, warn, flash, faded Wraith, broken Crusader, Grabber cage): figure sprites ' + fs4.fig + ' = guards on ' + fs4.on + ', no boxes, no errors',
    !!fs4.art && fs4.art.state === 'loaded' && fs4.art.figs === 12 && fs4.kind === 'plain' && fs4.on >= 14 && fs4.fig === fs4.on && !fs4.err, JSON.stringify(fs4));
}

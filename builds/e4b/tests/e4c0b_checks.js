require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// E4c0b item 7 gate: worst frame callback under 4 ms on the first build frame and on every room entry (plain, remix, boss1, boss2),
// fresh page, phone 844x390 dpr 3, frame cap locked at 60, two cycles. Each entry is measured from the callback whose logic changed the
// scene (state or room.version) to the first callback after it that drew. Scene changes run inside core.update, as in play (lock,
// card confirm, exit to the next chamber). Also: every title frame that ran a JIT warm-up step stays under 4 ms, and the warm-up is
// done before the first tap. Fails cleanly on game_before_E4c0b.html (no coreWarm hook).
// Hunt 2026-12-03 (item 1): the limit applies to each frame's main-thread CPU time (Chrome trace, FireAnimationFrame thread time), not
// its wall time: on this 2-vCPU VM the host takes the CPU away for 2-12 ms at random (control: a page doing a fixed 1.5 ms of arithmetic
// per frame had frames over 4 ms in 12 of 12 runs; the failing game entries had 1.3-2.1 ms CPU in 4.7-5.9 ms wall). Wall time is still
// reported. A frame the trace cannot match fails the check.
// Called from tests/ui_checks.js; standalone: node tests/e4c0b_checks.js [game.html]
const path = require('path');

const LIMIT = 4;
// time on the title after the warm-up is done, before the tap, ms
const TITLE_MS = 1000;
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
// pieces placed in every build room before the lock (the relocation search then has real work), erased again when red
const PIECES = [['spike', 6, 5], ['turret', 14, 2], ['lantern', 18, 4], ['skeleton', 12, 6], ['saw', 8, 9], ['tesla', 10, 3], ['laser', 16, 8]];
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
// per loop callback into preallocated arrays (no allocation per frame, so the recorder adds no garbage): ms, state index, room.version,
// draws, warm-up step
const REC = `(function () {
  var N = 20000, R = window.__cbR = { n: 0, ms: new Float64Array(N), st: new Int8Array(N), rv: new Int32Array(N), dr: new Int32Array(N), wm: new Int16Array(N), ts: new Float64Array(N), t0: new Float64Array(N), mk: 0, names: [] };
  var o = window.requestAnimationFrame.bind(window), q = [null, null, null, null, null, null, null, null], qa = [null, null, null, null, null, null, null, null], qn = 0, ask = false;
  function rec(cb, ts) { var t0 = performance.now(); if (!R.mk) { R.mk = performance.now(); performance.mark('e4c0b-rec0'); } cb(ts); var t1 = performance.now(), g = window.__game;
    if (g && R.n < N) { var s = g.core.G.state, k = R.names.indexOf(s); if (k < 0) { k = R.names.length; R.names.push(s); }
      R.ms[R.n] = t1 - t0; R.st[R.n] = k; R.rv[R.n] = g.core.room.version; R.dr[R.n] = g.stats.draws; R.wm[R.n] = g.coreWarm ? g.coreWarm() : -2; R.ts[R.n] = ts; R.t0[R.n] = t0; R.n++; } }
  // the game's loop callback (named frame) is timed; other callers (the test driver's polls) just run
  function tick(ts) { ask = false; var n = qn; for (var i = 0; i < n; i++) { qa[i] = q[i]; q[i] = null; } qn = 0;
    for (var j = 0; j < n; j++) { var cb = qa[j]; qa[j] = null; if (cb.name === 'frame') rec(cb, ts); else cb(ts); } }
  window.requestAnimationFrame = function (cb) { if (qn < 8) q[qn++] = cb; if (!ask) { ask = true; o(tick); } return qn; };
})();`;
// the recorder's arrays as rows [ms, state, room.version, draws, warm step, rAF time stamp]
const ROWS = '(function () { var R = window.__cbR, F = []; for (var i = 0; i < R.n; i++) F.push([R.ms[i], R.names[R.st[i]], R.rv[i], R.dr[i], R.wm[i], R.ts[i], R.t0[i]]); return F; })()';

async function gate(browser, GAME, errors) {
  const others = browser.contexts().reduce((n, c) => n + c.pages().length, 0);
  const ctx = await browser.newContext(PHONE);
  await ctx.addInitScript({ content: CAP60 });
  // E4c2: the measured entries are the build screen and the rooms; the front end (splash, menu, intro) has its own gate in e4c2_checks.js
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  await ctx.addInitScript({ content: REC });
  const pg = await ctx.newPage();
  // main-thread CPU time per frame: the trace's FireAnimationFrame events carry thread time (tdur)
  await browser.startTracing(pg, { categories: ['devtools.timeline', 'blink.user_timing'] });
  pg.on('pageerror', (e) => errors.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await pg.goto('file://' + GAME);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
  const hasHook = await pg.evaluate(() => !!window.__game.coreWarm);
  // E4C0B_MEASURE=1: measure a build without the hook too (the before numbers), the check still fails
  if (!hasHook && !process.env.E4C0B_MEASURE) { await ctx.close(); return { err: 'no coreWarm hook' }; }
  if (!hasHook) await pg.waitForTimeout(2500);
  else await pg.waitForFunction(() => window.__game.coreWarm() === -1, null, { timeout: 20000 }).catch(() => {});
  const warmAt = await pg.evaluate(() => performance.now());
  const gl = await pg.evaluate(() => !!(window.__game.glx && window.__game.glx.isGL));
  // the title as a player sees it for a moment (its own title-time layer jobs finish too), then the tap
  await pg.waitForTimeout(TITLE_MS);
  const warm = await pg.evaluate((ROWS) => {
    // while the warm-up runs (first step to done): the worst frame callback and the worst gap between frames (a warm-up step in idle
    // time that overran would push the next frame out)
    const F = eval(ROWS), top = []; let worst = 0, gap = 0, n = 0, prev = 0, done = -1, first = -1;
    for (let i = 1; i < F.length; i++) {
      const s = F[i][4];
      if (s !== prev) { n++; if (first < 0) first = i; }
      if (first >= 0 && done < 0) { top.push([s, +F[i][0].toFixed(2), +(F[i][5] - F[i - 1][5]).toFixed(1)]); if (F[i][0] > worst) worst = F[i][0]; if (F[i][5] - F[i - 1][5] > gap) gap = F[i][5] - F[i - 1][5]; }
      if (s === -1 && done < 0) done = i;
      prev = s;
    }
    top.sort((a, b) => b[1] - a[1]);
    return { steps: n, worst: worst, gap: gap, frames: done - first, top: top.slice(0, 4), at: 0, step: window.__game.coreWarm ? window.__game.coreWarm() : -2 };
  }, ROWS);
  warm.at = Math.round(warmAt);
  // 3js3: proof the room draw warm-up ran on the title (1 + the quads it drew; 0 = not run, undefined hook = an older build)
  warm.roomWarm = await pg.evaluate(() => (window.__game.roomWarm ? window.__game.roomWarm() : 0));
  // scene changes run inside the logic step (window.__act), as the exit / card / lock taps do in play
  await pg.evaluate(() => { const c = window.__game.core, ou = c.update; c.update = function (dt) { if (window.__act) { const a = window.__act; window.__act = null; a(c); } ou(dt); }; });
  const act = async (f, arg) => { await pg.evaluate(([src, a]) => { const fn = new Function('c', 'a', src); window.__act = (c) => fn(c, a); }, [f, arg]); await pg.waitForTimeout(700); };
  const entries = [];
  const mark = async () => pg.evaluate(() => window.__cbR.n);
  async function entry(name, from) {
    const r = await pg.evaluate(([from, ROWS]) => {
      const F = eval(ROWS);
      for (let i = Math.max(1, from); i < F.length; i++) {
        if (F[i][1] === F[i - 1][1] && F[i][2] === F[i - 1][2]) continue;
        let w = F[i][0], j = i + 1;
        for (; j < F.length; j++) { if (F[j][0] > w) w = F[j][0]; if (F[j][3] > F[i][3] || j >= i + 6) break; }
        return { worst: w, frames: j - i + 1, state: F[i][1], ms: F.slice(i, j + 1).map((x) => +x[0].toFixed(2)), t0: F.slice(i, j + 1).map((x) => x[6]) };
      }
      return null;
    }, [from, ROWS]);
    entries.push(Object.assign({ name }, r || { worst: 99, frames: 0, state: 'none' }));
  }
  const bb = await pg.locator('canvas').boundingBox();
  const place = 'const P = a; for (let ri = 0; ri < c.G.nRooms; ri++) { for (const q of P) c.placeAt(ri, q[0], q[1], q[2]); const L = c.layouts[ri]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(ri, "erase", L.pieces[i].c, L.pieces[i].r); while (L.np && !c.layoutOk(L)) c.placeAt(ri, "erase", L.pieces[0].c, L.pieces[0].r); } c.G.uiVersion++;';
  const jump = 'let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== a) i++; c.G.ci = i - 1; c.goNext("next");';
  for (let cyc = 1; cyc <= 2; cyc++) {
    let m = await mark();
    if (cyc === 1) { await pg.touchscreen.tap(bb.x + bb.width / 2, bb.y + bb.height * 0.72); await pg.waitForTimeout(700); }
    else await act('c.goNext("cycle");');
    await entry('build ' + cyc, m);
    await act(place, PIECES);
    await act('c.lockBuild();');
    m = await mark();
    // audit1 (shipped settings): the short betrayal cards before the last go by here; the last card's confirm is left to a real frame (the entry measured)
    await act('while (c.G.state === "card" && c.G.cardNext === "cardq") { c.G.cardT = 9; c.input.confirm = true; c.update(1 / 60); } c.G.cardT = 9; c.input.confirm = true;');
    await entry('plain ' + cyc, m);
    for (const k of ['remix', 'boss1', 'boss2']) { m = await mark(); await act(jump, k); await entry(k + ' ' + cyc, m); }
  }
  const mk = await pg.evaluate(() => window.__cbR.mk);
  const T = JSON.parse((await browser.stopTracing()).toString());
  const tev = T.traceEvents || T, thr = {};
  for (const e of tev) if (e.ph === 'M' && e.name === 'thread_name') thr[e.pid + ':' + e.tid] = e.args.name;
  const m0 = tev.find((e) => e.name === 'e4c0b-rec0');
  const raf = tev.filter((e) => e.ph === 'X' && e.name === 'FireAnimationFrame' && thr[e.pid + ':' + e.tid] === 'CrRendererMain');
  for (const e of entries) {
    e.wall = e.worst; e.cpu = [];
    for (const t of e.t0 || []) {
      const ts = m0 ? m0.ts + (t - mk) * 1000 : NaN; let b = null;
      for (const a of raf) if (Math.abs(a.ts - ts) < 2000 && (!b || Math.abs(a.ts - ts) < Math.abs(b.ts - ts))) b = a;
      e.cpu.push(b && b.tdur !== undefined ? +(b.tdur / 1000).toFixed(2) : NaN);
    }
    // the gated value: the worst frame CPU time (a frame with no trace match is NaN and fails)
    e.worst = e.cpu.length ? Math.max(...e.cpu.map((x) => (x === x ? x : 99))) : 99;
  }
  await ctx.close();
  return { warm, entries, others, gl };
}

// the gate runs in a browser of its own: pages other checks left open keep running their loops on this 2-core runner (control,
// /tmp/e4c0b/crowd.js: the same build with 7 other game pages open 4.2-5.5 ms, with none 2.7 ms)
async function run(o) {
  const { errors, check, GAME } = o;
  const e0 = errors.length;
  const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const r = await gate(browser, GAME, errors);
  await browser.close();
  if (r.err || r.warm.step === -2) { check('E4c0b item 7 gate: worst frame callback < ' + LIMIT + ' ms on build and room entries', false, r.err || 'no coreWarm hook'); return r; }
  const bad = r.entries.filter((e) => !(e.worst < LIMIT) || e.frames < 2);
  const worst = Math.max(...r.entries.map((e) => e.worst));
  const list = r.entries.map((e) => e.name + ' ' + e.worst.toFixed(1) + (e.wall > e.worst + 1 ? ' (wall ' + e.wall.toFixed(1) + ')' : '')).join(', ');
  check('E4c0b item 7 gate: worst frame callback CPU time < ' + LIMIT + ' ms on the first build frames and every room entry, 2 cycles (worst ' + worst.toFixed(2) + ' ms: ' + list + '); ' +
    'other open pages ' + r.others + '; JIT warm-up done ' + r.warm.at + ' ms after page start, over ' + r.warm.frames + ' title frames: worst callback ' + r.warm.worst.toFixed(2) + ' ms, worst frame gap ' + r.warm.gap.toFixed(1) + ' ms',
  bad.length === 0 && r.warm.step === -1 && r.warm.worst < LIMIT && r.warm.gap < 25 && errors.length === e0,
  bad.map((e) => e.name + ' ' + e.state + ' frames ' + e.frames + ' cpu ' + JSON.stringify(e.cpu) + ' wall ' + JSON.stringify(e.ms)).join('; ') + ' warm ' + JSON.stringify(r.warm) + ' errors ' + errors.slice(e0).join(' | '));
  check('E4c0b 3js3 room draw warm-up ran on the title before the first room (roomWarm ' + r.warm.roomWarm + ', three.js ' + r.gl + ')', r.warm.roomWarm > 0 || r.gl === false, 'roomWarm ' + r.warm.roomWarm);
  return r;
}
module.exports = run;

if (require.main === module) {
  (async () => {
    const errors = [];
    let pass = 0, n = 0;
    const check = (name, ok, detail) => { n++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n  ' + detail)); };
    const r = await run({ errors, check, GAME: path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')) });
    if (r && r.warm) console.log('  warm-up slowest frames [step, ms, gap]: ' + JSON.stringify(r.warm.top));
    if (r && r.entries) for (const e of r.entries) console.log('  ' + e.name.padEnd(9) + ' worst cpu ' + e.worst.toFixed(2) + ' ms over ' + e.frames + ' frames, cpu ' + JSON.stringify(e.cpu) + ' wall ' + JSON.stringify(e.ms));
    console.log(pass + ' of ' + n + ' checks pass');
    process.exit(pass === n ? 0 : 1);
  })();
}

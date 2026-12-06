require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// E4d checks: tutorial (E4c-T), ambush scenes and the ending (E4d). Pages are served over http from the game's folder (scenes read
// pixels, which a file:// page cannot), frame cap locked at 60, WITHOUT window.__noFrontEnd. Each check fails cleanly on
// game_before_E4d.html (no __game.scene / __game.tut hooks). Called from tests/browser.js; standalone: node tests/e4d_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const PW = '/opt/npm-tools/node_modules/playwright';
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const DESK = { viewport: { width: 1248, height: 624 } };
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const LIMIT = 4;
// the 13 approved lines (owner 12:09), verbatim; it1 (owner 2026-12-04 08:51 "replace all it with other words"): tut3/4/6/7/11/13 reworded without "it"
const TUT = ['Four rooms. Four chances for the Hero to trip on something I paid for.',
  'Spikes, minions, machines. Pick one. Choice is an illusion, but go on.',
  'He walks this line. Put the pain there. Anywhere else is interior decorating.',
  // teach1 (owner 2026-12-06 20:0x "change" -> the rewrite): red is a piece that walls off his path
  'Red ghost: that piece walls off his path. No path, no pain.',
  "Cruelty has a budget. I'm evil, not made of money.",
  'The tiles flash where the pain lands. Memorise them. Someone will need to.',
  "Test the room on a dummy Hero. He won't complain. The real one never shuts up.",
  'Lock and Arm. Then he arrives, and everything goes perfectly. Ha.',
  "My own dungeon. Fine. I'll walk.",
  // owner 2026-12-03 00:50 (E4e1): 'projectiles'
  'Slash. Works on minions, projectiles and my last shred of dignity.',
  'Dash through the worst of the traps. Gracefully. Mostly.',
  "The fire doesn't care who built the place. Neither do I. Keep moving.",
  'The door opens on the beat. Miss the beat, wait for the next one. Story of my life.'];
// per frame callback: ms, scene index, state (entry gate and scene windows); preallocated, no garbage per frame
const REC = `(function () {
  var N = 30000, R = window.__sR = { n: 0, ms: new Float64Array(N), sc: new Int8Array(N), st: new Int8Array(N), hurtOnLine: 0, lineOff: 0, ex: '', hp: -1, tu: -1, gs: '' };
  var o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (cb.name !== 'frame') return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts);
    var g = window.__game; if (!g || R.n >= N) return; R.ms[R.n] = performance.now() - t0; R.sc[R.n] = g.core.G.scene === undefined ? -2 : g.core.G.scene;
    R.st[R.n] = g.core.G.state === 'card' ? 1 : g.core.G.state === 'build' ? 2 : 0; R.n++;
    // hunt 2026-12-03 invariants (every frame, every page): no heart lost while a chamber line was up; no chamber line up outside the room (build lines may stay up over the test card)
    var G = g.core.G, s = G.state;
    if (R.tu >= 0 && R.gs === 'room' && G.hearts < R.hp) { R.hurtOnLine++; if (!R.ex) R.ex = 'heart lost on line ' + R.tu + ' at room.t ' + g.core.room.t.toFixed(2); }
    if (G.tut >= g.core.TUT_BUILD && s !== 'room') { R.lineOff++; if (!R.ex) R.ex = 'chamber line ' + G.tut + ' up in state ' + s; }
    R.hp = G.hearts; R.tu = G.tut; R.gs = s; }); };
})();`;

function serve(dir) {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const f = path.join(dir, u === '/' ? name : u);
      if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
}

module.exports = async function e4dChecks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const html = fs.readFileSync(GAME, 'utf8');
  const BASE = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { TEXT, CONFIG };')();
  const TEXT = BASE.TEXT, U = BASE.CONFIG.UI, CAP = BASE.CONFIG.TUT ? BASE.CONFIG.TUT.CAP : 13, SR = BASE.CONFIG.STICK_R;
  // where the touch controls are drawn (UI.STICK, UI.SLASH_AT, UI.DASH_AT, disc radius UI.BTN_R) and the desktop caps on them
  const capR = (c) => [c[0] - (CAP >> 1), c[1] - (CAP >> 1), CAP, CAP];
  const DATA = JSON.parse(fs.readFileSync(path.join(dir, 'assets/scene/ambush_scripts.json'), 'utf8'));
  const NAMES = Object.keys(DATA.scripts);
  const expectFor = (c) => NAMES.indexOf(c <= 9 ? DATA.cycle_script[String(c)] : DATA.self_rotation[(c - 10) % 3]);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const srv = await serve(dir);
  // a block that throws (the old build has no hooks) fails its remaining checks instead of stopping the run
  let nChecks = 0;
  const check0 = check;
  check = function (n, ok, d) { nChecks++; check0(n, ok, d); };
  async function safe(label, n, fn) {
    const before = nChecks;
    try { await fn(); } catch (e) { for (let i = nChecks - before; i < n; i++) check('E4d ' + label + ' (' + (i + 1) + ' of ' + n + ')', false, 'runner: ' + String(e && e.message || e).slice(0, 160)); }
  }
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  async function open(opts, init) {
    const ctx = await browser.newContext(opts || DESK);
    await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: REC });
    if (init) await ctx.addInitScript({ content: init });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    // scenes ready (their prep runs in idle time after the front end is in); on the old build this just times out
    await pg.waitForFunction(() => window.__game.scene && window.__game.scene().state === 'ready' && window.__game.fe().on, null, { timeout: 15000 }).catch(() => {});
    return { pg, ctx, errs };
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  const tut = (pg) => ev(pg, () => (window.__game.tut ? window.__game.tut() : null));
  const scn = (pg) => ev(pg, () => (window.__game.scene ? window.__game.scene() : null));
  async function key(pg, k, ms) { await pg.keyboard.press(k); await pg.waitForTimeout(ms || 120); }
  async function click(pg, x, y) { const b = await pg.locator('canvas').boundingBox(); await pg.mouse.click(b.x + x * b.width / 416, b.y + y * b.height / 208); await pg.waitForTimeout(150); }
  // is the tutorial colour (#fff2a8: the frame, or the route dots) on the main canvas in the target rectangle grown by its 2 px frame
  // (tried over a few flash phases)
  async function flashAt(pg, r) {
    for (let k = 0; k < 8; k++) {
      const hit = await ev(pg, (rr) => {
        const c = document.getElementById('c'), g = c.getContext('2d'), kk = window.__game.k(), f = 2;
        const x0 = Math.max(0, Math.floor((rr[0] - f) * kk)), y0 = Math.max(0, Math.floor((rr[1] - f) * kk));
        const w = Math.min(c.width - x0, Math.ceil((rr[2] + 2 * f) * kk)), h = Math.min(c.height - y0, Math.ceil((rr[3] + 2 * f) * kk));
        const d = g.getImageData(x0, y0, w, h).data;
        let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 242 && d[i + 2] === 168) n++;
        return n;
      }, r);
      if (hit > 0) return true;
      await pg.waitForTimeout(45);
    }
    return false;
  }
  const inside = (r, x, y, w, h) => !!r && x >= r[0] - 0.01 && y >= r[1] - 0.01 && x + w <= r[0] + r[2] + 0.01 && y + h <= r[1] + r[3] + 0.01;

  // 1. her 13 lines: TEXT keys tut1..tut13 verbatim, each in her box (at most 2 lines of at most 380 px)
  await safe('tutorial texts', 1, async () => {
    const { pg, ctx, errs } = await open();
    const t = await tut(pg);
    const bad = [];
    for (let i = 0; i < 13; i++) {
      if (TEXT['tut' + (i + 1)] !== TUT[i]) bad.push('TEXT.tut' + (i + 1) + ' missing or changed');
      if (!t || (t.a[i] + (t.b[i] ? ' ' + t.b[i] : '')) !== TUT[i]) bad.push('box ' + (i + 1) + ' text');
      if (!t || !(t.w[i] <= 380)) bad.push('line ' + (i + 1) + ' width ' + (t && t.w[i]));
    }
    check('E4d tutorial: the 13 TEXT keys tut1-tut13 hold the approved lines verbatim and each fits her box (2 lines of 380 px; widest ' + (t ? Math.max(...t.w) : '-') + ' px)', bad.length === 0, bad.slice(0, 4).join(' | '));
    errors.push(...errs); await ctx.close();
  });

  // 2-5. new player, desktop: each line flashes what it names (rectangle + frame pixels), advances on the action, a skipped red line,
  // the first chamber's fire held while a line is up
  await safe('tutorial lines, actions and the held fire', 4, async () => {
    const { pg, ctx, errs } = await open();
    const rectBad = [], actBad = [], seq = [];
    // E4e3: the new shapes leave no tile where a piece threatens nothing (no red frame line); the reference room is the pre-E4e3 Zigzag
    await ev(pg, () => { window.__game.core.goNext('build'); (function (k) { const m = k.shapeMask[0]; m.fill(0); [[8, 1, 9, 7], [16, 4, 17, 10]].forEach(function (q) { for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; }); for (let i = 0; i < 6; i++) k.setShape(i, 0); })(window.__game.core); });
    await pg.waitForTimeout(300);
    const exp = await ev(pg, () => { const u = window.__game.core.ui; return { tabs: u.tabs, cats: u.cats, test: u.test, lock: u.lock, grid: u.grid }; });
    const rectOk = async (i, test) => { const t = await tut(pg); const ok = !!t && t.line === i && test(t.rect) && await flashAt(pg, t.rect); if (!ok) rectBad.push('line ' + (i + 1) + ' ' + JSON.stringify(t && t.rect) + ' line ' + (t && t.line)); seq.push(t && t.line); return t; };
    // line 1: the room tabs (all four), then a click on Room 2 moves her on
    await rectOk(0, (r) => [0, 1, 2, 3].every((j) => inside(r, exp.tabs[j].x, exp.tabs[j].y, exp.tabs[j].w, exp.tabs[j].h)));
    await click(pg, exp.tabs[1].x + 20, exp.tabs[1].y + 12);
    let s = await ev(pg, () => ({ line: window.__game.core.G.tut, room: window.__game.core.G.buildRoom }));
    if (s.line !== 1 || s.room !== 1) actBad.push('tab click: line ' + s.line + ' room ' + s.room);
    // line 2: the category tabs; key 8 (Myst) moves her on
    await rectOk(1, (r) => [0, 1, 2].every((j) => inside(r, exp.cats[j].x, exp.cats[j].y, exp.cats[j].w, exp.cats[j].h)));
    await key(pg, 'Digit8');
    s = await ev(pg, () => ({ line: window.__game.core.G.tut, cat: window.__game.core.G.cat }));
    if (s.line !== 2 || s.cat !== 1) actBad.push('key 8: line ' + s.line + ' cat ' + s.cat);
    // line 3: the route (every route tile in the grid view inside); a piece that threatens nothing is placed (her action: a piece)
    const route = await ev(pg, () => { const c = window.__game.core, L = c.layouts[c.G.buildRoom], g = c.ui.grid, BT = c.cfg.BUILD_TILE, o = [];
      for (let k = 0; k < L.route.length; k++) if (L.route[k]) { const x = g.ox + (k % 26) * BT, y = g.oy + Math.floor(k / 26) * BT; if (x >= g.x && y >= g.y && x + BT <= g.x + g.w && y + BT <= g.y + g.h) o.push([x, y, BT]); } return o; });
    await rectOk(2, (r) => route.length > 0 && route.every((q) => inside(r, q[0], q[1], q[2], q[2])));
    await pg.screenshot({ path: path.join(dir, 'shots', 'e4d_tut_build_line3.png') });
    // path1: the red-frame line needs a red piece, which exists only with the threat rule (LEGAL_ANY off); this tutorial run checks that path
    const red = await ev(pg, () => { const c = window.__game.core, G = c.G, L = c.layouts[G.buildRoom]; c.cfg.LEGAL_ANY = false;
      for (let r = 1; r < 11; r++) for (let cc = 3; cc < 23; cc++) { if (c.placeAt(G.buildRoom, 'drone', cc, r) !== '') continue; if (!L.pieces[L.np - 1].ok) return [cc, r]; c.placeAt(G.buildRoom, 'erase', cc, r); }
      return null; });
    await pg.waitForTimeout(150);
    s = await ev(pg, () => ({ line: window.__game.core.G.tut }));
    if (!red || s.line !== 3) actBad.push('red piece ' + JSON.stringify(red) + ': line ' + s.line);
    // line 4: the red piece
    const rp = await ev(pg, () => { const c = window.__game.core, L = c.layouts[c.G.buildRoom], k = c.redPiece(); if (k < 0) return null; const p = L.pieces[k], BT = c.cfg.BUILD_TILE; return [c.ui.grid.ox + p.c * BT, c.ui.grid.oy + p.r * BT, BT]; });
    await rectOk(3, (r) => !!rp && inside(r, rp[0], rp[1], rp[2], rp[2]));
    await key(pg, 'Enter');
    // line 5: the cruelty bar (bar under the header, W - 4 - 90 .. W - 4, y 18-22)
    await rectOk(4, (r) => inside(r, 322, 18, 90, 4));
    await key(pg, 'Enter');
    // line 6: the pattern strip; line 7: Test on Hero (its click moves her on); line 8: Lock & Arm
    await rectOk(5, (r) => inside(r, 106, 171, 204, 35));
    // the red piece goes (Test on Hero needs a legal room); this line has no action of its own, so it stays up
    await ev(pg, (rr) => { const c = window.__game.core; if (rr) c.placeAt(c.G.buildRoom, 'erase', rr[0], rr[1]); }, red);
    await pg.waitForTimeout(100);
    await key(pg, 'Enter');
    await rectOk(6, (r) => inside(r, exp.test.x, exp.test.y, exp.test.w, exp.test.h));
    await click(pg, exp.test.x + 50, exp.test.y + 15);
    // ask1: the click opens the confirm window (her line waits); START TEST runs the test and moves her on
    const askT = await ev(pg, () => window.__game.core.G.choiceKind + ' ' + window.__game.core.G.tut);
    if (askT !== 'test 6') actBad.push('test click: window ' + askT);
    await pg.waitForTimeout(500);
    { const ch = await ev(pg, () => window.__game.core.ui.choice[0]); await click(pg, ch.x + 60, ch.y + 15); }
    s = await ev(pg, () => ({ line: window.__game.core.G.tut, st: window.__game.core.G.state }));
    if (s.line !== 7 || s.st !== 'test') actBad.push('test click: line ' + s.line + ' state ' + s.st);
    // Enter ends the test run (its result card), Enter again (after CARD_MIN) back to the build screen: her Lock & Arm line is still up
    await key(pg, 'Enter', 100);
    await pg.waitForFunction(() => window.__game.core.G.state === 'card' && window.__game.core.G.cardT >= window.__game.core.cfg.CARD_MIN, null, { timeout: 5000 }).catch(() => {});
    await key(pg, 'Enter', 300);
    await rectOk(7, (r) => inside(r, exp.lock.x, exp.lock.y, exp.lock.w, exp.lock.h));
    const lockSt = await ev(pg, () => window.__game.core.G.state);
    await key(pg, 'Enter');
    s = await ev(pg, () => ({ line: window.__game.core.G.tut, done: window.__game.core.G.tutDone, st: window.__game.core.G.state }));
    if (s.line !== -1 || s.done !== 1 || s.st !== 'build' || lockSt !== 'build') actBad.push('Enter on line 8: line ' + s.line + ' done ' + s.done + ' state ' + s.st + ' (Enter must not lock while she talks)');
    const stored = await ev(pg, () => { try { return localStorage.getItem('tgiootgy.tut'); } catch (e) { return 'err'; } });
    // first chamber (desktop: key caps): move / J / K / bonfire / exit; the fire is held while a line is up
    await ev(pg, () => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForTimeout(300);
    const r0 = await ev(pg, () => ({ t: window.__game.core.room.t, line: window.__game.core.G.tut, fire: window.__game.core.fireCol(window.__game.core.room.t), x: window.__game.core.player.x }));
    await rectOk(8, (r) => inside(r, U.STICK[0] - 20, U.STICK[1] - 19, 40, 26));
    await pg.waitForTimeout(1500);
    const r1 = await ev(pg, () => ({ t: window.__game.core.room.t, line: window.__game.core.G.tut, tt: window.__game.core.G.tutT, fire: window.__game.core.fireCol(window.__game.core.room.t) }));
    await pg.keyboard.down('KeyD'); await pg.waitForTimeout(150); await pg.keyboard.up('KeyD'); await pg.waitForTimeout(100);
    s = await ev(pg, () => ({ line: window.__game.core.G.tut }));
    if (s.line !== 9) actBad.push('walk (D): line ' + s.line);
    await rectOk(9, (r) => inside(r, ...capR(U.SLASH_AT)));
    await pg.screenshot({ path: path.join(dir, 'shots', 'e4d_tut_chamber_slash.png') });
    // E4e1 fix 3 (game changed on purpose): after her action a line stays up until it has shown TUT.MIN_SHOW s, so wait for the next line
    const nextLine = (i) => pg.waitForFunction((ii) => window.__game.core.G.tut !== ii, i, { timeout: 2500 }).catch(() => {});
    await key(pg, 'KeyE'); await nextLine(9);
    s = await ev(pg, () => ({ line: window.__game.core.G.tut }));
    if (s.line !== 10) actBad.push('slash (E, owner 23:41: E instead of J): line ' + s.line);
    await rectOk(10, (r) => inside(r, ...capR(U.DASH_AT)));
    await key(pg, 'KeyK'); await nextLine(10);
    s = await ev(pg, () => ({ line: window.__game.core.G.tut }));
    if (s.line !== 11) actBad.push('dash (K): line ' + s.line);
    await rectOk(11, (r) => r[0] === 0 && inside(r, 0, 16, 16, 192));
    await click(pg, 300, 60); await nextLine(11);
    await rectOk(12, (r) => inside(r, 400, 96, 16, 32));
    // E4e1: play ran between her action and the next line; a line with no action yet holds the time again (r2 -> r2b)
    const r2 = await ev(pg, () => ({ t: window.__game.core.room.t }));
    await pg.waitForTimeout(500);
    const r2b = await ev(pg, () => ({ t: window.__game.core.room.t, line: window.__game.core.G.tut }));
    await key(pg, 'Enter'); await nextLine(12);
    // E4e1 (owner 00:50): a chamber whose exit waits for its guards adds her guard line once (part bit 4)
    const guardLine = await ev(pg, () => window.__game.core.G.tut === 13);
    if (guardLine) { await key(pg, 'Enter'); await nextLine(13); }
    await pg.waitForTimeout(800);
    const r3 = await ev(pg, () => ({ t: window.__game.core.room.t, line: window.__game.core.G.tut, done: window.__game.core.G.tutDone }));
    check('E4d tutorial: each of the 13 lines flashes what it names (rectangle holds the target and #fff2a8 frame pixels are on screen; lines seen ' + seq.join(',') + ')',
      rectBad.length === 0 && seq.length === 13, rectBad.slice(0, 4).join(' | '));
    check('E4d tutorial: a line moves on with her action (tab click, key 8, a piece, Test on Hero, walking, J, K) or tap / Enter; Enter never locks while she talks; parts stored (' + stored + ', then ' + r3.done + ')',
      actBad.length === 0 && stored === '1' && r3.line === -1 && r3.done === (guardLine ? 7 : 3), actBad.join(' | ') + ' | stored ' + stored + ' end ' + JSON.stringify(r3));
    check('E4d tutorial: the first chamber holds its game time while a line is up (room.t ' + r0.t.toFixed(3) + ' -> ' + r1.t.toFixed(3) + ' -> ' + r2.t.toFixed(3) + ' over ' + r1.tt.toFixed(2) + ' s of her line; fire column ' + r0.fire + ' -> ' + r1.fire + '), and runs after her last line (' + r3.t.toFixed(2) + ')',
      r0.line === 8 && r0.t === r1.t && r2b.line === 12 && r2.t === r2b.t && r0.fire === r1.fire && r1.tt > 1.2 && r3.t > 0.4, JSON.stringify({ r0, r1, r2, r2b, r3 }));
    const mon = await ev(pg, () => ({ hurt: window.__sR.hurtOnLine, off: window.__sR.lineOff, ex: window.__sR.ex, state: window.__game.core.G.state, hearts: window.__game.core.G.hearts }));
    check('E4d tutorial invariant (every frame of the new-player run): no heart lost while one of her chamber lines is up (' + mon.hurt + ') and no chamber line up outside the room (' + mon.off + ')',
      mon.hurt === 0 && mon.off === 0, JSON.stringify(mon));
    errors.push(...errs); await ctx.close();
  });
  // hunt 2026-12-03 (the guard-line flake, 1 run in 3): Kaymuse died in the guard line's MIN_SHOW play window (the fire reaches her
  // column at FIRE_DELAY + FIRE_COL_TIME s of room time) and the line stayed up on the death card. State jump: first chamber, guard line up,
  // one heart, no i-frames, the fire already over her column; Enter starts the play window. (a) TUT.SAFE on: no damage, the line goes
  // after MIN_SHOW; (b) TUT.SAFE off: she dies and the line ends with the room. Waits on game time (room.t) or the state, 10 s real cap.
  await safe('tutorial line safety', 2, async () => {
    const { pg, ctx, errs } = await open();
    await ev(pg, () => window.__game.core.goNext('build'));
    await pg.waitForTimeout(200);
    await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.G.tutDone |= 1; for (let i = 0; i < 6; i++) c.setShape(i, 0);
      for (let r = 0; r < c.G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); }
      c.lockBuild(); c.goNext('climb'); });
    await pg.waitForTimeout(300);
    const arm = (safeOn) => ev(pg, (sOn) => { const c = window.__game.core, G = c.G, cfg = c.cfg, p = c.player; cfg.TUT.SAFE = sOn;
      G.tut = c.TUT_GUARD; G.tutT = 0; G.tutGo = false; G.hearts = 1; p.inv = 0; p.dashInv = 0; p.x = p.px = 1.5 * cfg.TILE;
      c.room.t = cfg.FIRE_DELAY + 2 * cfg.FIRE_COL_TIME; window.__t0 = c.room.t; return { kind: c.room.kind, fire: c.fireCol(c.room.t), state: G.state }; }, safeOn);
    const read = () => ev(pg, () => { const c = window.__game.core; return { state: c.G.state, line: c.G.tut, hearts: c.G.hearts, dt: +(c.room.t - window.__t0).toFixed(2) }; });
    await ev(pg, () => window.__game.setTimeScale(1));
    // audit1 (2 of 4 full runs on 2026-12-04 failed here, 0 of 3 standalone: a loaded frame ran the step that ended her line and the fire's
    // step before the poll froze time): the play window is stepped in the page one logic step at a time (game time, rule 18), no frames
    const step = () => ev(pg, () => { const c = window.__game.core; for (let k = 0; k < 200; k++) { if (c.G.state !== 'room' || c.G.tut !== c.TUT_GUARD || c.room.t - window.__t0 > 1.5) break; c.update(c.cfg.STEP); } });
    const a0 = await arm(true); await ev(pg, () => window.__game.setTimeScale(0)); await key(pg, 'Enter'); await step(); const a = await read();
    check('E4d tutorial safety: with TUT.SAFE on, standing in the fire through the guard line\'s play window costs no heart and the line goes after MIN_SHOW (' + JSON.stringify(a) + ')',
      a0.state === 'room' && a0.fire >= 1 && a.state === 'room' && a.hearts === 1 && a.line === -1, JSON.stringify({ a0, a }));
    // fix1 (cause: full run 2026-12-05 b0 {"state":"over"} from arm(false), which changes no state: at time scale 1 between (a) and (b) real
    // frames ran with her in the fire, line over, so no TUT.SAFE, 1 heart / removed by: time stays frozen from (a) through arm(false))
    const b0 = await arm(false); await ev(pg, () => window.__game.setTimeScale(0)); await key(pg, 'Enter'); await step(); const b = await read();
    await ev(pg, () => window.__game.setTimeScale(1));
    check('E4d tutorial safety: with TUT.SAFE off she dies in the fire and the guard line ends with the room (' + JSON.stringify(b) + ')',
      b0.state === 'room' && b.state !== 'room' && b.line === -1, JSON.stringify({ b0, b }));
    errors.push(...errs); await ctx.close();
  });
  // 6. no red piece on the screen: her red-frame line is skipped (3 -> 5); phone: the stick and the discs flash (touch)
  await safe('tutorial red skip and touch targets', 1, async () => {
    const { pg, ctx, errs } = await open(PHONE);
    await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(200);
    const lines = [];
    for (let i = 0; i < 3; i++) { lines.push((await tut(pg)).line); await ev(pg, () => window.__game.core.queueTap(200, 190)); await pg.waitForTimeout(150); }
    lines.push((await tut(pg)).line);
    await ev(pg, () => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); for (let r = 0; r < c.G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } c.G.tut = -1; c.G.tutDone = 1; c.lockBuild(); c.goNext('climb'); });
    const b = await pg.locator('canvas').boundingBox();
    await pg.touchscreen.tap(b.x + 5, b.y + b.height - 5); await pg.waitForTimeout(100);
    await ev(pg, () => { const c = window.__game.core; c.G.tut = 8; c.G.tutT = 0; });
    await pg.waitForTimeout(150);
    const t8 = await tut(pg), f8 = t8 && t8.rect ? await flashAt(pg, t8.rect) : false;
    await ev(pg, () => { window.__game.core.G.tut = 9; }); await pg.waitForTimeout(150);
    const t9 = await tut(pg), f9 = t9 && t9.rect ? await flashAt(pg, t9.rect) : false;
    check('E4d tutorial: without a red piece her red-frame line is skipped (lines ' + lines.join(' -> ') + '); on a phone the stick ring and the SLASH disc flash (' + JSON.stringify(t8 && t8.rect) + ', ' + JSON.stringify(t9 && t9.rect) + ')',
      lines.join(',') === '0,1,2,4' && !!t8 && t8.touch && inside(t8.rect, U.STICK[0] - SR, U.STICK[1] - SR, 2 * SR, 2 * SR) && f8 && !!t9 && inside(t9.rect, U.SLASH_AT[0] - U.BTN_R, U.SLASH_AT[1] - U.BTN_R, 2 * U.BTN_R, 2 * U.BTN_R) && f9, JSON.stringify({ lines, t8: t8 && t8.rect, t9: t9 && t9.rect, f8, f9 }));
    errors.push(...errs); await ctx.close();
  });
  // 7. returning player (intro seen, tutorial done): START skips the intro and no tutorial line comes up on the build screen or in the chamber
  await safe('tutorial returning player', 1, async () => {
    const { pg, ctx, errs } = await open(DESK, "try { localStorage.setItem('tgiootgy.intro', '1'); localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}");
    await pg.waitForFunction(() => window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(400); await key(pg, 'Enter', 300); await key(pg, 'Enter', 500); await key(pg, 'Enter', 400);
    const b = await ev(pg, () => ({ st: window.__game.core.G.state, line: window.__game.core.G.tut, on: window.__game.core.G.tutOn }));
    await ev(pg, () => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.G.scene = -1; c.goNext('climb'); });
    await pg.waitForTimeout(400);
    const r = await ev(pg, () => ({ st: window.__game.core.G.state, line: window.__game.core.G.tut, t: window.__game.core.room.t }));
    check('E4d tutorial: a returning player skips it (build ' + b.st + ' line ' + b.line + ', chamber line ' + r.line + ', room.t ' + r.t.toFixed(2) + ')',
      b.st === 'build' && b.on === true && b.line === -1 && r.st === 'room' && r.line === -1 && r.t > 0.2, JSON.stringify({ b, r }));
    errors.push(...errs); await ctx.close();
  });

  // 8-9. ambush: cycles 1-12 map to the json's scripts, and each plays to its caption (time scale 8) with 0 errors, then the card keeps
  // the learned / imps / greed / fill lines without the opening story lines
  await safe('ambush cycle map and plays', 2, async () => {
    const { pg, ctx, errs } = await open(DESK, "try { localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}");
    const map = await ev(pg, () => { const c = window.__game.core; if (!c.sceneFor) return null; const o = []; for (let n = 1; n <= 12; n++) o.push(c.sceneFor(n)); return o; });
    const want = []; for (let n = 1; n <= 12; n++) want.push(expectFor(n));
    check('E4d ambush: cycles 1-12 play cycle_script 1-9 then self_rotation[(cycle - 10) % 3] (' + JSON.stringify(map) + ')', !!map && JSON.stringify(map) === JSON.stringify(want), 'want ' + JSON.stringify(want));
    await ev(pg, () => window.__game.setTimeScale(8));
    const OPEN = [TEXT.betrayal1, TEXT.betrayalAgain, TEXT.betrayal2, TEXT.betrayal3, TEXT.rollAgain].concat(TEXT.rollCall, TEXT.rollCallMulti);
    const runs = [], bad = [];
    for (let n = 1; n <= 12; n++) {
      const st = await ev(pg, (cyc) => { const c = window.__game.core; c.G.cycle = cyc; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); return c.G.scene; }, n);
      await pg.waitForFunction(() => window.__game.core.G.scene < 0, null, { timeout: 20000 }).catch(() => {});
      // audit1 (shipped settings): the card's lines may go on in short cards (kid1 G.cardQ); the chain ends in the climb
      const r = await ev(pg, () => { const g = window.__game, s = g.scene ? g.scene() : null, G = g.core.G, q = G.cardQ || []; let lines = G.cardLines.slice(); for (const x of q) lines = lines.concat(x);
        return { sc: s && s.cur, cap: s && s.capSeen, fr: s && s.frames, err: g.getError(), state: G.state, next: G.cardNext === 'cardq' && q.length ? 'climb' : (G.cardNext === 'cardq' ? 'cardq-empty' : G.cardNext), lines, live: G.scene }; });
      const open = r.lines.filter((l) => OPEN.indexOf(l) >= 0);
      runs.push(NAMES[st] + ':' + (r.cap ? 'cap' : 'NO-CAP') + '/' + r.fr);
      if (st !== want[n - 1] || !r.cap || r.fr < 10 || r.err || r.state !== 'card' || r.next !== 'climb' || r.live !== -1 || open.length || !r.lines.some((l) => l === TEXT.fillLead || l === TEXT.noFill)) bad.push('cycle ' + n + ' ' + JSON.stringify({ st, cap: r.cap, fr: r.fr, err: r.err.slice(0, 80), state: r.state, open }));
    }
    check('E4d ambush: each of the 12 cycle scripts plays to its caption with 0 errors, then the card keeps only the learned / imps / greed / fill lines (' + runs.join(' ') + ')',
      bad.length === 0 && errs.length === 0, bad.slice(0, 3).join(' | ') + ' ' + errs.slice(0, 2).join(' | '));
    errors.push(...errs); await ctx.close();
  });
  // 10. first view: Enter finishes the typed line, never skips; after the first view Enter skips to the caption, Enter again to the card
  await safe('ambush skip after first view', 1, async () => {
    const { pg, ctx, errs } = await open(DESK, "try { localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}");
    const lock = () => ev(pg, () => { const c = window.__game.core; c.G.cycle = 1; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); });
    await lock();
    await pg.waitForFunction(() => window.__game.core.G.sceneT > 2.0, null, { timeout: 8000 }).catch(() => {});
    await key(pg, 'Enter', 60);
    const a = await scn(pg);
    await ev(pg, () => window.__game.setTimeScale(8));
    await pg.waitForFunction(() => window.__game.core.G.scene < 0, null, { timeout: 20000 }).catch(() => {});
    await ev(pg, () => window.__game.setTimeScale(1));
    const stored = await ev(pg, () => { try { return localStorage.getItem('tgiootgy.scenes'); } catch (e) { return 'err'; } });
    await pg.reload();
    await pg.waitForFunction(() => window.__game && window.__game.scene && window.__game.scene().state === 'ready' && window.__game.fe().on, null, { timeout: 15000 }).catch(() => {});
    await lock();
    await pg.waitForTimeout(600);
    const t0 = await ev(pg, () => window.__game.core.G.sceneT);
    await key(pg, 'Enter', 100);
    const b = await scn(pg);
    await key(pg, 'Enter', 200);
    // audit1 (shipped settings): a short-card chain (kid1) counts as leading to the climb
    const c = await ev(pg, () => { const G = window.__game.core.G, q = G.cardQ || []; return { scene: G.scene, state: G.state, next: G.cardNext === 'cardq' && q.length ? 'climb' : G.cardNext }; });
    check('E4d ambush: first view, Enter finishes her line (tap ' + (a && a.tap) + ', t ' + (a && a.t.toFixed(2)) + ' < caption ' + (a && a.capT.toFixed(1)) + '); seen is stored (' + stored + ') and after a reload Enter skips to the caption (t ' + t0.toFixed(2) + ' -> ' + (b && b.t.toFixed(2)) + '), Enter again shows the card',
      !!a && a.tap === 1 && a.fullSay >= 0 && a.t < a.capT && stored === '1' && !!b && b.cur === 0 && b.t >= b.capT && c.scene === -1 && c.state === 'card' && c.next === 'climb', JSON.stringify({ a, stored, b, c }));
    errors.push(...errs); await ctx.close();
  });
  // 11. ending: declining GO ON after Red (END HERE + Enter on the choice card) plays her monologue: push-in to 2x, the cut at 21.8 s
  // mid-word, then the score card
  await safe('ending', 1, async () => {
    const { pg, ctx, errs } = await open(DESK, "try { localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}");
    await ev(pg, () => { const c = window.__game.core; c.G.cycle = 5; c.goNext('build'); c.G.state = 'card'; c.G.cardLines = ['x']; c.G.cardNext = 'choice'; c.G.cardT = 5; c.G.choice = 0; c.G.uiVersion++; });
    await pg.waitForTimeout(200);
    await key(pg, 'Digit2'); await key(pg, 'Enter', 200);
    const s0 = await ev(pg, () => ({ scene: window.__game.core.G.scene, end: window.__game.scene ? window.__game.scene().ending : -9 }));
    await ev(pg, () => window.__game.setTimeScale(4));
    await pg.waitForFunction(() => window.__game.core.G.sceneT > 21.0 || window.__game.core.G.scene < 0, null, { timeout: 20000 }).catch(() => {});
    await ev(pg, () => window.__game.setTimeScale(0.25));
    await pg.waitForFunction(() => window.__game.core.G.sceneT > 21.74 || window.__game.core.G.scene < 0, null, { timeout: 20000 }).catch(() => {});
    await ev(pg, () => window.__game.setTimeScale(0));
    await pg.waitForTimeout(100);
    await pg.screenshot({ path: path.join(dir, 'shots', 'e4d_ending_cut.png') });
    await ev(pg, () => window.__game.setTimeScale(4));
    await pg.waitForFunction(() => window.__game.core.G.scene < 0, null, { timeout: 20000 }).catch(() => {});
    const s1 = await scn(pg);
    const card = await ev(pg, () => ({ state: window.__game.core.G.state, next: window.__game.core.G.cardNext, l0: window.__game.core.G.cardLines[0], err: window.__game.getError() }));
    const said = DATA.scripts.ending.steps.filter((q) => q.do === 'say').pop().text.join('');
    // mid-word: the last frame before the cut shows her line cut inside a word (a letter each side of the cut)
    const mid = !!s1 && s1.cutN > 0 && s1.cutN < s1.cutTot && /[A-Za-z]/.test(said.charAt(s1.cutN - 1)) && /[A-Za-z]/.test(said.charAt(s1.cutN));
    check('E4d ending: END HERE after Red plays the ending script (' + s0.scene + ' = ' + s0.end + '), cut at ' + (s1 && s1.cutT.toFixed(2)) + ' s mid-word (last frame: ' + (s1 && s1.cutN) + ' of ' + (s1 && s1.cutTot) + ' chars, "' + (s1 ? said.slice(0, s1.cutN).slice(-14) : '') + '|"), zoom ' + (s1 && s1.z.toFixed(2)) + ', then the score card (' + card.l0 + ')',
      s0.scene === s0.end && s0.end >= 0 && !!s1 && Math.abs(s1.cutT - 21.8) < 0.1 && mid && Math.abs(s1.z - 2) < 0.01 && card.state === 'card' && card.next === 'title' && card.l0 === TEXT.endTitle && !card.err,
      JSON.stringify({ s0, s1, card }));
    errors.push(...errs); await ctx.close();
  });
  // 12. entry gate and scene windows (phone 844x390 dpr 3, time scale 1): the first 3 frame callbacks of the ambush (Enter on Lock & Arm)
  // and of the ending stay under 4 ms; per window: frame callback p95 / worst and main-thread ms per second (CDP TaskDuration)
  await safe('entry gate and windows', 1, async () => {
    const { pg, ctx, errs } = await open(PHONE, "try { localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}");
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Performance.enable');
    const task = async () => (await cdp.send('Performance.getMetrics')).metrics.find((m) => m.name === 'TaskDuration').value;
    // ask1: this gate times the ambush that Lock & Arm starts, so Enter locks straight away here (switch off); the window has its own checks
    // teach1: and the lock guard off (an empty first build would refuse the lock; the guard has its own checks in run.js)
    await ev(pg, () => { const c = window.__game.core; c.cfg.FEATURES.ask = false; c.cfg.FEATURES.lockGuard = false; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); });
    await pg.waitForTimeout(1500);
    const n0 = await ev(pg, () => window.__sR.n), k0 = await task(), w0 = Date.now(), p0 = (await scn(pg)).puts;
    await key(pg, 'Enter', 50);
    await pg.waitForFunction(() => window.__game.core.G.scene < 0 && window.__game.core.G.state === 'card', null, { timeout: 25000 }).catch(() => {});
    const k1 = await task(), w1 = Date.now(), n1 = await ev(pg, () => window.__sR.n), p1 = (await scn(pg)).puts;
    // the scene picture is repainted and uploaded once per 1/12 s of game time (ambush.py FPS 12), not every frame
    const puts = (p1 - p0) / DATA.scripts.blue.steps.reduce((m, q) => Math.max(m, q.t + (q.for || q.dur || 0)), 0);
    await ev(pg, () => { const c = window.__game.core; c.G.cycle = 5; c.G.state = 'card'; c.G.cardLines = ['x']; c.G.cardNext = 'choice'; c.G.cardT = 5; c.G.choice = 1; c.G.uiVersion++; });
    await pg.waitForTimeout(1500);
    const k2 = await task(), w2 = Date.now();
    await key(pg, 'Enter', 50);
    await pg.waitForFunction(() => window.__game.core.G.scene < 0 && window.__game.core.G.state === 'card', null, { timeout: 35000 }).catch(() => {});
    const k3 = await task(), w3 = Date.now();
    const rows = await ev(pg, () => { const R = window.__sR, o = []; for (let i = 0; i < R.n; i++) o.push([R.ms[i], R.sc[i], R.st[i]]); return o; });
    const stat = (a, b) => { const m = rows.slice(a, b).filter((r) => r[1] >= 0).map((r) => r[0]).sort((x, y) => x - y); return { n: m.length, p95: m.length ? m[Math.floor(m.length * 0.95)] : 99, worst: m.length ? m[m.length - 1] : 99 }; };
    const entry = (a) => { let i = a; while (i < rows.length && rows[i][1] < 0) i++; const w = rows.slice(Math.max(a, i - 1), i + 3).map((r) => r[0]); return w.length ? Math.max(...w) : 99; };
    const amb = stat(n0, n1), end = stat(n1, rows.length), e1 = entry(n0), e2 = entry(n1);
    const tA = (k1 - k0) * 1000 / ((w1 - w0) / 1000), tE = (k3 - k2) * 1000 / ((w3 - w2) / 1000);
    check('E4d entry gate: first frames of the ambush ' + e1.toFixed(2) + ' ms and of the ending ' + e2.toFixed(2) + ' ms (limit ' + LIMIT + '); ambush picture uploads ' + puts.toFixed(1) + ' per s of scene (limit 13); windows: ambush ' + amb.n + ' frames p95 ' + amb.p95.toFixed(2) + ' worst ' + amb.worst.toFixed(2) + ' ms, ' + tA.toFixed(0) + ' main-thread ms/s; ending ' + end.n + ' frames p95 ' + end.p95.toFixed(2) + ' worst ' + end.worst.toFixed(2) + ' ms, ' + tE.toFixed(0) + ' ms/s',
      e1 < LIMIT && e2 < LIMIT && puts > 6 && puts <= 13 && amb.n > 300 && end.n > 600 && amb.p95 < LIMIT && end.p95 < LIMIT && errs.length === 0, JSON.stringify({ e1, e2, amb, end, errs: errs.slice(0, 2) }));
    errors.push(...errs); await ctx.close();
  });
  // shots from this build: Blue seated on her throne, Red at the lever
  await safe('shots', 0, async () => {
    const { pg, ctx, errs } = await open(DESK, "try { localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}");
    const shot = async (cyc, t, file) => {
      await ev(pg, (cc) => { const c = window.__game.core; window.__game.setTimeScale(8); c.G.cycle = cc; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); }, cyc);
      await pg.waitForFunction((tt) => window.__game.core.G.sceneT > tt - 0.4, t, { timeout: 20000 }).catch(() => {});
      await ev(pg, () => window.__game.setTimeScale(0.5));
      await pg.waitForFunction((tt) => window.__game.core.G.sceneT >= tt, t, { timeout: 20000 }).catch(() => {});
      await ev(pg, () => window.__game.setTimeScale(0)); await pg.waitForTimeout(100);
      await pg.screenshot({ path: path.join(dir, 'shots', file) });
    };
    await shot(1, 9.3, 'e4d_ambush_blue_sit.png');
    await shot(5, 7.2, 'e4d_ambush_red_lever.png');
    errors.push(...errs); await ctx.close();
  });
  srv.close();
  await browser.close();
};
if (require.main === module) {
  const results = [];
  // fix1: default = the shipped build index.html (thronefall.html is a stale copy, never test it)
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => results.push({ n, ok, d }) }).then(() => {
    let pass = 0; for (const r of results) { if (r.ok) pass++; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok && r.d) console.log('     ' + r.d); }
    console.log('page errors ' + errors.length + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
    console.log(pass + ' of ' + results.length + ' E4d checks pass'); process.exit(pass === results.length ? 0 : 1);
  }, (e) => { console.log('RUNNER ERROR ' + (e && e.stack || e)); process.exit(2); });
}

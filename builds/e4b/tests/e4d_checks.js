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
// T1 text v2 (owner 2026-12-09, Project claude/PANEL_TUTORIAL_TEXT_2026-12-09.md), verbatim; tut4 / tut12 / tut13 lose an "it" (it1 rule)
const TUT = ["Tap the floor to place a trap. Four rooms. Four chances for the Hero to trip on something I paid for.", "Pick a trap on the right. Choice is fake, but go on.", "Put traps on his dotted path. Anywhere else is just decorating.", "Red means that trap blocks his path. Tap Remove. No path, no pain.", "Traps cost Cruelty. I'm evil, not made of money.", "Tiles flash where a trap hits. Learn the rhythm. Someone will need to.", "Tap TEST ON HERO to try a fake Hero. He won't complain. The real one never shuts up.", "Done? Tap LOCK & ARM. Then he comes, and everything goes perfectly. Ha.", "Walk to the door. My own dungeon. Fine. I'll walk.", "Press SLASH to hit monsters, shots and my last bit of pride.", "Press DASH to rush through the worst traps. With style. Mostly.", "Fire comes from behind. Fire doesn't care who built this place. Neither do I. Keep moving.", "The door opens on the beat. Miss the beat, wait for the next one. Story of my life.", "The door is locked. Of course. Kill the monsters, then the door."];
// per frame callback: ms, scene index, state (entry gate and scene windows); preallocated, no garbage per frame
const REC = `(function () {
  var N = 30000, R = window.__sR = { n: 0, ms: new Float64Array(N), sc: new Int8Array(N), st: new Int8Array(N), hurtOnLine: 0, lineOff: 0, ex: '', hp: -1, tu: -1, gs: '' };
  var o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (cb.name !== 'frame') return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts);
    var g = window.__game; if (!g || R.n >= N) return; R.ms[R.n] = performance.now() - t0; R.sc[R.n] = g.core.G.scene === undefined ? -2 : g.core.G.scene;
    R.st[R.n] = g.core.G.state === 'card' ? 1 : g.core.G.state === 'build' ? 2 : 0; R.n++;
    // hunt 2026-12-03 invariants (every frame, every page): no heart lost in the first MIN_SHOW s of a chamber line (T1 SAFE window); no chamber line up outside the room (build lines may stay up over the test card)
    var G = g.core.G, s = G.state;
    if (R.tu >= 0 && R.gs === 'room' && R.tt < g.core.cfg.TUT.MIN_SHOW && G.hearts < R.hp) { R.hurtOnLine++; if (!R.ex) R.ex = 'heart lost on line ' + R.tu + ' at room.t ' + g.core.room.t.toFixed(2); }
    if (G.tut >= g.core.TUT_BUILD && s !== 'room') { R.lineOff++; if (!R.ex) R.ex = 'chamber line ' + G.tut + ' up in state ' + s; }
    R.hp = G.hearts; R.tu = G.tut; R.tt = G.tutT; R.gs = s; }); };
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

  // 1. her 14 lines (T1 text v2, owner 2026-12-09): TEXT keys tut1..tut14 verbatim, each in her box (at most 2 lines of at most 380 px)
  await safe('tutorial texts', 1, async () => {
    const { pg, ctx, errs } = await open();
    const t = await tut(pg);
    const bad = [];
    for (let i = 0; i < TUT.length; i++) {
      if (TEXT['tut' + (i + 1)] !== TUT[i]) bad.push('TEXT.tut' + (i + 1) + ' missing or changed');
      if (!t || (t.a[i] + (t.b[i] ? ' ' + t.b[i] : '')) !== TUT[i]) bad.push('box ' + (i + 1) + ' text');
      if (!t || !(t.w[i] <= 380)) bad.push('line ' + (i + 1) + ' width ' + (t && t.w[i]));
    }
    check('E4d tutorial: the 14 TEXT keys tut1-tut14 hold the v2 lines verbatim and each fits her box (2 lines of 380 px; widest ' + (t ? Math.max(...t.w) : '-') + ' px)', bad.length === 0, bad.slice(0, 4).join(' | '));
    errors.push(...errs); await ctx.close();
  });

  // 2-5. T1 (owner 2026-12-09) new player, desktop, real input: the next-step arrow (one on screen, at its target, in order), TEST ON
  // HERO gold only on its step, no tab pulse, barks fired by events (her box click hushes one, places nothing; Enter still asks LOCK &
  // ARM), Tap -> Click after a mouse move, chamber 1 time runs while a bark is up, the fire bark
  await safe('T1 arrow and barks', 4, async () => {
    const { pg, ctx, errs } = await open();
    const arrBad = [], barkBad = [], seen = [];
    const A = await ev(pg, () => { const c = window.__game.core; return { TILE: c.ARR_TILE, TAB: c.ARR_TAB, TEST: c.ARR_TEST, STEP: c.ARR_STEP, LOCK: c.ARR_LOCK }; });
    await ev(pg, () => { const c = window.__game.core; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); });
    await pg.waitForTimeout(300);
    const u = await ev(pg, () => { const x = window.__game.core.ui; return { tabs: x.tabs, test: x.test, lock: x.lock, stepR: x.stepR, grid: x.grid }; });
    const GOLD = U.GOLD.map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    const AC = BASE.CONFIG.ARROW.COL, ACOL = [parseInt(AC.slice(1, 3), 16), parseInt(AC.slice(3, 5), 16), parseInt(AC.slice(5, 7), 16)];
    // pixels of the given colours in a game-space rect (whole screen when r is null)
    const px = (r, cols) => ev(pg, (q) => {
      const c = document.getElementById('c'), g = c.getContext('2d'), kk = window.__game.k(), rr = q.r || [0, 0, 416, 208];
      const x0 = Math.max(0, Math.floor(rr[0] * kk)), y0 = Math.max(0, Math.floor(rr[1] * kk));
      const w = Math.min(c.width - x0, Math.ceil(rr[2] * kk)), h = Math.min(c.height - y0, Math.ceil(rr[3] * kk));
      const d = g.getImageData(x0, y0, w, h).data;
      let n = 0; for (let i = 0; i < d.length; i += 4) for (const k of q.cols) if (d[i] === k[0] && d[i + 1] === k[1] && d[i + 2] === k[2]) { n++; break; }
      return { n, kk };
    }, { r, cols });
    // the arrow: its kind, and the screen holds exactly one arrow's worth of arrow-gold pixels, all inside the arrow's last drawn cell
    const ARR_PX = 37;
    const arrowAt = async (want, label) => {
      await pg.waitForTimeout(120);
      // the hook and both pixel counts in one task (no frame between them: the arrow bobs)
      const q = await ev(pg, (col) => {
        const a = window.__game.arrow(), c = document.getElementById('c'), g = c.getContext('2d'), kk = window.__game.k();
        const d = g.getImageData(0, 0, c.width, c.height).data, cw = a.cell === 2 ? 10 : 11, chh = a.cell === 2 ? 11 : 10;
        let n = 0, own = 0;
        for (let i = 0, p = 0; i < d.length; i += 4, p++) if (d[i] === col[0] && d[i + 1] === col[1] && d[i + 2] === col[2]) {
          n++; const x = (p % c.width) / kk, y = Math.floor(p / c.width) / kk;
          if (x >= a.x - 0.01 && x < a.x + cw + 0.01 && y >= a.y - 0.01 && y < a.y + chh + 0.01) own++;
        }
        return { a, n, own, kk };
      }, ACOL);
      const a = q.a, all = { n: q.n, kk: q.kk }, own = { n: q.own }, one = Math.round(ARR_PX * q.kk * q.kk);
      seen.push(label + ':' + a.kind);
      if (a.kind !== want) arrBad.push(label + ': arrow ' + a.kind + ' want ' + want);
      else if (Math.abs(all.n - one) > one * 0.25 || own.n !== all.n) arrBad.push(label + ': arrow px on screen ' + all.n + ' (one arrow ' + one + ', in its cell ' + own.n + ')');
      return a;
    };
    const testGold = async () => (await px([u.test.x, u.test.y, u.test.w, u.test.h], GOLD)).n;
    // Tap before any mouse use, her first bark up at the build's start
    const t0 = await tut(pg), w0 = await ev(pg, () => window.__game.arrow().click);
    if (!t0 || t0.line !== 0 || !/^Tap the floor/.test(t0.a[0]) || w0) barkBad.push('start: line ' + (t0 && t0.line) + ' text ' + (t0 && t0.a[0]) + ' click ' + w0);
    // the arrow on a Room 1 floor tile; Test on Hero not gold; unopened tabs never pulse (over a whole beat)
    const a0 = await arrowAt(A.TILE, 'start');
    if (a0.c < 0) arrBad.push('no tile for the arrow');
    const g0 = await testGold();
    let pulse = 0;
    for (let k = 0; k < 6; k++) { for (let j = 1; j < 4; j++) pulse += (await px([u.tabs[j].x, u.tabs[j].y, u.tabs[j].w, u.tabs[j].h], [GOLD[1]])).n; await pg.waitForTimeout(420); }
    if (g0) arrBad.push('TEST ON HERO gold before its step (' + g0 + ' px)');
    if (pulse) arrBad.push('unopened tabs pulse (' + pulse + ' gold px)');
    // a mouse move: Tap reads Click in her lines and messages
    const b = await pg.locator('canvas').boundingBox();
    await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 3); await pg.waitForTimeout(150);
    const t1 = await tut(pg), cw = await ev(pg, () => window.__game.arrow().click);
    if (!t1 || !/^Click the floor/.test(t1.a[0]) || !cw) barkBad.push('after a mouse move: ' + (t1 && t1.a[0]) + ' click ' + cw);
    // a click on her box hushes the bark and places nothing
    const boxY = t1.boxY;
    await click(pg, 200, boxY + 10);
    const h = await ev(pg, () => ({ line: window.__game.core.G.tut, np: window.__game.core.layouts[0].np }));
    if (h.line !== -1 || h.np !== 0) barkBad.push('box click: line ' + h.line + ' pieces ' + h.np);
    // a click on the arrow's tile places a trap: the arrow moves to TEST ON HERO, which turns gold
    const BT = BASE.CONFIG.BUILD_TILE;
    await click(pg, u.grid.ox + a0.c * BT + BT / 2, u.grid.oy + a0.r * BT + BT / 2);
    const np1 = await ev(pg, () => window.__game.core.layouts[0].np);
    if (np1 !== 1) arrBad.push('click on the arrow tile placed ' + np1);
    await arrowAt(A.TEST, 'trap');
    await pg.waitForTimeout(200);
    if (!(await testGold())) arrBad.push('TEST ON HERO not gold on its step');
    // TEST ON HERO: window, START TEST, Enter ends the run, Enter past the card: the arrow on the > stepper
    await click(pg, u.test.x + 50, u.test.y + 15);
    await pg.waitForTimeout(500);
    { const ch = await ev(pg, () => window.__game.core.ui.choice[0]); await click(pg, ch.x + 60, ch.y + 15); }
    await key(pg, 'Enter', 100);
    await pg.waitForFunction(() => window.__game.core.G.state === 'card' && window.__game.core.G.cardT >= window.__game.core.cfg.CARD_MIN, null, { timeout: 5000 }).catch(() => {});
    await key(pg, 'Enter', 300);
    await arrowAt(A.STEP, 'tested');
    if (await testGold()) arrBad.push('TEST ON HERO still gold after its step');
    await click(pg, u.stepR.x + u.stepR.w / 2, u.stepR.y + 12);
    // f1 arrowAll (owner 2026-12-10): an empty room shows its tile; LOCK & ARM comes once every room has a trap and half the Cruelty is spent
    await arrowAt(A.TILE, 'room 2');
    await ev(pg, () => { const c = window.__game.core, G = c.G; for (let i = 1; i < G.nRooms; i++) { const L = c.layouts[i]; for (let k = 0; k < 312; k++) if (L.route[k] && c.placeAt(i, 'skeleton', k % 26, (k / 26) | 0) === '') break; } G.budget = G.cruelty * 2; G.uiVersion++; });
    await pg.waitForTimeout(200);
    await arrowAt(A.LOCK, 'rooms trapped');
    // the build barks shown so far (each event's line, NEXT_MIN apart): wait for the lock line
    await pg.waitForFunction(() => window.__game.core.G.tut === 7 || (window.__game.core.G.barkSeen & 128 && window.__game.core.G.barkPend === 0), null, { timeout: 15000 }).catch(() => {});
    const bs = await ev(pg, () => window.__game.core.G.barkSeen);
    for (const i of [0, 2, 6, 7]) if (!(bs & (1 << i))) barkBad.push('build line ' + i + ' never fired');
    // Enter while a bark is up: the LOCK & ARM window (never eaten)
    await ev(pg, () => { const G = window.__game.core.G; if (G.tut < 0) { G.tut = 7; G.tutT = 0; } });
    await key(pg, 'Enter', 300);
    const ask = await ev(pg, () => window.__game.core.G.choiceKind + ' ' + window.__game.core.G.state);
    if (ask !== 'lock card') barkBad.push('Enter with a bark up: ' + ask);
    await ev(pg, () => { const c = window.__game.core; c.G.state = 'build'; c.G.choiceKind = ''; c.lockBuild(); });
    // the shell stores the parts on its next frame (game condition, not a fixed wait)
    await pg.waitForFunction(() => { try { return localStorage.getItem('tgiootgy.tut') === '1'; } catch (e) { return true; } }, null, { timeout: 3000 }).catch(() => {});
    const stored = await ev(pg, () => { try { return localStorage.getItem('tgiootgy.tut'); } catch (e) { return 'err'; } });
    // chamber 1: tut9 with the W A S D caps flashing, and the room's time runs while it is up
    // exact2 (the gate, owner 2026-12-13, game changed on purpose): a new player's climb opens outside the door; chamber 1 is c1i()
    await ev(pg, () => { const c = window.__game.core; c.G.scene = -1; c.goNext('climb'); if (c.room.kind === 'gate') { c.G.ci = c.c1i() - 1; c.goNext('next'); } c.player.inv = 99; });
    await pg.waitForTimeout(250);
    const r0 = await ev(pg, () => { const c = window.__game.core; return { t: c.room.t, line: c.G.tut, hold: !!c.room.hold, banner: c.G.banner, twistHold: !!c.cfg.FEATURES.twistHold, less1: !!(c.cfg.FEATURES.less1 && c.G.gateOn) }; });
    // twist1 B (owner 2026-12-13 14:13, game changed on purpose): with twistHold chamber 1 opens with the held "moved your traps" banner
    // and tut9 follows once the banner has gone (she stands still here: HOLD_MAX of game time); with the switch off tut9 opens the chamber
    // exact2: less1 (owner 2026-12-14 02:47, game changed on purpose): after the gate chamber 1 has no moved banner; tut9 still comes
    if (r0.less1) {
      if (r0.hold || r0.banner === 'moved') barkBad.push('chamber 1 after the gate opens with hold ' + r0.hold + ', banner ' + r0.banner + ': want no moved banner (less1)');
    } else if (r0.twistHold) {
      if (r0.line === 8 || !r0.hold || r0.banner !== 'moved') barkBad.push('chamber 1 opens with line ' + r0.line + ', hold ' + r0.hold + ', banner ' + r0.banner + ': want the held banner before tut9');
    } else if (r0.line !== 8) barkBad.push('chamber 1 line ' + r0.line);
    await pg.waitForTimeout(1500);
    const r1 = await ev(pg, () => ({ t: window.__game.core.room.t, line: window.__game.core.G.tut, tt: window.__game.core.G.tutT }));
    // waits on the game: the hold has ended and tut9 is up
    await pg.waitForFunction(() => { const c = window.__game.core; return !c.room.hold && c.G.tut === 8; }, null, { timeout: 30000 }).catch(() => {});
    const r9 = await ev(pg, () => ({ t: window.__game.core.room.t, line: window.__game.core.G.tut, hold: !!window.__game.core.room.hold }));
    const t9 = await tut(pg), f9 = t9 && t9.rect ? await flashAt(pg, t9.rect) : false;
    if (r9.line !== 8 || !t9 || !inside(t9.rect, U.STICK[0] - 20, U.STICK[1] - 19, 40, 26) || !f9) barkBad.push('chamber 1 tut9: line ' + r9.line + ' at room.t ' + r9.t.toFixed(2) + ' hold ' + r9.hold + ' caps rect ' + JSON.stringify(t9 && t9.rect) + ' flash ' + f9);
    // the fire bark: game time jumped to just before the fire (her shield on), the line comes within a few seconds
    await ev(pg, () => { const c = window.__game.core; c.player.inv = 99; c.room.t = c.cfg.FIRE_DELAY - 0.3; });
    await pg.waitForFunction(() => window.__game.core.G.tut === 11 || !(window.__game.core.G.state === 'room'), null, { timeout: 8000 }).catch(() => {});
    const r2 = await ev(pg, () => ({ line: window.__game.core.G.tut, seen: window.__game.core.G.barkSeen, st: window.__game.core.G.state }));
    if (r2.line !== 11) barkBad.push('fire line: up ' + r2.line + ' state ' + r2.st + ' seen ' + r2.seen);
    await pg.screenshot({ path: path.join(dir, 'shots', 't1b_chamber_fire_bark.png') });
    check('T1 arrow on screen (desktop, real clicks): one arrow at a time at its target, tile > TEST ON HERO > stepper > room 2 tile > LOCK & ARM; TEST ON HERO gold only on its step; unopened tabs never pulse (' + seen.join(' ') + ')',
      arrBad.length === 0, arrBad.join(' | '));
    check('T1 barks (desktop, real input): tut1 at the build start reads Tap, then Click after a mouse move; a click on her box hushes it and places nothing; the event lines fire (tut3, tut7, tut8); Enter with a bark up opens LOCK & ARM; build part stored (' + stored + ')',
      barkBad.filter((x) => !/^chamber|^fire/.test(x)).length === 0 && stored === '1', barkBad.join(' | ') + ' | stored ' + stored);
    check('T1 barks: chamber 1 opens with ' + (r0.less1 ? 'no moved banner (after the gate), then tut9' : r0.twistHold ? 'the held "moved your traps" banner, then tut9' : 'tut9') + ' (caps flash, at room.t ' + r9.t.toFixed(2) + ') and its time runs meanwhile (room.t ' + r0.t.toFixed(2) + ' -> ' + r1.t.toFixed(2) + ', line ' + r1.line + ' up ' + r1.tt.toFixed(2) + ' s); the fire line comes when the fire is lit',
      (r0.less1 ? !r0.hold && r0.banner !== 'moved' : r0.twistHold ? r0.hold && r0.banner === 'moved' : r0.line === 8) && r9.line === 8 && r1.t - r0.t > 1.0 && barkBad.filter((x) => /^chamber|^fire/.test(x)).length === 0, JSON.stringify({ r0, r1, r9, r2 }) + ' ' + barkBad.join(' | '));
    const mon = await ev(pg, () => ({ hurt: window.__sR.hurtOnLine, off: window.__sR.lineOff, ex: window.__sR.ex, state: window.__game.core.G.state, hearts: window.__game.core.G.hearts }));
    check('E4d tutorial invariant (every frame of the new-player run): no heart lost in the first TUT.MIN_SHOW s of one of her chamber lines (' + mon.hurt + ') and no chamber line up outside the room (' + mon.off + ')',
      mon.hurt === 0 && mon.off === 0, JSON.stringify(mon));
    errors.push(...errs); await ctx.close();
  });
  // hunt 2026-12-03 (the guard-line flake, 1 run in 3): Kaymuse died in the guard line's MIN_SHOW play window and the line stayed up on
  // the death card. T1: barks never hold the room, SAFE covers the first TUT.MIN_SHOW s of a chamber bark. State jump: first chamber,
  // guard line just up, one heart, no i-frames, the fire already over her column. (a) TUT.SAFE on: no damage through MIN_SHOW;
  // (b) TUT.SAFE off: she dies and the line ends with the room. Stepped in the page on game time (rule 18), no frames
  await safe('tutorial line safety', 2, async () => {
    const { pg, ctx, errs } = await open();
    await ev(pg, () => window.__game.core.goNext('build'));
    await pg.waitForTimeout(200);
    await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.G.tutDone |= 1; for (let i = 0; i < 6; i++) c.setShape(i, 0);
      for (let r = 0; r < c.G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); }
      c.lockBuild(); c.goNext('climb'); if (c.room.kind === 'gate') { c.G.ci = c.c1i() - 1; c.goNext('next'); }
      // exact2 (guardDrop, panel15, game changed on purpose: the guard line is dropped where no guard holds the door, and SAFE with it;
      // she died in the 6 of 12 seeds whose chamber 1 has no guards, probe safe.js): on to the first chamber whose door waits for guards
      for (let n = 0; n < 8 && !((c.room.kind === 'plain' || c.room.kind === 'remix') && c.room.guards > 0 && !c.room.exitOpen && c.room.fire); n++) {
        let i = c.G.ci + 1; while (i < c.chambers.length - 1 && c.chambers[i].kind !== 'plain' && c.chambers[i].kind !== 'remix') i++; c.G.ci = i - 1; c.goNext('next'); } });
    await pg.waitForTimeout(300);
    await ev(pg, () => window.__game.setTimeScale(0));
    const arm = (safeOn) => ev(pg, (sOn) => { const c = window.__game.core, G = c.G, cfg = c.cfg, p = c.player; cfg.TUT.SAFE = sOn;
      // exact2 (cause of the flake: the fire line, the one line allowed to cut in (readAll), replaced the guard line in 6 of 12 seeds,
      // probe safe.js; hearts kept either way): the fire line counts as seen, so the guard line stays up through MIN_SHOW
      G.barkSeen |= 1 << 11; G.tut = c.TUT_GUARD; G.tutT = 0; G.barkPend = 0; G.hearts = 1; p.inv = 0; p.dashInv = 0; p.x = p.px = 1.5 * cfg.TILE;
      c.room.t = cfg.FIRE_DELAY + 2 * cfg.FIRE_COL_TIME; window.__t0 = c.room.t; return { kind: c.room.kind, fire: c.fireCol(c.room.t), state: G.state, guards: c.room.guards }; }, safeOn);
    const read = () => ev(pg, () => { const c = window.__game.core; return { state: c.G.state, line: c.G.tut, hearts: c.G.hearts, dt: +(c.room.t - window.__t0).toFixed(2) }; });
    const step = () => ev(pg, () => { const c = window.__game.core; for (let k = 0; k < 400; k++) { if (c.G.state !== 'room' || c.room.t - window.__t0 >= c.cfg.TUT.MIN_SHOW - c.cfg.STEP / 2) break; c.update(c.cfg.STEP); } });
    const a0 = await arm(true); await step(); const a = await read();
    check('E4d tutorial safety: with TUT.SAFE on, standing in the fire through the first MIN_SHOW s of the guard line costs no heart, and the room time runs (' + JSON.stringify(a) + ')',
      a0.state === 'room' && a0.guards > 0 && a0.fire >= 1 && a.state === 'room' && a.hearts === 1 && a.line === 13 && a.dt >= 1.1, JSON.stringify({ a0, a }));
    const b0 = await arm(false); await step(); const bb = await read();
    await ev(pg, () => window.__game.setTimeScale(1));
    check('E4d tutorial safety: with TUT.SAFE off she dies in the fire and the guard line ends with the room (' + JSON.stringify(bb) + ')',
      b0.state === 'room' && bb.state !== 'room' && bb.line === -1, JSON.stringify({ b0, b: bb }));
    errors.push(...errs); await ctx.close();
  });
  // 6. phone (touch only): Tap stays in her lines, the arrow shows on its tile; the chamber barks flash the stick ring and the SLASH disc
  await safe('tutorial phone', 1, async () => {
    const { pg, ctx, errs } = await open(PHONE);
    await ev(pg, () => { const c = window.__game.core; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); }); await pg.waitForTimeout(300);
    const b = await pg.locator('canvas').boundingBox();
    // a touch on the header (no button there) marks touch use
    await pg.touchscreen.tap(b.x + b.width * 380 / 416, b.y + b.height * 10 / 208); await pg.waitForTimeout(200);
    const tb = await tut(pg), ar = await ev(pg, () => window.__game.arrow());
    await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.G.tutDone = 1; c.lockBuild(); c.G.scene = -1; c.goNext('climb'); });
    await pg.touchscreen.tap(b.x + 5, b.y + b.height - 5); await pg.waitForTimeout(100);
    await ev(pg, () => { const c = window.__game.core; c.G.tut = 8; c.G.tutT = 0; c.player.inv = 99; });
    await pg.waitForTimeout(150);
    const t8 = await tut(pg), f8 = t8 && t8.rect ? await flashAt(pg, t8.rect) : false;
    await ev(pg, () => { window.__game.core.G.tut = 9; window.__game.core.G.tutT = 0; }); await pg.waitForTimeout(150);
    const t9 = await tut(pg), f9 = t9 && t9.rect ? await flashAt(pg, t9.rect) : false;
    check('E4d tutorial phone: Tap stays in her lines (' + (tb && tb.a[0]) + '), the arrow is on a tile (' + ar.kind + '), the stick ring and the SLASH disc flash (' + JSON.stringify(t8 && t8.rect) + ', ' + JSON.stringify(t9 && t9.rect) + ')',
      !!tb && /^Tap the floor/.test(tb.a[0]) && !ar.click && ar.kind === 1 && !!t8 && t8.touch && inside(t8.rect, U.STICK[0] - SR, U.STICK[1] - SR, 2 * SR, 2 * SR) && f8 && !!t9 && inside(t9.rect, U.SLASH_AT[0] - U.BTN_R, U.SLASH_AT[1] - U.BTN_R, 2 * U.BTN_R, 2 * U.BTN_R) && f9, JSON.stringify({ a: tb && tb.a[0], ar, t8: t8 && t8.rect, t9: t9 && t9.rect, f8, f9 }));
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
        // T1 batch 4 (owner 2026-12-09 "Betrayal: scene only", game changed on purpose): with the taunts on the scene leads straight into
        // the climb and the fill / no-fill line is the Hero's taunt (G.tauntTx)
        const tx = G.tauntTx || [], c = g.core, said = !!tx[c.T_NOFILL - c.TAUNT0] || tx.slice(c.T_FILL - c.TAUNT0).some(Boolean);
        return { sc: s && s.cur, cap: s && s.capSeen, fr: s && s.frames, err: g.getError(), state: G.state, next: G.cardNext === 'cardq' && q.length ? 'climb' : (G.cardNext === 'cardq' ? 'cardq-empty' : G.cardNext), lines, live: G.scene, taunts: c.cfg.FEATURES.taunts, said }; });
      const open = r.lines.filter((l) => OPEN.indexOf(l) >= 0);
      runs.push(NAMES[st] + ':' + (r.cap ? 'cap' : 'NO-CAP') + '/' + r.fr);
      if (st !== want[n - 1] || !r.cap || r.fr < 10 || r.err || r.live !== -1 || open.length || (r.taunts ? r.state !== 'room' || !r.said : r.state !== 'card' || r.next !== 'climb' || !r.lines.some((l) => l === TEXT.fillLead || l === TEXT.noFill))) bad.push('cycle ' + n + ' ' + JSON.stringify({ st, cap: r.cap, fr: r.fr, err: r.err.slice(0, 80), state: r.state, open }));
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
    const c = await ev(pg, () => { const G = window.__game.core.G, q = G.cardQ || []; return { scene: G.scene, state: G.state, next: G.cardNext === 'cardq' && q.length ? 'climb' : G.cardNext, taunts: window.__game.core.cfg.FEATURES.taunts }; });
    check('E4d ambush: first view, Enter finishes her line (tap ' + (a && a.tap) + ', t ' + (a && a.t.toFixed(2)) + ' < caption ' + (a && a.capT.toFixed(1)) + '); seen is stored (' + stored + ') and after a reload Enter skips to the caption (t ' + t0.toFixed(2) + ' -> ' + (b && b.t.toFixed(2)) + '), Enter again shows the card',
      !!a && a.tap === 1 && a.fullSay >= 0 && a.t < a.capT && stored === '1' && !!b && b.cur === 0 && b.t >= b.capT && c.scene === -1 && (c.taunts ? c.state === 'room' : c.state === 'card' && c.next === 'climb'), JSON.stringify({ a, stored, b, c }));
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
    await ev(pg, () => { const c = window.__game.core; c.G.cycle = 5; c.G.state = 'card'; c.G.cardLines = ['x']; c.G.cardNext = 'choice'; c.G.choiceKind = ''; c.G.cardT = 5; c.G.choice = 1; c.G.uiVersion++; });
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

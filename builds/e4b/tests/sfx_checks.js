require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// E4e2 checks: the 29 approved sound effects (owner 2026-12-03 01:14) wired to the game. Pages are served over http (the SFX share the
// music's AudioContext, which a file:// page does not make), front end on, frame cap 60, autoplay allowed (the unlock is checked in
// tests/e4c2_checks.js). Each check fails cleanly on game_before_E4e2.html (no __game.sfx hook). Called from tests/browser.js;
// standalone: node tests/sfx_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const PW = '/opt/npm-tools/node_modules/playwright';
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
// every audio node made by the page, by kind (createBufferSource, createGain, ...), after window.__nodesOn is set
const NODES = '(function () { var N = window.__nodes = {}; var P = (window.AudioContext || window.webkitAudioContext).prototype;' +
  " ['createBufferSource', 'createGain', 'createOscillator', 'createBiquadFilter', 'createBuffer', 'createDynamicsCompressor', 'createWaveShaper', 'createStereoPanner', 'createDelay', 'createConvolver'].forEach(function (k) {" +
  ' var o = P[k]; if (!o) return; P[k] = function () { if (window.__nodesOn) N[k] = (N[k] || 0) + 1; return o.apply(this, arguments); }; }); })();';
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const DESK = { viewport: { width: 1248, height: 624 } };
const ALL = ['slash', 'hit', 'minionDie', 'deflect', 'hurt', 'cursedHit', 'dash', 'spikeWarn', 'spikeStrike', 'laserWarn', 'laserBurn', 'teslaCharge', 'teslaArc',
  'holyWarn', 'holyDash', 'doorOpen', 'doorShut', 'orb', 'fireTick', 'uiMove', 'uiConfirm', 'uiBack', 'place', 'turn', 'invalid', 'lockArm', 'death', 'victory', 'ambush'];

module.exports = async function sfxChecks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  let nChecks = 0;
  const check0 = check;
  check = function (n, ok, d) { nChecks++; check0(n, ok, d); };
  async function safe(label, n, fn) {
    const before = nChecks;
    try { await fn(); } catch (e) { for (let i = nChecks - before; i < n; i++) check('E4e2 ' + label + ' (' + (i + 1) + ' of ' + n + ')', false, 'runner: ' + String(e && e.message || e).slice(0, 160)); }
  }
  async function open(ctxIn) {
    const ctx = ctxIn || await browser.newContext(DESK);
    if (!ctxIn) { await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: NODES }); }
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(400); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.sfx && window.__game.sfx().state === 'ready', null, { timeout: 15000 });
    return { pg, ctx, errs };
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  const info = (pg) => ev(pg, () => window.__game.sfx());
  const count = (s, n) => s.plays[s.names.indexOf(n)];
  const waitPlay = (pg, n, ms) => pg.waitForFunction((nn) => { const s = window.__game.sfx(); return s.plays[s.names.indexOf(nn)] > 0; }, n, { timeout: ms || 6000 }).then(() => true, () => false);
  // keep the player alive without blocking hits (hearts topped up), every 100 ms while fn runs
  async function alive(pg, ms) { for (let t = 0; t < ms; t += 100) { await ev(pg, () => { const c = window.__game.core; if (c.G.state === 'room') c.G.hearts = 3; }); await pg.waitForTimeout(100); } }
  // a shot standing on the player (hurt), or just ahead of her (slash deflects it)
  const shotAt = (pg, dx) => ev(pg, (d) => { const c = window.__game.core, p = c.player, s = c.shots.find((q) => !q.on); s.on = true; s.x = s.px = p.x + d; s.y = s.py = p.y; s.vx = 0; s.vy = 0; s.owner = 'yours'; s.name = 'fireball'; s.tell0 = c.room.t - 1; s.src = -1; }, dx);

  // 1. a scripted run plays every one of the 29 events at least once
  await safe('every event', 1, async () => {
    const { pg, ctx, errs } = await open();
    const menu = await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 5000 }).then(() => true, () => false);
    // menu, options, back
    await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(100); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
    await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(100); await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(100); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(100);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
    // build: spikes, a laser and a tesla in room 1 by taps, a turret turned, a refused tap, an erase
    await ev(pg, () => { const c = window.__game.core; c.goNext('build'); c.G.tut = -1; c.G.tutDone = 7; (function (k) { const m = k.shapeMask[0]; m.fill(0); [[8, 1, 9, 7], [16, 4, 17, 10]].forEach(function (q) { for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; }); })(c); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.G.budget = 999; });
    await pg.waitForTimeout(200);
    const tap = async (tool, cc, rr) => { await ev(pg, ([t, x, y]) => { const c = window.__game.core, g = c.ui.grid, B = c.cfg.BUILD_TILE; c.G.tool = c.TOOLS.indexOf(t); c.G.buildRoom = 0; c.queueTap(g.ox + (x + 0.5) * B, g.oy + (y + 0.5) * B); }, [tool, cc, rr]); await pg.waitForTimeout(120); };
    await tap('spike', 7, 5); await tap('spike', 12, 3); await tap('spike', 17, 7); await tap('tesla', 10, 8); await tap('laser', 14, 9);
    await tap('turret', 19, 4); await tap('turret', 19, 4); await tap('tar', 7, 5); await tap('erase', 19, 4);
    // spike grids in every room too (the chamber's beat tells), placed directly
    await ev(pg, () => { const c = window.__game.core; for (let r = 0; r < c.G.nRooms; r++) for (const [x, y] of [[5, 2], [13, 9], [17, 2]]) c.placeAt(r, 'spike', x, y); });
    // Lock & Arm: the ambush scene (its trapdoor), then the climb
    await ev(pg, () => { const c = window.__game.core; for (let r = 0; r < c.G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } c.lockBuild(); });
    await waitPlay(pg, 'ambush', 12000);
    await ev(pg, () => { const c = window.__game.core; c.G.scene = -1; c.G.cardT = 9; });
    // audit1 (shipped settings): the betrayal is up to 3 short cards (kid1); Enter through them
    for (let i = 0; i < 6 && await ev(pg, () => window.__game.core.G.state) !== 'room'; i++) { await pg.waitForTimeout(450); await ev(pg, () => { window.__game.core.G.cardT = 9; }); await pg.keyboard.press('Enter'); }
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 5000 }).catch(() => {});
    // the chamber: slash, dash, a skeleton slashed, a shot deflected, a Soul Orb, a cursed hit, a hit; then the beat tells and the door
    await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.player.fx = 1; c.player.fy = 0; c.player.x = 5 * 16; c.player.y = 3 * 16; c.room.exitOpen = true; });
    await ev(pg, () => { const c = window.__game.core, p = c.player; c.spawnEnemy('skeleton', p.x + 10, p.y, 'yours', 1); });
    await pg.keyboard.press('KeyE'); await alive(pg, 500);
    await shotAt(pg, 10); await pg.keyboard.press('KeyE'); await alive(pg, 500);
    await pg.keyboard.press('Space'); await alive(pg, 600);
    await ev(pg, () => { const c = window.__game.core, p = c.player, o = c.orbs[0]; o.on = true; o.x = p.x; o.y = p.y; });
    await alive(pg, 300);
    await ev(pg, () => { window.__game.core.player.inv = 0; window.__game.core.player.dashInv = 0; window.__game.core.player.cursed = true; }); await shotAt(pg, 0); await alive(pg, 1300);
    await ev(pg, () => { window.__game.core.player.inv = 0; }); await shotAt(pg, 0); await alive(pg, 300);
    // E4e4: the fire front starts FIRE_DELAY s after entry; wait on room time for FIRE_DELAY + FIRE_COL_TIME + 1 s (bounded) so fireTick can fire
    const fireAt = await ev(pg, () => { const c = window.__game.core; return c.cfg.FIRE_DELAY + c.cfg.FIRE_COL_TIME + 1; });
    for (let w = 0; w < (fireAt * 1000 + 6000) * 2; w += 500) { await alive(pg, 500); if (await ev(pg, (fa) => { const c = window.__game.core; return c.G.state !== 'room' || c.room.t >= fa; }, fireAt)) break; }
    // the throne: Holy Dash tell and launch, a death (retry card), then the Hero slashed down (victory)
    await ev(pg, () => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss2') i++; c.G.ci = i - 1; c.goNext('next'); });
    await alive(pg, 4000);
    await ev(pg, () => { const c = window.__game.core; c.G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0; });
    await shotAt(pg, 0); await pg.waitForTimeout(400);
    await ev(pg, () => { window.__game.core.G.cardT = 9; }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
    await ev(pg, () => { const c = window.__game.core, h = c.hero, p = c.player; h.hp = 0.01; p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; p.slashCd = 0; });
    await pg.keyboard.press('KeyE'); await pg.waitForTimeout(500);
    // tune2 (owner 2026-12-06: phase 3 on): that slash starts phase 3 (the throne crumbles); slash him down again for the victory
    if (await ev(pg, () => window.__game.core.hero.phase === 3 && window.__game.core.hero.on)) {
      await pg.waitForTimeout(400);
      await ev(pg, () => { const c = window.__game.core, h = c.hero, p = c.player; h.hp = 0.01; p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; p.slashCd = 0; p.inv = 9; });
      await pg.keyboard.press('KeyE'); await pg.waitForTimeout(500);
    }
    const s = await info(pg);
    const missing = ALL.filter((n) => !(count(s, n) > 0));
    errors.push(...errs); await ctx.close();
    check('E4e2 every sound event plays at least once in a scripted run (' + (ALL.length - missing.length) + ' of ' + ALL.length + '; ' + s.total + ' plays; missing: ' + (missing.join(', ') || 'none') + ')',
      menu && missing.length === 0 && s.names.length === ALL.length, JSON.stringify({ missing, plays: s.plays }));
  });

  // 2-4. a quiet room: no plays in 5 s; paused: no plays; one strike per beat for several spike grids; nodes: one BufferSource per play
  await safe('quiet room, pause, one strike, nodes', 4, async () => {
    const { pg, ctx, errs } = await open();
    await ev(pg, () => { const c = window.__game.core; c.goNext('build'); c.G.tut = -1; c.G.tutDone = 7; (function (k) { const m = k.shapeMask[0]; m.fill(0); [[8, 1, 9, 7], [16, 4, 17, 10]].forEach(function (q) { for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; }); })(c); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); });
    // Lock & Arm fills the rooms a step at a time under the ambush scene: wait for it, then empty every room
    await pg.waitForFunction(() => !window.__game.core.G.lockPend, null, { timeout: 8000 }).catch(() => {});
    await ev(pg, () => { const c = window.__game.core; c.G.scene = -1;
      for (let r = 0; r < c.layouts.length; r++) { c.layouts[r].np = 0; c.layouts[r].npl = 0; }
      const F = c.cfg.FEATURES; F.sidekicks = false; F.imps = false; F.fire = false; F.exitBeat = false; c.goNext('climb'); c.G.tut = -1;
      for (const e of c.enemies) if (e.on) { e.on = false; if (e.guard) c.room.guards--; } });
    await pg.waitForTimeout(300);
    const q0 = await info(pg);
    await alive(pg, 5000);
    const q1 = await info(pg);
    const quiet = await ev(pg, () => { const c = window.__game.core; return { state: c.G.state, enemies: c.enemies.filter((e) => e.on).length, haz: c.room.hazCount, t: c.room.t }; });
    // eight spike grids in one chamber, one beat apart: strikes per beat
    await ev(pg, () => { const c = window.__game.core; c.G.state = 'build'; c.startBuild(); c.G.tut = -1; (function (k) { const m = k.shapeMask[0]; m.fill(0); [[8, 1, 9, 7], [16, 4, 17, 10]].forEach(function (q) { for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; }); })(c); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.G.budget = 999;
      for (const [x, y] of [[5, 2], [9, 2], [13, 2], [17, 2], [5, 9], [9, 9], [13, 9], [17, 9]]) c.placeAt(0, 'spike', x, y); c.lockBuild(); c.G.scene = -1; c.goNext('climb'); c.G.tut = -1; });
    await pg.waitForTimeout(200);
    // per frame in the page: spike A strike edges and spikeStrike plays
    await ev(pg, () => { const g = window.__game, c = g.core, R = window.__sr = { edges: 0, plays: 0, frames: 0, grids: 0 }; let prev = c.spikeState(c.room.t, 0), p0 = g.sfx().plays[g.sfx().names.indexOf('spikeStrike')];
      for (let k = 0; k < c.map.length; k++) if (c.map[k] & c.F.SPA) R.grids++;
      (function f() { const st = c.spikeState(c.room.t, 0); if (st === 2 && prev !== 2) R.edges++; prev = st; R.frames++; if (R.frames < 420) { requestAnimationFrame(f); return; }
        // 3js2: plays, sounds and nodes are read on the same frame that ends the edge count (one window; the wall loop below ran 0.6-1.6 s
        // longer than 420 frames, so a strike in that tail counted as a play with no edge: 4 plays / 3 edges in the 3js2 suite)
        const s = g.sfx(); R.plays = s.plays[s.names.indexOf('spikeStrike')] - R.p0; R.played = s.total - R.t0; window.__nodesOn = false; R.nodes = Object.assign({}, window.__nodes); R.done = true; })();
      R.p0 = p0; R.t0 = g.sfx().total; for (const k in window.__nodes) delete window.__nodes[k]; window.__nodesOn = true; });
    for (let t = 0; t < 20000; t += 100) { if (await ev(pg, () => { const c = window.__game.core; if (c.G.state === 'room') { c.G.hearts = 3; c.player.inv = 9; } return !!window.__sr.done; })) break; await pg.waitForTimeout(100); }
    // the node window: every audio node made while __nodesOn (the 7 s above), against the sounds played in it
    const sr = await ev(pg, () => { window.__nodesOn = false; return Object.assign({ plays: -1, played: -1, nodes: { notDone: 1 } }, window.__sr); });
    const playsIn = sr.plays;
    // paused: 3 s, no plays
    await pg.keyboard.press('KeyP'); await pg.waitForTimeout(300);
    const p0 = await info(pg); await pg.waitForTimeout(3000); const p1 = await info(pg);
    const paused = await ev(pg, () => window.__game.core.G.paused);
    errors.push(...errs); await ctx.close();
    check('E4e2 a quiet room (no hazards, monsters, fire or door beat) plays nothing in 5 s (' + (q1.total - q0.total) + ' plays; ' + JSON.stringify(quiet) + ')',
      quiet.state === 'room' && quiet.enemies === 0 && quiet.haz === 0 && quiet.t > 4 && q1.total === q0.total, JSON.stringify({ q0: q0.total, q1: q1.total, quiet, which: q1.names.filter((n, i) => q1.plays[i] !== q0.plays[i]) }));
    check('E4e2 ' + sr.grids + ' spike tiles of 8 grids striking on one beat play one strike per beat (' + sr.edges + ' strike beats, ' + playsIn + ' strike plays)', sr.grids >= 40 && sr.edges >= 2 && playsIn === sr.edges, JSON.stringify(sr));
    const kinds = Object.keys(sr.nodes), made = kinds.reduce((a, k) => a + sr.nodes[k], 0), bs = sr.nodes.createBufferSource || 0;
    check('E4e2 audio nodes over 7 s of play: one BufferSource per sound played and nothing else (' + JSON.stringify(sr.nodes) + ' for ' + sr.played + ' plays)',
      sr.played > 0 && kinds.every((k) => k === 'createBufferSource') && bs === sr.played, JSON.stringify({ nodes: sr.nodes, played: sr.played, made }));
    check('E4e2 paused: no sound plays in 3 s (' + (p1.total - p0.total) + ')', paused === true && p1.total === p0.total, JSON.stringify({ paused, p0: p0.total, p1: p1.total }));
  });

  // 5. the Effects volume bar changes the SFX gain and is saved
  await safe('effects volume', 1, async () => {
    const ctx = await browser.newContext(DESK);
    await ctx.addInitScript({ content: CAP60 });
    const { pg, errs } = await open(ctx);
    await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 5000 }).catch(() => {});
    const g0 = (await info(pg)).gain;
    await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(100); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
    await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(100);
    for (let i = 0; i < 4; i++) { await pg.keyboard.press('ArrowLeft'); await pg.waitForTimeout(80); }
    await pg.waitForTimeout(400);
    const a = await info(pg), music = await ev(pg, () => window.__game.fe().vol);
    const stored = await ev(pg, () => { try { return localStorage.getItem('tgiootgy.sfx'); } catch (e) { return 'err'; } });
    await pg.reload();
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().state !== 'off' && window.__game.stats.frames > 5, null, { timeout: 15000 }).catch(() => {});
    const v2 = await ev(pg, () => (window.__game.sfx ? window.__game.sfx().vol : -1));
    errors.push(...errs); await ctx.close();
    check('E4e2 the Effects volume bar (options row 2) sets the SFX gain and is saved (gain ' + g0 + ' -> ' + (a.gain && a.gain.toFixed(3)) + ' at ' + a.vol + '/10, music stays ' + music + ', stored ' + stored + ', after reload ' + v2 + ')',
      g0 === 1 && a.vol === 6 && Math.abs(a.gain - 0.6) < 0.02 && music === 10 && stored === '6' && v2 === 6, JSON.stringify({ g0, a: { vol: a.vol, gain: a.gain }, music, stored, v2 }));
  });

  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const res = [], errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => res.push({ n, ok, d }) }).then(() => {
    for (const r of res) { console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok) console.log('     ' + r.d); }
    if (errors.length) console.log('PAGE ERRORS ' + errors.slice(0, 5).join(' | '));
    console.log(res.filter((r) => r.ok).length + ' of ' + res.length + ' E4e2 SFX checks pass');
    process.exit(res.every((r) => r.ok) && !errors.length ? 0 : 1);
  }, (e) => { console.log('RUNNER ERROR ' + (e && e.stack || e)); process.exit(2); });
}

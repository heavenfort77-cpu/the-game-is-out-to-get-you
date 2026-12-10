require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// perf1 (audit 2026-12-05, owner 10:18): runtime perf gate in the heaviest scene, as real play. The throne fight (boss2) with all 3 rings and
// a lantern-only dungeon (8 lanterns, the pool cap), the good bot playing, hearts and hero HP held, 1x, frame cap locked at 60.
// Desktop 1920x1080 (master) and phone 844x390 at 3x density with touch. 6 s settle, then 20 s measured, then 30 s more for the heap.
// Gates (pass/fail): game-code allocation <= 1 KB/s (CDP heap sampling, sites in the game file only); main canvas per drawn frame:
// 0 save/restore/text/gradient/pattern/shadow/filter, drawImage <= 200; heap objects (snapshot diff after GC, compiled code left out) grow
// <= 32 KB over the last 30 s; pools keep
// their size; the bot acts (slashes); no page errors. Frame JS times are reported, not gated: this machine has no real GPU (rule 25).
// The checks fail (they do not throw) on a mutated copy: see docs/E4_LOG.md "perf1". Called from tests/browser.js;
// standalone: node tests/perf_gate_checks.js [game.html]
const path = require('path');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const LIM = { ALLOC_KBPS: 1, DRAW_IMAGE: 200, HEAP_KB: 32, SETTLE_MS: 6000, MEASURE_MS: 20000, HEAP_MS: 30000 };
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
// frame JS per loop callback (update + render), as release/opengame/measure.js does
const FT = '(function () { var o = window.requestAnimationFrame.bind(window), B = window.__FT = new Float64Array(20000), n = 0; window.__FTn = function () { return n; };' +
  ' window.requestAnimationFrame = function (cb) { if (cb.name !== "frame") return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts); if (n < 20000) B[n++] = performance.now() - t0; }); }; })();';
// canvas 2D calls and state sets while window.__ccOn, split main (the page's canvas) and offscreen
const CC = '(function () { var P = CanvasRenderingContext2D.prototype, C = window.__CC = { main: {}, off: {} }, main = null;' +
  ' function bin(c) { if (!main) { var cs = document.querySelectorAll("canvas"); for (var i = 0; i < cs.length; i++) if (cs[i].isConnected) { main = cs[i]; break; } } return c === main ? C.main : C.off; }' +
  ' ["drawImage", "fillRect", "fillText", "strokeText", "measureText", "save", "restore", "putImageData", "getImageData", "createLinearGradient", "createRadialGradient", "createConicGradient", "createPattern"].forEach(function (k) {' +
  ' var f = P[k]; if (!f) return; P[k] = function () { if (window.__ccOn) { var b = bin(this.canvas); b[k] = (b[k] || 0) + 1; } return f.apply(this, arguments); }; });' +
  ' ["shadowBlur", "filter", "globalAlpha", "globalCompositeOperation"].forEach(function (k) { var d = Object.getOwnPropertyDescriptor(P, k); if (!d) return;' +
  ' Object.defineProperty(P, k, { get: d.get, configurable: true, set: function (v) { if (window.__ccOn) { var b = bin(this.canvas); b["set:" + k] = (b["set:" + k] || 0) + 1; } d.set.call(this, v); } }); }); })();';
const BANNED = ['save', 'restore', 'fillText', 'strokeText', 'measureText', 'createLinearGradient', 'createRadialGradient', 'createConicGradient', 'createPattern', 'set:shadowBlur', 'set:filter'];
const VIEWS = [
  { label: 'desktop 1920x1080', opts: { viewport: { width: 1920, height: 1080 } } },
  { label: 'phone 844x390 dpr3 touch', opts: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } }
];

module.exports = async function perfGateChecks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  // P3 (2026-12-08): PERF_BOT (a bot file, for the frozen-bot mutation) and PERF_PH (one phase) for standalone runs; unset = as before
  const BOT = process.env.PERF_BOT || path.join(__dirname, 'bot.js'), name = path.basename(GAME);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
  // tune2 (owner 2026-12-06: phase 3 on): the throne fight is gated twice, in phase 2 (3 rings) and in phase 3 (the floor falling)
  for (const ph of (process.env.PERF_PH ? [+process.env.PERF_PH] : [2, 3])) for (const v of VIEWS) {
    const tag = 'perf1 ' + v.label + (ph === 3 ? ' phase 3' : '') + ': ';
    const N = 6;
    let done = 0;
    const ck = (n, ok, d) => { done++; check(tag + n, ok, d); };
    let ctx = null;
    try {
      ctx = await browser.newContext(v.opts);
      // 3js2: the page's dice are pinned (as PINNED in the other checks), so every run plays the same fight: with free dice the phase 3
      // floor once fell so that the bot never reached him in the 20 s window (0 slashes; 7-19 in the other runs)
      await ctx.addInitScript(() => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
      for (const s of [CAP60, FT, CC]) await ctx.addInitScript({ content: s });
      const pg = await ctx.newPage(), errs = [];
      pg.on('pageerror', (e) => errs.push(String(e)));
      pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
      await pg.goto('file://' + path.resolve(GAME));
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
      await pg.waitForFunction(() => !window.__game.art || window.__game.art().state !== 'loading', null, { timeout: 20000 });
      for (let i = 0; i < 80 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
      await pg.addScriptTag({ path: BOT });
      // lantern-only dungeon (as browser.js "heaviest scene"), locked; then the climb jumps to the throne door the way run.js toBoss does
      await pg.evaluate(() => {
        const core = window.__game.core;
        core.G.state = 'build'; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
        for (let room = 0; room < core.G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
        core.lockBuild(); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(1 / 60); }
      });
      await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 20000 });
      await pg.evaluate(() => {
        const core = window.__game.core; let i = 0; while (core.chambers[i].kind !== 'boss2') i++;
        for (let k = 0; k < 3000 && core.room.kind !== 'boss2'; k++) {
          core.G.ci = i - 1; core.G.tut = -1; core.G.tutOn = false; core.player.x = 25.5 * 16; core.player.y = 6 * 16;
          core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false;
          core.update(core.cfg.STEP); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(core.cfg.STEP); }
        }
      });
      await pg.waitForFunction(() => window.__game.core.room.kind === 'boss2' && window.__game.core.G.state === 'room', null, { timeout: 10000 });
      await pg.evaluate(() => {
        const core = window.__game.core, bot = window.makeBot(core, { skill: 'good', seed: 1 }), orig = core.update;
        // fix1 invariant: the first non-finite bot input, player or live shot is kept with its game time (no allocation unless it fires)
        window.__finite = ''; const fin = Number.isFinite, inp = core.input, p = core.player;
        const watch = function () { if (window.__finite) return; let w = ''; if (!fin(inp.mx) || !fin(inp.my)) w = 'input'; else if (core.G.state === 'room' && (!fin(p.x) || !fin(p.y))) w = 'player'; else for (let i = 0; i < core.shots.length; i++) { const s = core.shots[i]; if (s.on && !(fin(s.vx) && fin(s.vy) && fin(s.x) && fin(s.y))) { w = 'shot ' + s.name; break; } } if (w) window.__finite = w + ' at room t ' + core.room.t.toFixed(2); };
        core.update = function (dt) { bot(dt); orig(dt); watch(); if (core.G.state === 'room') { core.G.hearts = core.cfg.HEARTS; core.hero.hp = 1e9; if (core.hero.phase === 3) core.hero.p3T = 0; } };
        // (tune2: phase 3's survive timer is held too, so the measured window stays in the fight)
        // rg (the game changed on purpose: only Red raises rings): the throne fight of this cycle's ranger with the most powers a first climb
        // gives (four); browser.js "heaviest scene" and ci/perf_gpu.js fight Red, rings up, with six
        core.setupRoom(core.G.ci); core.rc.lv[0] = core.rc.lv[2] = core.rc.lv[9] = core.rc.lv[10] = 3; core.rc.any = 4;
        core.hero.ringT = 0; window.__game.setTimeScale(1);
      });
      if (ph === 3) await pg.evaluate(() => { const core = window.__game.core; if (core.startPhase3) core.startPhase3(); });
      // rg: a ranger's moves come round every 10-15 s now, so the 6 s of settling play at 4x: every move has run before the window opens
      // (cause: the first call of each move's code counted as allocation, 'heroRest' 0.29 KB/s for a function called 5 times in 20 s)
      await pg.evaluate(() => window.__game.setTimeScale(4));
      await pg.waitForTimeout(LIM.SETTLE_MS);
      await pg.evaluate(() => window.__game.setTimeScale(1));
      const pools = () => pg.evaluate(() => { const c = window.__game.core; return [c.enemies.length, c.shots.length, c.sparks.length, c.orbs.length, c.lanterns.length].join(','); });
      const cdp = await ctx.newCDPSession(pg);
      const p0 = await pools();
      const a = await pg.evaluate(() => { window.__ccOn = true; return { ft: window.__FTn(), d: window.__game.stats.draws, f: window.__game.stats.frames, cc: JSON.stringify(window.__CC), sl: window.__game.core.player.slashId }; });
      await cdp.send('HeapProfiler.enable');
      await cdp.send('HeapProfiler.startSampling', { samplingInterval: 512 });
      await pg.waitForTimeout(LIM.MEASURE_MS);
      const prof = (await cdp.send('HeapProfiler.stopSampling')).profile;
      const b = await pg.evaluate((a0) => {
        window.__ccOn = false;
        const n = window.__FTn(), B = window.__FT, js = []; for (let i = a0.ft; i < n; i++) js.push(B[i]); js.sort((x, y) => x - y);
        const q = (p) => js.length ? js[Math.min(js.length - 1, Math.floor(p * js.length))] : -1, core = window.__game.core;
        return { d: window.__game.stats.draws, f: window.__game.stats.frames, cc: JSON.stringify(window.__CC), sl: core.player.slashId, kind: core.room.kind, state: core.G.state, rings: core.hero.rings, kind2: core.hero.kind, phase: core.hero.phase, holes: core.crumble ? core.crumble.reduce((x, y) => x + (y === 2 ? 1 : 0), 0) : 0,
          lant: core.lanterns.filter((o) => o.on).length, err: window.__game.getError(), ft: { n: js.length, med: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), p99: +q(0.99).toFixed(2), worst: js.length ? +js[js.length - 1].toFixed(2) : -1 } };
      }, a);
      const p1 = await pools();
      // allocation by site: sampled bytes whose top frame is in the game file
      const nodes = {}; (function idx(nd) { nodes[nd.id] = nd; (nd.children || []).forEach(idx); })(prof.head);
      let gameB = 0; const sites = {};
      for (const s of prof.samples || []) { const f = nodes[s.nodeId].callFrame; { const u = path.basename(f.url.split('?')[0]); if (u !== name && u !== 'three.min.js') continue; } gameB += s.size; const k = (f.functionName || '(anon)') + ':' + (f.lineNumber + 1); sites[k] = (sites[k] || 0) + s.size; }
      const secs = LIM.MEASURE_MS / 1000, kbps = gameB / 1024 / secs;
      const top = Object.entries(sites).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, s]) => k + ' ' + (s / 1024 / secs).toFixed(2)).join(', ');
      const draws = b.d - a.d, loops = b.f - a.f, c0 = JSON.parse(a.cc), c1 = JSON.parse(b.cc);
      const per = (k) => ((c1.main[k] || 0) - (c0.main[k] || 0)) / Math.max(1, draws);
      const banned = BANNED.filter((k) => per(k) > 0).map((k) => k + ' ' + per(k).toFixed(2));
      // heap objects, 30 s apart after the measured window: two snapshots after GC, growth by node type + name. Compiled code (type 'code':
      // V8 optimising more functions as play goes on, about 90 KB in 30 s here) is not a leak and is left out (perf1 cause, docs/E4_LOG.md)
      const snap = async () => {
        await pg.evaluate(() => window.gc());
        const parts = [], on = (m) => parts.push(m.chunk);
        cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
        await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
        cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
        const S = JSON.parse(parts.join('')), m = S.snapshot.meta, F = m.node_fields.length, T = m.node_types[0];
        const ti = m.node_fields.indexOf('type'), ni = m.node_fields.indexOf('name'), si = m.node_fields.indexOf('self_size'), o = {};
        for (let i = 0; i < S.nodes.length; i += F) { const ty = T[S.nodes[i + ti]]; if (ty === 'code') continue; const k = ty + ' ' + String(S.strings[S.nodes[i + ni]]).slice(0, 50); o[k] = (o[k] || 0) + S.nodes[i + si]; }
        return o;
      };
      const s1 = await snap();
      await pg.waitForTimeout(LIM.HEAP_MS);
      const s2 = await snap();
      const keys = Object.keys(s2).filter((k) => s2[k] !== (s1[k] || 0)).sort((x, y) => (s2[y] - (s1[y] || 0)) - (s2[x] - (s1[x] || 0)));
      let grow = 0; for (const k of Object.keys(s2)) grow += s2[k] - (s1[k] || 0); for (const k of Object.keys(s1)) if (!(k in s2)) grow -= s1[k];
      grow /= 1024;
      const growTop = keys.slice(0, 4).map((k) => k + ' ' + ((s2[k] - (s1[k] || 0)) / 1024).toFixed(1) + ' KB').join(', ');
      const endErr = await pg.evaluate(() => window.__game.getError()), finP = await pg.evaluate(() => window.__finite);
      const scene = b.kind === 'boss2' && b.state === 'room' && b.lant === 8 && (ph === 2 ? b.kind2 === 0 : b.phase === 3 && b.holes > 0);
      const info = 'frame JS ms median ' + b.ft.med + ' p95 ' + b.ft.p95 + ' p99 ' + b.ft.p99 + ' worst ' + b.ft.worst + ' (not gated: no real GPU); loops ' + loops + ' draws ' + draws + ' in ' + secs + ' s';
      ck('real play in the throne fight (boss2, ' + (ph === 2 ? 'the Tide' : 'phase 3, ' + b.holes + ' holes') + ', 8 lanterns, bot slashing ' + (b.sl - a.sl) + ' times), no page errors, input / player / shots finite', scene && b.sl - a.sl > 0 && draws > 0 && !b.err && !endErr && errs.length === 0 && !finP,
        JSON.stringify({ kind: b.kind, state: b.state, rings: b.rings, phase: b.phase, holes: b.holes, lant: b.lant, err: b.err || endErr, errs: errs.slice(0, 3), nonFinite: finP || 'none' }) + '; ' + info);
      ck('game-code allocation ' + kbps.toFixed(2) + ' KB/s <= ' + LIM.ALLOC_KBPS + ' (heap sampling)', scene && kbps <= LIM.ALLOC_KBPS, 'top sites KB/s: ' + (top || 'none'));
      ck('main canvas per drawn frame: no save/restore/text/gradient/pattern/shadow/filter', scene && draws > 0 && banned.length === 0, banned.length ? banned.join(', ') : 'none; ' + JSON.stringify(c1.main));
      ck('main canvas drawImage per drawn frame ' + per('drawImage').toFixed(1) + ' <= ' + LIM.DRAW_IMAGE, scene && draws > 0 && per('drawImage') <= LIM.DRAW_IMAGE, info);
      ck('heap objects after GC (compiled code left out) grow ' + grow.toFixed(1) + ' KB <= ' + LIM.HEAP_KB + ' over ' + LIM.HEAP_MS / 1000 + ' s', scene && grow <= LIM.HEAP_KB, 'top: ' + (growTop || 'none'));
      ck('pools keep their size (enemies, shots, sparks, orbs, lanterns)', scene && p0 === p1, p0 + ' -> ' + p1);
    } catch (e) {
      for (let i = done; i < N; i++) check(tag + 'runner (' + (i + 1) + ' of ' + N + ')', false, 'runner: ' + String(e && e.message || e).split('\n')[0].slice(0, 160));
    }
    if (ctx) await ctx.close();
  }
  await browser.close();
};

if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  console.log('testing ' + GAME + ' sha256 ' + require('crypto').createHash('sha256').update(require('fs').readFileSync(GAME)).digest('hex').slice(0, 12));
  let pass = 0, n = 0;
  const check = (name, ok, d) => { n++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + d)); };
  module.exports({ errors: [], check, GAME }).then(() => { console.log(pass + ' of ' + n + ' checks pass'); process.exit(pass === n ? 0 : 1); }, (e) => { console.log('runner error ' + e.message); process.exit(2); });
}

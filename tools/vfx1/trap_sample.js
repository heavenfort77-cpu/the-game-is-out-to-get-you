// Trap redraw sample (2026-12-09): chamber 1 with 3x3 spike grids (A cols 8-10 rows 4-6, B cols 14-16 rows 6-8) and 6 turrets placed,
// clock frozen at: A warning, A up, B up. Math.random seeded, so two builds give the same room. Play size 1248x624, normal look.
// Usage: node tools/vfx1/trap_sample.js <game.html> <outDir> [seed] [features k=v,...]
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const GAME = path.resolve(process.argv[2]), OUT = process.argv[3], SEED = +(process.argv[4] || 7), EXTRA = process.argv[5] || '';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(GAME) : u); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200); r.end(fs.readFileSync(f)); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const VW = (process.env.VIEW || '1248x624').split('x').map(Number);
  const ctx = await b.newContext({ viewport: { width: VW[0], height: VW[1] }, deviceScaleFactor: +(process.env.DPR || 1) });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true; (function () { var s = ' + SEED + ' >>> 0; Math.random = function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();' });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.text().slice(0, 200)); });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 30000 });
  const info = await pg.evaluate((extra) => {
    const g = window.__game, c = g.core, G = c.G, F = c.F, cfg = c.cfg;
    for (const kv of extra.split(',').filter(Boolean)) { const [k, v] = kv.split('='); cfg.FEATURES[k] = v === 'true'; }
    G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
    c.lockBuild(); let k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 4000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; g.setTimeScale(0); G.barkPend = 0;
    for (const e of c.enemies) e.on = false;
    for (const tu of c.turrets) tu.on = false;
    const COLS = cfg.COLS, add = (x0, y0, fl) => { for (let y = y0; y < y0 + 3; y++) for (let x = x0; x < x0 + 3; x++) { const i = y * COLS + x; if (!(c.map[i] & F.WALL)) c.map[i] |= fl; } };
    add(8, 4, F.SPA); add(14, 6, F.SPB);
    let n = 0; for (let i = 0; i < c.map.length; i++) if (c.map[i] & (F.SPA | F.SPB | F.PAD | F.RING | F.JET | F.RIP | F.ROD)) c.hazList[n++] = i;
    c.room.hazCount = n;
    if (c.rebuildRoomLayer) c.rebuildRoomLayer();
    // turrets: yours aim 0-4 on row 9, his aim 1 at col 19 row 4 (floor tiles in the sample room; walls skipped)
    const spots = [[4, 9, 'yours', 0], [6, 9, 'yours', 1], [8, 9, 'yours', 2], [10, 9, 'yours', 3], [12, 9, 'yours', 4], [19, 4, 'hero', 1], [19, 8, 'hero', 2]];
    let ti = 0; for (const [x, y, o, d] of spots) { const tu = c.turrets[ti++]; tu.on = true; tu.x = x * 16 + 8; tu.y = y * 16 + 8; tu.owner = o; tu.dir = d - 1; tu.phase = o === 'hero' ? cfg.COUNTER_OFFSET : 0; tu.spd = 1; }
    // round 7: one laser (aim W), one tesla, one saw
    if (c.lasers && c.lasers[6]) { const L = c.lasers[6]; L.on = true; L.x = 21 * 16 + 8; L.y = 9 * 16 + 8; L.dir = 2; L.len = 3; L.both = false; }
    if (c.teslas && c.teslas[6]) { const Q = c.teslas[6]; Q.on = true; Q.x = 15 * 16 + 8; Q.y = 9 * 16 + 8; Q.arc = 0; Q.r = cfg.TESLA_R; }
    if (c.saws && c.saws[6]) { const Z = c.saws[6]; Z.on = true; Z.x = 17 * 16 + 8; Z.y = 6 * 16 + 8; Z.spd = 1; }
    // one Soul Lantern at col 15 row 3 (round 4 sample)
    if (c.lanterns && c.lanterns[7]) { const L = c.lanterns[7]; L.on = true; L.x = 15 * 16 + 8; L.y = 3 * 16 + 8; L.k = 0; }
    c.player.x = c.player.px = 2.5 * 16; c.player.y = c.player.py = 6.5 * 16; c.player.inv = 0;
    const find = (f) => { for (let t = 0.01; t < 6; t += 0.01) if (f(t)) return +(t + 0.02).toFixed(2); return -1; };
    return { tTell: find((t) => c.spikeState(t, 0) === 1), tUpA: find((t) => c.spikeState(t, 0) === 2), tUpB: find((t) => c.spikeState(t, cfg.COUNTER_OFFSET) === 2), haz: n, rebuild: !!c.rebuildRoomLayer, bake: g.bake ? g.bake() : null };
  }, EXTRA);
  for (const [nm, t] of [['tellA', info.tTell], ['upA', info.tUpA], ['upB', info.tUpB]]) {
    await pg.evaluate((tt) => { window.__game.core.room.t = tt; }, t);
    const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 3, f0, { timeout: 10000 });
    await pg.locator('canvas').screenshot({ path: path.join(OUT, 'trap_' + nm + '.png') });
  }
  info.bake = await pg.evaluate(() => (window.__game.bake ? window.__game.bake() : null));
  info.art = await pg.evaluate(() => { const a = window.__game.art(); return JSON.stringify(a).slice(0, 300); });
  console.log(JSON.stringify(Object.assign(info, { errors: errs })));
  await b.close(); srv.close();
})();

// VFX pass 1 probe (2026-12-09): how much the decoration layers (light pool, embers, chamber grade) dim the warning tells.
// Chamber 1, 3x3 spike grids injected (A at cols 8-10 rows 4-6, B at cols 14-16 rows 6-8), room clock frozen at each beat's warning.
// Usage: node tools/vfx1/tells_probe.js <game.html> <outDir> [extraFeatures as k=v,k=v]
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const GAME = path.resolve(process.argv[2]), OUT = process.argv[3], EXTRA = process.argv[4] || '';
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(GAME) : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200); r.end(fs.readFileSync(f)); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.coreWarm() === -1, null, { timeout: 20000 });
  await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
  const info = await pg.evaluate((extra) => {
    const g = window.__game, c = g.core, G = c.G, F = c.F, cfg = c.cfg;
    for (const kv of extra.split(',').filter(Boolean)) { const [k, v] = kv.split('='); cfg.FEATURES[k] = v === 'true'; }
    G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
    c.lockBuild(); let k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 4000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; g.setTimeScale(0);
    for (const e of c.enemies) e.on = false;
    const COLS = cfg.COLS, add = (x0, y0, fl) => { for (let y = y0; y < y0 + 3; y++) for (let x = x0; x < x0 + 3; x++) { const i = y * COLS + x; c.map[i] = (c.map[i] & F.WALL) ? c.map[i] : (c.map[i] | fl); } };
    add(8, 4, F.SPA); add(14, 6, F.SPB);
    let n = 0; for (let i = 0; i < c.map.length; i++) if (c.map[i] & (F.SPA | F.SPB | F.PAD | F.RING | F.JET | F.RIP | F.ROD)) c.hazList[n++] = i;
    c.room.hazCount = n;
    c.player.x = c.player.px = 3.5 * 16; c.player.y = c.player.py = 9.5 * 16; c.player.inv = 0;
    // one turret, one laser and one tesla on beat A (the spikes' beat), so every kind of floor tell is in the frame
    const tu = c.turrets[7]; tu.on = true; tu.x = 12.5 * 16; tu.y = 2.5 * 16; tu.phase = 0; tu.dir = 1; tu.owner = 'hero'; tu.spd = 1;
    const la = c.lasers[7]; la.on = true; la.x = 19.5 * 16; la.y = 3.5 * 16; la.dir = 1; la.len = 5; la.both = false;
    const te = c.teslas[7]; te.on = true; te.x = 5.5 * 16; te.y = 3.5 * 16; te.arc = 0; te.r = 2;
    let tA = -1, tB = -1; for (let t = 0.01; t < 6 && (tA < 0 || tB < 0); t += 0.01) { if (tA < 0 && c.spikeState(t, 0) === 1) tA = +(t + 0.05).toFixed(2); if (tB < 0 && c.spikeState(t, cfg.COUNTER_OFFSET) === 1) tB = +(t + 0.05).toFixed(2); }
    return { st: G.state, kind: c.room.kind, tA, tB, haz: n, gl: !!(g.glx && g.glx.isGL) };
  }, EXTRA);
  // bare = no decoration; before = decoration, tells under it; after = decoration, tells above it (same room, same frame)
  const MODES = [['bare', false, false], ['deco', true, false], ['top', true, true]];
  info.draws = {};
  for (const [nm, t] of [['A', info.tA], ['B', info.tB]]) for (const [m, on, top] of MODES) {
    await pg.evaluate((a) => { const c = window.__game.core, Fe = c.cfg.FEATURES; Fe.lightPool = a[1]; Fe.embers = a[1]; Fe.chamberGrade = a[1]; Fe.tellTop = a[2]; c.room.t = a[0]; }, [t, on, top]);
    const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 3, f0, { timeout: 10000 });
    info.draws[nm + '_' + m] = await pg.evaluate(() => window.__game.stats.rects);
    await pg.locator('canvas').screenshot({ path: path.join(OUT, 'tell' + nm + '_' + m + '.png') });
  }
  console.log(JSON.stringify(Object.assign(info, { errors: errs })));
  await b.close(); srv.close();
})();

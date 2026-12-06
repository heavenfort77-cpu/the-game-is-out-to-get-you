// gfx1 sample at play size (1248x624, 3x): chamber 1 and boss rooms, room clock frozen, light pool + foot shadows off / shadows / both.
// Usage: node tools/gfx1/sample.js <game.html> <outDir> <kind:t,kind:t,...>  (kind = plain | boss1 | boss2 | remix; plain = chamber 1)
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const GAME = path.resolve(process.argv[2]), OUT = process.argv[3], TS = process.argv[4].split(',').map((v) => v.split(':'));
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(GAME) : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.coreWarm() === -1, null, { timeout: 20000 });
  await pg.evaluate(() => { const c = window.__game.core; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb');
    for (let i = 0; i < 40 && c.G.state !== 'room'; i++) { c.G.cardT = 9; c.input.confirm = true; c.update(1 / 60); } });
  await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 });
  const info = await pg.evaluate(() => { const c = window.__game.core; window.__game.setTimeScale(0); return { kind: c.room.kind, fire: c.room.fire, delay: c.cfg.FIRE_DELAY, col: c.cfg.FIRE_COL_TIME }; });
  const MODES = [['off', false, false], ['shadow', false, true], ['light', true, true]];
  for (const [kind, ts] of TS) {
    const t = +ts;
    if (kind !== 'plain') await pg.evaluate((k) => { const c = window.__game.core; c.G.state = 'room'; let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== k) i++; c.G.ci = i - 1; c.goNext('next'); }, kind);
    await pg.waitForTimeout(400);
    // the sample room gets 2 lanterns and 1 tesla (they are pieces the player places; the bare rooms have none)
    await pg.evaluate(() => { const c = window.__game.core, L = c.lanterns, Te = c.teslas;
      L[0].on = true; L[0].x = 200; L[0].y = 56; L[0].k = 2; L[1].on = true; L[1].x = 330; L[1].y = 130; L[1].k = 2;
      Te[0].on = true; Te[0].x = 120; Te[0].y = 150; Te[0].r = 2; Te[0].arc = 0; });
    for (const [m, lp, fs] of MODES) {
      await pg.evaluate((a) => { const c = window.__game.core; c.cfg.FEATURES.lightPool = a[1]; c.cfg.FEATURES.footShadow = a[2]; c.room.t = a[0]; c.player.inv = 0; }, [t, lp, fs]); await pg.waitForTimeout(300);
      await pg.locator('canvas').screenshot({ path: path.join(OUT, kind + '_t' + t + '_' + m + '.png') });
    }
  }
  info.kinds = await pg.evaluate(() => window.__game.core.room.kind);
  console.log(JSON.stringify(Object.assign(info, { errors: errs })));
  await b.close(); srv.close();
})();

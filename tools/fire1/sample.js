// fire1 sample at play size (1248x624, 3x): the first chamber with the room clock frozen at chosen times.
// Usage: node tools/fire1/sample.js <game.html> <outDir> <t1,t2,...>
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const GAME = path.resolve(process.argv[2]), OUT = process.argv[3], TS = process.argv[4].split(',').map(Number);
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
  for (const t of TS) {
    await pg.evaluate((tt) => { const c = window.__game.core; c.room.t = tt; c.player.inv = 99; }, t); await pg.waitForTimeout(300);
    await pg.locator('canvas').screenshot({ path: path.join(OUT, path.basename(GAME, '.html') + '_t' + t + '.png') });
  }
  console.log(JSON.stringify(Object.assign(info, { errors: errs })));
  await b.close(); srv.close();
})();

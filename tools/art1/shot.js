// One chamber at play size with a script run in the page first. Usage: node tools/art1/shot.js <game.html> <out.png> '<js in page: c = core, g = __game>' [WxH] [dpr]
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const GAME = path.resolve(process.argv[2]), OUT = process.argv[3], JS = process.argv[4] || '', V = (process.argv[5] || '1248x624').split('x').map(Number), DPR = +(process.argv[6] || 1);
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(GAME) : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await b.newContext({ viewport: { width: V[0], height: V[1] }, deviceScaleFactor: DPR })).newPage(), errs = [];
  await pg.addInitScript({ content: 'window.__noFrontEnd = true; (function () { var s = 7; Math.random = function () { s = (s + 0x6D2B79F5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; })();' });
  pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 30000 });
  await pg.evaluate(() => { const g = window.__game, c = g.core, G = c.G; G.tutOn = false; G.tut = -1; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); let k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 4000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); } g.setTimeScale(0); });
  const r = await pg.evaluate((js) => { const g = window.__game, c = g.core, G = c.G, F = c.F; return eval(js); }, JS);
  const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 12, f0, { timeout: 10000 });
  await pg.screenshot({ path: OUT });
  console.log(JSON.stringify({ r: r === undefined ? null : r, errs }));
  await b.close(); srv.close();
})();

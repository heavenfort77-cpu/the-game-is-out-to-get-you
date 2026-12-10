// f1 samples at play size (touch phone page, 2x): build bark in the strip, refused tap, remix chamber, a crowd, the death card.
// Usage: node tools/f1/shots.js <outDir>
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const OUT = process.argv[2], GAME = path.resolve(__dirname, '../../builds/e4b/index.html'), dir = path.dirname(GAME);
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? 'index.html' : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 844, height: 422 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e))); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.__game && window.__game.fe().on && window.__game.fe().mode >= 2, null, { timeout: 30000 });
  for (let i = 0; i < 20 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); if (i > 2) await pg.keyboard.press('Escape'); }
  const G = (f, a) => pg.evaluate(f, a);
  const shot = async (n) => { await pg.waitForTimeout(250); await pg.locator('canvas').screenshot({ path: path.join(OUT, n + '.png') }); };
  console.log('state', await G(() => window.__game.core.G.state));
  const box = await pg.locator('canvas').boundingBox(), s = box.width / 416;
  const tap = async (x, y) => { await pg.touchscreen.tap(box.x + x * s, box.y + y * s); await pg.waitForTimeout(120); };
  await pg.waitForTimeout(500); await shot('01_bark');
  const tile = async (c, r) => { const o = await G(() => { const u = window.__game.core.ui.grid; return [u.ox, u.oy, window.__game.core.cfg.BUILD_TILE]; }); return [o[0] + (c + 0.5) * o[2], o[1] + (r + 0.5) * o[2]]; };
  // a glyph or spike tap that does not fit: next to the outer wall it snaps; in a doorway it is refused
  await tap(...await tile(5, 5)); console.log('np after tap (5,5)', await G(() => window.__game.core.layouts[0].np), await G(() => window.__game.core.G.refKey));
  await shot('02_placed');
  await tap(...await tile(1, 5)); console.log('ref', await G(() => JSON.stringify([window.__game.core.G.refT, window.__game.core.G.refKey, window.__game.core.G.refC, window.__game.core.G.refR, window.__game.core.G.buildMsg, window.__game.core.ui.grid]))); await shot('03_refused');
  await tap(...await tile(22, 8)); await shot('03b_refused');
  console.log('ref', await G(() => JSON.stringify([window.__game.core.G.refT, window.__game.core.G.refKey, window.__game.core.G.np])));
  console.log('arrow', JSON.stringify(await G(() => window.__game.arrow())), 'bark', await G(() => window.__game.tut().line));
  // a crowd
  await G(() => { const c = window.__game.core, G = c.G; c.cfg.FEATURES.x = 0; for (let i = 0; i < G.nRooms; i++) { const L = c.layouts[i]; c.placeAt(i, 'skeleton', 6, 4); c.placeAt(i, 'skeleton', 8, 6); c.placeAt(i, 'summoner', 12, 5); c.placeAt(i, 'spike', 10, 6); } G.tut = -1; c.evalLayout(c.layouts[0]); G.state = 'build'; G.uiVersion++; });
  await shot('04_rooms');
  await G(() => { const c = window.__game.core; c.goNext('lockGo'); });
  await pg.waitForTimeout(300);
  await G(() => { const c = window.__game.core; c.goNext('climb'); });
  console.log('state', await G(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind));
  await pg.waitForTimeout(800); await shot('05_room1');
  await G(() => { const c = window.__game.core; let n = 0; for (const e of c.enemies) if (e.on && n < 9) { e.x = e.px = 200; e.y = e.py = 100; n++; } c.player.x = c.player.px = 205; c.player.y = c.player.py = 104; c.player.inv = 0; c.G.hearts = 9; window.__game.setTimeScale(0.5); });
  await pg.waitForTimeout(700); await shot('06_crowd'); await G(() => window.__game.setTimeScale(1));
  await G(() => { const c = window.__game.core; c.goNext('next'); }); await pg.waitForTimeout(900); await shot('07_remix');
  await G(() => { const c = window.__game.core; c.player.inv = 0; c.G.hearts = 1; c.player.dashInv = 0; c.room.t = 9; c.hurt('yours', 'spike', 1); });
  await pg.waitForTimeout(1500); await shot('08_death');
  console.log('over', await G(() => window.__game.core.G.state + ' ' + window.__game.core.G.choiceKind + ' ' + window.__game.core.G.cardLines.join('|')));
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(600);
  console.log('after rise', await G(() => window.__game.core.G.state + ' ' + window.__game.core.G.ci + ' ' + window.__game.core.room.kind));
  console.log('errors', JSON.stringify(errs), await G(() => window.__game.getError()));
  await b.close(); srv.close();
})();

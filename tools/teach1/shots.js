// teach1 sample shots at play size (desktop 1248x624, the game's 3x): spike picked on an empty room 1 (fitting tiles + grey LOCK & ARM),
// the refused LOCK & ARM tap, and skeleton picked. Usage: node tools/teach1/shots.js [index.html] [outDir]
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html')), OUT = process.argv[3] || '/tmp/teach1';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  const ctx = await b.newContext({ viewport: { width: 1248, height: 624 } });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  const http = require('http'), fs = require('fs'), dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(GAME) : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
  const bb = await pg.locator('canvas').boundingBox(), k = bb.width / 416;
  // the real front end (splash, menu START, intro), as a new player: the tutorial is on
  const mode = (m) => pg.waitForFunction((mm) => window.__game.fe && window.__game.fe().mode === mm, m, { timeout: 10000 });
  await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
  await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {});
  await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 5000 }); await pg.waitForTimeout(700);
  // tutorial lines tapped through (a new player who skips them)
  for (let i = 0; i < 10 && (await pg.evaluate(() => window.__game.core.G.tut)) >= 0; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(250); }
  const st = await pg.evaluate(() => { const c = window.__game.core; return { tutOn: c.G.tutOn, cyc: c.G.cycle, np0: c.layouts[0].np, guard: c.lockGuarded(), state: c.G.state, tut: c.G.tut, lockOk: c.G.lockOk, lock: c.ui.lock, tools: c.ui.tools }; });
  const at = (x, y) => [bb.x + x * k, bb.y + y * k];
  await pg.mouse.move(...at(2, 2)); await pg.waitForTimeout(400);
  await pg.locator('canvas').screenshot({ path: OUT + '/1_spike_fit_lock_grey.png' });
  await pg.mouse.click(...at(st.lock.x + st.lock.w / 2, st.lock.y + st.lock.h / 2)); await pg.waitForTimeout(400);
  await pg.mouse.move(...at(2, 2)); await pg.waitForTimeout(300);
  const msg = await pg.evaluate(() => window.__game.core.G.buildMsg + ' ' + window.__game.core.G.state);
  await pg.locator('canvas').screenshot({ path: OUT + '/2_lock_refused.png' });
  const t2 = st.tools[2]; await pg.mouse.click(...at(t2.x + t2.w / 2, t2.y + t2.h / 2)); await pg.waitForTimeout(300);
  await pg.mouse.move(...at(2, 2)); await pg.waitForTimeout(400);
  const tool = await pg.evaluate(() => window.__game.core.TOOLS[window.__game.core.G.tool]);
  await pg.locator('canvas').screenshot({ path: OUT + '/3_' + tool + '_fit.png' });
  console.log(JSON.stringify({ tutOn: st.tutOn, cyc: st.cyc, np0: st.np0, guard: st.guard, state: st.state, tut: st.tut, lockOk: st.lockOk, msg, tool, errors: errs }));
  await b.close(); srv.close();
})();

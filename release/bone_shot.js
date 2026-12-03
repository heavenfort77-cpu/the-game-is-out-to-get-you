const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await b.newContext({ viewport: { width: 1248, height: 624 } })).newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto(process.argv[2]);
  await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 20000 });
  await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.fe().mode === 3);
  await pg.evaluate(() => { const c = window.__game.core; c.goNext('build'); c.G.tut = -1; c.G.tutDone = 7; });
  await pg.waitForTimeout(300);
  await pg.evaluate(() => { const c = window.__game.core; c.lockBuild(); });
  await pg.waitForFunction(() => !window.__game.core.G.lockPend, null, { timeout: 20000 }).catch(() => {});
  await pg.evaluate(() => { const c = window.__game.core; c.G.scene = -1; c.goNext('climb'); c.G.tut = -1; c.G.tutDone = 7; });
  await pg.waitForTimeout(600);
  await pg.evaluate(() => { const c = window.__game.core, p = c.player; for (const e of c.enemies) if (e.on) { e.on = false; } c.room.guards = 0; p.x = 1.5 * 16; p.y = 6.5 * 16; p.inv = 99; const s = c.spawnEnemy('skeleton', p.x + 4.5 * 16, p.y, 'yours', 99); s.tc = 0; });
  let ok = false;
  for (let i = 0; i < 80 && !ok; i++) { await pg.waitForTimeout(25); ok = await pg.evaluate(() => { const c = window.__game.core; const s = c.shots.find((q) => q.on && q.name === 'bone'); if (s && s.x < c.player.x + 50) { window.__game.setTimeScale(0.0001); return true; } return false; }); }
  await pg.waitForTimeout(200);
  await pg.screenshot({ path: process.argv[3], clip: { x: 0, y: 200, width: 624, height: 312 } });
  console.log('bone in flight', ok, 'errors', errs.length);
  await b.close();
})();

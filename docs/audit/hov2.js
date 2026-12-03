const { chromium } = require(process.env.PW);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage();
  await pg.goto('file://' + process.argv[2]);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  const b = await pg.locator('canvas').boundingBox();
  for (const [piece, tool] of [['turret', 'laser'], ['turret', 'skeleton'], ['laser', 'saw'], ['saw', 'turret'], ['turret', 'turret']]) {
    const tu = await pg.evaluate(([pc, tl]) => { const c = window.__game.core; c.G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      let at = null; for (let r = 3; r < 9 && !at; r++) for (let x = 6; x < 20 && !at; x++) if (c.placeAt(0, pc, x, r) === '') at = [x, r];
      c.G.tool = c.TOOLS.indexOf(tl); c.G.cat = c.G.tool >> 2; c.G.uiVersion++; return at; }, [piece, tool]);
    await pg.waitForTimeout(200);
    const g = await pg.evaluate(() => window.__game.core.ui.grid);
    const d0 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    await pg.touchscreen.tap(b.x + (g.ox + (tu[0] + 0.5) * 14) * b.width / 416, b.y + (g.oy + (tu[1] + 0.5) * 14) * b.height / 208);
    await pg.waitForTimeout(300);
    const d1 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    console.log('phone, ' + tool + ' picked, ONE tap on own ' + piece + ': turned ' + ((d1 - d0 + 4) % 4) + ' step(s) (dir ' + d0 + ' -> ' + d1 + ')');
  }
  await browser.close();
})();

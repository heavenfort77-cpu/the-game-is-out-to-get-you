// hover (no click) over an own turret with another aimed tool picked: does the turret turn by itself?
const { chromium } = require(process.env.PW);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('file://' + process.argv[2]);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  const b = await pg.locator('canvas').boundingBox(), css = (x, y) => [b.x + x * b.width / 416, b.y + y * b.height / 208];
  for (const tool of ['turret', 'laser', 'saw', 'skeleton']) {
    const tu = await pg.evaluate((tl) => { const c = window.__game.core; c.G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      const L = c.layouts[0]; let at = null; for (let r = 3; r < 9 && !at; r++) for (let x = 6; x < 20 && !at; x++) if (c.placeAt(0, 'turret', x, r) === '') at = [x, r];
      c.G.tool = c.TOOLS.indexOf(tl); c.G.cat = c.G.tool >> 2; c.G.uiVersion++; return at; }, tool);
    const g = await pg.evaluate(() => window.__game.core.ui.grid);
    const d0 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    const on = css(g.ox + (tu[0] + 0.5) * 14, g.oy + (tu[1] + 0.5) * 14), off = css(g.ox + (tu[0] + 0.5) * 14, g.oy + (tu[1] + 3.5) * 14);
    const dirs = [];
    for (let k = 0; k < 3; k++) { await pg.mouse.move(on[0], on[1], { steps: 3 }); await pg.waitForTimeout(200); dirs.push(await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir)); await pg.mouse.move(off[0], off[1], { steps: 3 }); await pg.waitForTimeout(200); }
    const pv = await pg.evaluate(() => window.__game.ui && window.__game.ui().preview ? JSON.stringify(window.__game.ui().preview).slice(0, 80) : '');
    console.log('hover only, ' + tool + ' picked, over own turret ' + tu + ': dir ' + d0 + ' -> after 3 hovers ' + dirs.join(',') + (errs.length ? ' ERR ' + errs[0] : ''));
  }
  await browser.close();
})();

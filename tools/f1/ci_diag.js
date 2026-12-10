// why two E4b checks fail only on GitHub's runners: prints the page's state at 1, 3 and 8 s. Usage: node tools/f1/ci_diag.js
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), { chromium } = require('/opt/npm-tools/node_modules/playwright');
const url = 'file://' + path.resolve(__dirname, '../../builds/e4b/index.html');
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  console.log('chrome', b.version());
  for (const [label, opts, nofe] of [['desktop', { viewport: { width: 1248, height: 624 } }, 1], ['phone', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, 0], ['phone noFE', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }, 1]]) {
    const ctx = await b.newContext(opts); if (nofe) await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage(); pg.on('pageerror', (e) => console.log(label, 'PAGEERROR', String(e))); pg.on('console', (m) => { if (m.type() === 'error') console.log(label, 'CONSOLE', m.text()); });
    await pg.goto(url); await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    const st = () => pg.evaluate(() => { const g = window.__game, G = g.core.G; return JSON.stringify({ s: G.state, banner: G.banner, bt: G.bannerT, t: g.core.room.t, p: G.paused, tut: G.tut, arrow: G.arrow, frames: g.stats.frames, rects: g.stats.rects, ui: g.ui().state, uif: g.ui().failed, art: g.art().state, fe: g.fe(), err: g.getError().slice(0, 300), hid: document.hidden }); });
    await pg.waitForFunction(() => window.__game.ui().state !== 'loading', null, { timeout: 60000 });
    console.log(label, 'loaded', await st());
    if (label === 'desktop') { await pg.keyboard.press('Enter'); for (const ms of [300, 700, 2000]) { await pg.waitForTimeout(ms); console.log(label, 'build', await st()); } }
    await pg.evaluate(() => { const c = window.__game.core; c.G.tutOn = false; c.G.tut = -1; c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); });
    for (const ms of [200, 1000, 2000, 5000]) { await pg.waitForTimeout(ms); console.log(label, 'room', await st()); }
    await ctx.close();
  }
  await b.close();
})();

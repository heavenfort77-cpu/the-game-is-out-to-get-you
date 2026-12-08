// c4: the E4b2 pixelfx check's phone tap (tests/ui_checks.js phoneSlash) alone, N rounds per build, normal and with the fx atlas blocked
// (route abort). Measurement only: slashes counted by player.slashId. usage: node tools/b8/phone_slash.js a.html b.html [rounds]
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const files = process.argv.slice(2).filter((a) => /\.html$/.test(a)).map((f) => path.resolve(f)), N = +(process.argv.find((a) => /^\d+$/.test(a)) || 3);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (let round = 0; round < N; round++) for (const file of files) for (const block of [false, true]) {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    if (block) await ctx.route(/fx_pixelfx\.png/, (r) => r.abort());
    const pg = await ctx.newPage();
    await pg.goto('file://' + file);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await pg.waitForFunction(() => !window.__game.ui || (window.__game.ui().state !== 'loading' && (!window.__game.ui().pfx || window.__game.ui().pfx.state !== 'loading')), null, { timeout: 10000 });
    await pg.evaluate(() => { const c = window.__game.core; c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room' && window.__game.core.G.bannerT <= 0, null, { timeout: 10000 });
    const b = await pg.locator('canvas').boundingBox(), at = (x, y) => [b.x + x * b.width / 416, b.y + y * b.height / 208];
    const s0 = await pg.evaluate(() => [window.__game.core.player.slashId, window.__game.core.G.state, window.__game.core.G.tut, window.__game.core.player.held]);
    const q = at(382, 176); await pg.touchscreen.tap(q[0], q[1]);
    await pg.waitForTimeout(250);
    const s1 = await pg.evaluate(() => [window.__game.core.player.slashId, window.__game.core.G.state, window.__game.core.G.tut, window.__game.core.player.held, window.__game.core.G.paused]);
    console.log(path.basename(file) + ' r' + round + (block ? ' blocked' : ' normal') + ': slashes ' + (s1[0] - s0[0]) + ' before ' + JSON.stringify(s0) + ' after ' + JSON.stringify(s1));
    await ctx.close();
  }
  await browser.close();
})();

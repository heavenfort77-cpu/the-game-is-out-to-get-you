// ladder: p95 the auto frame cap sees in a plain room (no slowdown), with N other game pages open; both builds, same browser flags as browser.js
require('/home/claude/the-game-is-out-to-get-you/builds/e4b/tests/gl_harness.js');
const { chromium } = require(process.env.PW), path = require('path');
const CAP = 'window.__noFrontEnd = true;';
(async () => {
  for (const file of ['game_before_3js2.html', 'index.html']) for (const n of [0, 7]) for (const pres of [1]) {
    if (file !== 'index.html' && !pres) continue;
    const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
    const mk = async () => { const c = await b.newContext({ viewport: { width: 1248, height: 624 } }); await c.addInitScript(CAP + (pres ? '' : 'window.__GLX_PRESERVE = false;')); const p = await c.newPage(); await p.goto('file://' + path.resolve(file)); await p.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.ui().state !== 'loading'); return p; };
    for (let i = 0; i < n; i++) { const q = await mk(); await q.evaluate(() => { const c = window.__game.core; c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); c.player.inv = 1e9; }); }
    const pg = await mk();
    await pg.evaluate(() => { const c = window.__game.core; window.__game.setFrameCap('auto'); c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); c.player.inv = 99; });
    await pg.waitForTimeout(1500); const r = [];
    for (let i = 0; i < 4; i++) { await pg.waitForTimeout(700); const f = await pg.evaluate(() => window.__game.frameCap()); r.push(f.p95.toFixed(1) + (f.half ? 'H' : '')); }
    const gl = await pg.evaluate(() => !!(window.__game.glx && window.__game.glx.isGL));
    console.log(file.padEnd(22), 'gl', gl, 'preserve', pres, 'other pages', n, 'p95 ms', r.join(' '));
    await b.close();
  }
})();

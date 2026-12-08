// b8: live chamber frames vs draws over 3 s (software GL here; correctness/counts only), for comparing two builds under the same load.
// Usage: node tools/b8/live_rate.js a.html [b.html ...]   (runs each build 2x, alternating)
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const files = process.argv.slice(2).map((f) => path.resolve(f));
  for (let round = 0; round < 2; round++) for (const GAME of files) {
    const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
    const dir = path.dirname(GAME), name = path.basename(GAME);
    const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : 'application/octet-stream' }); r.end(d); }); });
    await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.art().state !== 'loading', null, { timeout: 30000 });
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = false; G.tut = -1; c.startBuild(); c.lockBuild();
      while (G.state === 'card' || G.scene >= 0) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); } G.tut = -1; c.player.inv = 999; });
    await pg.waitForTimeout(1500);
    const a = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws, window.__game.core.room.t]);
    await pg.evaluate(() => { window.__iv = setInterval(() => { window.__game.core.player.inv = 999; window.__game.core.G.hearts = 5; }, 100); });
    await pg.waitForTimeout(3000);
    const b = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws, window.__game.core.room.t, window.__game.core.G.state]);
    console.log(name + ' round ' + round + ': frames ' + (b[0] - a[0]) + ', draws ' + (b[1] - a[1]) + ' in 3 s, state ' + b[3]);
    await browser.close(); srv.close();
  }
})();

// b8: section 1 of tests/e4c0_checks.js (render on change) copied as a probe, run on several builds, 3 rounds alternating. Measurement only.
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
(async () => {
  const files = process.argv.slice(2).map((f) => path.resolve(f));
  for (let round = 0; round < 3; round++) for (const GAME of files) {
    const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
    const errors = [], srvs = [];
    const check = (n, ok) => console.log(path.basename(GAME) + ' r' + round + ' ' + (ok ? 'PASS ' : 'FAIL ') + n.slice(n.indexOf('(draws')));
    async function open(file) { const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } }); await ctx.addInitScript("window.__noFrontEnd = true; (function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();"); const pg = await ctx.newPage(); const dir = path.dirname(file); const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); srvs.push(srv); await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(file));
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && (!window.__game.art || window.__game.art().state !== 'loading') && (!window.__game.ui || window.__game.ui().state !== 'loading'), null, { timeout: 30000 }); return pg; }
  {
    const pg = await open(GAME);
    const cnt = async (ms) => { const a = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws]); await pg.waitForTimeout(ms); const b = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws]); return [b[0] - a[0], b[1] - a[1]]; };
    const res = {};
    await pg.waitForTimeout(300);
    res.title = await cnt(3000);
    for (let i = 0; i < 12 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    await pg.waitForFunction(() => window.__game.core.G.state === 'build');
    await pg.waitForTimeout(300);
    res.build = await cnt(3000);
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } G.uiVersion++; });
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.core.G.state === 'card');
    // ask1: Enter opens the LOCK & ARM window first; 1 + Enter sends him in, and the betrayal card is the static card measured below
    if (await pg.evaluate(() => window.__game.core.G.choiceKind === 'lock')) {
      await pg.waitForTimeout(500); await pg.keyboard.press('Digit1'); await pg.keyboard.press('Enter');
      await pg.waitForFunction(() => window.__game.core.G.state === 'card' && window.__game.core.G.choiceKind === '');
    }
    await pg.waitForTimeout(600);
    res.card = await cnt(3000);
    // audit1 (shipped settings): the betrayal is up to 3 short cards (kid1); Enter through them
    for (let i = 0; i < 6 && await pg.evaluate(() => window.__game.core.G.state) !== 'room'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); }
    await pg.waitForFunction(() => window.__game.core.G.state === 'room');
    await pg.evaluate(() => { window.__game.core.player.inv = 99; });
    await pg.keyboard.press('KeyP');
    await pg.waitForTimeout(300);
    res.paused = await cnt(3000);
    await pg.keyboard.press('KeyP'); await pg.waitForTimeout(200);
    const live = await cnt(1000);
    const k = await pg.evaluate(() => window.__game.k ? window.__game.k() : 0);
    // build: the preview's beat flips twice per 2.4 s beat -> at most 4 flips in 3 s, plus 2
    const ok = res.title && res.title[1] <= 2 && res.card[1] <= 2 && res.paused[1] <= 2 && res.build[1] <= 6 && ['title', 'build', 'card', 'paused'].every((s) => res[s][0] >= 120) && live[1] >= live[0] - 2 && k === 2;
    check('E4c0 render on change: static screens draw only on change over 3 s (draws/frames title ' + res.title.join('/') + ', build idle ' + res.build.join('/') + ', card ' + res.card.join('/') + ', paused ' + res.paused.join('/') + '; live room ' + live.join('/') + '), k ' + k,
      ok, JSON.stringify({ res, live, k }));
    await pg.context().close();
  }
    await browser.close(); srvs.forEach((v) => v.close());
  }
})();

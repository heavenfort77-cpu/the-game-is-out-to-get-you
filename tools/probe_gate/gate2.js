// The E4c2 gate flow, uninstrumented build, the check's own REC; N runs per build and CPU throttle; prints each run's entries (worst ms/frames)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const DIR = '/home/claude/the-game-is-out-to-get-you/builds/e4b', BUILDS = process.argv[2].split(','), RATES = process.argv[3].split(',').map(Number), N = +process.argv[4];
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const src = fs.readFileSync(DIR + '/tests/e4c2_checks.js', 'utf8'), REC = src.slice(src.indexOf('const REC = `') + 13, src.indexOf('})();`;') + 5);
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: process.env.JSFLAGS ? ['--js-flags=' + process.env.JSFLAGS] : [] });
  for (const rate of RATES) for (const b of BUILDS) {
    const worst = [], fails = [];
    for (let n = 0; n < N; n++) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: REC });
      const pg = await ctx.newPage();
      if (rate > 1) { const cdp = await ctx.newCDPSession(pg); await cdp.send('Emulation.setCPUThrottlingRate', { rate }); }
      await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + b);
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
      const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
      await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
      await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
      await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); await pg.waitForTimeout(800);
      await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
      await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(1200);
      const rec = await pg.evaluate(() => window.__feR.tr.filter((r) => r[0] !== '1/0'));
      const room = rec.find((r) => r[0] === '0/0'), w = rec.reduce((m, r) => Math.max(m, r[1]), 0);
      worst.push(room ? room[1].toFixed(2) + '/' + room[2] + 'f' : 'none');
      if (w >= 4) fails.push(rec.filter((r) => r[1] >= 4).map((r) => r[0] + ':' + r[1].toFixed(2)).join(' '));
      await ctx.close();
    }
    console.log(b + ' throttle ' + rate + 'x: room entry worst ms/frames per run: ' + worst.join(' ') + ' | runs over 4 ms (any entry): ' + fails.length + ' of ' + N + (fails.length ? ' [' + fails.join('; ') + ']' : ''));
  }
  await browser.close(); srv.close();
})();

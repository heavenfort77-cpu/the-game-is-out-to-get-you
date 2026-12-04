// all entries of the E4c2 flow, cross-origin isolated (us timers): for each entry's first frames (up to 6) over LIM ms: the frame's parts
// (pre: input+front end, logic, persist/music/sfx, uiSync, render, rest) and the wrapped functions that ran in it
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const DIR = '/home/claude/the-game-is-out-to-get-you/builds/e4b', B = process.argv[2], N = +process.argv[3], LIM = +(process.argv[4] || 3);
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'same-origin' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (let n = 0; n < N; n++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 });
    const pg = await ctx.newPage();
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + B);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
    await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); await pg.waitForTimeout(800);
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(1000);
    const lines = await pg.evaluate(([LIM]) => { const R = window.__R, nm = window.__AN, out = []; let last = '', k = 0;
      for (const x of R) { if (x[0] !== last) { last = x[0]; k = 0; } k++; if (k > 6 || x[1] < LIM || x[0] === '1/0') continue;
        out.push(x[0] + ' f' + k + ' ' + x[1].toFixed(2) + ' ms = pre ' + x[2].toFixed(2) + ', logic ' + x[3].toFixed(2) + ', aud ' + x[4].toFixed(2) + ', uiSync ' + x[5].toFixed(2) + ', render ' + x[6].toFixed(2) + ', rest ' + x[7].toFixed(2) + ' | ' + x[8].map((v, i) => v > 0.1 ? nm[i] + ' ' + v.toFixed(2) : '').filter(Boolean).join(', ') + ' | jobs ' + x[9] + ' | gap ' + x[10].toFixed(1)); }
      return out; }, [LIM]);
    console.log('run ' + (n + 1)); for (const l of lines) console.log('  ' + l);
    await ctx.close();
  }
  await browser.close(); srv.close();
})();

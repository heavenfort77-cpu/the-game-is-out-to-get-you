// probe: ms from navigation start to the first game-loop frame, to splash (mode 2), and main-thread compile of the page script. usage: node load.js <b1,b2> <runs>
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const DIR = '/home/claude/the-game-is-out-to-get-you/builds/e4b', BS = process.argv[2].split(','), N = +process.argv[3];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const res = {}; for (const b of BS) res[b] = { f1: [], sp: [], heap: [] };
  for (let n = 0; n < N; n++) for (const b of BS) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: '(function () { var o = window.requestAnimationFrame.bind(window); window.__f1 = 0; window.requestAnimationFrame = function (cb) { if (cb.name !== "frame" || window.__f1) return o(cb); return o(function (ts) { if (!window.__f1) window.__f1 = performance.now(); cb(ts); }); }; })();' });
    const pg = await ctx.newPage();
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + b);
    await pg.waitForFunction(() => window.__game && window.__game.fe().mode === 2, null, { timeout: 30000, polling: 'raf' });
    const r = await pg.evaluate(() => [window.__f1, performance.now(), performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0]);
    res[b].f1.push(r[0]); res[b].sp.push(r[1]); res[b].heap.push(r[2]);
    await ctx.close();
  }
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
  for (const b of BS) console.log(b + ': first frame median ' + med(res[b].f1).toFixed(0) + ' ms (' + res[b].f1.map((x) => x.toFixed(0)).join(' ') + '), splash median ' + med(res[b].sp).toFixed(0) + ' ms, JS heap median ' + med(res[b].heap).toFixed(1) + ' MB');
  await browser.close(); srv.close();
})();

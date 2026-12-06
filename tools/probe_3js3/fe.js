// 3js3 probe: title frames during the warm-up (E4c0b flow: file page, phone, __noFrontEnd). Prints frames over 4 ms with the time
// spent inside WebGL / Canvas2D calls. Usage: node tools/probe_3js3/title.js [index.html] [runs]
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html'));
const RUNS = +(process.argv[3] || 3);
const src = fs.readFileSync(path.join(__dirname, 'entry.js'), 'utf8');
const TRACE = src.slice(src.indexOf('const TRACE = `') + 15, src.indexOf('`;', src.indexOf('const TRACE = `'))).replace("c[k] = (c[k] || 0) + d; c['n_' + k] = (c['n_' + k] || 0) + 1; } return r; }; });", "c[k] = (c[k] || 0) + d; c['n_' + k] = (c['n_' + k] || 0) + 1; if (k === 'texSubImage2D' || k === 'texImage2D') { var a = arguments, sr = a[a.length - 1], w = sr && sr.width, h = sr && sr.height; (c.up = c.up || []).push((sr && sr.constructor ? sr.constructor.name : '?') + ' ' + w + 'x' + h + ' ' + d.toFixed(1)); } } return r; }; });").replace("var T = window.__T = { on: false", "var T = window.__T = { on: true").replace('if (T.on) T.fr.push(c);', 'c.w = g && g.coreWarm ? g.coreWarm() : -9; c.at = t0; if (T.on && c.ms > 2.5) T.fr.push(c);');
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  for (let r = 0; r < RUNS; r++) {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: TRACE });
    const pg = await ctx.newPage();
    const http = require('http'), dir = path.dirname(GAME);
    const srv = http.createServer((q, rr) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(GAME) : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { rr.writeHead(404); rr.end(); return; } rr.writeHead(200); fs.createReadStream(f).pipe(rr); });
    await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 10000 });
    await pg.evaluate(() => { window.__T.fr = []; });
    await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500); await pg.keyboard.press('Enter'); await pg.waitForTimeout(1500);
    const fr = await pg.evaluate(() => window.__T.fr);
    const rw = await pg.evaluate(() => (window.__game.roomWarm ? window.__game.roomWarm() : -1));
    console.log('run ' + r + ': roomWarm ' + rw + ', frames over 4 ms: ' + fr.length);
    for (const f of fr) { const ks = Object.keys(f).filter((k) => !k.startsWith('n_') && typeof f[k] === 'number' && !['ms', 'fe', 'draws', 'w', 'at'].includes(k) && f[k] > 0.2);
      console.log('  t ' + f.at.toFixed(0) + ' fe ' + f.fe + ' ' + f.st + ' ' + f.ms.toFixed(1) + ' ms: ' + ks.map((k) => k + ' ' + f[k].toFixed(1) + '/' + f['n_' + k]).join(', ') + (f.up ? ' [' + f.up.join('; ') + ']' : '')); }
    await ctx.close(); srv.close();
  }
  await browser.close();
})();

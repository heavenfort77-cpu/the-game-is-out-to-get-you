// probe: V8 log (function events + code creation) over the E4c2 flow; lists compiles and tier-ups within W ms after each screen entry marker.
// usage: node v8log.js <build> [W]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const DIR = '/home/claude/the-game-is-out-to-get-you/builds/e4b', B = process.argv[2], W = +(process.argv[3] || 80);
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox', '--js-flags=--log-function-events --log-code --logfile=/tmp/v8log/v8.log --no-logfile-per-isolate'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }); await ctx.addInitScript({ content: CAP60 });
  const pg = await ctx.newPage();
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + B);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
  const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
  await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
  await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
  await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); await pg.waitForTimeout(800);
  await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
  await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(800);
  await browser.close(); srv.close();
  const f = fs.readdirSync('/tmp/v8log').map((x) => '/tmp/v8log/' + x); let best = null;
  for (const x of f) { const t = fs.readFileSync(x, 'utf8'); if (t.includes('__K2')) best = t; }
  if (!best) { console.log('no log with markers; files: ' + f.join(' ')); return; }
  const L = best.split('\n'); const marks = []; const ev = [];
  for (const l of L) { const p = l.split(',');
    if (p[0] === 'function' && /__K(2|3|01|00)/.test(l) && p[1] === 'first-execution') marks.push([l.match(/__K(\d+)/)[0], +p[p.length - 1] / 1000]);
    if (p[0] === 'code-creation' && /^(Sparkplug|Maglev|Turbofan|Builtin)?$/.test('') ) {}
    if (p[0] === 'code-creation' && /JS/.test(p[1] || '')) ev.push(['code ' + p[1] + ' ' + (p[2] || ''), +p[3] / 1000, p.slice(6).join(',').slice(0, 60)]);
    if (p[0] === 'function' && /compile-lazy|interpreter-lazy|parse-function|first-execution/.test(p[1])) ev.push([p[1], +p[p.length - 1] / 1000, (p[p.length - 2] || '').slice(0, 40) || p.slice(5).join(',').slice(0, 60), +p[p.length - 2]]); }
  console.log('markers: ' + marks.map((m) => m[0] + '@' + m[1].toFixed(1)).join(' '));
  for (const m of marks) { const a = m[1], b = a + W; const inn = ev.filter((e) => e[1] >= a && e[1] < b);
    const cnt = {}; for (const e of inn) { const k = e[0].split(' ').slice(0, 3).join(' '); cnt[k] = (cnt[k] || 0) + 1; }
    console.log(m[0] + ' first ' + W + ' ms: ' + Object.entries(cnt).map(([k, v]) => k + ' x' + v).join(', '));
    console.log('   tiered: ' + [...new Set(inn.filter((e) => /^code /.test(e[0]) && !/Builtin|RegExp|Handler|Stub/.test(e[0])).map((e) => e[0].replace('code ', '').split(' ')[0] + ':' + e[2].replace(/^[^,]*,/, '').split(' ')[0]))].slice(0, 40).join(' '));
  }
})();

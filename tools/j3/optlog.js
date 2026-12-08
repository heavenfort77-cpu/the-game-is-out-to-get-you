// J3 / J4 probe: V8 --trace-opt / --trace-deopt for the gate flow, with the page's screen changes as markers in the same stream.
// Chrome runs with --enable-logging=stderr (console lines) and the renderer's stdout (trace-opt lines) reaches node via DEBUG=pw:browser.
// prints, per screen phase (splash, menu, intro, build, room 0-1.2 s), the functions V8 optimised or deoptimised in it.
// usage: PW=... node tools/j3/optlog.js <file in builds/e4b> [runs=3]
process.env.DEBUG = 'pw:browser';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b');
const FILE = process.argv[2], N = +(process.argv[3] || 3);
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const lines = [];
const origErr = process.stderr.write.bind(process.stderr);
process.stderr.write = (chunk, ...a) => { const s = String(chunk); for (const l of s.split('\n')) if (l) lines.push(l); return true; };

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : (f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream') }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const out = [];
  for (let run = 1; run <= N; run++) {
    lines.length = 0;
    const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-logging=stderr', '--v=0', '--js-flags=--trace-opt --trace-deopt'] });
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 });
    const pg = await ctx.newPage();
    const mark = (m) => pg.evaluate((mm) => console.log('JMARK ' + mm), m);
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + FILE);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
    await mode(2); await mark('splash'); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await mark('menu'); await pg.keyboard.press('Enter'); await mode(6); await mark('intro');
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); await mark('build'); await pg.waitForTimeout(800);
    await mark('room');
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(1200);
    await mark('end');
    await ctx.close(); await browser.close();
    // phase by the last marker seen; count "completed optimizing" / "bailout" / "deoptimizing" per function
    let phase = 'load';
    const per = {};
    for (const l of lines) {
      const m = /JMARK (\w+)/.exec(l);
      if (m) { phase = m[1]; continue; }
      const o = /completed (?:compiling|optimizing) 0x[0-9a-f]+ <JSFunction (\S*) [^>]*> \(target (\w+)\)/.exec(l) || /completed (?:compiling|optimizing) 0x[0-9a-f]+ <JSFunction (\S*)[^>]*>.*?(MAGLEV|TURBOFAN|Maglev|Turbofan)/i.exec(l);
      const d = /deoptimiz\w* .*?<JSFunction (\S*)[^>]*>.*?reason: ([^)\]]+)/.exec(l) || /bailout \(kind: [^,]+, reason: ([^)]+)\).*?<JSFunction (\S*)/.exec(l);
      if (o) { const k = phase; (per[k] = per[k] || {}); per[k]['opt ' + o[2] + ' ' + (o[1] || '(anon)')] = (per[k]['opt ' + o[2] + ' ' + (o[1] || '(anon)')] || 0) + 1; }
      else if (d) { const k = phase; (per[k] = per[k] || {}); const key = 'deopt ' + (d[1] || '') + ' (' + d[2] + ')'; per[k][key] = (per[k][key] || 0) + 1; }
    }
    out.push('run ' + run + ': ' + lines.length + ' log lines');
    for (const k of ['load', 'splash', 'menu', 'intro', 'build', 'room', 'end']) if (per[k]) out.push('  ' + k + ': ' + Object.keys(per[k]).length + ' | ' + Object.entries(per[k]).map(([a, b]) => a + (b > 1 ? ' x' + b : '')).join(', '));
  }
  srv.close();
  process.stderr.write = origErr;
  console.log(out.join('\n'));
})();

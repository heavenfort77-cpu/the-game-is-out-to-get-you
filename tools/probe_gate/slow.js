// Every game-loop frame over LIM ms in the E4c2 flow (splash, menu, intro, build, climb room), each with the functions that ran in it,
// from a CPU profile aligned to the page clock by a calibration busy-loop. usage: node slow.js <build> <runs> [LIM]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const DIR = '/home/claude/the-game-is-out-to-get-you/builds/e4b', B = process.argv[2], N = +process.argv[3], LIM = +(process.argv[4] || 3);
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const REC = `(function () { var F = window.__F = []; var o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (cb.name !== 'frame') return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts); var t1 = performance.now();
    var g = window.__game; if (g && g.fe && F.length < 20000) { var f = g.fe(); F.push([t0, t1, f.mode + '/' + (f.game === 'build' ? 1 : 0)]); } }); };
  window.__calib = function __calib() { var t = performance.now(); while (performance.now() - t < 4) {} return t; }; })();`;
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (let n = 0; n < N; n++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: REC });
    const pg = await ctx.newPage(), cdp = await ctx.newCDPSession(pg);
    await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 100 }); await cdp.send('Profiler.start');
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + B);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
    await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); await pg.waitForTimeout(800);
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(1200);
    const calT = await pg.evaluate(() => window.__calib());
    const { profile } = await cdp.send('Profiler.stop');
    const F = await pg.evaluate(() => window.__F);
    const byId = {}, parent = {}; for (const nd of profile.nodes) { byId[nd.id] = nd; for (const ch of (nd.children || [])) parent[ch] = nd.id; }
    const ts = []; let t = profile.startTime; for (let i = 0; i < profile.samples.length; i++) { t += profile.timeDeltas[i]; ts.push(t); }
    const stack = (id) => { const s = []; while (id !== undefined) { s.push(byId[id].callFrame.functionName || '(anon)'); id = parent[id]; } return s; };
    let calUs = -1; for (let i = 0; i < ts.length; i++) if (stack(profile.samples[i]).includes('__calib')) { calUs = ts[i]; break; }
    const off = calUs - calT * 1000;
    // entries: frames are numbered from each screen change; slow = over LIM
    let last = '', k = 0; const out = [];
    for (const [a, b, key] of F) {
      if (key !== last) { last = key; k = 0; } k++;
      if (b - a < LIM || key === '1/0') continue;
      const inc = {}; let tot = 0;
      for (let i = 0; i < ts.length; i++) { const tm = (ts[i] - off) / 1000; if (tm < a || tm > b) continue; const s = stack(profile.samples[i]); const fi = s.indexOf('frame'); if (fi < 0) { inc['[outside JS: ' + s[0] + ']'] = (inc['[outside JS: ' + s[0] + ']'] || 0) + 1; continue; } tot++;
        const seen = new Set(); for (let j = 0; j < fi; j++) if (!seen.has(s[j])) { seen.add(s[j]); inc[s[j]] = (inc[s[j]] || 0) + 1; } }
      out.push(key + ' frame ' + k + ': ' + (b - a).toFixed(2) + ' ms, ' + tot + ' samples | ' + Object.entries(inc).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([nm, c]) => nm + ' ' + (c * 0.1).toFixed(1)).join(', '));
    }
    console.log('run ' + (n + 1) + ' (calib ' + (calUs > 0 ? 'ok' : 'MISSING') + ')'); for (const l of out) console.log('  ' + l);
    await ctx.close();
  }
  await browser.close(); srv.close();
})();

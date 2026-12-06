// 3js3 probe: what runs on the build-entry frames (E4c2 flow 1). Per game frame after the build entry: total ms and time inside
// WebGL calls by kind. Usage: node tools/probe_3js3/entry.js [index.html] [runs]
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), http = require('http'), fs = require('fs');
const PW = '/opt/npm-tools/node_modules/playwright';
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html'));
const RUNS = +(process.argv[3] || 3);
const dir = path.dirname(GAME), name = path.basename(GAME);
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const TRACE = `(function () {
  var T = window.__T = { on: false, cur: null, fr: [] }, K = ['texImage2D','texSubImage2D','texStorage2D','compileShader','linkProgram','getProgramParameter','getShaderParameter','bufferData','bufferSubData','drawElements','readPixels','generateMipmap','pixelStorei','clear'];
  var P = WebGL2RenderingContext.prototype;
  K.forEach(function (k) { var f = P[k]; P[k] = function () { var t0 = performance.now(); var r = f.apply(this, arguments); var c = T.cur; if (c) { var d = performance.now() - t0; c[k] = (c[k] || 0) + d; c['n_' + k] = (c['n_' + k] || 0) + 1; } return r; }; });
  var D = CanvasRenderingContext2D.prototype, di = D.drawImage;
  D.drawImage = function (img) { var t0 = performance.now(); var r = di.apply(this, arguments); var c = T.cur; if (c) { var d = performance.now() - t0, k = arguments.length === 5 && arguments[3] === 1 && arguments[4] === 1 && this.canvas.width === 1 ? 'raster' : 'd2'; c[k] = (c[k] || 0) + d; c['n_' + k] = (c['n_' + k] || 0) + 1; } return r; };
  var o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (cb.name !== 'frame') return o(cb); return o(function (ts) {
    var g = window.__game, st = g && g.core && g.core.G ? g.core.G.state : '', fe = g && g.fe ? g.fe().mode : -1;
    var c = T.cur = { st: st, fe: fe }; var t0 = performance.now(); cb(ts); c.ms = performance.now() - t0; c.st2 = g && g.core ? g.core.G.state : ''; c.draws = g ? g.stats.draws : 0;
    T.cur = null; if (T.on) T.fr.push(c); }); };
})();`;
function serve() {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(dir, u === '/' ? name : u);
      if (!f.startsWith(dir) || !fs.existsSync(f) || (process.env.BLOCK3 && u.endsWith('three.min.js'))) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    }); s.listen(0, '127.0.0.1', () => ok(s));
  });
}
(async () => {
  const { chromium } = require(PW);
  const srv = await serve();
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  for (let run = 0; run < RUNS; run++) {
    const ctx = await browser.newContext(process.env.PHONE ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: TRACE });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    const isGL = await pg.evaluate(() => !!(window.__game.glx && window.__game.glx.isGL));
    await pg.waitForFunction(() => window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 5000 });
    await pg.waitForTimeout(400); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 3000 });
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.fe().mode === 6, null, { timeout: 3000 });
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(300);
    const cdp = await ctx.newCDPSession(pg); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 50 }); await cdp.send('Profiler.start');
    await pg.evaluate(() => { window.__T.fr = []; window.__T.on = true; });
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 3000 });
    await pg.waitForTimeout(400);
    let fr = await pg.evaluate(() => { window.__T.on = false; return window.__T.fr; });
    if (process.env.ROOM) {
      await pg.evaluate(() => { window.__T.fr = []; window.__T.on = true; const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
      await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(500);
      fr = await pg.evaluate(() => { window.__T.on = false; return window.__T.fr; });
      fr = fr.slice(Math.max(0, fr.findIndex((f) => f.st2 === 'room') - 1));
    }
    const { profile } = await cdp.send('Profiler.stop');
    { const byId = new Map(); for (const n of profile.nodes) byId.set(n.id, n); const self = new Map(); const dt = profile.timeDeltas;
      for (let i = 0; i < profile.samples.length; i++) { const n = byId.get(profile.samples[i]); const cf = n.callFrame; const k = (cf.functionName || '(anon)') + ' ' + path.basename(cf.url || '') + ':' + (cf.lineNumber + 1); self.set(k, (self.get(k) || 0) + (dt[i + 1] || 0) / 1000); }
      const top = [...self.entries()].filter((e) => !/\(idle\)|\(program\)|\(garbage/.test(e[0]) || true).sort((a, b) => b[1] - a[1]).slice(0, 14);
      const par = new Map(); for (const n of profile.nodes) for (const c of (n.children || [])) par.set(c, n.id);
      const via = new Map(); for (let i = 0; i < profile.samples.length; i++) { const n = byId.get(profile.samples[i]); if (n.callFrame.functionName !== 'drawImage' && n.callFrame.functionName !== 'texSubImage2D') continue; let chain = []; let id = par.get(n.id); while (id && chain.length < 4) { const m = byId.get(id); chain.push((m.callFrame.functionName || 'anon') + ':' + (m.callFrame.lineNumber + 1)); id = par.get(id); } const k = n.callFrame.functionName + ' <- ' + chain.join(' <- '); via.set(k, (via.get(k) || 0) + (dt[i + 1] || 0) / 1000); }
      console.log('  callers: ' + [...via.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map((e) => e[0] + ' ' + e[1].toFixed(1)).join('\n           '));
      console.log('  top self ms: ' + top.map((e) => e[0] + ' ' + e[1].toFixed(1)).join(' | ')); }
    const i0 = process.env.ROOM ? 0 : fr.findIndex((f) => f.st2 === 'build');
    console.log('run ' + run + ' GL ' + isGL + ' errors ' + errs.length + ' (build entry at frame ' + i0 + ')');
    for (let i = Math.max(0, i0 - 1); i < Math.min(fr.length, i0 + 9); i++) {
      const f = fr[i], gl = Object.keys(f).filter((k) => !k.startsWith('n_') && typeof f[k] === 'number' && !['ms', 'fe', 'draws'].includes(k) && f[k] > 0.05);
      console.log('  f' + (i - i0) + ' ' + f.st + '>' + f.st2 + ' fe ' + f.fe + ' ' + f.ms.toFixed(2) + ' ms; ' + gl.map((k) => k + ' ' + f[k].toFixed(2) + '/' + f['n_' + k]).join(', '));
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
})();

// Real-GPU frame timing (owner rule 25: fps only from a real graphics chip; runs on GitHub macOS runners).
// usage: node ci/perf_gpu.js <build dir> <out dir>
// Serves the build over http, opens it in Google Chrome headed (real GPU compositing), frame cap locked at 60, and measures each window
// for 20 s after a 6 s settle: reference page (an empty canvas, the runner's own vsync), menu, intro, build, plain chamber and the heaviest
// scene (throne fight, 3 rings, 8 lanterns), on desktop 1280x720 and phone 844x390 dpr 3. Also the game's auto frame cap in the heaviest scene.
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('playwright');
const DIR = path.resolve(process.argv[2] || 'builds/e4b'), OUT = path.resolve(process.argv[3] || 'out');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
// settle and measured time per window, ms
const SETTLE = +(process.env.SETTLE || 6000), MEASURE = +(process.env.MEASURE || 20000);
const CAP = (v) => `(function () { var t = setInterval(function () { if (window.__game && window.__game.setFrameCap) { window.__game.setFrameCap(${JSON.stringify(v)}); clearInterval(t); } }, 0); })();`;
// the game's frame callback time and long tasks (profile first: main thread or GPU/compositor)
const CB = `(function () { var N = 4096, R = window.__cb = { i: 0, ms: new Float64Array(N), lt: 0 }; var o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (cb.name !== 'frame') return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts); R.ms[R.i++ & (N - 1)] = performance.now() - t0; }); };
  try { new PerformanceObserver(function (l) { R.lt += l.getEntries().length; }).observe({ entryTypes: ['longtask'] }); } catch (e) {}
})();`;
// probe1 (owner 2026-12-11 "probe and find it", the 530 ms frame of run 67): every WebGL upload, shader compile and link, audio start and
// JS heap size, counted per frame, so a frame over LONG_MS can be logged with what happened in the frames before it (lesson: log every
// frame over 100 ms with the 200 ms before it). Counts only: the calls themselves are passed through unchanged.
const LONG_MS = +(process.env.LONG_MS || 100);
const SPY = `(function () { var S = window.__spy = { up: 0, sub: 0, px: 0, comp: 0, link: 0, snd: 0 };
  function wrap(P, n, f) { var o = P && P[n]; if (!o) return; P[n] = function () { f(arguments); return o.apply(this, arguments); }; }
  function px(a, i) { var s = a[a.length - 1]; if (s && s.width) return s.width * s.height; return (a[i] | 0) * (a[i + 1] | 0); }
  [window.WebGL2RenderingContext, window.WebGLRenderingContext].forEach(function (C) { if (!C) return; var P = C.prototype;
    wrap(P, 'texImage2D', function (a) { S.up++; S.px += px(a, 3); }); wrap(P, 'texSubImage2D', function (a) { S.sub++; S.px += px(a, 4); });
    wrap(P, 'texStorage2D', function (a) { S.up++; S.px += (a[3] | 0) * (a[4] | 0); });
    wrap(P, 'compileShader', function () { S.comp++; }); wrap(P, 'linkProgram', function () { S.link++; }); });
  if (window.AudioScheduledSourceNode) wrap(AudioScheduledSourceNode.prototype, 'start', function () { S.snd++; });
})();`;
// a reference page with the game's backing store (k=2: 832 x 416), drawn every frame, CSS-scaled to the window like the game
const REF2 = '<!doctype html><canvas id=c width=832 height=416 style="width:100vw;height:50vw;image-rendering:pixelated"></canvas><script>var g=c.getContext("2d"),i=0;function f(){requestAnimationFrame(f);g.fillStyle=i++%2?"#111":"#222";g.fillRect(0,0,832,416);}requestAnimationFrame(f);</script>';
// probe1 control: plain WebGL at the game's backing size (832 x 416, CSS-scaled like the game), 64 textured quads moved every frame,
// one texture made once, no three.js, no game. If it stalls like the game on the same runner, the stall is not the game's
const REF3 = '<!doctype html><canvas id=c width=832 height=416 style="width:100vw;height:50vw;image-rendering:pixelated"></canvas><script>' +
  'var g=c.getContext("webgl2"),N=64,v=new Float32Array(N*24);function sh(t,s){var o=g.createShader(t);g.shaderSource(o,s);g.compileShader(o);return o;}' +
  'var p=g.createProgram();g.attachShader(p,sh(g.VERTEX_SHADER,"#version 300 es\\nin vec4 a;out vec2 u;void main(){u=a.zw;gl_Position=vec4(a.xy,0,1);}"));' +
  'g.attachShader(p,sh(g.FRAGMENT_SHADER,"#version 300 es\\nprecision mediump float;in vec2 u;uniform sampler2D t;out vec4 o;void main(){o=texture(t,u);}"));g.linkProgram(p);g.useProgram(p);' +
  'var b=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,v.byteLength,g.DYNAMIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,4,g.FLOAT,false,0,0);' +
  'var px=new Uint8Array(256*256*4);for(var i=0;i<px.length;i++)px[i]=(i*37)&255;var tx=g.createTexture();g.bindTexture(g.TEXTURE_2D,tx);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,256,0,g.RGBA,g.UNSIGNED_BYTE,px);' +
  'g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);var n=0;' +
  'function f(){requestAnimationFrame(f);n++;for(var q=0;q<N;q++){var x=Math.sin(n*0.01+q)*0.8,y=Math.cos(n*0.013+q*1.7)*0.8,w=0.1,o=q*24,Q=[x,y,0,0,x+w,y,1,0,x,y+w,0,1,x+w,y,1,0,x+w,y+w,1,1,x,y+w,0,1];for(var k=0;k<24;k++)v[o+k]=Q[k];}' +
  'g.bufferSubData(g.ARRAY_BUFFER,0,v);g.clearColor(0.03,0.02,0.05,1);g.clear(g.COLOR_BUFFER_BIT);g.drawArrays(g.TRIANGLES,0,N*6);}requestAnimationFrame(f);</script>';
// control: a page that only asks for frames and draws nothing (how Chrome paces rAF when nothing changes)
const REF0 = '<!doctype html><canvas width=832 height=416 style="width:100vw;height:50vw"></canvas><script>function f(){requestAnimationFrame(f);}requestAnimationFrame(f);</script>';
const REF = '<!doctype html><canvas id=c width=416 height=208 style="width:100vw;height:100vh;image-rendering:pixelated"></canvas><script>var g=c.getContext("2d"),i=0;function f(){requestAnimationFrame(f);g.fillStyle=i++%2?"#111":"#222";g.fillRect(0,0,416,208);}requestAnimationFrame(f);</script>';

function serve() {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (u === '/ref.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(REF); return; }
      if (u === '/ref0.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(REF0); return; }
      if (u === '/ref2.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(REF2); return; }
      if (u === '/ref3.html') { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(REF3); return; }
      const f = path.join(DIR, u === '/' ? 'index.html' : u);
      if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
}
// frame intervals over MEASURE ms in the page, plus the game's draws and longest frames
const MEASURE_FN = (ms) => new Promise((res) => {
  const dts = []; let last = 0, maxR = 0, drew0 = window.__game ? window.__game.stats.draws : 0; const end = performance.now() + ms;
  const C = window.__cb, i0 = C ? C.i : 0, lt0 = C ? C.lt : 0, SP = window.__spy, LONG = window.__LONG_MS || 100, ring = [], long = [];
  let after = null;
  // one row per frame: time, interval, the game's last frame() ms, uploads, sub-uploads, pixels uploaded, compiles, links, sounds started,
  // JS heap MB (a drop = a GC), game state, room time, hit-stop, her hurt time, the line shown, live minions, live shots
  function row(now, dt) {
    const g = window.__game, c = g && g.core, G = c && c.G, m = performance.memory;
    let en = 0, sh = 0; if (c) { for (const e of c.enemies) if (e.on) en++; for (const s of c.shots) if (s.on) sh++; }
    return [+now.toFixed(1), +dt.toFixed(1), C && C.i ? +C.ms[(C.i - 1) & 4095].toFixed(2) : -1, SP ? SP.up : 0, SP ? SP.sub : 0, SP ? SP.px : 0, SP ? SP.comp : 0, SP ? SP.link : 0, SP ? SP.snd : 0,
      m ? +(m.usedJSHeapSize / 1048576).toFixed(2) : -1, G ? G.state : '', c ? +c.room.t.toFixed(2) : -1, G ? +G.hitStop.toFixed(3) : 0, c ? +c.player.inv.toFixed(2) : 0, G ? G.tut : -2, en, sh];
  }
  function f(now) {
    const dt = last ? now - last : 0, rw = row(now, dt);
    if (after) { after.next.push(rw); if (after.next.length >= 3) after = null; }
    if (last && dt > LONG && long.length < 12) { after = { dt: +dt.toFixed(1), before: ring.slice(-14), at: rw, next: [] }; long.push(after); }
    ring.push(rw); if (ring.length > 14) ring.shift();
    if (last) dts.push(now - last); last = now;
    if (window.__game && window.__game.stats.rects > maxR) maxR = window.__game.stats.rects;
    if (now < end) requestAnimationFrame(f);
    else {
      const s = dts.slice().sort((a, b) => a - b), sum = dts.reduce((a, b) => a + b, 0);
      res({ frames: dts.length, fps: +(1000 * dts.length / sum).toFixed(1), p50: +s[s.length >> 1].toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2), worst: +s[s.length - 1].toFixed(2),
        cb: C ? (function () { const n = Math.min(C.i - i0, 4096), a = []; for (let k = 0; k < n; k++) a.push(C.ms[(C.i - 1 - k) & 4095]); a.sort((x, y) => x - y); return { n, p50: +(a[n >> 1] || 0).toFixed(2), p95: +(a[Math.floor(n * 0.95)] || 0).toFixed(2), max: +(a[n - 1] || 0).toFixed(2) }; })() : null,
        longTasks: C ? C.lt - lt0 : 0,
        over20: dts.filter((d) => d > 20).length, over50: dts.filter((d) => d > 50).length, maxDraws: maxR,
        gameDraws: window.__game ? window.__game.stats.draws - drew0 : 0, cap: window.__game && window.__game.frameCap ? window.__game.frameCap() : null, long });
    }
  }
  requestAnimationFrame(f);
});

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await serve(), base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ channel: 'chrome', headless: !!process.env.HEADLESS, args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] });
  const results = { when: new Date().toISOString(), build: fs.existsSync(path.join(DIR, 'index.html')) ? require('crypto').createHash('sha256').update(fs.readFileSync(path.join(DIR, 'index.html'))).digest('hex').slice(0, 12) : '?', runs: [] };
  for (const [dev, opts] of [['desktop', { viewport: { width: 1280, height: 720 } }], ['phone', { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
    const ctx = await browser.newContext(opts);
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    // GPU evidence: the WebGL renderer string (a software renderer would say SwiftShader / llvmpipe)
    await pg.goto(base + 'ref.html');
    const gpu = await pg.evaluate(() => { try { const g = document.createElement('canvas').getContext('webgl'); const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); } catch (err) { return 'none'; } });
    await pg.waitForTimeout(SETTLE);
    results.runs.push({ dev, scene: 'reference', gpu, ...(await pg.evaluate(MEASURE_FN, MEASURE)) });
    await pg.goto(base + 'ref2.html'); await pg.waitForTimeout(SETTLE);
    results.runs.push({ dev, scene: 'reference at the game backing size', ...(await pg.evaluate(MEASURE_FN, MEASURE)) });
    await pg.goto(base + 'ref0.html'); await pg.waitForTimeout(SETTLE);
    results.runs.push({ dev, scene: 'control: rAF only, nothing drawn', ...(await pg.evaluate(MEASURE_FN, MEASURE)) });
    await pg.goto(base + 'ref3.html'); await pg.waitForTimeout(SETTLE);
    results.runs.push({ dev, scene: 'control: plain WebGL at the game backing size, 64 quads', ...(await pg.evaluate(MEASURE_FN, MEASURE)) });
    results.runs.push({ dev, scene: 'control: plain WebGL, again', ...(await pg.evaluate(MEASURE_FN, MEASURE)) });
    await ctx.addInitScript({ content: CB });
    await ctx.addInitScript({ content: SPY + 'window.__LONG_MS = ' + LONG_MS + ';' });
    // the game: cap locked at 60 for the raw numbers
    await ctx.addInitScript({ content: CAP(60) });
    await pg.goto(base + 'index.html');
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode === 3, null, { timeout: 30000 }).catch(() => {});
    await pg.keyboard.press('Enter').catch(() => {});
    await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 5000 }).catch(() => {});
    await pg.waitForTimeout(1000);
    results.runs.push({ dev, scene: 'menu', ...(await pg.evaluate(MEASURE_FN, 8000)) });
    await pg.keyboard.press('Enter');
    results.runs.push({ dev, scene: 'intro', ...(await pg.evaluate(MEASURE_FN, 5500)) });
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 10000 }).catch(() => {});
    await pg.waitForTimeout(1500);
    results.runs.push({ dev, scene: 'build', ...(await pg.evaluate(MEASURE_FN, 8000)) });
    // plain chamber
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 10000 }).catch(() => {});
    await pg.evaluate(() => { window.__keepAlive = setInterval(() => { window.__game.core.G.hearts = 9; }, 50); });
    await pg.waitForTimeout(SETTLE);
    { const m = await pg.evaluate(MEASURE_FN, MEASURE); results.runs.push({ dev, scene: 'plain chamber', at: await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind), ...m }); }
    await pg.evaluate(() => clearInterval(window.__keepAlive));
    // heaviest: the perf gate's fight as real play (tests/perf_gate_checks.js): throne, 8 lanterns, 3 rings, the good bot, hearts and his HP held.
    // 2026-12-10: the old set-up held player.hp (hearts are G.hearts), so she died and these rows timed a still death card
    await pg.addScriptTag({ path: path.join(DIR, 'tests', 'bot.js') });
    await pg.evaluate(() => {
      const core = window.__game.core;
      core.G.state = 'build'; core.G.tutOn = false; core.G.tut = -1; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
      for (let room = 0; room < core.G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
      core.lockBuild(); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(1 / 60); }
      let i = 0; while (core.chambers[i].kind !== 'boss2') i++;
      for (let k = 0; k < 3000 && core.room.kind !== 'boss2'; k++) {
        core.G.ci = i - 1; core.G.tut = -1; core.player.x = 25.5 * 16; core.player.y = 6 * 16;
        core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false;
        core.update(core.cfg.STEP); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(core.cfg.STEP); }
      }
      const bot = window.makeBot(core, { skill: 'good', seed: 1 }), orig = core.update;
      core.update = function (dt) { bot(dt); orig(dt); if (core.G.state === 'room') { core.G.hearts = core.cfg.HEARTS; core.hero.hp = 1e9; } };
      // rg: Red's throne (rings, waves, every move) with six powers on (the most a climb gives) = the heaviest real fight
        if (core.setRangerTo) { core.setRangerTo(4); core.setupRoom(core.G.ci); for (let k = 0; k < 12; k += 2) core.rc.lv[k] = 3; core.rc.any = 6; }
        core.hero.ringT = 0;
    });
    await pg.waitForTimeout(SETTLE);
    const heavy = await pg.evaluate(MEASURE_FN, MEASURE);
    results.runs.push({ dev, scene: 'heaviest (throne fight, bot playing)', at: await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind), ...heavy });
    // the shipped default: auto frame cap in the heaviest scene
    await pg.evaluate(() => window.__game.setFrameCap('auto'));
    await pg.waitForTimeout(SETTLE);
    results.runs.push({ dev, scene: 'heaviest, auto cap (shipped default)', at: await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind), ...(await pg.evaluate(MEASURE_FN, MEASURE)) });
    results.runs[results.runs.length - 1].errors = errs.slice(0, 5);
    await ctx.close();
  }
  await browser.close(); srv.close();
  fs.writeFileSync(path.join(OUT, 'perf.json'), JSON.stringify(results, null, 1));
  const lines = ['# Real-GPU frame timing', 'build ' + results.build + ' at ' + results.when, '', '| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |', '|---|---|---|---|---|---|---|---|---|---|'];
  for (const r of results.runs) lines.push(`| ${r.dev} | ${r.scene}${r.at ? ' [' + r.at + ', ' + r.gameDraws + ' frames drawn, ' + r.maxDraws + ' draws max]' : ''}${r.gpu ? ' (GPU: ' + r.gpu + ')' : ''} | ${r.fps} | ${r.p50} | ${r.p95} | ${r.worst} | ${r.over20} | ${r.over50} | ${r.cb && r.cb.n ? r.cb.p50 + ' / ' + r.cb.p95 + ' / ' + r.cb.max : '-'} | ${r.longTasks} |`);
  fs.writeFileSync(path.join(OUT, 'summary.md'), lines.join('\n') + '\n');
  // probe1: every frame over LONG_MS in the game's windows, with the frames before it (columns: see row() in MEASURE_FN)
  const L = ['', '## Frames over ' + LONG_MS + ' ms (game windows)', 'row: t, dt, frame() ms, uploads, sub-uploads, px, compiles, links, sounds, heap MB, state, room t, hit-stop, her hurt, line, minions, shots'];
  for (const r of results.runs) for (const g of (r.long || [])) { if (r.scene.indexOf('ref') === 0 || r.scene.indexOf('control') === 0) { L.push('- ' + r.dev + ' ' + r.scene + ': ' + g.dt + ' ms'); continue; } L.push('', '### ' + r.dev + ' ' + r.scene + ': ' + g.dt + ' ms'); for (const x of g.before.slice(-8)) L.push('    ' + x.join(' ')); L.push('  > ' + g.at.join(' ')); for (const x of g.next) L.push('    ' + x.join(' ')); }
  fs.appendFileSync(path.join(OUT, 'summary.md'), L.join('\n') + '\n');
  console.log(lines.join('\n') + L.join('\n'));
})().catch((e) => { console.error('PERF RUNNER ERROR', e); process.exit(2); });

// J3 step c: does the test machine alone stretch a light frame past 4 ms? A page with NO game: each animation frame does a fixed amount of
// arithmetic calibrated to W ms of CPU (not a wall-clock wait, which would hide the thread being off its core), optionally plus one WebGL
// clear (the GPU process in the loop, as the game has). Same Chrome, same flags, same server as the gate tools; nothing else open.
// Prints frames over 4 ms per 1000 for each W and mode. Compare with the game's frames of the same CPU size (tools/j3/stamp_run.js).
// usage: PW=... node tools/j3/control.js [seconds per case=20]
const http = require('http');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const SECS = +(process.argv[2] || 20);
const PAGE = `<!DOCTYPE html><html><body style="margin:0;background:#000"><canvas id="c" width="1248" height="624"></canvas><script>
const q = new URLSearchParams(location.search), W = +q.get('w'), GL = q.get('gl') === '1';
const gl = GL ? document.getElementById('c').getContext('webgl2') : null;
let K = 1000, sink = 0;
function work(k) { let a = 1.0001; for (let i = 0; i < k; i++) a = a * 1.0000001 + (i & 7) * 1e-9; sink += a; }
// calibrate: K iterations take W ms at the fastest of 40 trials (the thread on its core)
for (let r = 0; r < 3; r++) { let best = 1e9; for (let t = 0; t < 40; t++) { const t0 = performance.now(); work(K); best = Math.min(best, performance.now() - t0); } K = Math.max(1000, Math.round(K * W / Math.max(best, 0.01))); }
const R = window.__R = { n: 0, over: 0, worst: 0, k: K, ms: [] };
function frame() {
  requestAnimationFrame(frame);
  const t0 = performance.now();
  work(K);
  if (gl) { gl.clearColor(0, 0, (R.n & 255) / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  const ms = performance.now() - t0;
  R.n++; if (ms >= 4) { R.over++; R.ms.push(+ms.toFixed(2)); } if (ms > R.worst) R.worst = ms;
}
requestAnimationFrame(frame);
<\/script></body></html>`;

(async () => {
  const srv = http.createServer((q, r) => { r.writeHead(200, { 'Content-Type': 'text/html' }); r.end(PAGE); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (const gl of [0, 1]) for (const w of [1.5, 2.5]) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const pg = await ctx.newPage();
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/?w=' + w + '&gl=' + gl);
    await pg.waitForTimeout(1000);
    await pg.evaluate(() => { const R = window.__R; R.n = 0; R.over = 0; R.worst = 0; R.ms = []; });
    await pg.waitForTimeout(SECS * 1000);
    const R = await pg.evaluate(() => window.__R);
    console.log('control ' + (gl ? 'cpu+webgl' : 'cpu only') + ' W ' + w + ' ms: frames ' + R.n + ', over 4 ms ' + R.over + ' (' + (1000 * R.over / Math.max(1, R.n)).toFixed(1) + ' per 1000), worst ' + R.worst.toFixed(2) + ' ms' + (R.ms.length ? ' [' + R.ms.slice(0, 12).join(' ') + ']' : ''));
    await ctx.close();
  }
  await browser.close(); srv.close();
})();

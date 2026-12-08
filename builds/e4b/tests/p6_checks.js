// P6 (2026-12-08): the menu entry uploads no texture in its frames. Cause (docs/p6): feDraw composed the menu into feCan at entry and
// three.js re-uploaded the whole canvas inside the menu's first frame (about 2 ms on this software GPU; 4 of 12 profiled runs over the
// 4 ms entry gate). Now the menu is composed at feStart and uploaded by the warm-up under the loading screen; a change of what feCan
// shows (a new selection) is composed and uploaded in its own slice before the draw. Checks, served over http (WebGL needs it):
// (a) from the splash -> menu change until the menu's first drawn frame + 2 frames (at least 3 game-loop frames): 0 texture uploads
//     (texImage2D / texSubImage2D counted inside the game loop's callbacks only);
// (b) a selection change still repaints: fe.sel changes, at least one upload inside the frames that follow, menu drawn, 0 page errors.
// FAILs on 366c23ea (game_before_p6.html): the entry frames upload feCan. Standalone: node tests/p6_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const COUNT = `(function () {
  window.__texIn = 0; window.__texN = 0; window.__FR = [];
  ['texImage2D', 'texSubImage2D'].forEach(function (k) { var P = WebGL2RenderingContext.prototype, f = P[k];
    P[k] = function () { if (window.__texIn) window.__texN++; return f.apply(this, arguments); }; });
  var o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (cb.name !== 'frame') return o(cb); return o(function (ts) { var n0 = window.__texN, g = window.__game, d0 = g ? g.stats.draws : 0;
    window.__texIn = 1; cb(ts); window.__texIn = 0;
    if (g && g.fe && window.__FR.length < 5000) { var f = g.fe(); window.__FR.push([f.mode, f.sel, window.__texN - n0, g.stats.draws - d0]); } }); };
})();`;
module.exports = async function p6Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const errs = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: COUNT });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => { errs.push(String(e)); errors.push('p6: ' + String(e)); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 30000 });
    const gl = await pg.evaluate(() => !!(window.__game.glx && window.__game.glx.isGL) || !!document.querySelector('canvas').getContext('webgl2'));
    await pg.waitForTimeout(400); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => { const F = window.__FR; let i = F.length - 1; while (i >= 0 && F[i][0] === 3) i--; let k = 0, drawn = -1; for (let j = i + 1; j < F.length; j++) { k++; if (drawn < 0 && F[j][3] > 0) drawn = k; } return drawn > 0 && k >= Math.max(3, drawn + 2); }, null, { timeout: 15000 });
    const a = await pg.evaluate(() => { const F = window.__FR; let i = 0; while (i < F.length && F[i][0] !== 3) i++; const out = []; let drawn = -1;
      for (let j = i; j < F.length && F[j][0] === 3; j++) { out.push(F[j]); if (drawn < 0 && F[j][3] > 0) drawn = out.length; if (out.length >= Math.max(3, drawn + 2) && drawn > 0) break; }
      return { frames: out.length, drawn, ups: out.reduce((s, f) => s + f[2], 0), from: i }; });
    check('P6 menu entry: 0 texture uploads from the splash -> menu change to its first drawn frame + 2 (' + a.frames + ' frames, drawn in frame ' + a.drawn + ', uploads ' + a.ups + ')',
      a.frames >= 3 && a.drawn > 0 && a.ups === 0, JSON.stringify(a));
    const n0 = await pg.evaluate(() => window.__FR.length);
    await pg.keyboard.press('ArrowDown');
    await pg.waitForFunction((n) => window.__FR.length - n >= 8 && window.__FR.slice(n).some((f) => f[3] > 0 && f[1] === 1), n0, { timeout: 10000 }).catch(() => {});
    const b = await pg.evaluate((n) => { const F = window.__FR.slice(n); return { frames: F.length, sel: F.length ? F[F.length - 1][1] : -1, ups: F.reduce((s, f) => s + f[2], 0), drawn: F.some((f) => f[3] > 0) }; }, n0);
    check('P6 menu repaints on a change: ArrowDown -> selection ' + b.sel + ', ' + b.ups + ' upload(s), drawn, 0 page errors (WebGL ' + gl + ')',
      b.sel === 1 && b.ups >= 1 && b.drawn && errs.length === 0, JSON.stringify({ b, errs }));
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = []; let pass = 0, fail = 0;
  console.log('testing ' + GAME + ' sha256 ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  const check = (n, ok, d) => { console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' | ' + String(d).slice(0, 300))); if (ok) pass++; else fail++; };
  module.exports({ errors, check, GAME }).then(() => { console.log('p6: ' + pass + '/' + (pass + fail)); })
    .catch((e) => { console.log('FAIL p6 threw: ' + e.message); process.exit(1); });
}

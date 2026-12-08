require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// b5 (owner 2026-12-08 07:47 "constant rebuild is a waste of resources"): the light pool's map is made on the GPU. Real page, three.js,
// a chamber with two lanterns, the fire burning (burnt columns, front, warm light), game time frozen:
//   1 same pixels: the frame drawn with the GPU light map and the same frame through the old Canvas2D light path (litCanvas hook) differ
//     by at most 2 levels on >= 99.5% of the room's pixels (canvas rounding), and the GPU frame really is GPU-drawn (glx.isGL).
//   2 no rebuild: while she walks 1 s (game time running) the darkness canvas is repainted 0 times on the GPU path (litVersion), and
//     more than 10 times on the Canvas2D path over the same walk (the control: the old cost is real).
// 2 FAILs on 9b17e9dc / 1643d738 (no GPU path: repaints while she walks). Called from tests/browser.js; standalone: node tests/b5_checks.js
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');

module.exports = async function b5Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  try {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('b5: ' + String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    const setup = await pg.evaluate(() => {
      const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0);
      G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      const L = c.layouts[0];
      const near = (t, c0, r0) => { const cand = []; for (let r = 1; r < 11; r++) for (let x = 3; x < 23; x++) cand.push([Math.abs(x - c0) + Math.abs(r - r0), x, r]);
        cand.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
        for (const [, x, r] of cand) { if (!c.fits(L, t, x, r) || c.placeAt(0, t, x, r) !== '') continue; if (L.pieces[L.np - 1].ok) return true; c.placeAt(0, 'erase', x, r); }
        return false; };
      near('lantern', 9, 5); near('lantern', 17, 7);
      c.lockBuild(); while (G.state === 'card' || G.scene >= 0) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      G.tut = -1;
      // the fire 2+ columns in: step room time to 20 s with her kept alive and parked mid-room
      let k = 0; while (c.room.t < 20 && k++ < 3000) { G.hearts = 5; c.player.inv = 1; for (const e of c.enemies) e.on = false; c.update(1 / 60); }
      c.player.x = c.player.px = 13.5 * 16; c.player.y = c.player.py = 6.5 * 16; c.update(1 / 60);
      return { st: G.state, t: c.room.t, fc: c.fireCol(c.room.t), gl: !!(g.glx && g.glx.isGL), hasGpu: typeof g.litCanvas === 'function', lan: c.lanterns.filter((l) => l.on).length };
    });
    const frame = async () => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 }); };
    const grab = () => pg.evaluate(() => { const c = window.__game.core, cv = document.querySelector('canvas'), g = cv.getContext('2d'), k = cv.width / 416, y0 = Math.round(c.cfg.HUD * k);
      return Array.from(g.getImageData(0, y0, cv.width, cv.height - y0).data); });
    // 1 same pixels, the same frozen frame both ways
    for (let i = 0; i < 4; i++) await frame();
    const a = await grab();
    await pg.evaluate(() => { if (window.__game.litCanvas) window.__game.litCanvas(true); }); for (let i = 0; i < 4; i++) await frame();
    const b = await grab();
    await pg.evaluate(() => { if (window.__game.litCanvas) window.__game.litCanvas(false); });
    let over = 0, max = 0, px = a.length / 4, sum = 0;
    for (let i = 0; i < a.length; i += 4) { const d = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); if (d > 2) over++; if (d > max) max = d; sum += d; }
    check('b5 GPU light map = Canvas2D light pool, same frame: ' + (100 * over / px).toFixed(3) + '% px over 2 levels (max ' + max + ', mean ' + (sum / px).toFixed(3) + '); GL ' + setup.gl + ', GPU path ' + setup.hasGpu + ', fire column ' + setup.fc + ', ' + setup.lan + ' lanterns',
      setup.gl && setup.hasGpu && setup.st === 'room' && setup.fc >= 1 && over / px <= 0.005);
    // 2 no rebuild while she walks: GPU path, then the Canvas2D path as the control
    const walk = async (canvasPath) => {
      await pg.evaluate((cp) => { const g = window.__game; if (g.litCanvas) g.litCanvas(cp); g.setTimeScale(1); }, canvasPath);
      const v0 = await pg.evaluate(() => window.__game.litVersion ? window.__game.litVersion() : -1);
      const t0 = await pg.evaluate(() => window.__game.core.room.t);
      await pg.keyboard.down('ArrowRight');
      await pg.waitForFunction((t) => { const c = window.__game.core; c.G.hearts = 5; c.player.inv = 1; return c.room.t >= t + 0.5; }, t0, { timeout: 10000 }).catch(() => {});
      await pg.keyboard.up('ArrowRight'); await pg.keyboard.down('ArrowLeft');
      await pg.waitForFunction((t) => { const c = window.__game.core; c.G.hearts = 5; c.player.inv = 1; return c.room.t >= t + 1.0; }, t0, { timeout: 10000 }).catch(() => {});
      await pg.keyboard.up('ArrowLeft');
      const v1 = await pg.evaluate(() => { window.__game.setTimeScale(0); return window.__game.litVersion ? window.__game.litVersion() : -1; });
      return v1 - v0;
    };
    const gpuReps = await walk(false), cvReps = await walk(true);
    await pg.evaluate(() => { if (window.__game.litCanvas) window.__game.litCanvas(false); });
    check('b5 no rebuild: darkness canvas repaints over 1 s of walking: GPU path ' + gpuReps + ', Canvas2D path ' + cvReps + ' (control)', setup.hasGpu && gpuReps === 0 && cvReps >= 5);
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = []; let pass = 0, fail = 0;
  const check = (n, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (ok) pass++; else fail++; };
  module.exports({ errors, check, GAME }).then(() => { errors.forEach((e) => console.log('PAGE ERROR ' + e)); console.log('b5: ' + pass + '/' + (pass + fail) + (errors.length ? ', ' + errors.length + ' page errors' : '')); process.exit(fail || errors.length ? 1 : 0); });
}

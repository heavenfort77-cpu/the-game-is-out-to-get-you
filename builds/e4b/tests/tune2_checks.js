require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// tune2 (owner 2026-12-06 09:xx, panel PANEL_TUNE_2026-12-06): a refused 3x3 tap draws a grey 3x3 frame (UI.NOFIT) where the patch would
// sit, for NOFIT_FLASH s, then none; the line names the piece. Desktop and phone (touch tap), served over http (getImageData), build
// screen of cycle 1, a Spike Grid tapped on a floor tile touching a wall. Fails on game_before_tune2.html. Called from tests/browser.js.
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const VIEWS = [{ label: 'desktop', opts: { viewport: { width: 1248, height: 624 } } }, { label: 'phone', opts: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } }];
const GREY = [184, 178, 196];
module.exports = async function tune2Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  for (const v of VIEWS) {
    const res = {};
    try {
      const ctx = await browser.newContext(v.opts);
      await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
      const pg = await ctx.newPage();
      pg.on('pageerror', (e) => errors.push('tune2: ' + String(e)));
      await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
      await pg.waitForFunction(() => !window.__game.ui || window.__game.ui().state !== 'loading', null, { timeout: 20000 });
      // the spot, and its screen point (grid origin and tile size from the game; canvas css box)
      const sp = await pg.evaluate(() => {
        const c = window.__game.core, G = c.G; G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
        const L = c.layouts[0]; G.tool = c.TOOLS.indexOf('spike'); G.cat = G.tool >> 2; G.uiVersion++;
        for (let r = 1; r < 12; r++) for (let x = 3; x < 23; x++) if (c.buildable(L, x, r) && !c.buildable(L, x, r - 1) && c.occupiedBy(L, x, r) === -1 && !c.fits(L, 'spike', x, r) && c.fits(L, 'skeleton', x - 1, r) && c.fits(L, 'skeleton', x + 1, r) && c.placeAt(0, 'skeleton', x - 1, r) === '' && c.placeAt(0, 'skeleton', x + 1, r) === '')
          // f1 tapFit: a monster each side, or the tap would snap to a centre that fits
          return { x, r, ox: c.ui.grid.ox, oy: c.ui.grid.oy, bt: c.cfg.BUILD_TILE };
        return null;
      });
      const box = await pg.locator('canvas').boundingBox(), sx = box.width / 416;
      const px = box.x + (sp.ox + (sp.x + 0.5) * sp.bt) * sx, py = box.y + (sp.oy + (sp.r + 0.5) * sp.bt) * sx;
      const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 30, f0, { timeout: 10000 });
      if (v.label === 'phone') await pg.touchscreen.tap(px, py); else await pg.mouse.click(px, py);
      const count = () => pg.evaluate(([sp, g]) => {
        // the frame is clipped to rows 1 .. ROWS - 2 (row 0 is under the room tabs)
        const R = window.__game.core.cfg.ROWS, r0 = Math.max(1, sp.r - 1), r1 = Math.min(R - 2, sp.r + 1);
        const cv = document.querySelector('canvas'), k = cv.width / 416, x = (sp.ox + (sp.x - 1) * sp.bt) * k, y = (sp.oy + r0 * sp.bt) * k, w = 3 * sp.bt * k, h = (r1 - r0 + 1) * sp.bt * k;
        const d = cv.getContext('2d').getImageData(Math.round(x), Math.round(y), Math.round(w), Math.round(h)).data; let n = 0;
        for (let j = 0; j < d.length; j += 4) if (d[j] === g[0] && d[j + 1] === g[1] && d[j + 2] === g[2]) n++;
        return { n: n / (k * k), msg: window.__game.core.G.buildMsg, nf: window.__game.core.G.nfT };
      }, [sp, GREY]);
      // 3js1: read after a frame DRAWN with the flash on (2 loop frames was not enough when the shell held a draw: flaky on either build, 1 run in 3)
      await pg.waitForFunction(() => window.__game.core.G.nfT > 0, null, { timeout: 10000 }).catch(() => {});
      const d1 = await pg.evaluate(() => window.__game.stats.draws); await pg.waitForFunction((d) => window.__game.stats.draws > d, d1, { timeout: 10000 });
      const on = await count();
      if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '_' + v.label + '.png' });
      await pg.waitForFunction(() => window.__game.core.G.nfT <= 0, null, { timeout: 10000 });
      const d2 = await pg.evaluate(() => window.__game.stats.draws); await pg.waitForFunction((d) => window.__game.stats.draws > d, d2, { timeout: 10000 });
      const off = await count();
      res.d = 'tap ' + sp.x + ',' + sp.r + ': line ' + on.msg + ', frame px ' + on.n.toFixed(0) + '; after ' + off.n.toFixed(0);
      res.ok = on.msg === 'msgNoFitSpike' && on.n >= (8 * sp.bt - 4) * 0.5 && off.n === 0;
      await ctx.close();
    } catch (e) { res.d = 'error ' + String(e && e.message || e).slice(0, 200); }
    check('tune2 ' + v.label + ': a refused Spike Grid tap says the 3x3 rule and flashes the grey 3x3 frame, then none (' + res.d + ')', !!res.ok, res.d);
  }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// fix2 (owner 2026-12-05 "fix it, new build"): two game fixes, checked on the shipped build through the real page.
//   1 desktop: the build strip's small pattern grid draws an aimed piece's line (turret, laser, saw) in the piece's own line colour
//     (UI.RAY) on and off the beat, never the category's pattern colours (it1 fixed the board, not this grid). Canvas pixels of the
//     two line cells right of the icon, sampled over 1.25 build beats (game frames).
//   2 phone: a held touch stick, then the window goes 0 x 0 (hidden iframe, split screen) and the finger moves: movement input and
//     player stay finite for 60 game frames, no page error; back to full size gives the same canvas box as before.
// Both FAIL on game_before_fix2.html (old: off-beat category colour; old: scale 0 -> stick x / 0 -> NaN input).
// Called from tests/browser.js; standalone: node tests/fix2_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const DESK = { viewport: { width: 1248, height: 624 } };
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
// UI.RAY and UI.STRIP_GRID (index.html UI block); mini grid origin = UI.STRIP x + 6, y + 5; cells 4 px with 1 px gaps
const RAY = { turret: [255, 122, 60], laser: [255, 46, 107], saw: [156, 242, 232] };
const GRID = [[23, 18, 30], [27, 22, 36]];
const MX = 106 + 6, MY = 171 + 5;

module.exports = async function fix2Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  // served over http (same origin): images from file:// taint the canvas and getImageData throws
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const open = async (opts, tag) => {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push(tag + ': ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => !window.__game.ui || window.__game.ui().state !== 'loading', null, { timeout: 20000 });
    return { ctx, pg };
  };

  // ---- 1 desktop: strip mini grid line cells ----
  const grid = { lines: [], ok: true };
  try {
    const { ctx, pg } = await open(DESK, 'fix2 grid');
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); });
    for (const t of ['turret', 'laser', 'saw']) {
      await pg.evaluate((t) => { const c = window.__game.core, G = c.G; G.tool = c.TOOLS.indexOf(t); G.cat = G.tool >> 2; G.buildMsg = ''; G.uiVersion++; }, t);
      // the tool change (and on the first one the new build screen's static layer) is drawn over the next game frames: sample after 30
      const fT = await pg.evaluate(() => window.__game.stats.frames);
      await pg.waitForFunction((f) => window.__game.stats.frames - f > 30, fT, { timeout: 10000 });
      const f0 = await pg.evaluate(() => window.__game.stats.frames), out = [];
      for (let i = 0; i < 400; i++) {
        out.push(await pg.evaluate((q) => {
          const cv = document.querySelector('canvas'), k = cv.width / 416;
          // cells c = 5, 6 on row r = 2 (c = 4 can sit under the piece's icon)
          // the 4 px cells only (the 1 px gaps between them are transparent and show the slab)
          let ray = 0, other = 0;
          for (let c = 5; c < 7; c++) {
            const d = cv.getContext('2d').getImageData(Math.round((q.MX + c * 5) * k), Math.round((q.MY + 2 * 5) * k), Math.round(4 * k), Math.round(4 * k)).data;
            const same = (i, col) => d[i] === col[0] && d[i + 1] === col[1] && d[i + 2] === col[2];
            for (let i = 0; i < d.length; i += 4) { if (same(i, q.ray)) ray++; else if (!same(i, q.g0) && !same(i, q.g1)) other++; }
          }
          return [ray, other];
        }, { MX, MY, ray: RAY[t], g0: GRID[0], g1: GRID[1] }));
        if (await pg.evaluate((f) => window.__game.stats.frames - f > 180, f0)) break;
        await pg.waitForTimeout(60);
      }
      const ok = out.length > 3 && out.every((s) => s[0] > 0 && s[1] === 0) && new Set(out.map((s) => s[0])).size >= 2;
      if (!ok) grid.ok = false;
      const r = out.map((s) => s[0]), o = out.map((s) => s[1]);
      grid.lines.push(t + ' ' + out.length + (process.env.FIX2_DBG ? ' seq ' + JSON.stringify(out.map((s, i) => s[1] ? i + ':' + s : '').filter(Boolean)) : '') + ' samples, line colour px ' + Math.min(...r) + '-' + Math.max(...r) + ', other px ' + Math.min(...o) + '-' + Math.max(...o));
    }
    await ctx.close();
  } catch (e) { grid.ok = false; grid.lines.push('error ' + String(e && e.message || e).slice(0, 160)); }
  check('fix2 desktop: the strip\'s small pattern grid draws turret, laser and saw lines in their own line colour on and off the beat, nothing else in those cells (' + grid.lines.join('; ') + ')', grid.ok, grid.lines.join('; '));

  // ---- 2 phone: held stick, window 0 x 0, finger moves ----
  const z = { ok: false, d: '' };
  try {
    const { ctx, pg } = await open(PHONE, 'fix2 zero');
    const errs0 = errors.length;
    await pg.evaluate(() => {
      const c = window.__game.core, G = c.G; G.tutOn = false; G.tut = -1;
      c.G.state = 'build'; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      c.lockBuild(); while (c.G.state === 'card') { c.G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(1 / 60); }
    });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 20000 });
    await pg.evaluate(() => { const c = window.__game.core; c.G.tut = -1; c.player.inv = 99; });
    const box0 = await pg.locator('canvas').boundingBox();
    const cx = box0.x + 60 * box0.width / 416, cy = box0.y + 150 * box0.height / 208;
    // stick down and nudged at full size, then the window collapses and the finger keeps moving
    await pg.evaluate(([x, y]) => {
      const cv = document.querySelector('canvas'), ev = (type, tgt, px, py) => tgt.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: px, clientY: py, bubbles: true, cancelable: true }));
      ev('pointerdown', cv, x, y); ev('pointermove', window, x + 10, y);
      Object.defineProperty(window, 'innerWidth', { get: () => 0, configurable: true }); Object.defineProperty(window, 'innerHeight', { get: () => 0, configurable: true });
      window.dispatchEvent(new Event('resize'));
      ev('pointermove', window, x + 30, y + 5);
    }, [cx, cy]);
    const f0 = await pg.evaluate(() => window.__game.stats.frames);
    await pg.waitForFunction((f) => window.__game.stats.frames - f > 60, f0, { timeout: 20000 });
    const s = await pg.evaluate(() => { const c = window.__game.core, i = c.input, p = c.player; return { mx: i.mx, my: i.my, px: p.x, py: p.y, state: c.G.state, err: window.__game.getError() }; });
    await pg.evaluate(() => {
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, pointerType: 'touch', bubbles: true }));
      delete window.innerWidth; delete window.innerHeight; window.dispatchEvent(new Event('resize'));
    });
    const box1 = await pg.locator('canvas').boundingBox();
    const fin = (v) => typeof v === 'number' && isFinite(v);
    const same = ['x', 'y', 'width', 'height'].every((k) => Math.abs(box0[k] - box1[k]) < 0.5);
    z.ok = fin(s.mx) && fin(s.my) && fin(s.px) && fin(s.py) && s.mx !== 0 && !s.err && errors.length === errs0 && same;
    z.d = 'after 0x0 + finger move: input ' + s.mx + ',' + s.my + ' player ' + (fin(s.px) ? s.px.toFixed(1) : s.px) + ',' + (fin(s.py) ? s.py.toFixed(1) : s.py) +
      ' state ' + s.state + (s.err ? ' fatal ' + s.err.slice(0, 80) : '') + '; page errors ' + (errors.length - errs0) + '; canvas box back ' + (same ? 'same' : JSON.stringify(box1));
    await ctx.close();
  } catch (e) { z.d = 'error ' + String(e && e.message || e).slice(0, 200); }
  check('fix2 phone: a held stick while the window is 0 x 0 keeps input and player finite, no page error, same canvas box after (' + z.d + ')', z.ok, z.d);

  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

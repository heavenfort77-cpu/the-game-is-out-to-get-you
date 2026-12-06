require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// it1 (owner 2026-12-04 08:51): an aimed piece's turn preview is drawn in the piece's own line colour, not the category's red
// pattern tiles (red reads as "refused"). Real mouse hover on the shipped build; pixels read from the game canvas (game px).
//   1 desktop: hovering your own turret with the Turret tool, over 1.25 beats (game frames): the next preview tile holds turret-orange
//     (UI.RAY.turret) pixels in both beat pictures and never the category's off-beat red; FEATURES.rayPreview off brings the red back
// Fails on game_before_it1.html. Called from tests/browser.js; standalone: node tests/it1_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const DESK = { viewport: { width: 1248, height: 624 } };
module.exports = async function it1Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  // served over http (same origin): images from file:// taint the canvas and getImageData throws
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const res = {};
  try {
    const ctx = await browser.newContext(DESK);
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('it1: ' + String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    const b = await pg.locator('canvas').boundingBox();
    const css = (x, y) => [b.x + x * b.width / 416, b.y + y * b.height / 208];
    // a fresh build screen, shape 0, her lines off; a turret whose next facing (dir + 1) has open floor beside it; Turret tool
    const at = await pg.evaluate(() => {
      const c = window.__game.core, G = c.G; G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      const L = c.layouts[0];
      for (let r = 3; r < 10; r++) for (let x = 5; x < 20; x++) {
        if (c.placeAt(0, 'turret', x, r) !== '') continue;
        const p = L.pieces[L.np - 1], d = (p.dir + 1) % 4, nx = x + c.DX[d], ny = r + c.DY[d];
        if (p.c === x && p.r === r && c.buildable(L, nx, ny) && c.occupiedBy(L, nx, ny) < 0) {
          G.tool = c.TOOLS.indexOf('turret'); G.cat = G.tool >> 2; G.buildMsg = ''; G.uiVersion++;
          const g = c.ui.grid, BT = c.cfg.BUILD_TILE;
          return { x, r, cx: g.ox + (x + 0.5) * BT, cy: g.oy + (r + 0.5) * BT, tx: g.ox + nx * BT, ty: g.oy + ny * BT, BT, col: null };
        }
        c.placeAt(0, 'erase', x, r);
      }
      return null;
    });
    if (!at) throw new Error('no turret spot with open floor in its next facing');
    // the tile's pixels: turret orange (UI.RAY.turret 255,122,60) and the Kaymuse category's pattern red (122,30,52, its off-beat colour)
    const count = (a) => pg.evaluate((q) => {
      const cv = document.querySelector('canvas'), k = cv.width / 416, d = cv.getContext('2d').getImageData(Math.round(q.tx * k), Math.round(q.ty * k), Math.round(q.BT * k), Math.round(q.BT * k)).data;
      let o = 0, r = 0; for (let i = 0; i < d.length; i += 4) { if (d[i] === 255 && d[i + 1] === 122 && d[i + 2] === 60) o++; else if (d[i] === 122 && d[i + 1] === 30 && d[i + 2] === 52) r++; }
      return [o, r];
    }, a);
    const hover = async () => { const off = css(at.cx, at.cy + 3 * at.BT), on = css(at.cx, at.cy); await pg.mouse.move(off[0], off[1]); await pg.waitForTimeout(150); await pg.mouse.move(on[0], on[1]); await pg.waitForTimeout(400); };
    // samples until the game has drawn 1.25 build beats (UI.BEAT 2.4 s at 60 fps = 180 frames): both beat pictures are seen
    const sweep = async () => { const f0 = await pg.evaluate(() => window.__game.stats.frames), out = [];
      for (let i = 0; i < 400; i++) { out.push(await count(at)); if (await pg.evaluate((f) => window.__game.stats.frames - f > 180, f0)) break; await pg.waitForTimeout(60); }
      return out; };
    const cw = await pg.evaluate(() => { const cv = document.querySelector('canvas'); return cv.width + 'x' + cv.height + ' rayPreview ' + window.__game.core.cfg.FEATURES.rayPreview; });
    await hover();
    const on = await sweep();
    await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.rayPreview = false; c.G.uiVersion++; });
    await hover();
    const off = await sweep();
    await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.rayPreview = true; c.G.uiVersion++; });
    const sum = (l) => { const o = l.map((x) => x[0]), r = l.map((x) => x[1]); return l.length + ' samples, orange ' + Math.min(...o) + '-' + Math.max(...o) + ', red ' + Math.min(...r) + '-' + Math.max(...r); };
    res.preview = 'turret at ' + at.x + ',' + at.r + ', canvas ' + cw + ': next preview tile, switch on: ' + sum(on) + '; switch off: ' + sum(off);
    const onOk = on.length > 3 && on.every((x) => x[0] >= 20 && x[1] === 0) && new Set(on.map((x) => x[0])).size >= 2;
    const offOld = off.some((x) => x[1] > 0);
    res.previewOk = onOk && offOld;
    await ctx.close();
  } catch (e) { res.err = String(e && e.message || e).slice(0, 200); }
  await browser.close(); srv.close();
  check('it1 desktop: hovering your own turret previews its next line in turret orange on and off the beat, never the category\'s red tiles; switch off shows the red again (' + (res.preview || res.err) + ')', !!res.previewOk, JSON.stringify(res));
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}

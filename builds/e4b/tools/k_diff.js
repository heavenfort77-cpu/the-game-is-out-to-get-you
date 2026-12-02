// E4c0 pixel diff at play size: the build screen and rooms drawn at k = 2 (this build) against the same frozen scenes at k = 4 (a staged
// copy with K_MAX 4), the k = 4 canvas downscaled by 2 (pixel 2x, 2y = the same logical pixel). Phone 844x390 dpr 3 (k would be 6).
// Lists every differing pixel group in logical px. usage: node tools/k_diff.js [thronefall.html]
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'thronefall.html'));
const PIECES = [['spike', 6, 5], ['turret', 14, 2], ['lantern', 18, 4], ['tesla', 10, 8], ['skeleton', 12, 6], ['saw', 8, 9]];
const PINNED = () => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
(async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e4c0k-'));
  const src = fs.readFileSync(GAME, 'utf8'), k4 = src.replace('  K_MAX: 2,', '  K_MAX: 4,');
  if (k4 === src) throw new Error('no K_MAX: 2 in ' + GAME);
  fs.writeFileSync(path.join(tmp, 'k4.html'), k4);
  fs.symlinkSync(path.join(path.dirname(GAME), 'assets'), path.join(tmp, 'assets'));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  async function grab(file) {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await ctx.addInitScript(PINNED);
    const pg = await ctx.newPage();
    await pg.goto('file://' + file);
    await pg.waitForFunction(() => window.__game && window.__game.ui().state === 'loaded' && window.__game.art().state === 'loaded');
    const raf = () => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))));
    // the canvas pixels, read back at k = 2 resolution (a k = 4 canvas sampled at 2x, 2y), as base64 RGBA
    const px = () => pg.evaluate(() => {
      const c = document.getElementById('c'), s = c.width / 832, w = 832, h = 416, d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(w * h * 4);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y * s) * c.width + x * s) * 4, j = (y * w + x) * 4; o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2]; o[j + 3] = 255; }
      let bin = ''; for (let i = 0; i < o.length; i += 32768) bin += String.fromCharCode.apply(null, o.subarray(i, i + 32768));
      return { k: s * 2, w, h, d: btoa(bin) };
    });
    const out = {};
    await pg.evaluate((pieces) => {
      const c = window.__game.core; window.__game.setFrameCap(60); window.__game.setTimeScale(0);
      c.G.state = 'build'; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      for (const [t, x, y] of pieces) c.placeAt(0, t, x, y);
      c.G.uiVersion++; const g = c.ui.grid; c.hover(g.ox + 10.5 * 14, g.oy + 4.5 * 14);
    }, PIECES);
    await raf(); out.build = await px();
    for (const kind of ['plain', 'remix', 'boss1', 'boss2']) {
      await pg.evaluate((k) => {
        const c = window.__game.core, G = c.G;
        if (G.state === 'build') { for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } c.lockBuild(); c.goNext('climb'); }
        let i = 0; while (i < G.chamberCount && c.chambers[i].kind !== k) i++; G.ci = i - 1; c.goNext('next');
        for (let n = 0; n < 150; n++) c.update(c.cfg.STEP);
        for (const q of [c.player, c.hero].concat(c.enemies, c.shots)) { q.px = q.x; q.py = q.y; }
      }, kind);
      await raf(); out[kind] = await px();
    }
    await ctx.close();
    return out;
  }
  const a = await grab(GAME), b = await grab(path.join(tmp, 'k4.html'));
  let total = 0;
  for (const s of Object.keys(a)) {
    const A = a[s], B = b[s];
    if (A.k !== 2 || B.k !== 4) { console.log(s, 'k', A.k, B.k); continue; }
    A.d = Buffer.from(A.d, 'base64'); B.d = Buffer.from(B.d, 'base64');
    const cells = new Map();
    let n = 0;
    for (let y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++) {
      const i = (y * A.w + x) * 4;
      if (A.d[i] !== B.d[i] || A.d[i + 1] !== B.d[i + 1] || A.d[i + 2] !== B.d[i + 2]) {
        n++;
        const key = ((x >> 1) >> 4) + ',' + ((y >> 1) >> 4);
        cells.set(key, (cells.get(key) || 0) + 1);
      }
    }
    total += n;
    console.log(s.padEnd(6), 'k2 832x416 vs k4 1664x832 downscaled: ' + n + ' differing px' + (n ? ' in 16 px cells (logical col,row: px) ' + [...cells.entries()].map((e) => e[0] + ':' + e[1]).join(' ') : ''));
  }
  console.log('TOTAL differing px', total);
  await browser.close();
})().catch((e) => { console.error('FAIL', e.stack || e); process.exit(1); });

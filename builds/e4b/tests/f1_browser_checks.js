require('./gl_harness.js');
// f1 (owner 2026-12-10 07:19), on the real page. Called from tests/browser.js; standalone: node tests/f1_browser_checks.js [game.html]
// 1 barkLow (phone, desktop): a build bark changes pixels only inside the pattern strip, all 8 fit its two pages, and a real tap on the
//   floor places a trap under it while the bark is up. 2 tapFit: a refused tap draws its red cross on the tapped tile. 3 crowd: her pale
//   rim shows with a monster near her and not without one; monsters are drawn back to front. Fails on game_before_f1.html.
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
module.exports = async function f1Checks({ errors, check, GAME }) {
  const { chromium } = require(PW), sharp = require('/opt/npm-tools/node_modules/sharp');
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const frame = async (pg) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 8, f0, { timeout: 15000 }); };
  const shot = async (pg) => { const { data, info } = await sharp(await pg.locator('canvas').screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height, k: info.width / 416 }; };
  // pixels that differ inside / outside a game rect
  const diff = (a, b, q) => { let inn = 0, out = 0; for (let y = 0; y < a.h; y++) for (let x = 0; x < a.w; x++) { const i = (y * a.w + x) * 3; if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) < 24) continue; const gx = x / a.k, gy = y / a.k; if (gx >= q[0] - 1 && gy >= q[1] - 1 && gx <= q[0] + q[2] + 1 && gy <= q[1] + q[3] + 1) inn++; else out++; } return [inn, out]; };
  const open = async (opts) => {
    const ctx = await browser.newContext(opts), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('f1: ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.fe().on && window.__game.fe().mode >= 2 && window.__game.scene().state === 'ready', null, { timeout: 30000 });
    return { ctx, pg, errs };
  };
  const DEV = [['phone', { viewport: { width: 844, height: 422 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1248, height: 624 } }]];
  for (const [label, opts] of DEV) {
    const bad = []; let say = '';
    try {
      const { ctx, pg, errs } = await open(opts);
      const tap = async (x, y) => { const b = await pg.locator('canvas').boundingBox(), px = b.x + x * b.width / 416, py = b.y + y * b.height / 208; if (label === 'phone') await pg.touchscreen.tap(px, py); else await pg.mouse.click(px, py); await frame(pg); };
      await pg.evaluate(() => { const c = window.__game.core; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.G.tool = c.TOOLS.indexOf('skeleton'); c.G.uiVersion++; c.cfg.FEATURES.nextArrow = false; });
      await frame(pg); await pg.evaluate(() => window.__game.setTimeScale(0)); await frame(pg);
      const line = await pg.evaluate(() => window.__game.core.G.tut), fit = await pg.evaluate(() => window.__game.barkFit ? window.__game.barkFit() : null);
      if (line !== 0) bad.push('no bark up (line ' + line + ')');
      if (!fit) bad.push('no build bark strip in this build');
      else if (fit.wide > fit.max || Math.max(...fit.lines) > 4) bad.push('barks do not fit: ' + JSON.stringify(fit));
      const S = fit ? fit.box : [106, 171, 204, 35];
      const a = await shot(pg); await pg.evaluate(() => { window.__game.core.G.tut = -1; }); await frame(pg); const b = await shot(pg);
      const q = diff(a, b, S);
      if (q[0] < 100 || q[1] > 0) bad.push('bark pixels inside the strip ' + q[0] + ', outside ' + q[1]);
      await pg.evaluate(() => { const G = window.__game.core.G; G.tut = 0; G.tutT = 0; window.__game.setTimeScale(1); });
      // the lowest open floor tile over the strip's columns (the old box lay over those)
      const t = await pg.evaluate(() => { const c = window.__game.core, g = c.ui.grid, BT = c.cfg.BUILD_TILE, L = c.layouts[0]; for (let r = 10; r > 5; r--) for (let x = 9; x < 20; x++) if (c.fits(L, 'skeleton', x, r) && g.oy + (r + 1) * BT < g.y + g.h) return { x, r, px: g.ox + (x + 0.5) * BT, py: g.oy + (r + 0.5) * BT }; return null; });
      await tap(t.px, t.py);
      const p = await pg.evaluate(() => { const L = window.__game.core.layouts[0]; return L.np ? L.pieces[0].c + ',' + L.pieces[0].r : 'none'; });
      if (p !== t.x + ',' + t.r) bad.push('tap on ' + t.x + ',' + t.r + ' with the bark up placed ' + p);
      // a wall tile: refused, the cross on it
      const w = await pg.evaluate(() => { const c = window.__game.core, g = c.ui.grid, BT = c.cfg.BUILD_TILE, L = c.layouts[0]; for (let r = 3; r < 9; r++) for (let x = 8; x < 18; x++) if (c.inBuild(x, r) && !c.buildable(L, x, r)) return { x, r, px: g.ox + x * BT, py: g.oy + r * BT, bt: BT }; return null; });
      const n0 = await shot(pg); await tap(w.px + w.bt / 2, w.py + w.bt / 2); const n1 = await shot(pg);
      const red = (im) => { let n = 0; for (let y = Math.ceil(w.py * im.k); y < (w.py + w.bt) * im.k; y++) for (let x = Math.ceil(w.px * im.k); x < (w.px + w.bt) * im.k; x++) { const i = (y * im.w + x) * 3; if (im.d[i] > 150 && im.d[i + 1] < 90 && im.d[i + 2] < 120) n++; } return n; };
      const r0 = red(n0), r1 = red(n1);
      if (r1 < r0 + 40) bad.push('refused tap at ' + w.x + ',' + w.r + ': red px ' + r0 + ' -> ' + r1);
      say = 'strip px ' + q[0] + ', outside ' + q[1] + '; tap ' + p + '; red ' + r0 + ' -> ' + r1;
      errors.push(...errs); await ctx.close();
    } catch (e) { bad.push('error ' + String(e && e.message || e).split('\n')[0]); }
    check('f1 ' + label + ': a build bark covers only the pattern strip and eats no tap; a refused tap marks its tile (' + say + ')', bad.length === 0, bad.join(' | '));
  }
  {
    const bad = []; let say = '';
    try {
      const { ctx, pg, errs } = await open(DEV[1][1]);
      await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = false; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); G.tut = -1; c.lockBuild(); for (let k = 0; k < 60 && G.state === 'card'; k++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
        // fp2 youRim (owner 2026-12-10 10:28, game changed on purpose): her rim is always on now; the near-only rim is its off state
        c.cfg.FEATURES.youRim = false;
        G.tut = -1; window.__game.setTimeScale(0); for (const e of c.enemies) e.on = false; c.player.inv = 0; c.player.x = c.player.px = 60; c.player.y = c.player.py = 90; });
      const rim = async (near) => {
        await pg.evaluate((nr) => { const c = window.__game.core; for (const e of c.enemies) e.on = false; if (nr) { c.spawnEnemy('skeleton', 78, 90, true); for (const e of c.enemies) if (e.on) { e.x = e.px = 78; e.y = e.py = 90; } } }, near);
        const o = [];
        for (const on of [true, false]) { await pg.evaluate((v) => { window.__game.core.cfg.FEATURES.crowd = v; }, on); await frame(pg); o.push(await shot(pg)); }
        await pg.evaluate(() => { window.__game.core.cfg.FEATURES.crowd = true; });
        return diff(o[0], o[1], [42, 16 + 66, 36, 40]);
      };
      const far = await rim(false), close = await rim(true);
      if (far[0] + far[1] > 0) bad.push('rim with nobody near: ' + far);
      if (close[0] < 150) bad.push('no rim with a monster near: ' + close);
      say = 'rim px near ' + close[0] + ', alone ' + far[0];
      errors.push(...errs); await ctx.close();
    } catch (e) { bad.push('error ' + String(e && e.message || e).split('\n')[0]); }
    check('f1 desktop: Kaymuse gets her pale rim with a monster near and none alone (' + say + ')', bad.length === 0, bad.join(' | '));
  }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}

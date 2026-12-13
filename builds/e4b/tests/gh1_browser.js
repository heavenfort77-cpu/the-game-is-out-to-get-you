require('./gl_harness.js');
// gh1 (owner 2026-12-11 13:22 "do all fix"), on the real page. Standalone: node tests/gh1_browser.js [game.html] [before.html]
// 1 dragAim (desktop mouse, phone touch): a drag from a turret aims it toward the drag; a right click turns it back (desktop); a tap
//   still turns it clockwise. 2 arrowWhy: with every room trapped at 12 of 60 the label "18 more Cruelty" is drawn under the arrow on >.
// 3 redOrb: a health orb on the floor is drawn in the heart's reds, no purple; [before.html] given: writes the play-size sample
//   (before | after) to SAMPLE_OUT (default /tmp/gh1_orb_sample.png).
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
module.exports = async function gh1Browser({ errors, check, GAME, BEFORE }) {
  const { chromium } = require(PW), sharp = require('/opt/npm-tools/node_modules/sharp');
  const dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/before.html' && BEFORE ? BEFORE : path.join(dir, u === '/' ? path.basename(GAME) : u); if ((!f.startsWith(dir) && f !== BEFORE) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const frame = async (pg) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 8, f0, { timeout: 15000 }); };
  const shot = async (pg) => { const { data, info } = await sharp(await pg.locator('canvas').screenshot()).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height, k: info.width / 416 }; };
  const open = async (opts, page) => {
    const ctx = await browser.newContext(opts), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('gh1: ' + String(e)));
    await pg.goto(base + (page || path.basename(GAME)));
    await pg.waitForFunction(() => window.__game && window.__game.fe().on && window.__game.fe().mode >= 2 && window.__game.scene().state === 'ready', null, { timeout: 30000 });
    return { ctx, pg, errs };
  };
  const DEV = [['phone', { viewport: { width: 844, height: 422 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1248, height: 624 } }]];
  const toBuild = (pg) => pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = false; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); G.tut = -1; c.cfg.FEATURES.nextArrow = false; G.uiVersion++; });

  // ---- 1. aim by drag
  for (const [label, opts] of DEV) {
    const bad = []; let say = '';
    try {
      const { ctx, pg, errs } = await open(opts);
      await toBuild(pg); await frame(pg);
      const box = await pg.locator('canvas').boundingBox();
      const P = (x, y) => [box.x + x * box.width / 416, box.y + y * box.height / 208];
      // a turret with free floor two tiles left and right of it
      const t = await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[0], g = c.ui.grid, BT = c.cfg.BUILD_TILE;
        for (let r = 4; r < 8; r++) for (let x = 6; x < 18; x++) if (c.fits(L, 'turret', x, r) && c.inBuild(x - 2, r) && c.inBuild(x + 2, r)) { c.placeAt(0, 'turret', x, r); c.G.uiVersion++; const p = L.pieces[c.occupiedBy(L, x, r)]; return { x, r, dir: p.dir, cx: g.ox + (x + 0.5) * BT, cy: g.oy + (r + 0.5) * BT, bt: BT }; } return null; });
      if (!t) throw new Error('no turret spot');
      await frame(pg);
      const dirNow = () => pg.evaluate((q) => { const c = window.__game.core, L = c.layouts[0]; return L.pieces[c.occupiedBy(L, q.x, q.r)].dir; }, t);
      const drag = async (tx, ty) => {
        const a = P(t.cx, t.cy), b = P(tx, ty);
        if (label === 'desktop') { await pg.mouse.move(a[0], a[1]); await pg.mouse.down(); await pg.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); await pg.mouse.move(b[0], b[1]); await pg.mouse.up(); }
        else { const s = await ctx.newCDPSession(pg); const tp = (type, p) => s.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
          await tp('touchStart', a); await tp('touchMove', [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); await tp('touchMove', b); await tp('touchEnd'); }
        await frame(pg);
      };
      const want = [[t.cx - 2 * t.bt, t.cy, 2], [t.cx, t.cy + 2 * t.bt, 1], [t.cx + 2 * t.bt, t.cy, 0], [t.cx, t.cy - 2 * t.bt, 3]];
      const got = [];
      for (const [x, y, w] of want) { if (y < 30 || y > 200) continue; await drag(x, y); const d = await dirNow(); got.push(d); if (d !== w) bad.push('drag toward ' + w + ' gave ' + d); }
      const np = await pg.evaluate(() => window.__game.core.layouts[0].np);
      if (np !== 1) bad.push('a drag placed a trap (' + np + ' pieces)');
      if (label === 'desktop') {
        const d0 = await dirNow(); const a = P(t.cx, t.cy); await pg.mouse.click(a[0], a[1], { button: 'right' }); await frame(pg);
        const d1 = await dirNow(); if (d1 !== (d0 + 3) % 4) bad.push('right click ' + d0 + ' -> ' + d1);
        await pg.mouse.click(a[0], a[1]); await frame(pg); const d2 = await dirNow(); if (d2 !== (d1 + 1) % 4) bad.push('click ' + d1 + ' -> ' + d2);
      }
      say = 'facings ' + got.join(',');
      errors.push(...errs); await ctx.close();
    } catch (e) { bad.push('error ' + String(e && e.message || e).split('\n')[0]); }
    check('gh1 ' + label + ': a drag from a turret aims it, places nothing' + (label === 'desktop' ? '; right click turns it back, a click turns it on' : '') + ' (' + say + ')', bad.length === 0, bad.join(' | '));
  }

  // ---- 2. the arrow's label
  {
    const bad = []; let say = '';
    try {
      const { ctx, pg, errs } = await open(DEV[0][1]);
      const r = await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = true; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0);
        for (let i = 0; i < G.nRooms; i++) { const L = c.layouts[i]; for (let k = 0; k < 312; k++) { if (!L.route[k]) continue; const x = k % 26, y = (k / 26) | 0; if (!c.fits(L, 'spike', x, y)) continue; const n = L.np; c.placeAt(i, 'spike', x, y); if (L.np > n && !c.layoutOk(L)) { c.placeAt(i, 'erase', x, y); continue; } if (L.np > n) break; } }
        // arrow1 (2026-12-13, game changed on purpose): arrowSpend moves the arrow off > here; this check is the label on > (tests/arrow1_browser.js has the tile)
        c.cfg.FEATURES.arrowSpend = false;
        G.roomSeen = (1 << G.nRooms) - 1; G.testRan = true; G.tut = -1; G.barkPend = 0; G.uiVersion++; return G.cruelty + '/' + G.budget; });
      await frame(pg); await frame(pg);
      const a = await pg.evaluate(() => window.__game.arrow());
      if (a.kind !== 4) bad.push('arrow kind ' + a.kind + ', not on >');
      if (a.more !== 18 || a.moreShown !== 18) bad.push('label ' + JSON.stringify({ more: a.more, shown: a.moreShown, kind: a.kind }));
      const im1 = await shot(pg);
      await pg.evaluate(() => { window.__game.core.cfg.FEATURES.arrowWhy = false; window.__game.core.G.arrowMore = 0; }); await frame(pg);
      const im0 = await shot(pg);
      // pixels that change below the arrow when the label goes
      let n = 0; const x0 = Math.max(0, Math.round((a.x - 60) * im1.k)), x1 = Math.min(im1.w, Math.round((a.x + 70) * im1.k)), y0 = Math.round((a.y + 12) * im1.k), y1 = Math.round((a.y + 28) * im1.k);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * im1.w + x) * 3; if (Math.abs(im1.d[i] - im0.d[i]) + Math.abs(im1.d[i + 1] - im0.d[i + 1]) + Math.abs(im1.d[i + 2] - im0.d[i + 2]) > 60) n++; }
      if (n < 200) bad.push('label pixels ' + n);
      say = r + ', label ' + a.moreShown + ', ' + n + ' px';
      errors.push(...errs); await ctx.close();
    } catch (e) { bad.push('error ' + String(e && e.message || e).split('\n')[0]); }
    check('gh1 phone: every room trapped at 12 of 60, "18 more Cruelty" is drawn under the arrow on > (' + say + ')', bad.length === 0, bad.join(' | '));
  }

  // ---- 3. the red orb (and the sample against the approved purple)
  const orbShot = async (page, opts) => {
    const { ctx, pg, errs } = await open(opts, page);
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = false; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); G.tut = -1; c.lockBuild();
      for (let k = 0; k < 60 && G.state === 'card'; k++) { G.cardT = 9; c.input.confirm = true; c.update(1 / 60); }
      G.ci = 0; G.state = 'room'; c.setupRoom(0); c.room.t = 9; G.tut = -1; G.barkPend = 0;
      window.__game.setTimeScale(0); for (const e of c.enemies) e.on = false; c.player.inv = 0; c.player.x = c.player.px = 120; c.player.y = c.player.py = 96;
      const o = c.orbs[0]; o.on = true; o.x = 150; o.y = 96; });
    await frame(pg);
    const im = await shot(pg), k = im.k, cx = Math.round(150 * k), cy = Math.round((16 + 96) * k), half = Math.round(4 * k);
    let red = 0, purple = 0;
    for (let y = cy - half; y < cy + half; y++) for (let x = cx - half; x < cx + half; x++) { const i = (y * im.w + x) * 3, R = im.d[i], Gc = im.d[i + 1], B = im.d[i + 2]; if (R > 150 && Gc < 90 && B < 100) red++; if (B > 180 && R > 120 && Gc < 140) purple++; }
    const crop = await sharp(await pg.locator('canvas').screenshot()).extract({ left: Math.max(0, Math.round(100 * k)), top: Math.round(70 * k), width: Math.round(80 * k), height: Math.round(70 * k) }).png().toBuffer();
    errors.push(...errs); await ctx.close();
    return { red, purple, crop };
  };
  {
    const bad = []; let say = '';
    try {
      const after = await orbShot(null, DEV[0][1]);
      if (after.red < 20 || after.purple > 0) bad.push('red px ' + after.red + ', purple px ' + after.purple);
      say = 'red px ' + after.red + ', purple ' + after.purple;
      if (BEFORE) {
        const before = await orbShot('before.html', DEV[0][1]);
        say += '; before: red ' + before.red + ', purple ' + before.purple;
        const m = await sharp(before.crop).metadata();
        const out = process.env.SAMPLE_OUT || '/tmp/gh1_orb_sample.png';
        await sharp({ create: { width: m.width * 2 + 12, height: m.height, channels: 3, background: '#000000' } }).composite([{ input: before.crop, left: 0, top: 0 }, { input: after.crop, left: m.width + 12, top: 0 }]).png().toFile(out);
        say += '; sample ' + out;
      }
    } catch (e) { bad.push('error ' + String(e && e.message || e).split('\n')[0]); }
    check('gh1 phone: the health orb is drawn in the heart\'s reds, no purple (' + say + ')', bad.length === 0, bad.join(' | '));
  }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), BEFORE = process.argv[3] ? path.resolve(process.argv[3]) : '', errors = [];
  module.exports({ errors, GAME, BEFORE, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}

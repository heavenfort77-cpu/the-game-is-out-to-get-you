require('./gl_harness.js');
// arrow1 (owner 2026-12-13 15:10), on the real page. Standalone: node tests/arrow1_browser.js [game.html] [before.html]
// 1 arrowSpend (phone, desktop): every room trapped at 12 of 60, the arrow stands on a free tile of his path and "Spend 18 more" is drawn
//   over it; switch off: the arrow is back on >. 2 cruelLeft: the header changes with the switch, changes when a trap is placed, and
//   stays clear of the > button, also on the widest header (cycle 12 BRUTAL, 6 rooms, 90). [before.html] given: writes the play-size
//   samples (before over after, each device) to SAMPLE_OUT_<device>.png (default /tmp/arrow1_sample_<device>.png).
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
module.exports = async function arrow1Browser({ errors, check, GAME, BEFORE }) {
  const { chromium } = require(PW), sharp = require('/opt/npm-tools/node_modules/sharp');
  const dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/before.html' && BEFORE ? BEFORE : path.join(dir, u === '/' ? path.basename(GAME) : u); if ((!f.startsWith(dir) && f !== BEFORE) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const frame = async (pg) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 8, f0, { timeout: 15000 }); };
  const png = (pg) => pg.locator('canvas').screenshot();
  const raw = async (buf) => { const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, w: info.width, h: info.height, k: info.width / 416 }; };
  const shot = async (pg) => raw(await png(pg));
  const open = async (opts, page) => {
    const ctx = await browser.newContext(opts), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push('arrow1: ' + String(e)));
    await pg.goto(base + (page || path.basename(GAME)));
    await pg.waitForFunction(() => window.__game && window.__game.fe().on && window.__game.fe().mode >= 2 && window.__game.scene().state === 'ready', null, { timeout: 30000 });
    return { ctx, pg, errs };
  };
  const DEV = [['phone', { viewport: { width: 844, height: 422 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1248, height: 624 } }]];
  // cycle 1 with the tutorial, one spike on each room's path, every room seen, the test run: 12 of 60
  const seed = (pg) => pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = true; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0);
    for (let i = 0; i < G.nRooms; i++) { const L = c.layouts[i]; for (let k = 0; k < 312; k++) { if (!L.route[k]) continue; const x = k % 26, y = (k / 26) | 0; if (!c.fits(L, 'spike', x, y)) continue; const n = L.np; c.placeAt(i, 'spike', x, y); if (L.np > n && !c.layoutOk(L)) { c.placeAt(i, 'erase', x, y); continue; } if (L.np > n) break; } }
    G.roomSeen = (1 << G.nRooms) - 1; G.testRan = true; G.tut = -1; G.barkPend = 0; G.uiVersion++; return G.cruelty + '/' + G.budget; });
  // pixels that differ in a box given in game px
  const diff = (a, b, x0, y0, x1, y1) => {
    let n = 0, minX = 1e9; const X0 = Math.max(0, Math.round(x0 * a.k)), X1 = Math.min(a.w, Math.round(x1 * a.k)), Y0 = Math.max(0, Math.round(y0 * a.k)), Y1 = Math.min(a.h, Math.round(y1 * a.k));
    for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const i = (y * a.w + x) * 3; if (Math.abs(a.d[i] - b.d[i]) + Math.abs(a.d[i + 1] - b.d[i + 1]) + Math.abs(a.d[i + 2] - b.d[i + 2]) > 60) { n++; if (x < minX) minX = x; } }
    return { n, minX: minX / a.k };
  };

  for (const [label, opts] of DEV) {
    // ---- 1. the arrow and its label
    const bad = [], badH = []; let say = '', sayH = '';
    try {
      const { ctx, pg, errs } = await open(opts);
      const r = await seed(pg);
      await frame(pg); await frame(pg);
      const a = await pg.evaluate(() => { const g = window.__game, c = g.core, a = g.arrow(), L = c.layouts[c.G.buildRoom]; a.free = a.c >= 0 && c.occupiedBy(L, a.c, a.r) === -1 && !!L.route[a.r * 26 + a.c]; return a; });
      if (a.kind !== 1) bad.push('arrow kind ' + a.kind + ', not a tile');
      if (!a.free) bad.push('arrow tile ' + a.c + ',' + a.r + ' is not a free tile of his path');
      if (a.more !== 18 || a.moreShown !== 18) bad.push('label ' + JSON.stringify({ more: a.more, shown: a.moreShown }));
      if (a.y - 17 < 26) bad.push('label top ' + (a.y - 17) + ' px is inside the tab row (0-25)');
      const afterPng = await png(pg), im1 = await raw(afterPng);
      await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.arrowSpend = false; c.G.uiVersion++; }); await frame(pg);
      const a0 = await pg.evaluate(() => window.__game.arrow());
      if (a0.kind !== 4) bad.push('switch off: arrow kind ' + a0.kind + ', not on >');
      const im0 = await shot(pg);
      const lab = diff(im1, im0, a.x - 60, a.y - 17, a.x + 70, a.y - 1);
      if (lab.n < 200 * im1.k * im1.k / 4) bad.push('label pixels ' + lab.n);
      say = r + ', tile ' + a.c + ',' + a.r + ', label ' + a.moreShown + ', ' + lab.n + ' px';

      // ---- 2. the header
      await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.arrowSpend = true; c.G.uiVersion++; }); await frame(pg);
      const hOn = await shot(pg);
      const st = await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.cruelLeft = false; c.G.uiVersion++; return c.ui.stepR.x + c.ui.stepR.w; }); await frame(pg);
      const hOff = await shot(pg);
      const sw = diff(hOn, hOff, st, 0, 416, 14);
      if (sw.n < 30) badH.push('header the same with the switch off (' + sw.n + ' px)');
      if (sw.minX < st + 2) badH.push('header starts at x ' + sw.minX.toFixed(1) + ', the > button ends at ' + st);
      await pg.evaluate(() => { const c = window.__game.core, G = c.G, L = c.layouts[G.buildRoom]; c.cfg.FEATURES.cruelLeft = true;
        for (let k = 0; k < 312; k++) { if (!L.route[k]) continue; const x = k % 26, y = (k / 26) | 0; if (c.occupiedBy(L, x, y) !== -1 || !c.fits(L, 'spike', x, y)) continue; const n = L.np; c.placeAt(G.buildRoom, 'spike', x, y); if (L.np > n) break; } G.uiVersion++; }); await frame(pg);
      const hNext = await shot(pg), cr = await pg.evaluate(() => window.__game.core.G.cruelty);
      const ch = diff(hOn, hNext, 330, 0, 416, 14);
      if (cr !== 15 || ch.n < 4) badH.push('one more spike (' + cr + '/60): header changed ' + ch.n + ' px');
      // the widest header: cycle 12 BRUTAL, 6 rooms, 90
      const wide = await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.tutOn = false; G.cycle = 12; G.brutal = true; c.goNext('build'); G.tut = -1; G.barkPend = 0; G.uiVersion++; return { rooms: G.nRooms, budget: G.budget, st: c.ui.stepR.x + c.ui.stepR.w }; }); await frame(pg); await frame(pg);
      const wOn = await shot(pg);
      await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.cruelLeft = false; c.G.uiVersion++; }); await frame(pg);
      const wOff = await shot(pg);
      const wd = diff(wOn, wOff, wide.st - 20, 0, 416, 14);
      if (wide.rooms !== 6 || wide.budget !== 90) badH.push('widest state: ' + JSON.stringify(wide));
      if (wd.minX < wide.st + 2) badH.push('C12 BRUTAL 6 rooms: header starts at x ' + wd.minX.toFixed(1) + ', the > button ends at ' + wide.st);
      sayH = 'cycle 1 header from x ' + sw.minX.toFixed(1) + ' (> ends ' + st + '), ' + ch.n + ' px change at 15/60; C12 BRUTAL from x ' + wd.minX.toFixed(1) + ' (> ends ' + wide.st + ')';
      errors.push(...errs); await ctx.close();

      // ---- the sample: the shipped page in the same state, over the new one
      if (BEFORE) {
        const b = await open(opts, 'before.html'); await seed(b.pg); await frame(b.pg); await frame(b.pg);
        const beforePng = await png(b.pg), m = await sharp(beforePng).metadata(); await b.ctx.close();
        const out = (process.env.SAMPLE_OUT || '/tmp/arrow1_sample') + '_' + label + '.png';
        await sharp({ create: { width: m.width, height: m.height * 2 + 12, channels: 3, background: '#000000' } }).composite([{ input: beforePng, left: 0, top: 0 }, { input: afterPng, left: 0, top: m.height + 12 }]).png().toFile(out);
        say += '; sample ' + out;
      }
    } catch (e) { bad.push('error ' + String(e && e.message || e).split('\n')[0]); }
    check('arrow1 ' + label + ': every room trapped at 12 of 60, the arrow is on a free tile of his path with "Spend 18 more" over it; switch off: back on > (' + say + ')', bad.length === 0, bad.join(' | '));
    check('arrow1 ' + label + ': the Cruelty header counts down, changes with its switch and stays clear of > (' + sayH + ')', badH.length === 0 && bad.length === 0, badH.concat(bad.length ? ['part 1 did not finish'] : []).join(' | '));
  }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), BEFORE = process.argv[3] ? path.resolve(process.argv[3]) : '', errors = [];
  module.exports({ errors, GAME, BEFORE, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}

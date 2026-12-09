// T1 batch 1 roomStep (owner 2026-12-09 grill): the room stepper < > on the real page, served over http (WebGL needs it).
// (a) desktop 1248x624, mouse: clicks on > step 1 -> 2 -> 3 -> 4 -> 1 (wrap), a click on < goes 1 -> 4, keys R then Q go 4 -> 1 -> 4;
// (b) drawn: the composed build layer holds the chevron colour (UI.TXT_IDLE) inside both buttons and no gold (UI.GOLD 1-3) on them;
// (c) cycle 6 (6 rooms, BRUTAL header): the header text's first pixel sits right of > (no overlap), > ends before the category tabs;
// (d) phone 844x390, touch: each button at least 44 x 44 CSS px; a tap on > moves to the next room; 0 page errors.
// Reaches the build screen as a returning player (tutorial and intro seen, Enter through the front end).
// FAILs on game_before_rs1.html (no stepper). Standalone: node tests/rs1_browser_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const SEEN = `try { localStorage.setItem('tgiootgy.tut', '7'); localStorage.setItem('tgiootgy.scenes', '1'); localStorage.setItem('tgiootgy.intro', '1'); } catch (e) {}`;
module.exports = async function rs1Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const errs = [];
  async function open(opts) {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript({ content: SEEN });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => { errs.push(String(e)); errors.push('rs1: ' + String(e)); });
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode >= 2 && window.__game.ui && window.__game.ui().state !== 'loading', null, { timeout: 30000 });
    // the front end ignores presses for a moment after each screen opens (play_check.js does the same): Enter while on splash, menu or intro
    for (let i = 0; i < 60; i++) {
      const st = await pg.evaluate(() => ({ s: window.__game.core.G.state, m: window.__game.fe().mode }));
      if (st.s === 'build') break;
      await pg.waitForTimeout(400);
      if (st.m === 2 || st.m === 3 || st.m === 6) await pg.keyboard.press('Enter');
    }
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 10000 });
    return { ctx, pg };
  }
  const toCss = async (pg, x, y) => { const b = await pg.locator('canvas').boundingBox(); return { x: b.x + x * b.width / 416, y: b.y + y * b.height / 208, s: b.width / 416 }; };
  const room = (pg) => pg.evaluate(() => window.__game.core.G.buildRoom);
  const waitRoom = async (pg, want) => { try { await pg.waitForFunction((w) => window.__game.core.G.buildRoom === w, want, { timeout: 2000 }); } catch (e) { } return room(pg); };
  const drawnAfter = async (pg) => { const v = await pg.evaluate(() => window.__game.core.G.uiVersion); const d0 = await pg.evaluate(() => window.__game.stats.draws);
    await pg.waitForFunction((a) => window.__game.stats.draws > a + 2, d0, { timeout: 5000 }); return v; };
  // pixels of the composed build layer (phase 0) inside rect b: counts of the chevron colour, gold, and the first header-colour column right of x0
  const layerPx = (pg, rects, x0) => pg.evaluate(async ([rects, x0]) => {
    const u = await new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.src = window.__game.layers().build0; });
    const cv = document.createElement('canvas'); cv.width = u.width; cv.height = u.height; const g = cv.getContext('2d'); g.drawImage(u, 0, 0);
    const k = u.width / 416, px = g.getImageData(0, 0, u.width, u.height).data, at = (x, y) => { const i = ((y * k | 0) * u.width + (x * k | 0)) * 4; return (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; };
    const out = rects.map((b) => { let idle = 0, gold = 0; for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) { const c = at(x, y); if (c === 0xa898b4) idle++; if (c === 0xa86a28 || c === 0xf0b848 || c === 0xffe08a) gold++; } return { idle, gold }; });
    let head = -1; for (let x = x0; x < 416 && head < 0; x++) for (let y = 3; y < 16; y++) if (at(x, y) === 0xefe2c8) { head = x; break; }
    return { out, head };
  }, [rects, x0]);
  try {
    // (a) + (b) desktop
    const D = await open({ viewport: { width: 1248, height: 624 } }), d = D.pg;
    const u = await d.evaluate(() => { const c = window.__game.core; return { L: c.ui.stepL, R: c.ui.stepR, n: c.G.nRooms, on: !!(c.cfg.FEATURES.roomStep), gold: c.cfg.UI.GOLD[1] }; });
    const seq = [];
    if (!u.on || !u.L || !u.R) check('T1 roomStep desktop: < > step and wrap (mouse, Q / R)', false, 'no stepper on this build');
    else {
      for (let k = 0; k < u.n; k++) { const q = await toCss(d, u.R.x + 12, u.R.y + 12); await d.mouse.click(q.x, q.y); seq.push(await waitRoom(d, (k + 1) % u.n)); }
      { const q = await toCss(d, u.L.x + 12, u.L.y + 12); await d.mouse.click(q.x, q.y); seq.push(await waitRoom(d, u.n - 1)); }
      await d.keyboard.press('KeyR'); seq.push(await waitRoom(d, 0));
      await d.keyboard.press('KeyQ'); seq.push(await waitRoom(d, u.n - 1));
      const want = []; for (let k = 1; k <= u.n; k++) want.push(k % u.n); want.push(u.n - 1, 0, u.n - 1);
      check('T1 roomStep desktop: > x' + u.n + ', <, R, Q go ' + seq.map((r) => r + 1).join(' ') + ' (wraps)', seq.join() === want.join(), 'want ' + want.map((r) => r + 1).join(' '));
      await drawnAfter(d);
      const p = await layerPx(d, [u.L, u.R], u.R.x + u.R.w);
      check('T1 roomStep drawn: chevron px in < ' + p.out[0].idle + ', > ' + p.out[1].idle + '; gold px ' + (p.out[0].gold + p.out[1].gold),
        p.out[0].idle >= 10 && p.out[1].idle >= 10 && p.out[0].gold === 0 && p.out[1].gold === 0, JSON.stringify(p.out));
      // (c) cycle 6: 6 rooms and the BRUTAL header
      await d.evaluate(() => { const c = window.__game.core; c.G.cycle = 6; c.startBuild(); });
      const u6 = await d.evaluate(() => { const c = window.__game.core; return { R: c.ui.stepR, n: c.G.nRooms, b: c.G.brutal, cat: c.ui.cats[0].x }; });
      await drawnAfter(d);
      const p6 = await layerPx(d, [u6.R], process.env.RS1_X0 ? +process.env.RS1_X0 : u6.R.x + u6.R.w);
      check('T1 roomStep cycle 6: ' + u6.n + ' rooms, brutal ' + u6.b + ', > ends at x ' + (u6.R.x + u6.R.w) + ', header text starts at x ' + p6.head + ', categories at ' + u6.cat,
        u6.n === 6 && u6.b && p6.head > u6.R.x + u6.R.w && u6.R.x + u6.R.w <= u6.cat && p6.out[0].idle >= 10, JSON.stringify(p6));
    }
    await D.ctx.close();
    // (d) phone
    const P = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), m = P.pg;
    const pu = await m.evaluate(() => { const c = window.__game.core; return { L: c.ui.stepL, R: c.ui.stepR, n: c.G.nRooms }; });
    if (!pu.L || !pu.R || !pu.L.w) check('T1 roomStep phone: buttons >= 44 CSS px, tap > moves on', false, 'no stepper on this build');
    else {
      const q = await toCss(m, pu.R.x + 12, pu.R.y + 12), cssW = pu.R.w * q.s, cssH = pu.R.h * q.s, cssWL = pu.L.w * q.s;
      const r0 = await room(m); await m.touchscreen.tap(q.x, q.y); const r1 = await waitRoom(m, (r0 + 1) % pu.n);
      check('T1 roomStep phone: buttons ' + cssWL.toFixed(0) + ' / ' + cssW.toFixed(0) + ' x ' + cssH.toFixed(0) + ' CSS px, tap > room ' + (r0 + 1) + ' -> ' + (r1 + 1),
        cssW >= 44 && cssWL >= 44 && cssH >= 44 && r1 === (r0 + 1) % pu.n, 'want >= 44 px and room ' + ((r0 + 1) % pu.n + 1));
    }
    await P.ctx.close();
    check('T1 roomStep: 0 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  } catch (e) { check('T1 roomStep browser checks ran', false, 'threw: ' + String(e.message).split('\n')[0]); }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  let pass = 0, n = 0;
  module.exports({ errors: [], GAME, check: (name, ok, detail) => { n++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok || !detail ? '' : '\n     ' + detail)); } })
    .then(() => { console.log(pass + ' of ' + n + ' pass'); process.exitCode = pass === n ? 0 : 1; });
}

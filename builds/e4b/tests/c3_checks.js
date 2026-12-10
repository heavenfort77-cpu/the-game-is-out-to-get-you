require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// c3 throne phase 3 "Throne crumbles" (owner 2026-12-05 22:0x), the drawing side. Desktop, art on, served over http (getImageData).
// Throne fight, switch on vs off, time frozen and stepped by hand: his HP to 0 (phase 2 -> 3), then steps until a tile has fallen:
//   the fallen tile is drawn as a hole (>= 60 % of its 16 x 16 game px in C.hole), and a cracked tile shows the dark frame on a blink
//   frame (>= 20 game px of C.hole in its border). Switch off: no phase 3, no hole pixels on the floor.
// Fails on game_before_c3.html. Called from tests/browser.js; standalone: node tests/c3_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const DESK = { viewport: { width: 1248, height: 624 } };
// C.hole (index.html COL)
const HOLE = [7, 5, 10];

module.exports = async function c3Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const one = async (on) => {
    const ctx = await browser.newContext(DESK);
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    // gfx1 (owner 2026-12-07 22:01, game changed on purpose): the light pool's darkness / warm tint and the foot shadows change the colours
    // this check reads; they are off here (the light pool is checked in tests/b2_checks.js)
    // b8 (owner 2026-12-08 10:08, game changed on purpose): the chamber grade tint, fire look, embers and wall faces change the colours this
    // check reads; they are off here too (the looks are checked in tests/b8_checks.js)
    await ctx.addInitScript({ content: '(function () { var t = setInterval(function () { if (window.__game && window.__game.core) { var f = window.__game.core.cfg.FEATURES; f.lightPool = false; f.footShadow = false; f.chamberGrade = false; f.fireLook = false; f.embers = false; f.wallFace = false; clearInterval(t); } }, 0); })();' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('c3: ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    const ph = await pg.evaluate((on) => {
      const c = window.__game.core, G = c.G, S = 1 / 60; window.__game.setTimeScale(0);
      c.cfg.FEATURES.phase3 = on; G.tutOn = false; G.tut = -1;
      c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      c.lockBuild(); while (G.state === 'card') { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(S); }
      let j = 0; while (c.chambers[j].kind !== 'boss2') j++; G.ci = j - 1; c.goNext('next');
      while (G.state === 'card') { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(S); }
      const h = c.hero, p = c.player;
      for (let n = 0; n < 300 && G.state === 'room' && h.phase === 2 && h.on; n++) { for (const e of c.enemies) e.on = false; h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; p.inv = 99; if (p.slashCd <= 0) c.input.slash = true; c.update(S); }
      return { phase: h.phase, on: h.on, state: G.state };
    }, on);
    // steps until a hole and a fresh crack exist (her parked, safe; his HP held)
    const st = await pg.evaluate(() => {
      const c = window.__game.core, G = c.G, h = c.hero, p = c.player, cr = c.crumble || [];
      for (let i = 0; i < 6 * 60 && G.state === 'room'; i++) {
        for (const e of c.enemies) e.on = false; h.hp = h.maxhp; h.gap = 99; h.st = 0; p.x = 3.5 * 16; p.y = 9.5 * 16; p.inv = 99; c.update(1 / 60);
        let hole = -1, crack = -1; for (let k = 0; k < cr.length; k++) { if (cr[k] === 2 && hole < 0) hole = k; if (cr[k] === 1 && crack < 0) crack = k; }
        if (hole >= 0 && crack >= 0 && i > 90) return { hole, crack };
      }
      return { hole: -1, crack: -1 };
    });
    // fp2 pits (owner 2026-12-10 10:28, game changed on purpose): the holes lie on the floor under the light (off above), drawn as
    // pits with a slab edge; the crack is amber (its two blink colours)
    // the pit's own colours (a trap that stands over the fallen tile hides some of them: 2026-12-10 suite, 101 px of the dark alone)
    const PIT = [HOLE, [0x4a, 0x38, 0x48], [0x2a, 0x1e, 0x2c], [0x24, 0x19, 0x26], [0x7a, 0x2a, 0x1c]];
    const AMBER = [[0xff, 0xc0, 0x40], [0xb8, 0x54, 0x1c]];
    const read = (k, border) => pg.evaluate(([k, hole, border, amber]) => {
      const c = window.__game.core, cv = document.querySelector('canvas'), sc = cv.width / 416, x = (k % 26) * 16, y = c.cfg.HUD + ((k / 26) | 0) * 16;
      const d = cv.getContext('2d').getImageData(Math.round(x * sc), Math.round(y * sc), Math.round(16 * sc), Math.round(16 * sc)).data, w = Math.round(16 * sc); let n = 0;
      for (let j = 0; j < d.length; j += 4) { const q = j / 4, px = q % w, py = (q / w) | 0, edge = px < 2 * sc || py < 2 * sc || px >= w - 2 * sc || py >= w - 2 * sc;
        if (border ? amber.some((q) => d[j] === q[0] && d[j + 1] === q[1] && d[j + 2] === q[2]) : (hole.some((q) => d[j] === q[0] && d[j + 1] === q[1] && d[j + 2] === q[2]))) n++; }
      return n / (sc * sc);
    }, [k, PIT, border, AMBER]);
    let holePx = 0, crackPx = 0;
    if (st.hole >= 0) {
      for (let i = 0; i < 6; i++) {
        const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 });
        holePx = Math.max(holePx, await read(st.hole, false)); crackPx = Math.max(crackPx, await read(st.crack, true));
        await pg.evaluate(() => { const c = window.__game.core; c.hero.hp = c.hero.maxhp; c.player.inv = 99; c.update(1 / 60); });
      }
    }
    // switch off: any hole pixels on the whole floor
    let floorHole = 0;
    if (!on) floorHole = await pg.evaluate((hole) => { const c = window.__game.core, cv = document.querySelector('canvas'), sc = cv.width / 416, y0 = Math.round(c.cfg.HUD * sc);
      const d = cv.getContext('2d').getImageData(0, y0, cv.width, cv.height - y0).data; let n = 0; for (let j = 0; j < d.length; j += 4) if (d[j] === hole[0] && d[j + 1] === hole[1] && d[j + 2] === hole[2]) n++; return n; }, HOLE);
    await ctx.close();
    return { ph, st, holePx, crackPx, floorHole };
  };
  const res = {};
  try {
    const on = await one(true), off = await one(false);
    res.d = 'switch on: phase ' + on.ph.phase + ', hole tile ' + on.st.hole + ' px ' + on.holePx.toFixed(0) + ' of 256, crack tile ' + on.st.crack + ' frame px ' + on.crackPx.toFixed(0) + '; switch off: phase ' + off.ph.phase + ' (' + off.ph.state + '), hole px ' + off.floorHole;
    res.ok = on.ph.phase === 3 && on.st.hole >= 0 && on.holePx >= 154 && on.crackPx >= 20 && off.ph.phase !== 3 && off.floorHole === 0;
  } catch (e) { res.d = 'error ' + String(e && e.message || e).slice(0, 200); }
  await browser.close(); srv.close();
  check('c3 desktop: phase 3 draws fallen tiles as pits and cracks in amber; none with the switch off (' + res.d + ')', !!res.ok, res.d);
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

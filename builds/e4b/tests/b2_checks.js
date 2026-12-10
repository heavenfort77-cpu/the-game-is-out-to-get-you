require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// b2 (owner 2026-12-07 22:01 "do point 5": gfx1 light pool + foot shadow in the game). Through the real page (three.js path), a chamber
// with two lanterns, game time frozen and stepped by hand, canvas pixels on desktop:
//   1 light pool on: the room away from every light is darker than with the switch off (mean luminance of a far floor block lower by
//     >= 15%), the floor at a lit lantern keeps >= 85% of its switch-off brightness; switch off draws the room as before (both blocks
//     the same as with the light pool never drawn, < 2 levels mean difference).
//   2 foot shadow: under the Hero's feet (Test on Hero) the floor is darker with the switch on than off (>= 10%); off: no change.
//   3 repaint only on change: with nothing moving (her parked, lights still, flicker step fixed) the darkness canvas is not repainted
//     between frames (its GLX version stays put).
// 1 and 2 FAIL on c7431ee0 / b7d9ebe9 (no light pool, no foot shadow). Called from tests/browser.js; standalone: node tests/b2_checks.js
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');

module.exports = async function b2Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  try {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('b2: ' + String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    const setup = await pg.evaluate(() => {
      const c = window.__game.core, G = c.G; window.__game.setTimeScale(0);
      G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      const L = c.layouts[0];
      const near = (t, c0, r0) => { const cand = []; for (let r = 1; r < 11; r++) for (let x = 3; x < 23; x++) cand.push([Math.abs(x - c0) + Math.abs(r - r0), x, r]);
        cand.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
        for (const [, x, r] of cand) { if (!c.fits(L, t, x, r) || c.placeAt(0, t, x, r) !== '') continue; if (L.pieces[L.np - 1].ok) return true; c.placeAt(0, 'erase', x, r); }
        return false; };
      near('lantern', 8, 5); near('lantern', 16, 7);
      c.lockBuild(); while (G.state === 'card' || G.scene >= 0) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      G.tut = -1;
      // before the fire (its light moves), enemies off, her parked on open floor away from the lanterns
      for (const e of c.enemies) e.on = false;
      const lan = c.lanterns.filter((l) => l.on).map((l) => [l.x, l.y]);
      // the floor tile farthest from every light: lanterns, the bonfire (column 0, its light R_FIRE), her parking spot (22.5, 2.5 tiles)
      const lights = lan.concat([[22.5 * 16, 2.5 * 16]]); let far = null, best = -1;
      for (let r = 1; r < c.cfg.ROWS - 1; r++) for (let x = 2; x < c.cfg.COLS - 1; x++) {
        if (c.map[r * c.cfg.COLS + x] & (c.F.WALL | c.F.EXIT)) continue;
        const cx = x * 16 + 8, cy = r * 16 + 8; let d = cx - 16 - (c.cfg.ART.LIGHT ? c.cfg.ART.LIGHT.R_FIRE : 48);
        for (const [lx, ly] of lights) d = Math.min(d, Math.hypot(cx - lx, cy - ly));
        if (d > best) { best = d; far = [x * 16 + 2, r * 16 + 2, 12, 12]; }
      }
      return { st: G.state, art: window.__game.art().state, lan, gl: !!(window.__game.glx && window.__game.glx.isGL), fireAt: c.cfg.FIRE_DELAY, fire: c.room.fire + ' t ' + c.room.t.toFixed(2) + ' ci ' + G.ci + ' ' + c.room.kind, far, farD: Math.round(best) };
    });
    const frame = async () => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 }); };
    // mean luminance of a block (game px, room coords: y without the HUD) on the canvas
    const lum = (bx, by, bw, bh) => pg.evaluate(([x, y, w, h]) => {
      const c = window.__game.core, cv = document.querySelector('canvas'), k = cv.width / 416, g = cv.getContext('2d');
      const d = g.getImageData(Math.round(x * k), Math.round((c.cfg.HUD + y) * k), Math.round(w * k), Math.round(h * k)).data; let s = 0;
      for (let j = 0; j < d.length; j += 4) s += 0.299 * d[j] + 0.587 * d[j + 1] + 0.114 * d[j + 2];
      return s / (d.length / 4);
    }, [bx, by, bw, bh]);
    const park = (px, py) => pg.evaluate(([x, y]) => { const c = window.__game.core; for (const e of c.enemies) e.on = false; c.player.x = x; c.player.y = y; c.player.px = x; c.player.py = y; c.player.inv = 99; c.update(1 / 60); }, [px, py]);
    const sw = (k, on) => pg.evaluate(([k2, o]) => { window.__game.core.cfg.FEATURES[k2] = o; }, [k, on]);
    const L0 = setup.lan[0] || [0, 0];
    // her away from lights: a far floor block (room corner opposite the lanterns) and the lit floor 6 px beside lantern 0
    await park(22.5 * 16, 2.5 * 16);
    // far: the floor tile farthest from every light (picked in setup)
    const far = setup.far, lit = [L0[0] + 6, L0[1] - 6, 6, 6];
    // a few drawn frames to settle first (in the full suite the first reading after the room setup came early: 10.4, then 25.4 on the
    // same switch state)
    await sw('lightPool', false); await sw('footShadow', false); for (let i = 0; i < 5; i++) await frame();
    const farOff = await lum(...far), litOff = await lum(...lit);
    await sw('lightPool', true); await frame();
    const farOn = await lum(...far), litOn = await lum(...lit);
    await sw('lightPool', false); await frame();
    const farOff2 = await lum(...far);
    // fp2 (owner 2026-12-10, game changed on purpose: DARK_A 0.38 -> 0.2): at least half the configured darkness shows (0.38 wanted 0.85, now 0.81)
    const darkA = await pg.evaluate(() => window.__game.core.cfg.ART.LIGHT.DARK_A);
    check('b2 light pool: far floor darker with it on (' + farOff.toFixed(1) + ' -> ' + farOn.toFixed(1) + '), lit floor at a lantern kept (' + litOff.toFixed(1) + ' -> ' + litOn.toFixed(1) + '), off again as before (' + farOff2.toFixed(1) + '); GL ' + setup.gl + ', lanterns ' + JSON.stringify(setup.lan) + ', far tile ' + JSON.stringify(setup.far) + ' ' + setup.farD + ' px from the nearest light',
      setup.st === 'room' && setup.lan.length >= 1 && farOn <= farOff * (1 - darkA / 2) && litOn >= litOff * 0.85 && Math.abs(farOff2 - farOff) < 2);
    // repaint only on change: nothing moves, the flicker step held (time frozen): the darkness canvas version stays the same over 10 frames
    await sw('lightPool', true); await frame();
    const v0 = await pg.evaluate(() => { const cs = [...document.querySelectorAll('canvas')]; return window.__litV = (window.__game.litVersion ? window.__game.litVersion() : -1); });
    for (let i = 0; i < 10; i++) await frame();
    const v1 = await pg.evaluate(() => (window.__game.litVersion ? window.__game.litVersion() : -1));
    check('b2 light pool repaints only on change: version ' + v0 + ' -> ' + v1 + ' over 10 still frames', v0 >= 0 && v1 === v0);
    // foot shadow under the Hero (Test on Hero dummy; Kaymuse's robe is wider than the 16 px shadow, as in the approved sample sheet
    // docs/gfx1/gfx1_foot_shadow_zoom.png): the floor at the shadow's left end, light pool off so only the shadow differs
    const me = await pg.evaluate(() => { const c = window.__game.core, G = c.G; c.startBuild(); G.tut = -1; G.buildRoom = 0; c.startTest();
      const p = c.player; p.x = p.px = 12.5 * 16; p.y = p.py = 2.5 * 16; c.update(1 / 60); return [p.x, p.y, G.state]; });
    // the 16 x 5 ellipse sits around y + FEET_YOU (5) - 1; its left end x - 8 .. x - 6
    const feet = [me[0] - 8, me[1] + 3, 2, 2];
    // a few drawn frames for the test screen to settle (the first one after startTest still differs on the old build too)
    await sw('footShadow', false); for (let i = 0; i < 5; i++) await frame();
    const fOff = await lum(...feet); await sw('footShadow', true); await frame(); const fOn = await lum(...feet); await sw('footShadow', false); await frame(); const fOff2 = await lum(...feet);
    check('b2 foot shadow: the floor under the Hero\'s feet darker with it on (' + fOff.toFixed(1) + ' -> ' + fOn.toFixed(1) + '), off again as before (' + fOff2.toFixed(1) + '; ' + me[2] + ')', me[2] === 'test' && fOn <= fOff * 0.9 && Math.abs(fOff2 - fOff) < 2);
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = []; let pass = 0, fail = 0;
  const check = (n, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (ok) pass++; else fail++; };
  module.exports({ errors, check, GAME }).then(() => { errors.forEach((e) => console.log('PAGE ERROR ' + e)); console.log('b2: ' + pass + '/' + (pass + fail) + (errors.length ? ', ' + errors.length + ' page errors' : '')); process.exit(fail || errors.length ? 1 : 0); });
}

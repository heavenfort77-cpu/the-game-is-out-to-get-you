require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// fx1 (owner 2026-12-05 20:5x "trap fire flash"): the drawing side. Desktop, art on, shipped build served over http (getImageData).
// A room with your spikes and a laser, time frozen and stepped by hand (1/60 s). At the step where your spikes strike (beat edge to up),
// then 6 steps later (spikes still up, outside TRAP_FLASH):
//   spike tiles: mean brightness in the strike frame >= 1.15 x the later frame; laser beam: C.laserFlash pixels in the strike frame, none later.
//   FEATURES.trapFlash off: no brighter frame, no flash pixels. Fails on game_before_fx1.html (no flash).
// Called from tests/browser.js; standalone: node tests/fx1_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const DESK = { viewport: { width: 1248, height: 624 } };
const FLASH = [255, 214, 226];

module.exports = async function fx1Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const one = async (flashOn) => {
    const ctx = await browser.newContext(DESK);
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    // gfx1 (owner 2026-12-07 22:01, game changed on purpose): the light pool's darkness / warm tint and the foot shadows change the colours
    // this check reads; they are off here (the light pool is checked in tests/b2_checks.js)
    // b8 (owner 2026-12-08 10:08, game changed on purpose): the chamber grade tint, fire look, embers and wall faces change the colours this
    // check reads; they are off here too (the looks are checked in tests/b8_checks.js)
    await ctx.addInitScript({ content: '(function () { var t = setInterval(function () { if (window.__game && window.__game.core) { var f = window.__game.core.cfg.FEATURES; f.lightPool = false; f.footShadow = false; f.chamberGrade = false; f.fireLook = false; f.embers = false; f.wallFace = false; clearInterval(t); } }, 0); })();' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('fx1: ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    const ok = await pg.evaluate((on) => {
      const c = window.__game.core, G = c.G; window.__game.setTimeScale(0);
      c.cfg.FEATURES.trapFlash = on;
      G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      const L = c.layouts[0];
      // run.js near(): the closest tile to (c0, r0) where the piece fits and stays valid (not red)
      const near = (t, c0, r0) => { const cand = []; for (let r = 1; r < 11; r++) for (let x = 3; x < 23; x++) cand.push([Math.abs(x - c0) + Math.abs(r - r0), x, r]);
        cand.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
        for (const [, x, r] of cand) { if (!c.fits(L, t, x, r) || c.placeAt(0, t, x, r) !== '') continue; if (L.pieces[L.np - 1].ok) return true; c.placeAt(0, 'erase', x, r); }
        return false; };
      near('spike', 7, 5); near('spike', 16, 6); near('laser', 5, 8);
      c.lockBuild(); while (G.state === 'card') { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(1 / 60); }
      return G.state === 'room' && window.__game.art().state;
    }, flashOn);
    // step to the strike of your spikes (enemies off, her parked and safe)
    const draws = () => pg.evaluate(() => window.__game.stats.draws);
    const dS = await draws();
    const strike = await pg.evaluate(() => {
      const c = window.__game.core, G = c.G, p = c.player;
      let prev = c.spikeState(c.room.t, 0);
      for (let i = 0; i < 600; i++) { for (const e of c.enemies) e.on = false; p.x = 23.5 * 16; p.y = 10.5 * 16; p.inv = 99; c.update(1 / 60); const a = c.spikeState(c.room.t, 0); if (a === 2 && prev !== 2) return { t: c.room.t, ok: G.state === 'room' }; prev = a; }
      return { t: -1, ok: false };
    });
    // J3 (2026-12-09, game changed on purpose: the room entry holds the screen while its layer slices run, up to UI.HOLD_MAX frames,
    // 8 since the owner's option B): a fixed 3 frames could read the held picture (strike frame lum 52-79 = the card before the room,
    // 4 of 12 on 1a3d52cc, 2 of 12 on 08645499). Wait for a drawn frame after the steps (game condition), then 2 more frames
    const frame = async (d0) => { await pg.waitForFunction((d) => window.__game.stats.draws > d, d0, { timeout: 10000 }); const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 1, f0, { timeout: 10000 }); };
    const read = () => pg.evaluate((fl) => {
      const c = window.__game.core, cv = document.querySelector('canvas'), k = cv.width / 416, g = cv.getContext('2d'), HUD = c.cfg.HUD;
      let sum = 0, n = 0;
      for (let i = 0; i < c.map.length; i++) if (c.map[i] & c.F.SPA) {
        const d = g.getImageData(Math.round((i % 26) * 16 * k), Math.round((HUD + ((i / 26) | 0) * 16) * k), Math.round(16 * k), Math.round(16 * k)).data;
        for (let j = 0; j < d.length; j += 4) { sum += d[j] + d[j + 1] + d[j + 2]; n++; }
      }
      const all = g.getImageData(0, 0, cv.width, cv.height).data; let fp = 0;
      for (let j = 0; j < all.length; j += 4) if (all[j] === fl[0] && all[j + 1] === fl[1] && all[j + 2] === fl[2]) fp++;
      return { lum: n ? sum / n : 0, tiles: n / (256 * k * k), flashPx: fp, up: c.spikeState(c.room.t, 0) };
    }, FLASH);
    await frame(dS); const a = await read();
    const d1 = await draws();
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) { c.player.inv = 99; c.update(1 / 60); } });
    await frame(d1); const b = await read();
    await ctx.close();
    return { ok, strike, a, b };
  };
  const res = {};
  try {
    const on = await one(true), off = await one(false);
    const f = (r) => 'strike ' + (r.strike.t >= 0 ? r.strike.t.toFixed(2) : 'none') + ' s, ' + r.a.tiles.toFixed(0) + ' spike tiles, lum ' + r.a.lum.toFixed(0) + ' -> ' + r.b.lum.toFixed(0) + ', laser flash px ' + r.a.flashPx + ' -> ' + r.b.flashPx + ', up ' + r.a.up + '/' + r.b.up + ', art ' + r.ok;
    res.d = 'switch on: ' + f(on) + '; switch off: ' + f(off);
    const valid = (r) => r.strike.ok && r.a.tiles > 0 && r.a.up === 2 && r.b.up === 2 && r.ok === 'loaded';
    res.ok = valid(on) && valid(off) && on.a.lum >= on.b.lum * 1.15 && on.a.flashPx > 0 && on.b.flashPx === 0 && off.a.lum < off.b.lum * 1.05 && off.a.flashPx === 0;
  } catch (e) { res.d = 'error ' + String(e && e.message || e).slice(0, 200); }
  await browser.close(); srv.close();
  check('fx1 desktop: your spikes and laser beam draw bright in the strike frame and normal 0.1 s later; not with the switch off (' + res.d + ')', !!res.ok, res.d);
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

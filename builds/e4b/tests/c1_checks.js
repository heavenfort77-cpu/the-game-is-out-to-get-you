require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// c1 Mana Corruption (owner 2026-12-05 22:0x), the drawing side. Desktop, art on, served over http (getImageData).
// Cycle 3, a dungeon of lasers only (most-spent: laser, kind 'beat'), switch on vs off, time frozen and stepped by hand:
//   at a step where HIS beat is up and yours is down, the corrupted laser's beam is drawn (beam pixels >= 100 more than switch off,
//   where only the emitter sprites show laser red).
// The tell: his beat's warn step before it shows the thin warn beam (C.laserWarn pixels > 0) with the switch on.
// Fails on game_before_c1.html (no corruption). Called from tests/browser.js; standalone: node tests/c1_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const DESK = { viewport: { width: 1248, height: 624 } };
// C.laser and C.laserWarn (index.html COL)
const LASER = [255, 46, 107], WARN = [255, 154, 182], FLASH = [255, 214, 226];

module.exports = async function c1Checks({ errors, check, GAME }) {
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
    pg.on('pageerror', (e) => errors.push('c1: ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    const st = await pg.evaluate((on) => {
      const c = window.__game.core, G = c.G; window.__game.setTimeScale(0);
      c.cfg.FEATURES.manaCorruption = on; G.tutOn = false; G.tut = -1; G.cycle = 3;
      c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      const L = c.layouts[0];
      const near = (t, c0, r0) => { const cand = []; for (let r = 1; r < 11; r++) for (let x = 3; x < 23; x++) cand.push([Math.abs(x - c0) + Math.abs(r - r0), x, r]);
        cand.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
        for (const [, x, r] of cand) { if (!c.fits(L, t, x, r) || c.placeAt(0, t, x, r) !== '') continue; if (L.pieces[L.np - 1].ok) return true; c.placeAt(0, 'erase', x, r); }
        return false; };
      near('laser', 5, 8); near('laser', 16, 4);
      c.lockBuild(); while (G.state === 'card') { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(1 / 60); }
      // T1 batch 4 (game changed on purpose): the Hero's taunt box would cover the room top as her lines did (tutOn off above); none here
      G.tut = -1; G.barkPend = 0; G.barkSeen |= 0x3ffc000;
      return { room: G.state === 'room', corrupt: G.corrupt, both: c.lasers.filter((o) => o.on && o.both).length, on: c.lasers.filter((o) => o.on).length };
    }, on);
    // step to his beat's warn (yours down), read; then to his beat's strike (yours down), read
    const stepTo = (want) => pg.evaluate((want) => {
      const c = window.__game.core, p = c.player, OFF = c.cfg.COUNTER_OFFSET;
      for (let i = 0; i < 900; i++) { for (const e of c.enemies) e.on = false; p.x = 23.5 * 16; p.y = 10.5 * 16; p.inv = 99; c.update(1 / 60);
        if (c.spikeState(c.room.t, OFF) === want && c.spikeState(c.room.t, 0) === 0) return c.room.t; }
      return -1;
    }, want);
    // counts DRAWN frames (cause of this check's 2-in-4 failures: loop frames pass while the shell holds a draw, so the old picture was read; as tune2)
    const frame = async () => { const d0 = await pg.evaluate(() => window.__game.stats.draws); await pg.waitForFunction((d) => window.__game.stats.draws - d > 2, d0, { timeout: 10000 }); };
    const count = () => pg.evaluate(([l, w, f]) => {
      const cv = document.querySelector('canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let a = 0, b = 0;
      // beam px: C.laser or, on the strike's first 0.05 s (fx1 trap flash), C.laserFlash; the emitter sprite's own laser-red pixels are in both runs
      for (let j = 0; j < d.length; j += 4) { if ((d[j] === l[0] && d[j + 1] === l[1] && d[j + 2] === l[2]) || (d[j] === f[0] && d[j + 1] === f[1] && d[j + 2] === f[2])) a++; else if (d[j] === w[0] && d[j + 1] === w[1] && d[j + 2] === w[2]) b++; }
      return [a, b];
    }, [LASER, WARN, FLASH]);
    const tw = await stepTo(1); await frame(); const warn = await count();
    const ts = await stepTo(2); await frame(); const up = await count();
    await ctx.close();
    return { st, tw, ts, warn, up };
  };
  const res = {};
  try {
    const on = await one(true), off = await one(false);
    const f = (r) => 'corrupt ' + (r.st.corrupt || '-') + ', lasers ' + r.st.both + '/' + r.st.on + ' both; his warn ' + (r.tw >= 0 ? r.tw.toFixed(2) : 'none') + ' s: warn px ' + r.warn[1] + '; his strike ' + (r.ts >= 0 ? r.ts.toFixed(2) : 'none') + ' s: beam px ' + r.up[0];
    res.d = 'switch on: ' + f(on) + '; switch off: ' + f(off);
    res.ok = on.st.room && off.st.room && on.st.corrupt === 'laser' && on.st.both > 0 && on.tw >= 0 && on.ts >= 0 && on.warn[1] > 0 && on.up[0] >= off.up[0] + 100 && off.st.both === 0 && off.ts >= 0 && off.warn[1] === 0;
  } catch (e) { res.d = 'error ' + String(e && e.message || e).slice(0, 200); }
  await browser.close(); srv.close();
  check('c1 desktop: a corrupted laser warns and burns on his beat (drawn), not with the switch off (' + res.d + ')', !!res.ok, res.d);
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

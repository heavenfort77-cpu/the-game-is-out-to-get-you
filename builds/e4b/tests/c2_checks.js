require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// c2 Hero new moves (owner 2026-12-05 22:0x "Smite + Fan throw"), the drawing side. Desktop, art on, served over http (getImageData).
// Throne fight, cycle SMITE_FROM, switch on vs off, time frozen and stepped by hand, her parked away from the square:
//   while the Smite warns, its 3x3 frame blinks in C.hero (some frame of the warning has >= 60 game px of it in the square's border);
//   while it burns, the square is filled C.heroWarn (>= 50 % of its 48 x 48 game px). Switch off: no Smite, none of those pixels.
// Fails on game_before_c2.html. Called from tests/browser.js; standalone: node tests/c2_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const DESK = { viewport: { width: 1248, height: 624 } };
// C.hero and C.heroWarn (index.html COL)
const GOLD = [232, 194, 74], WARN = [255, 242, 168];

module.exports = async function c2Checks({ errors, check, GAME }) {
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
    pg.on('pageerror', (e) => errors.push('c2: ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    await pg.evaluate((on) => {
      const c = window.__game.core, G = c.G; window.__game.setTimeScale(0);
      // rg (the game changed on purpose): the Smite is Red's and Pink's now; this one is checked in the fight every ranger had before
      c.cfg.FEATURES.rangerFights = false;
      c.cfg.FEATURES.heroNewMoves = on; G.tutOn = false; G.tut = -1; G.cycle = c.cfg.SMITE_FROM;
      c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      c.lockBuild(); while (G.state === 'card') { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(1 / 60); }
      let j = 0; while (c.chambers[j].kind !== 'boss2') j++; G.ci = j - 1; c.goNext('next');
      while (G.state === 'card') { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(1 / 60); }
    }, on);
    const frame = async () => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 }); };
    // one logic step (her parked at the left, safe; his HP held), then the state of the Smite
    const step = () => pg.evaluate(() => { const c = window.__game.core, h = c.hero, p = c.player; for (const e of c.enemies) e.on = false; p.x = 3.5 * 16; p.y = 9.5 * 16; p.inv = 99; h.hp = h.maxhp; c.update(1 / 60); return [h.smOn, h.smC, h.smR, c.G.state]; });
    const px = (q) => pg.evaluate(([q, g, w]) => {
      const c = window.__game.core, cv = document.querySelector('canvas'), k = cv.width / 416, HUD = c.cfg.HUD, x = (q[1] - 1) * 16, y = HUD + (q[2] - 1) * 16;
      const d = cv.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), Math.round(48 * k), Math.round(48 * k)).data; let a = 0, b = 0;
      for (let j = 0; j < d.length; j += 4) { if (d[j] === g[0] && d[j + 1] === g[1] && d[j + 2] === g[2]) a++; else if (d[j] === w[0] && d[j + 1] === w[1] && d[j + 2] === w[2]) b++; }
      return [a / (k * k), b / (k * k)];
    }, [q, GOLD, WARN]);
    let warnMax = 0, burnMax = 0, seen = 0, q = null;
    for (let i = 0; i < 12 * 60; i++) {
      q = await step();
      if (q[3] !== 'room') break;
      if (q[0] === 1) { seen |= 1; if (i % 3 === 0) { await frame(); warnMax = Math.max(warnMax, (await px(q))[0]); } }
      else if (q[0] === 2) { seen |= 2; await frame(); burnMax = Math.max(burnMax, (await px(q))[1]); }
      else if (seen === 3) break;
    }
    await ctx.close();
    return { seen, warnMax, burnMax };
  };
  const res = {};
  try {
    const on = await one(true), off = await one(false);
    res.d = 'switch on: smite seen ' + on.seen + ', warn frame px ' + on.warnMax.toFixed(0) + ', burn px ' + on.burnMax.toFixed(0) + ' of 2304; switch off: seen ' + off.seen;
    res.ok = on.seen === 3 && on.warnMax >= 60 && on.burnMax >= 1152 && off.seen === 0;
  } catch (e) { res.d = 'error ' + String(e && e.message || e).slice(0, 200); }
  await browser.close(); srv.close();
  check('c2 desktop: the Smite square blinks gold while it warns and burns filled; none with the switch off (' + res.d + ')', !!res.ok, res.d);
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

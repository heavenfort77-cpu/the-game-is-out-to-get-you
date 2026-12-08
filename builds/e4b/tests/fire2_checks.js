require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// fire2 (owner 2026-12-06 21:5x "use particles or shader for fire, without affecting frame rate"): on three.js the room fire is a
// shader. First chamber, room clock frozen: at 24.8 s (10 s delay, 5 s per column: 2 columns burnt, the leading edge, the next column
// warning) the burnt columns are mostly the fire sprites' 4 colours, a column far from the fire has none; at 2 s the bonfire smoulders
// in the bottom of column 0 only. Draw calls at most the sprite fire's + 1. FAILs on 23360094 / 03cba0b2 (no fire at 24.8 s: 30 s delay).
// Called from tests/browser.js; standalone: node tests/fire2_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const PAL = [[168, 40, 26], [226, 83, 42], [255, 154, 60], [255, 213, 106]];

module.exports = async function fire2Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  // gfx1 (owner 2026-12-07 22:01, game changed on purpose): the light pool's darkness / warm tint and the foot shadows change the colours
  // this check reads; they are off here (the light pool is checked in tests/b2_checks.js)
  // b8 (owner 2026-12-08 10:08, game changed on purpose): the chamber grade tint, fire look, embers and wall faces change the colours this
  // check reads; they are off here too (the looks are checked in tests/b8_checks.js)
  await ctx.addInitScript({ content: '(function () { var t = setInterval(function () { if (window.__game && window.__game.core) { var f = window.__game.core.cfg.FEATURES; f.lightPool = false; f.footShadow = false; f.chamberGrade = false; f.fireLook = false; f.embers = false; f.wallFace = false; clearInterval(t); } }, 0); })();' });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  let detail = '';
  const res = { gl: false, burnt: 0, far: -1, smoulderLow: 0, smoulderHigh: -1, col2: -1, calls: [0, 0] };
  try {
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.coreWarm() < 0, null, { timeout: 20000 });
    await pg.evaluate(() => { const c = window.__game.core; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb');
      for (let i = 0; i < 40 && c.G.state !== 'room'; i++) { c.G.cardT = 9; c.input.confirm = true; c.update(1 / 60); } });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 });
    res.gl = await pg.evaluate(() => { window.__game.setTimeScale(0); return !!(window.__game.glx && window.__game.glx.isGL); });
    // share of fire-palette pixels in a game-px rect of the drawn frame (device px read back)
    const share = (x, y, w, h) => pg.evaluate(([x, y, w, h, PAL]) => {
      const cv = document.querySelector('canvas'), k = cv.width / 416, im = cv.getContext('2d').getImageData(Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k)).data;
      let n = 0; for (let i = 0; i < im.length; i += 4) if (PAL.some((p) => p[0] === im[i] && p[1] === im[i + 1] && p[2] === im[i + 2])) n++;
      return n / (im.length / 4);
    }, [x, y, w, h, PAL]);
    const at = async (t) => { await pg.evaluate((tt) => { const c = window.__game.core; c.room.t = tt; c.player.inv = 99; c.player.x = 20 * 16; }, t); await pg.waitForTimeout(250); };
    await at(24.8);
    res.burnt = await share(0, 16, 32, 192); res.far = await share(160, 16, 32, 192);
    res.calls[0] = await pg.evaluate(() => window.__game.glx.stats.calls);
    await at(2);
    res.smoulderLow = await share(0, 160, 16, 48); res.smoulderHigh = await share(0, 16, 16, 96); res.col2 = await share(32, 16, 16, 192);
    // the same frame with the sprite fire (switch off): draw calls of the shader fire at most + 1
    await pg.evaluate(() => { window.__game.core.cfg.FEATURES.fireShader = false; }); await at(24.8);
    res.calls[1] = await pg.evaluate(() => window.__game.glx.stats.calls);
  } catch (e) { detail = 'threw: ' + e.message; }
  const ok = !detail && res.gl && res.burnt > 0.3 && res.far === 0 && res.smoulderLow > 0.05 && res.smoulderHigh === 0 && res.col2 === 0 && res.calls[0] <= res.calls[1] + 1 && errs.length === 0;
  check('fire2: on three.js the fire is the shader: burnt columns ' + (res.burnt * 100).toFixed(0) + '% fire colours (> 30), far column ' + (res.far * 100).toFixed(1) + '%, smoulder bottom of column 0 ' + (res.smoulderLow * 100).toFixed(0) + '% / its upper half ' + (res.smoulderHigh * 100).toFixed(1) + '% / column 2 ' + (res.col2 * 100).toFixed(1) + '%; draw calls ' + res.calls[0] + ' (sprite fire ' + res.calls[1] + ')',
    ok, detail || JSON.stringify(res) + ' ' + errs.slice(0, 2).join(' | '));
  errors.push(...errs);
  await browser.close(); srv.close();
};
if (require.main === module) {
  const results = [];
  module.exports({ errors: [], check: (n, ok, d) => results.push({ n, ok, d }), GAME: path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')) })
    .then(() => { for (const r of results) { console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok && r.d) console.log('     ' + r.d); } });
}

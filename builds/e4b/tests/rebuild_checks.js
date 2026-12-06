require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// Lead 2026-12-02 22:40 (owner: "is anything constantly rebuilt?"): pixel rebuild / upload rate per moving window.
// Counts putImageData and getImageData calls per second (the whole-picture rebuild path) in the menu, intro, build screen, an ambush
// scene, a plain chamber and the throne fight. Each must be at or under the rate its content changes: 0 outside scenes, 14/s in a scene
// (the approved scenes animate at 12 fps). Http-served page with the front end on. Called from tests/browser.js; standalone:
// node tests/rebuild_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const PW = '/opt/npm-tools/node_modules/playwright';
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const COUNT = '(function () { var P = CanvasRenderingContext2D.prototype, C = window.__pix = { put: 0, get: 0 }, op = P.putImageData, og = P.getImageData;' +
  ' P.putImageData = function () { C.put++; return op.apply(this, arguments); }; P.getImageData = function () { C.get++; return og.apply(this, arguments); }; })();';
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
// window length, ms; allowed uploads per second in a scene (12 fps content, 2 spare)
const WIN = 3000, SCENE_MAX = 14;

module.exports = async function rebuildChecks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: COUNT });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  const rates = {};
  async function win(label) { const a = await pg.evaluate(() => window.__pix.put + window.__pix.get); await pg.waitForTimeout(WIN); const b = await pg.evaluate(() => window.__pix.put + window.__pix.get); rates[label] = +((b - a) * 1000 / WIN).toFixed(1); }
  try {
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode >= 2, null, { timeout: 20000 });
    await pg.waitForTimeout(500); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 5000 });
    await pg.waitForTimeout(500); await win('menu');
    await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); await win('intro');
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {});
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 5000 });
    await pg.waitForTimeout(500); await win('build');
    // the ambush after Lock & Arm (cycle 1 = Blue); scenes need their pixels loaded
    await pg.waitForFunction(() => !window.__game.scene || window.__game.scene().state !== 'loading', null, { timeout: 15000 }).catch(() => {});
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); });
    await pg.waitForTimeout(1500); await win('ambush scene');
    await pg.evaluate(() => { window.__game.core.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 10000 }).catch(() => {});
    await pg.evaluate(() => { window.__game.core.player.hp = 99; });
    await pg.waitForTimeout(500); await win('plain chamber');
    await pg.evaluate(() => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss2') i++; c.G.ci = i - 1; c.goNext('next'); });
    await pg.waitForFunction(() => window.__game.core.room.kind === 'boss2', null, { timeout: 10000 }).catch(() => {});
    await pg.evaluate(() => { window.__game.core.player.hp = 99; window.__game.core.hero.hp = 1e9; });
    await pg.waitForTimeout(500); await win('throne fight');
  } catch (e) { errs.push('driver: ' + (e && e.message || e)); }
  const lim = (k) => (k === 'ambush scene' ? SCENE_MAX : 0);
  const over = Object.keys(rates).filter((k) => rates[k] > lim(k));
  const want = ['menu', 'intro', 'build', 'ambush scene', 'plain chamber', 'throne fight'];
  check('rebuild rate: pixel rebuilds / uploads per second at or under the content rate (' + want.map((k) => k + ' ' + (k in rates ? rates[k] : '?')).join(', ') + '; scene limit ' + SCENE_MAX + ', others 0)',
    want.every((k) => k in rates) && over.length === 0 && errs.length === 0, 'over: ' + over.join(', ') + ' | ' + errs.slice(0, 3).join(' | '));
  errors.push(...errs);
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const res = [];
  module.exports({ errors: [], GAME, check: (n, ok, d) => res.push({ n, ok, d }) }).then(() => {
    for (const r of res) { console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok) console.log('     ' + r.d); }
    process.exit(res.every((r) => r.ok) ? 0 : 1);
  }, (e) => { console.log('RUNNER ERROR ' + (e && e.stack || e)); process.exit(2); });
}

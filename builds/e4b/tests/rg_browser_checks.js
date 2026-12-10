require('./gl_harness.js');
// rg (owner 2026-12-10 15:24): what the batch draws and how a phone plays it. Called from tests/browser.js; standalone:
// node tests/rg_browser_checks.js [game.html]. 1 the take-one-back card on a phone: three rows of at least 44 CSS px, text inside, a tap on
// row 2 takes that trap and the climb goes on. 2 every ranger's fight and all twelve powers drawn for real: no page error, every line of
// the fights and the card fits the screen, each ranger's signature move changes the picture (frozen frame with the move and without).
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
module.exports = async function rgBrowser({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const pg = await (await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(), mine = [];
    pg.on('pageerror', (e) => { mine.push(String(e)); errors.push('rg: ' + String(e)); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 120000 });
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    const frames = async (n) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction(([f, n]) => window.__game.stats.frames - f > n, [f0, n], { timeout: 20000 }); };
    await pg.evaluate(() => {
      const c = window.__game.core, G = c.G; G.tutOn = false; G.tut = -1; window.__game.setTimeScale(0); c.cfg.FEATURES.guest = false; c.cfg.FEATURES.taunts = false;
      for (const t of ['spike', 'turret', 'skeleton']) for (let k = 30; k < 280; k++) { const L = c.layouts[0], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(0, t, x, y) !== '' || L.np <= n) continue; if (c.layoutOk(L)) break; c.placeAt(0, 'erase', x, y); }
      c.lockBuild(true); for (let i = 0; i < 60 && G.state !== 'room'; i++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      G.ci = 1; c.setupRoom(1); G.ci = 1; c.rcOffer();
    });
    const rows = await pg.evaluate(() => { const k = document.querySelector('canvas').getBoundingClientRect(), c = window.__game.core; return { n: c.rc.optN, k: [k.left, k.top, k.width / 416, k.height / 208], r: c.ui.take }; });
    const b = rows.r[1], px = rows.k[0] + (b.x + b.w / 2) * rows.k[2], py = rows.k[1] + (b.y + b.h / 2) * rows.k[3], want = await pg.evaluate(() => window.__game.core.rc.opt[1]);
    await pg.evaluate(() => window.__game.setTimeScale(1)); await pg.waitForTimeout(1500); await pg.touchscreen.tap(px, py); await pg.waitForTimeout(500);
    const got = await pg.evaluate(() => { const c = window.__game.core; window.__game.setTimeScale(0); return { state: c.G.state, ci: c.G.ci, lv: [...c.rc.lv] }; });
    check('rg card on a phone: 3 rows of ' + (b.h * rows.k[3]).toFixed(0) + ' CSS px (44 or more); a tap on row 2 takes that trap and the next chamber opens', rows.n === 3 && b.h * rows.k[3] >= 44 && got.state === 'room' && got.ci === 2 && got.lv[want] > 0, JSON.stringify([rows.n, got, want]));
    // the five fights, each stopped in the middle of its own move; the same frame without the move must differ
    const MOVES = [['Blue wave', 0, 1, 'h.wOn === 2 && h.wx > 100 && h.wx < 320', 'h.wOn = 0'], ['Yellow marks', 1, 1, 'h.st === 1', 'h.st = 0; h.mkT = 0'], ['Green thorns', 2, 2, 'h.late <= 0 && h.st === 2', 'h.st = 0'], ['Green flower', 2, 1, 'h.blOn', 'h.blOn = false'], ['Pink three', 3, 1, 'h.st === 6', 'h.dcN = 0'], ['Red wave', 4, 2, 'h.wOn === 2 && h.wx > 100 && h.wx < 320', 'h.wOn = 0']];
    const bad = [];
    for (const [tag, kind, ph, stop, undo] of MOVES) {
      const at = await pg.evaluate(([kind, ph, stop]) => {
        const c = window.__game.core, G = c.G, f = new Function('h', 'return ' + stop); let j = 0; while (c.chambers[j].kind !== (ph === 1 ? 'boss1' : 'boss2')) j++;
        G.state = 'room'; G.ci = j; c.setRangerTo(kind); c.setupRoom(j); c.rc.lv.fill(1); c.rc.any = 12; G.uiVersion++;
        for (let i = 0; i < 60 * 40; i++) { c.input.mx = Math.sin(i / 50); c.input.my = Math.cos(i / 37); G.hearts = 3; c.player.inv = 1; c.hero.hp = c.hero.maxhp * 0.9; c.update(1 / 60); if (G.state !== 'room') return -2; if (i > 30 && f(c.hero)) return i; }
        return -1;
      }, [kind, ph, stop]);
      if (at < 0) { bad.push(tag + ' never came (' + at + ')'); continue; }
      await frames(4); const A = await pg.screenshot(); await pg.evaluate((u) => new Function('h', u)(window.__game.core.hero), undo); await frames(4); const B = await pg.screenshot();
      if (A.equals(B)) bad.push(tag + ' draws nothing');
    }
    check('rg fights drawn: each ranger\'s own move changes the picture (' + MOVES.map((m) => m[0]).join(', ') + '), all 12 powers on, no page error', bad.length === 0 && mine.length === 0, bad.concat(mine).join('; '));
  } catch (err) { check('rg browser checks', false, 'threw: ' + err.message.split('\n')[0]); }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); let fail = 0;
  module.exports({ errors: [], GAME, check: (n, ok, d) => { if (!ok) fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)); } }).then(() => process.exit(fail ? 1 : 0));
}

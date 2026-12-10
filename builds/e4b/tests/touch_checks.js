require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// ask1 (owner video 2026-12-03 14:31, "the adjust of angle always veer off"): on touch every grid tap was lifted TOUCH_LIFT px, so a tap on a laser
// landed on the tile above it (turned the wrong piece, hit a wall, "Nothing to erase there"). Phone taps on the build grid:
//   1. a tap on a laser with Laser picked turns that laser (no new piece)   2. a tap on it with Erase removes it
//   3. a tap on empty floor still places one tile above the finger (the lift is kept for new pieces)
// Fails on game_before_ask1.html (1 and 2). Called from tests/browser.js; standalone: node tests/touch_checks.js [game.html]
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
module.exports = async function touchChecks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const r = { turn: '', erase: '', place: '', err: '', spots: '' };
  try {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('touch: ' + String(e)));
    await pg.goto('file://' + GAME);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await pg.evaluate(() => { const c = window.__game.core; c.G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.G.buildRoom = 0; c.G.uiVersion++; });
    const b = await pg.locator('canvas').boundingBox();
    const tapTile = async (c, rr) => {
      const g = await pg.evaluate(() => window.__game.core.ui.grid), BT = await pg.evaluate(() => window.__game.core.cfg.BUILD_TILE);
      await pg.touchscreen.tap(b.x + (g.ox + (c + 0.5) * BT) * b.width / 416, b.y + (g.oy + (rr + 0.5) * BT) * b.height / 208);
      await pg.waitForTimeout(250);
    };
    const tool = (t) => pg.evaluate((tt) => { const c = window.__game.core; c.G.tool = c.TOOLS.indexOf(tt); c.G.cat = c.G.tool < 12 ? c.G.tool >> 2 : c.G.cat; c.G.uiVersion++; }, t);
    const list = () => pg.evaluate(() => { const L = window.__game.core.layouts[0]; return L.pieces.slice(0, L.np).map(p => p.type + '@' + p.c + ',' + p.r + ':' + p.dir).join(' '); });
    // a laser on a floor tile whose tile above is also open floor (so a lifted tap lands somewhere else), and an empty floor tile with floor above
    const spots = await pg.evaluate(() => {
      const c = window.__game.core, L = c.layouts[0], open = (cc, rr) => c.inBuild(cc, rr) && !c.shapeMask[L.shape][rr * 26 + cc];
      let laser = null, empty = null;
      for (let r = 3; r < 10 && !laser; r++) for (let cc = 4; cc < 22 && !laser; cc++) if (open(cc, r) && open(cc, r - 1) && c.placeAt(0, 'laser', cc, r) === '') laser = [cc, r];
      for (let r = 3; r < 10 && !empty; r++) for (let cc = 4; cc < 22 && !empty; cc++) if (open(cc, r) && open(cc, r - 1) && c.fits(L, 'tesla', cc, r) && c.fits(L, 'tesla', cc, r - 1) && c.ghostEval(L, 'tesla', cc, r) === 1 && Math.abs(cc - laser[0]) > 2) empty = [cc, r];
      c.G.uiVersion++; return { laser, empty };
    });
    r.spots = JSON.stringify(spots);
    const LX = spots.laser[0], LY = spots.laser[1], EX = spots.empty[0], EY = spots.empty[1];
    const before = await list(), d0 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    await tool('laser'); await tapTile(LX, LY);
    const afterTurn = await list(), d1 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    r.turn = before + ' -> ' + afterTurn;
    const turnOk = afterTurn.split(' ').length === 1 && afterTurn.startsWith('laser@' + LX + ',' + LY + ':') && d1 === (d0 + 1) % 4;
    // turn1 (owner video 21:52): with Skeleton picked, a tap on the laser turns it too (and stays on the finger tile)
    const d2 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    await tool('skeleton'); await tapTile(LX, LY);
    const afterSk = await list(), d3 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    const skOk = afterSk.split(' ').length === 1 && d3 === (d2 + 1) % 4;
    check('phone: a tap on a laser with Skeleton picked turns that laser too (any tool but Erase)', skOk, afterSk + ' dir ' + d2 + ' -> ' + d3);
    await tool('erase'); await tapTile(LX, LY);
    r.erase = await list();
    const eraseOk = r.erase === '';
    await tool('tesla'); await tapTile(EX, EY);
    r.place = await list();
    const placeOk = r.place.startsWith('tesla@' + EX + ',' + EY + ':');
    r.err = await pg.evaluate(() => window.__game.getError());
    check('phone: a tap on a laser with Laser picked turns that laser, no new piece (was lifted onto the tile above)', turnOk && !r.err, r.turn + ' spots ' + r.spots + ' ' + r.err);
    check('phone: a tap on a piece with Erase removes that piece', eraseOk && !r.err, r.erase + ' ' + r.err);
    check('phone: a quick tap on empty floor places on the tapped tile (f1 tapFit)', placeOk && !r.err, r.place + ' ' + r.err);
  } catch (e) {
    check('phone: touch turn / erase / place checks ran', false, String(e.message || e).split('\n')[0]);
  }
  await browser.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}

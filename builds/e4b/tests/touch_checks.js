// ask1 (owner video 2026-12-03 14:31, "the adjust of angle always veer off"): on touch every grid tap was lifted TOUCH_LIFT px, so a tap on a laser
// landed on the tile above it (turned the wrong piece, hit a wall, "Nothing to erase there"). Phone taps on the build grid:
//   1. a tap on a laser with Laser picked turns that laser (no new piece)   2. a tap on it with Erase removes it
//   3. a tap on empty floor still places one tile above the finger (the lift is kept for new pieces)
// Fails on game_before_ask1.html (1 and 2). Called from tests/browser.js; standalone: node tests/touch_checks.js [game.html]
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
module.exports = async function touchChecks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const r = { turn: '', erase: '', place: '', err: '' };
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
    // a laser at (12, 6), floor above it (Zigzag)
    await pg.evaluate(() => { window.__game.core.placeAt(0, 'laser', 12, 6); window.__game.core.G.uiVersion++; });
    const before = await list(), d0 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    await tool('laser'); await tapTile(12, 6);
    const afterTurn = await list(), d1 = await pg.evaluate(() => window.__game.core.layouts[0].pieces[0].dir);
    r.turn = before + ' -> ' + afterTurn;
    const turnOk = afterTurn.split(' ').length === 1 && afterTurn.startsWith('laser@12,6:') && d1 === (d0 + 1) % 4;
    await tool('erase'); await tapTile(12, 6);
    r.erase = await list();
    const eraseOk = r.erase === '';
    await tool('tesla'); await tapTile(5, 6);
    r.place = await list();
    const placeOk = r.place.startsWith('tesla@5,5:');
    r.err = await pg.evaluate(() => window.__game.getError());
    check('phone: a tap on a laser with Laser picked turns that laser, no new piece (was lifted onto the tile above)', turnOk && !r.err, r.turn + ' ' + r.err);
    check('phone: a tap on a piece with Erase removes that piece', eraseOk && !r.err, r.erase + ' ' + r.err);
    check('phone: a tap on empty floor still places one tile above the finger (lift kept for new pieces)', placeOk && !r.err, r.place + ' ' + r.err);
  } catch (e) {
    check('phone: touch turn / erase / place checks ran', false, String(e.message || e).split('\n')[0]);
  }
  await browser.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'thronefall.html')), errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}

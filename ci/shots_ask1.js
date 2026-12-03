// ask1 + path1 approval shots from the exact build (desktop 1248 x 624, art UI on): build screen (route shown, no gate marks), a red pillar ghost
// on a tile that would wall off the route, and the LOCK & ARM confirm window. usage: node ci/shots_ask1.js <game.html> <out dir>
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const GAME = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3] || 'out');
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage();
  await pg.goto('file://' + GAME);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  const shot = async (name) => { await pg.waitForTimeout(400); await pg.locator('canvas').screenshot({ path: path.join(OUT, name) }); console.log('shot ' + name); };
  const legal = await pg.evaluate(() => {
    const c = window.__game.core; c.G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 1); c.G.buildRoom = 0;
    const L = c.layouts[0], out = [];
    for (const t of ['turret', 'spike', 'laser']) {
      let done = false;
      for (let r = 1; r < 11 && !done; r++) for (let cc = 3; cc < 23 && !done; cc++) {
        if (c.placeAt(0, t, cc, r) !== '') continue;
        if (L.pieces[L.np - 1].ok) { out.push(t + '@' + cc + ',' + r); done = true; } else c.placeAt(0, 'erase', cc, r);
      }
    }
    c.G.uiVersion++; return out.join(' ') + ' allOk ' + c.layoutOk(L);
  });
  console.log('legal room: ' + legal);
  await shot('a1_build_clean.png');
  // path1: a pillar ghost on a tile that would wall off the route (red), mouse resting on it
  const blk = await pg.evaluate(() => {
    const c = window.__game.core, L = c.layouts[0];
    for (let r = 1; r < 11; r++) for (let cc = 3; cc < 23; cc++) { const n = L.npl, m = c.placeAt(0, 'pillar', cc, r); if (m === 'msgBlocks') { c.G.tool = c.TOOLS.indexOf('pillar'); c.G.uiVersion++; return [cc, r]; } if (L.npl > n) c.placeAt(0, 'erase', cc, r); }
    return null;
  });
  console.log('blocking tile: ' + JSON.stringify(blk));
  if (blk) {
    const g = await pg.evaluate(() => [window.__game.core.ui.grid.ox, window.__game.core.ui.grid.oy, window.__game.core.cfg.BUILD_TILE]), bb = await pg.locator('canvas').boundingBox();
    await pg.mouse.move(bb.x + (g[0] + (blk[0] + 0.5) * g[2]) * bb.width / 416, bb.y + (g[1] + (blk[1] + 0.5) * g[2]) * bb.height / 208);
    console.log('ghost ok (false = red): ' + await pg.evaluate(() => window.__game.core.G.ghostOk));
  }
  await shot('a2_blocking_ghost_red.png');
  await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[0]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(0, 'erase', L.pieces[i].c, L.pieces[i].r); c.G.uiVersion++; });
  const b = await pg.locator('canvas').boundingBox(), lk = await pg.evaluate(() => window.__game.core.ui.lock);
  await pg.mouse.click(b.x + (lk.x + lk.w / 2) * b.width / 416, b.y + (lk.y + lk.h / 2) * b.height / 208);
  const st = await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.G.choiceKind + ' | ' + window.__game.core.G.cardLines.join(' | '));
  console.log('lock window: ' + st);
  await shot('a3_lock_window.png');
  const err = await pg.evaluate(() => window.__game.getError());
  console.log('game error: ' + (err || 'none'));
  await browser.close();
})();

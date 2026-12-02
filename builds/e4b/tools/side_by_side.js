// E4b: the game's build screen on the E3 reference layout, for a side-by-side with build_ui_3x.png at the same scale (3x).
// Usage: node tools/side_by_side.js <layout.json from art9/ui/dump_layout.js> <out.png> [thronefall.html]
// Same shape and the same pieces in the same order (core placeAt picks the same facings), spikes ghost at (8, 7) on the beat.
const path = require('path');
const fs = require('fs');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const J = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const OUT = path.resolve(process.argv[3]);
const FILE = 'file://' + path.resolve(process.argv[4] || path.join(__dirname, '..', 'thronefall.html'));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await browser.newContext({ viewport: { width: 1248, height: 624 } })).newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(FILE);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  await pg.waitForFunction(() => window.__game.ui && window.__game.ui().state !== 'loading', null, { timeout: 8000 });
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__game.core.G.state === 'build');
  const got = await pg.evaluate((J) => {
    const core = window.__game.core;
    core.setShape(0, J.shape);
    for (const p of J.pieces) core.placeAt(0, p.type, p.c, p.r);
    const L = core.layouts[0];
    core.G.uiVersion++;
    return L.pieces.slice(0, L.np).map(p => p.type + '@' + p.c + ',' + p.r + ' d' + p.dir).join(' ');
  }, J);
  const ui = await pg.evaluate(() => window.__game.core.ui);
  const b = await pg.locator('canvas').boundingBox();
  await pg.mouse.move(b.x + (ui.grid.ox + 8.5 * 14) * b.width / 416, b.y + (ui.grid.oy + 7.5 * 14) * b.height / 208);
  await pg.evaluate(() => window.__game.setTimeScale(0));
  await pg.waitForTimeout(300);
  await pg.locator('canvas').screenshot({ path: OUT });
  console.log('PIECES ' + got);
  console.log('WANT   ' + J.pieces.map(p => p.type + '@' + p.c + ',' + p.r + ' d' + p.dir).join(' '));
  console.log('ERRORS ' + errs.length);
  await browser.close();
})().catch(e => { console.error('RUNNER ERROR', e.message); process.exit(2); });

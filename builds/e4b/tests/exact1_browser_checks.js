// exact1 pitNoBox (owner 2026-12-15 19:30): the death caption in the throne room has no dark box, the room shows under it (the left wall
// banner's red). Setup copied from tools/cards1_shots.js. MUT=off forces the switch off (must FAIL). Usage: node tests/exact1_browser_checks.js [game.html]
require('./gl_harness.js');
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const FILE = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const OUT = path.resolve(process.argv[3] || path.join(require('os').tmpdir(), 'exact1'));
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await browser.newContext({ viewport: { width: 1248, height: 624 } })).newPage();
  const errs = [], log = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const shot = async (name) => { await pg.screenshot({ path: path.join(OUT, name + '.png') }); log.push(name + ': ' + await pg.evaluate(() => { const c = window.__game.core, G = c.G; return G.state + '/' + G.cardNext + '/' + G.choiceKind + ' stage ' + c.stageOf() + ' scene ' + G.scene + ' banner ' + G.banner; })); };
  const until = (f, ms) => pg.waitForFunction(f, null, { timeout: ms || 8000 });
  await pg.goto(FILE);
  await until(() => window.__game && window.__game.stats.frames > 5);
  await until(() => !window.__game.art || window.__game.art().state !== 'loading');
  await pg.evaluate(() => { const c = window.__game.core; c.G.tutOn = false; c.startBuild(); });
  await until(() => window.__game.core.G.state === 'build');
  await pg.evaluate(() => {
    const core = window.__game.core, tries = [['spike', 6, 5], ['turret', 14, 2], ['tar', 10, 8], ['lantern', 18, 4], ['skeleton', 12, 6], ['glyph', 20, 8], ['saw', 8, 9], ['laser', 16, 9]];
    for (let i = 0; i < 6; i++) core.setShape(i, 0);
    for (let room = 0; room < core.G.nRooms; room++) for (const [t, c, r] of tries) if (core.placeAt(room, t, c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
    core.G.uiVersion++;
  });
  await pg.waitForTimeout(400);
  await pg.keyboard.press('Enter');
  await pg.waitForTimeout(700); await shot('a1_lock_confirm');
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
  const tb = await pg.evaluate(() => { const b = window.__game.core.ui.test; return [b.x + b.w / 2, b.y + b.h / 2]; });
  await pg.mouse.click(tb[0] * 3, tb[1] * 3); await pg.waitForTimeout(600); await shot('a2_test_confirm');
  await pg.keyboard.press('Enter');
  await until(() => window.__game.core.G.cardNext === 'backToBuild', 20000); await pg.waitForTimeout(700); await shot('a3_test_result');
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  // lock, skip the ambush, climb; die in chamber 1
  await pg.evaluate(() => { const c = window.__game.core; c.lockBuild(true); });
  await until(() => { const c = window.__game.core; if (c.G.scene >= 0) c.G.sceneT = 1e3; if (c.G.state === 'card') { c.G.cardT = 9; c.input.confirm = true; } return c.G.state === 'room'; }, 15000);
  await pg.waitForTimeout(800);
  const die = () => pg.evaluate(() => { const c = window.__game.core; c.G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0; c.room.t = 99; c.hurt('hero', 'skeleton'); });
  // the death choice with the switch as shipped (MUT=off forces it off): the left wall banner under the caption, mean red px at 3x
  const off = process.env.MUT === 'off';
  if (off) await pg.evaluate(() => { window.__game.core.cfg.FEATURES.pitNoBox = false; });
  await die(); await pg.waitForTimeout(1900); await shot('exact1_death_choice');
  const k = await pg.evaluate(() => window.__game.core.stageOf());
  const red = await pg.evaluate(() => { const c = document.querySelector('canvas'), cv = document.createElement('canvas'); cv.width = c.width; cv.height = c.height;
    const g = cv.getContext('2d'); g.drawImage(c, 0, 0); const sx = c.width / 416, sy = c.height / 208, d = g.getImageData(Math.round(88 * sx), Math.round(30 * sy), Math.round(10 * sx), Math.round(33 * sy)).data;
    let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i]; return s / (d.length / 4); });
  const ok = k === 'pit' && red > 100 && !errs.length;
  console.log((ok ? 'PASS' : 'FAIL') + ' exact1 pitNoBox: the death caption has no box, the wall banner shows under it (' + k + ', banner red ' + red.toFixed(0) + ' > 100, page errors ' + errs.length + ')');
  await browser.close(); process.exit(ok ? 0 : 1);
})();

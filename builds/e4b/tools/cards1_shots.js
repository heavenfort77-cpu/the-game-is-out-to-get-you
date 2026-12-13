// cards1 screenshots from the exact build (3x, 1248x624): Lock confirm and test result in place, death in the pit (climbing out, then
// the choice), boss retry, victory on the throne, GO ON / END HERE, the mid boss's flee banner. Prints page errors and fails on any.
// Usage: node tools/cards1_shots.js [game.html] [outDir]
require('../tests/gl_harness.js');
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const FILE = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
const OUT = path.resolve(process.argv[3] || path.join(__dirname, '..', 'shots', 'cards1'));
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
  await die(); await pg.waitForTimeout(350); await shot('b1_death_climbing');
  await pg.waitForTimeout(1500); await shot('b2_death_choice');
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(500); await shot('b3_death_walk_right'); await pg.keyboard.up('ArrowRight');
  await pg.keyboard.press('1'); await pg.keyboard.press('Enter');
  await until(() => window.__game.core.G.state === 'room', 8000); await pg.waitForTimeout(600);
  // mid boss: flee banner; boss retry in his room
  await pg.evaluate(() => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss1') i++; c.G.ci = i - 1; c.goNext('next'); });
  await pg.waitForTimeout(1200);
  await die(); await pg.waitForTimeout(1600); await shot('b4_boss_retry');
  await pg.keyboard.press('Enter'); await until(() => window.__game.core.G.state === 'room'); await pg.waitForTimeout(1200);
  await pg.evaluate(() => { const c = window.__game.core; c.hero.safe = 0; c.hero.late = 0; c.woundHero(999); });
  await pg.waitForTimeout(500); await shot('b5_flee_banner');
  await until(() => window.__game.core.G.fleeT === 0, 8000);
  // victory (Blue), then Red's GO ON / END HERE
  const win = (red) => pg.evaluate((red) => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss2') i++; c.G.ci = i - 1; c.goNext('next'); if (red) c.ranger.i = c.cfg.ENDING_RANGER; for (let k = 0; k < 10 && c.G.state === 'room'; k++) { c.hero.safe = 0; c.hero.late = 0; c.woundHero(999); c.update(c.cfg.STEP); } }, red);
  await pg.waitForTimeout(600); await win(false);
  await until(() => { const c = window.__game.core; if (c.G.scene >= 0) c.G.sceneT = 1e3; return c.G.scene < 0 && c.G.state === 'card'; });
  await pg.waitForTimeout(900); await shot('b6_victory_throne');
  await pg.evaluate(() => { const c = window.__game.core; c.goNext('climb'); }); await until(() => window.__game.core.G.state === 'room'); await pg.waitForTimeout(800);
  await win(true);
  await until(() => { const c = window.__game.core; if (c.G.scene >= 0) c.G.sceneT = 1e3; return c.G.scene < 0 && c.G.state === 'card'; });
  await pg.waitForTimeout(1400); await shot('b7_go_on_end_here');
  await pg.keyboard.down('ArrowRight'); await until(() => window.__game.core.G.cardNext !== 'choice', 6000); await pg.keyboard.up('ArrowRight');
  await until(() => { const c = window.__game.core; if (c.G.scene >= 0) c.G.sceneT = 1e3; return c.G.scene < 0 && c.G.state === 'card'; });
  await pg.waitForTimeout(900); await shot('b8_end_score_throne');
  // batch C: take at the map table, the pact on the tiles, the keep table (cycle 2)
  await pg.keyboard.press('Enter'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const c = window.__game.core; c.goNext('title'); c.G.tutOn = false; c.startBuild();
    const tries = [['spike', 6, 5], ['turret', 14, 2], ['skeleton', 12, 6], ['saw', 8, 9]];
    for (let room = 0; room < c.G.nRooms; room++) for (const [t, x, y] of tries) if (c.placeAt(room, t, x, y) === '') { const L = c.layouts[room]; if (!L.pieces[L.np - 1].ok) c.placeAt(room, 'erase', x, y); }
    c.lockBuild(true); });
  await until(() => { const c = window.__game.core; if (c.G.scene >= 0) c.G.sceneT = 1e3; if (c.G.state === 'card') { c.G.cardT = 9; c.input.confirm = true; } return c.G.state === 'room'; }, 15000);
  await pg.evaluate(() => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'remix') i++; c.G.ci = i; c.rcOffer(); });
  await pg.waitForTimeout(700); await pg.keyboard.press('ArrowRight'); await pg.waitForTimeout(300); await shot('c1_take_table');
  await pg.keyboard.press('Enter'); await until(() => window.__game.core.G.state === 'room'); await pg.waitForTimeout(500);
  await win(true);
  await until(() => { const c = window.__game.core; if (c.G.scene >= 0) c.G.sceneT = 1e3; return c.G.scene < 0 && c.G.state === 'card'; });
  await pg.waitForTimeout(1200); await pg.keyboard.down('ArrowLeft'); await until(() => window.__game.core.G.cardNext === 'pact', 8000); await pg.keyboard.up('ArrowLeft');
  await pg.waitForTimeout(600); await pg.keyboard.down('ArrowRight');
  await until(() => window.__game.core.G.stX >= window.__game.core.cfg.STAGE.PACT_X[2] - 2, 6000); await pg.keyboard.up('ArrowRight');
  await pg.waitForTimeout(400); await pg.keyboard.press('1'); await pg.waitForTimeout(400); await shot('c2_pact_tiles');
  await pg.keyboard.press('Enter'); await until(() => window.__game.core.G.cardNext === 'cycle'); await pg.waitForTimeout(300);
  await pg.evaluate(() => { const c = window.__game.core; c.G.cardT = 9; c.input.confirm = true; });
  await until(() => window.__game.core.G.state === 'keep', 8000); await pg.waitForTimeout(1300); await shot('c3_keep_table');
  console.log(log.join('\n'));
  console.log(errs.length ? 'FAIL page errors: ' + errs.slice(0, 5).join(' | ') : 'PASS no page errors');
  await browser.close();
  process.exit(errs.length ? 1 : 0);
})().catch((e) => { console.log('FAIL threw ' + e.message.split('\n')[0]); process.exit(1); });

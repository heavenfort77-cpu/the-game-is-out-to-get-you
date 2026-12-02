// E4a screenshots from the exact build. Usage: node tools/shots.js [path/to/thronefall.html] [outDir]
// Press Enter, __game.core.goNext('climb'), wait 1.5 s, setTimeScale(0.0001), screenshot 1248x624 (3x). Then the midway boss (boss1) and the throne (boss2).
const path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const FILE = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'thronefall.html'));
const OUT = path.resolve(process.argv[3] || path.join(__dirname, '..', 'shots'));
// E4a writer 2: the figure scene (every guard model and variant) shared with tests/browser.js
const { spawnAllFigures } = require(path.join(__dirname, '..', 'tests', 'figures_scene.js'));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await browser.newContext({ viewport: { width: 1248, height: 624 } })).newPage();
  const errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(FILE);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  await pg.waitForFunction(() => !window.__game.art || window.__game.art().state !== 'loading', null, { timeout: 8000 });
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__game.core.G.state === 'build');
  // a few pieces in every room (Zigzag shape, as browser.js), then Lock & Arm so the chamber list holds both bosses
  await pg.evaluate(() => {
    const core = window.__game.core, tries = [['spike', 6, 5], ['turret', 14, 2], ['tar', 10, 8], ['lantern', 18, 4], ['skeleton', 12, 6], ['glyph', 20, 8], ['saw', 8, 9], ['laser', 16, 9]];
    for (let i = 0; i < 6; i++) core.setShape(i, 0);
    for (let room = 0; room < core.G.nRooms; room++) for (const [t, c, r] of tries) if (core.placeAt(room, t, c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
    core.lockBuild(); core.G.cardT = 1; core.input.confirm = true;
  });
  await pg.waitForFunction(() => window.__game.core.G.state === 'room');
  await pg.evaluate(() => window.__game.core.goNext('climb'));
  await pg.waitForTimeout(1500);
  await pg.evaluate(() => window.__game.setTimeScale(0.0001));
  await pg.waitForTimeout(200);
  const shots = [['chamber_art_3x.png', 'plain']];
  const figs = [];
  const count = () => pg.evaluate(() => window.__game.core.room.kind + ' fig ' + window.__game.stats.fig + ' spr ' + window.__game.stats.spr + ' rects ' + window.__game.stats.rects);
  await pg.screenshot({ path: path.join(OUT, 'chamber_art_3x.png') });
  figs.push(await count());
  for (const [kind, name] of [['boss1', 'boss1_art_3x.png'], ['boss2', 'throne_art_3x.png']]) {
    await pg.evaluate((k) => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== k) i++; c.G.ci = i - 1; c.goNext('next'); window.__game.setTimeScale(1); }, kind);
    await pg.waitForTimeout(1500);
    await pg.evaluate(() => window.__game.setTimeScale(0.0001));
    await pg.waitForTimeout(200);
    await pg.screenshot({ path: path.join(OUT, name) });
    figs.push(await count());
    shots.push([name, kind]);
  }
  // every guard model and variant in chamber 1, clock stopped
  await pg.evaluate(() => { window.__game.setTimeScale(1); window.__game.core.goNext('climb'); });
  await pg.waitForTimeout(300);
  await pg.evaluate(spawnAllFigures);
  await pg.waitForTimeout(200);
  await pg.screenshot({ path: path.join(OUT, 'figures_art_3x.png') });
  figs.push(await count());
  shots.push(['figures_art_3x.png', 'plain']);
  const info = await pg.evaluate(() => ({ art: window.__game.art ? window.__game.art() : null, kind: window.__game.core.room.kind, spr: window.__game.stats.spr, rects: window.__game.stats.rects, err: window.__game.getError() }));
  console.log('SHOTS ' + shots.map(s => path.join(OUT, s[0])).join(' '));
  console.log('COUNTS ' + figs.join(' | '));
  console.log('INFO ' + JSON.stringify(info) + ' errors ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close();
})().catch(e => { console.error('RUNNER ERROR ' + e.message); process.exit(2); });

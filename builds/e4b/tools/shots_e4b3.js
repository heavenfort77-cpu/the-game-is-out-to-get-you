// E4b3 screenshots from the exact build. Usage: node tools/shots_e4b3.js [path/to/thronefall.html] [outDir]
// e4b3_banner_desktop.png (1248x624, chamber 1 at banner time), e4b3_banner_phone_844x390.png (touch, chamber 1 at banner time),
// e4b3_build_red_msg.png (a red turret, then a click on TEST ON HERO: greyed button + msgFixRed), e4b3_betrayal.png (cycle 1 card).
// Prints the state per shot and the page errors.
const path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const FILE = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'thronefall.html'));
const OUT = path.resolve(process.argv[3] || path.join(__dirname, '..', 'shots'));
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [], notes = [];
  async function open(opts) {
    const ctx = await browser.newContext(opts);
    // pinned dice (as browser.js): same rooms every run
    await ctx.addInitScript(() => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(String(e)));
    pg.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(FILE);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await pg.waitForFunction(() => !window.__game.ui || window.__game.ui().state !== 'loading', null, { timeout: 8000 });
    return pg;
  }
  const raf3 = (pg) => pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
  const note = async (pg, tag) => notes.push(tag + ' ' + JSON.stringify(await pg.evaluate(() => {
    const g = window.__game, G = g.core.G, u = g.ui ? g.ui() : null;
    return { s: G.state, bannerT: +G.bannerT.toFixed(2), banner: u && u.banner ? u.banner.y + '+' + u.banner.h : '-', msg: G.buildMsg, testOk: G.testOk, line0: (G.cardLines[0] || '').slice(0, 30), err: g.getError() };
  })));
  // chamber 1 at banner time (clock stopped right after entering)
  async function banner(opts, file) {
    const pg = await open(opts);
    await pg.evaluate(() => { const c = window.__game.core; window.__game.setTimeScale(0); c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); });
    await raf3(pg);
    await pg.screenshot({ path: path.join(OUT, file) }); await note(pg, file);
    await pg.context().close();
  }
  await banner({ viewport: { width: 1248, height: 624 } }, 'e4b3_banner_desktop.png');
  await banner({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, 'e4b3_banner_phone_844x390.png');
  // build screen: a turret turned until red, then a click on TEST ON HERO
  const d = await open({ viewport: { width: 1248, height: 624 } });
  await d.keyboard.press('Enter');
  await d.waitForFunction(() => window.__game.core.G.state === 'build');
  await d.evaluate(() => {
    const c = window.__game.core, L = c.layouts[0];
    for (let i = 0; i < 6; i++) c.setShape(i, 0);
    c.placeAt(0, 'spike', 6, 5); c.placeAt(0, 'turret', 14, 2);
    let ti = 0; while (L.pieces[ti].type !== 'turret') ti++;
    for (let k = 0; k < 4 && L.pieces[ti].ok; k++) c.placeAt(0, 'turret', 14, 2);
    c.G.hc = -1; c.G.hr = -1; c.G.uiVersion++;
  });
  const t = await d.evaluate(() => window.__game.core.ui.test), bb = await d.locator('canvas').boundingBox();
  await d.mouse.click(bb.x + (t.x + t.w / 2) * 3, bb.y + (t.y + t.h / 2) * 3);
  await d.mouse.move(5, 5);
  await d.waitForTimeout(300);
  await d.screenshot({ path: path.join(OUT, 'e4b3_build_red_msg.png') }); await note(d, 'e4b3_build_red_msg.png');
  // betrayal card (cycle 1): turret fixed, then Lock & Arm
  await d.evaluate(() => { const c = window.__game.core; c.placeAt(0, 'erase', 14, 2); c.lockBuild(); });
  await d.waitForFunction(() => window.__game.core.G.state === 'card');
  await d.waitForTimeout(600);
  await d.screenshot({ path: path.join(OUT, 'e4b3_betrayal.png') }); await note(d, 'e4b3_betrayal.png');
  console.log('SHOTS ' + notes.join(' | '));
  console.log('ERRORS ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close();
})().catch(e => { console.error('RUNNER ERROR', e.message); process.exit(2); });

// E4c0 shots from the final build: a card in the pixel font (desktop 1248x624 and phone 844x390), the title, the build screen, a room,
// and the phone TEST ON HERO tap (touch at the button centre, then the Test room it starts). usage: node tools/shots_e4c0.js [thronefall.html]
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const path = require('path');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'thronefall.html'));
const OUT = path.join(__dirname, '..', 'shots');
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errors = [], saved = [];
  async function open(opts) {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript(() => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await pg.goto('file://' + GAME);
    await pg.waitForFunction(() => window.__game && window.__game.ui().state === 'loaded' && window.__game.art().state === 'loaded');
    await pg.evaluate(() => window.__game.setFrameCap(60));
    await pg.waitForTimeout(300);
    return pg;
  }
  const shot = async (pg, name) => { await pg.waitForTimeout(250); await pg.screenshot({ path: path.join(OUT, name) }); saved.push(name); };
  const toCard = (pg) => pg.evaluate(() => { const c = window.__game.core, G = c.G; c.G.state = 'build'; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.placeAt(0, 'spike', 8, 5); c.placeAt(1, 'turret', 12, 3); for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } c.lockBuild(); G.cardT = 1; });
  // desktop: title, build screen with a hover, betrayal card, a chamber
  const d = await open({ viewport: { width: 1248, height: 624 } });
  await shot(d, 'e4c0_title_desktop.png');
  await d.keyboard.press('Enter');
  await d.waitForFunction(() => window.__game.core.G.state === 'build');
  await d.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.placeAt(0, 'spike', 6, 5); c.placeAt(0, 'turret', 14, 2); c.G.tool = 1; c.G.uiVersion++; });
  const ui = await d.evaluate(() => window.__game.core.ui), b = await d.locator('canvas').boundingBox();
  await d.mouse.move(b.x + (ui.grid.ox + 10.5 * 14) * b.width / 416, b.y + (ui.grid.oy + 7.5 * 14) * b.height / 208);
  await shot(d, 'e4c0_build_desktop.png');
  await toCard(d);
  await shot(d, 'e4c0_card_desktop.png');
  await d.keyboard.press('Enter');
  await d.waitForFunction(() => window.__game.core.G.state === 'room');
  await d.waitForTimeout(1200);
  await d.evaluate(() => window.__game.setTimeScale(0));
  await shot(d, 'e4c0_room_desktop.png');
  // phone: the betrayal card in the pixel font
  const p = await open(PHONE);
  await toCard(p);
  await shot(p, 'e4c0_card_phone_844x390.png');
  // phone: touch tap at the centre of TEST ON HERO (build screen, then the Test room it starts)
  const q = await open(PHONE);
  const qb = await q.locator('canvas').boundingBox(), tap = (x, y) => q.touchscreen.tap(qb.x + x * qb.width / 416, qb.y + y * qb.height / 208);
  await tap(208, 150);
  await q.waitForFunction(() => window.__game.core.G.state === 'build');
  await q.evaluate(() => { const c = window.__game.core, G = c.G; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.placeAt(0, 'spike', 8, 5); G.testOk = c.layoutOk(c.layouts[0]); G.uiVersion++; });
  const t = await q.evaluate(() => window.__game.core.ui.test);
  await shot(q, 'e4c0_phone_test_before_tap.png');
  await tap(t.x + t.w / 2, t.y + t.h / 2);
  await q.waitForFunction(() => window.__game.core.G.state === 'test', null, { timeout: 3000 }).catch(() => {});
  const st = await q.evaluate(() => window.__game.core.G.state);
  await shot(q, 'e4c0_phone_test_tap_844x390.png');
  console.log('saved ' + saved.join(', ') + ' | phone TEST centre tap (' + Math.round(t.x + t.w / 2) + ',' + Math.round(t.y + t.h / 2) + ') -> state ' + st + ' | ERRORS ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
})().catch((e) => { console.error('FAIL', e.stack || e); process.exit(1); });

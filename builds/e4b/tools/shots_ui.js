// E4b screenshots from the exact build. Usage: node tools/shots_ui.js [path/to/thronefall.html] [outDir]
// 1248x624 desktop (3x): build screen with a ghost + pattern (spikes, turret, lantern), build screen with a red piece, a chamber HUD,
// a boss HUD; 844x390 phone (touch) with stick and buttons, a dash trail frame and a slash burst frame. Prints COUNTS and errors.
// E4b2: chamber_hud_c_3x.png (C<n> label, no Hero bar), boss1_hud_3x.png (script sets cycle 6 + brutal before boss1, so the Brutal
// tag, the Hero bar and 'C6 Midway Boss' show together), phone_slash_pfx_844x390.png (pixelfx slash burst + SLASH press flash).
const path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const FILE = 'file://' + path.resolve(process.argv[2] || path.join(__dirname, '..', 'thronefall.html'));
const OUT = path.resolve(process.argv[3] || path.join(__dirname, '..', 'shots'));
const BT = 14;
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = [];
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
  const css = async (pg, x, y) => { const b = await pg.locator('canvas').boundingBox(); return { x: b.x + x * b.width / 416, y: b.y + y * b.height / 208 }; };
  const counts = [];
  const note = async (pg, tag) => counts.push(tag + ' ' + JSON.stringify(await pg.evaluate(() => { const u = window.__game.ui ? window.__game.ui() : null; return { s: window.__game.core.G.state, rects: window.__game.stats.rects, ui: u ? u.state : 'none', pfx: u && u.pfx ? u.pfx.drawn : null, mid: u && u.hud ? u.hud.mid : null, err: window.__game.getError() }; })));
  const d = await open({ viewport: { width: 1248, height: 624 } });
  await d.keyboard.press('Enter');
  await d.waitForFunction(() => window.__game.core.G.state === 'build');
  await d.evaluate(() => {
    const core = window.__game.core;
    for (let i = 0; i < 6; i++) core.setShape(i, 0);
    for (const [t, c, r] of [['spike', 6, 5], ['turret', 14, 2], ['lantern', 18, 4], ['skeleton', 12, 6]]) core.placeAt(0, t, c, r);
    core.G.uiVersion++;
  });
  // ghost: spikes on the legal tile nearest (10, 8), on the beat
  const ui = await d.evaluate(() => window.__game.core.ui);
  const gs = await d.evaluate(() => { const core = window.__game.core, L = core.layouts[0]; let best = null;
    for (let r = 2; r < 10; r++) for (let c = 4; c < 22; c++) if (core.fits(L, 'spike', c, r)) { const d = Math.abs(c - 10) + Math.abs(r - 8); if (!best || d < best[2]) best = [c, r, d]; }
    return best; });
  let q = await css(d, ui.grid.ox + (gs[0] + 0.5) * BT, ui.grid.oy + (gs[1] + 0.5) * BT); await d.mouse.move(q.x, q.y);
  await d.evaluate(() => window.__game.setTimeScale(0));
  await d.waitForTimeout(300);
  await d.screenshot({ path: path.join(OUT, 'build_ui_ghost_3x.png') }); await note(d, 'build ghost spike');
  // turret ghost and lantern ghost
  for (const [key, tool, c, r] of [['Digit2', 'turret', 10, 7], ['Digit5', 'lantern', 15, 7]]) {
    if (tool === 'lantern') { q = await css(d, ui.cats[1].x + 5, ui.cats[1].y + 10); await d.evaluate(() => window.__game.setTimeScale(1)); await d.mouse.click(q.x, q.y); await d.waitForTimeout(150); await d.keyboard.press('Digit1'); }
    else { await d.evaluate(() => window.__game.setTimeScale(1)); await d.keyboard.press(key); }
    await d.waitForTimeout(150);
    q = await css(d, ui.grid.ox + (c + 0.5) * BT, ui.grid.oy + (r + 0.5) * BT); await d.mouse.move(q.x, q.y);
    await d.evaluate(() => window.__game.setTimeScale(0));
    await d.waitForTimeout(300);
    await d.screenshot({ path: path.join(OUT, 'build_ui_ghost_' + tool + '_3x.png') }); await note(d, 'build ghost ' + tool);
  }
  // red piece: a turret aimed into a wall (turned until red)
  await d.evaluate(() => {
    const core = window.__game.core, L = core.layouts[0];
    core.G.cat = 0; core.G.tool = 0;
    let ti = 0; while (L.pieces[ti].type !== 'turret') ti++;
    for (let k = 0; k < 4; k++) { core.placeAt(0, 'turret', 14, 2); if (!L.pieces[ti].ok) break; }
    core.G.hc = -1; core.G.hr = -1; core.G.uiVersion++;
  });
  await d.mouse.move(5, 5);
  await d.waitForTimeout(300);
  await d.screenshot({ path: path.join(OUT, 'build_ui_red_3x.png') }); await note(d, 'build red');
  // chamber HUD and the throne HUD
  await d.evaluate(() => { const core = window.__game.core; core.placeAt(0, 'erase', 14, 2); core.lockBuild(); core.G.cardT = 1; core.input.confirm = true; window.__game.setTimeScale(1); });
  await d.waitForFunction(() => window.__game.core.G.state === 'room');
  await d.waitForFunction(() => window.__game.core.G.bannerT <= 0, null, { timeout: 8000 });
  await d.waitForTimeout(300);
  await d.evaluate(() => window.__game.setTimeScale(0));
  await d.waitForTimeout(200);
  await d.screenshot({ path: path.join(OUT, 'chamber_hud_c_3x.png') }); await note(d, 'chamber');
  await d.evaluate(() => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss1') i++; c.G.cycle = 6; c.G.brutal = true; c.G.ci = i - 1; c.goNext('next'); window.__game.setTimeScale(1); });
  await d.waitForTimeout(1500);
  await d.evaluate(() => window.__game.setTimeScale(0));
  await d.waitForTimeout(200);
  await d.screenshot({ path: path.join(OUT, 'boss1_hud_3x.png') }); await note(d, 'boss1');
  await d.evaluate(() => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss2') i++; c.G.ci = i - 1; c.goNext('next'); window.__game.setTimeScale(1); });
  await d.waitForTimeout(1500);
  await d.evaluate(() => window.__game.setTimeScale(0));
  await d.waitForTimeout(200);
  await d.screenshot({ path: path.join(OUT, 'throne_hud_3x.png') }); await note(d, 'throne');
  // phone 844x390, touch: stick held, then the dash trail and the slash burst
  const m = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  let c = await css(m, 208, 140); await m.touchscreen.tap(c.x, c.y);
  await m.waitForFunction(() => window.__game.core.G.state === 'build');
  await m.waitForTimeout(200);
  await m.screenshot({ path: path.join(OUT, 'phone_build_844x390.png') }); await note(m, 'phone build');
  await m.evaluate(() => { const core = window.__game.core; core.lockBuild(); core.G.cardT = 1; core.input.confirm = true; });
  await m.waitForFunction(() => window.__game.core.G.state === 'room');
  await m.waitForFunction(() => window.__game.core.G.bannerT <= 0, null, { timeout: 8000 });
  // a held stick (CDP touch: start at the rest ring, move right-up) while DASH is tapped
  const cdp = await m.context().newCDPSession(m);
  const p0 = await css(m, 52, 158), p1 = await css(m, 70, 146);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p0.x, y: p0.y, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p1.x, y: p1.y, id: 1 }] });
  await m.waitForTimeout(300);
  await m.evaluate(() => window.__game.setTimeScale(0));
  await m.waitForTimeout(150);
  await m.screenshot({ path: path.join(OUT, 'phone_stick_844x390.png') }); await note(m, 'phone stick');
  await m.evaluate(() => window.__game.setTimeScale(1));
  const db = await css(m, 332, 176);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p1.x, y: p1.y, id: 1 }, { x: db.x, y: db.y, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p1.x, y: p1.y, id: 1 }] });
  await m.waitForTimeout(90);
  await m.evaluate(() => window.__game.setTimeScale(0));
  await m.waitForTimeout(150);
  await m.screenshot({ path: path.join(OUT, 'phone_dash_844x390.png') }); await note(m, 'phone dash');
  await m.evaluate(() => window.__game.setTimeScale(1));
  await m.waitForTimeout(400);
  const sb = await css(m, 382, 176);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p1.x, y: p1.y, id: 1 }, { x: sb.x, y: sb.y, id: 3 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: p1.x, y: p1.y, id: 1 }] });
  await m.waitForTimeout(40);
  await m.evaluate(() => window.__game.setTimeScale(0));
  await m.waitForTimeout(150);
  await m.screenshot({ path: path.join(OUT, 'phone_slash_pfx_844x390.png') }); await note(m, 'phone slash');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  console.log('COUNTS ' + counts.join(' | '));
  console.log('ERRORS ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close();
})().catch(e => { console.error('RUNNER ERROR', e.message); process.exit(2); });

// Fresh-player run (owner 2026-12-03 14:28): a phone, landscape, touch only, front end on, first launch (empty storage).
// Plays like an impatient young kid: taps whatever flashes, skips text fast, pokes a few tiles, then hits the flashing button;
// in the climb pushes the stick toward the exit and slashes now and then. A screenshot each time the screen changes, with a log
// line of what was on screen and what he did. The review is done afterwards from the shots alone.
// usage: node ci/kid_play.js <game.html> <out dir>
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const GAME = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3] || 'out/kid');
fs.mkdirSync(OUT, { recursive: true });
const log = [], say = (s) => { log.push(s); console.log(s); };
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => say('PAGE ERROR ' + e));
  await pg.goto('file://' + GAME);
  await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode >= 2, null, { timeout: 30000 });
  const b = await pg.locator('canvas').boundingBox();
  const css = (x, y) => ({ x: b.x + x * b.width / 416, y: b.y + y * b.height / 208 });
  const tap = async (x, y, why) => { const p = css(x, y); await pg.touchscreen.tap(p.x, p.y); say('   tap ' + Math.round(x) + ',' + Math.round(y) + ' (' + why + ')'); await pg.waitForTimeout(350); };
  const cdp = await ctx.newCDPSession(pg);
  const hold = async (dx, dy, ms) => {
    const s = css(70, 150);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: s.x, y: s.y, id: 1 }] });
    for (let i = 1; i <= 4; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: s.x + dx * i * 7, y: s.y + dy * i * 7, id: 1 }] }); await pg.waitForTimeout(30); }
    await pg.waitForTimeout(ms);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  const read = () => pg.evaluate(() => {
    const g = window.__game, c = g.core, G = c.G, fe = g.fe(), tu = g.tut ? g.tut() : null;
    return { fe: fe.mode, st: G.state, scene: G.scene, tut: G.tut, rect: tu && tu.rect, card: (G.cardLines || []).slice(0, 2).join(' / '), next: G.cardNext, kind: G.choiceKind,
      room: G.buildRoom, cruel: G.cruelty, budget: G.budget, np: c.layouts.slice(0, G.nRooms).map(L => L.np).join(','), ci: G.ci, kindR: c.room.kind, hearts: G.hearts, cyc: G.cycle,
      ui: c.ui, msg: G.buildMsg, err: g.getError() };
  });
  let n = 0, lastKey = '', pokes = 0, t0 = Date.now(), chambers = 0, lastCi = -1;
  while (Date.now() - t0 < 300000 && n < 60) {
    const s = await read();
    if (s.err) { say('GAME ERROR ' + s.err.split('\n')[0]); break; }
    const key = [s.fe, s.st, s.scene, s.tut, s.card, s.kind, s.ci, s.st === 'build' ? s.np : ''].join('|');
    if (key !== lastKey) {
      lastKey = key; n++;
      const name = String(n).padStart(2, '0') + '_' + (s.fe && s.st === 'title' ? 'fe' + s.fe : s.st) + (s.tut >= 0 ? '_tut' + s.tut : '') + (s.kind ? '_' + s.kind : '') + '.png';
      await pg.waitForTimeout(250);
      await pg.screenshot({ path: path.join(OUT, name) });
      say(name + ': state ' + s.st + (s.st === 'title' ? ' fe ' + s.fe : '') + (s.tut >= 0 ? ' tutorial line ' + s.tut : '') + (s.scene >= 0 ? ' scene ' + s.scene : '') +
        (s.card ? ' card "' + s.card + '"' : '') + (s.st === 'build' ? ' cruelty ' + s.cruel + '/' + s.budget + ' pieces ' + s.np + (s.msg ? ' msg ' + s.msg : '') : '') +
        (s.st === 'room' ? ' chamber ' + s.ci + ' ' + s.kindR + ' hearts ' + s.hearts : ''));
    }
    if (s.st === 'title') {
      if (s.fe === 3) await tap(62 + 60, 88 + 12, 'first menu button');
      else await tap(208, 104, 'tap the screen to get on with it');
    } else if (s.scene >= 0) {
      await pg.waitForTimeout(700); await tap(208, 104, 'skip the talking');
    } else if (s.st === 'card' && s.next === 'choice') {
      await pg.waitForTimeout(700);
      const c0 = s.ui.choice[0]; await tap(c0.x + c0.w / 2, c0.y + c0.h / 2, 'the first button (' + s.kind + ')');
    } else if (s.st === 'card' || s.st === 'over') {
      await pg.waitForTimeout(800); await tap(208, 104, 'next');
    } else if (s.st === 'build') {
      if (s.rect) { await pg.waitForTimeout(600); await tap(s.rect[0] + s.rect[2] / 2, s.rect[1] + s.rect[3] / 2, 'the flashing thing'); }
      else if (pokes < 3) { pokes++; const g = s.ui.grid; await tap(g.x + 40 + pokes * 70, g.y + 30 + (pokes % 2) * 60, 'poke a tile'); }
      else { const l = s.ui.lock; await tap(l.x + l.w / 2, l.y + l.h / 2, 'LOCK & ARM'); }
    } else if (s.st === 'test') {
      await pg.waitForTimeout(1500);
    } else if (s.st === 'room') {
      if (s.ci !== lastCi) { lastCi = s.ci; chambers++; if (chambers > 3) { say('stop: reached a third chamber'); break; } }
      if (s.tut >= 0) { await pg.waitForTimeout(800); await tap(208, 120, 'make her stop talking'); }
      else { await hold(1, Math.random() < 0.5 ? -0.4 : 0.4, 900); if (Math.random() < 0.5) await tap(416 - 34, 208 - 34, 'SLASH'); }
    } else await pg.waitForTimeout(500);
  }
  fs.writeFileSync(path.join(OUT, 'kid_log.txt'), log.join('\n') + '\n');
  await browser.close();
})();

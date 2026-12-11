// Release screenshots from the served release build. Usage: node release_shots.js <url> <outDir>
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const URL = process.argv[2], OUT = process.argv[3];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
  const pg = await ctx.newPage(), errs = [], log = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  pg.on('requestfailed', (r) => errs.push('request failed ' + r.url()));
  const fe = () => pg.evaluate(() => window.__game.fe());
  const mode = (m, ms) => pg.waitForFunction((mm) => window.__game.fe && window.__game.fe().mode === mm, m, { timeout: ms || 10000 }).then(() => true, () => false);
  const shot = async (name) => { await pg.screenshot({ path: path.join(OUT, name) }); log.push('shot ' + name); };
  const freeze = () => pg.evaluate(() => window.__game.setTimeScale(0.0001));
  const run = () => pg.evaluate(() => window.__game.setTimeScale(1));
  await pg.goto(URL);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
  log.push('splash ' + await mode(2, 8000));
  await pg.waitForTimeout(600); await pg.keyboard.press('Enter');
  log.push('menu ' + await mode(3, 5000));
  await pg.waitForTimeout(1200);
  // hover START so its torches light
  await pg.keyboard.press('ArrowDown'); await pg.waitForTimeout(150); await pg.keyboard.press('ArrowUp'); await pg.waitForTimeout(700);
  await shot('01_title_menu.png');
  await pg.keyboard.press('Enter'); log.push('intro ' + await mode(6, 5000));
  await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 20000 }).catch(() => log.push('intro idx timeout'));
  await pg.waitForTimeout(400);
  await shot('02_intro_throne.png');
  await pg.keyboard.press('Enter');
  await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 });
  await pg.waitForTimeout(500);
  // a real dungeon on the real shapes: find legal tiles in the page, erase them, then place each one through a real tap (UI path)
  const plan = await pg.evaluate(() => {
    const c = window.__game.core, G = c.G; G.tut = -1; G.tutDone = 7;
    const kinds = ['spike', 'turret', 'skeleton', 'tar', 'laser', 'glyph', 'lantern'];
    const out = [];
    for (let room = 0; room < G.nRooms; room++) {
      const L = c.layouts[room], got = [];
      for (let pi = 0; pi < kinds.length; pi++) {
        const t = kinds[(pi + room) % kinds.length];
        for (let k = 0; k < 26 * 13; k++) {
          const idx = (k * 37 + room * 55) % (26 * 13), x = idx % 26, y = (idx / 26) | 0;
          if (x < 3 || x > 22) continue;
          const np = L.np;
          if (c.placeAt(room, t, x, y) === '' && L.np > np) { if (L.pieces[L.np - 1].ok) { got.push([t, x, y]); break; } c.placeAt(room, 'erase', x, y); }
        }
      }
      for (let i = got.length - 1; i >= 0; i--) c.placeAt(room, 'erase', got[i][1], got[i][2]);
      out.push(got);
    }
    return out;
  });
  // room 0 last, so the build screen shows it; its lantern last, so the pattern strip shows the lantern
  for (const room of [3, 2, 1, 0]) {
    const list = plan[room].slice().sort((p, q) => (p[0] === 'lantern') - (q[0] === 'lantern'));
    for (const [t, x, y] of list) {
      await pg.evaluate(([r, tt, xx, yy]) => { const c = window.__game.core, g = c.ui.grid, B = c.cfg.BUILD_TILE; c.G.buildRoom = r; c.G.tool = c.TOOLS.indexOf(tt); c.queueTap(g.ox + (xx + 0.5) * B, g.oy + (yy + 0.5) * B); }, [room, t, x, y]);
      await pg.waitForTimeout(140);
    }
  }
  const placed = await pg.evaluate(() => { const c = window.__game.core, G = c.G; return c.layouts.map((L) => L.shape + ':' + L.np + (c.layoutOk(L) ? '' : '!')).join(' ') + ' cruelty ' + G.cruelty + '/' + G.budget + ' tool ' + c.TOOLS[G.tool]; });
  log.push('placed ' + placed);
  await pg.waitForTimeout(400);
  // hover a grid tile so the lantern's attack pattern shows
  const hov = await pg.evaluate(() => { const c = window.__game.core, g = c.ui.grid, B = c.cfg.BUILD_TILE, cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), k = r.width / 416;
    for (let y = 2; y < 11; y++) for (let x = 6; x < 20; x++) if (c.legalAt ? c.legalAt(0, 'lantern', x, y) : true) return [r.left + (g.ox + (x + 0.5) * B) * k, r.top + (g.oy + (y + 0.5) * B) * k];
    return [r.left + (g.ox + 12.5 * B) * k, r.top + (g.oy + 6.5 * B) * k]; });
  await pg.mouse.move(hov[0], hov[1]); await pg.waitForTimeout(700);
  await shot('03_build_screen.png');
  // Test on Hero, spoiler-free: the dummy Hero as a trap gets him
  await pg.evaluate(() => { window.__h0 = 0; window.__game.core.goNext('testGo'); });
  // (2026-12-11: the test is running first, then a hit while it still runs; leaving the test is no longer taken as the moment to shoot)
  await pg.waitForFunction(() => window.__game.core.G.state === 'test', null, { timeout: 15000, polling: 30 }).catch(() => log.push('test never started'));
  await pg.waitForFunction(() => { const G = window.__game.core.G; return G.state === 'test' && G.testHits > 0; }, null, { timeout: 30000, polling: 30 }).catch(() => log.push('no test hit'));
  await freeze(); await pg.waitForTimeout(200); await shot('08_test_on_hero.png'); await run();
  await pg.keyboard.press('Escape'); await pg.waitForTimeout(700); await pg.evaluate(() => { window.__game.core.G.cardT = 9; }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
  await pg.evaluate(() => window.__game.core.lockBuild());
  await pg.waitForFunction(() => window.__game.core.G.scene >= 0, null, { timeout: 8000 }).catch(() => log.push('no ambush scene'));
  await pg.waitForTimeout(5200);
  await shot('04_ambush.png');
  await pg.waitForFunction(() => window.__game.core.G.scene < 0, null, { timeout: 20000 }).catch(() => log.push('scene still on'));
  for (let i = 0; i < 6 && !(await pg.evaluate(() => window.__game.core.G.state === 'room')); i++) { await pg.evaluate(() => { window.__game.core.G.cardT = 9; }); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
  log.push('state ' + await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind));
  await pg.evaluate(() => { const c = window.__game.core; c.G.tut = -1; });
  // walk in a little so the player is in the room, not the doorway
  await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(1500); await pg.keyboard.up('ArrowRight');
  await pg.waitForTimeout(300); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(90); await freeze(); await pg.waitForTimeout(200);
  await shot('05_chamber.png');
  await run();
  for (const [k, n] of [['remix', '06_remix_chamber.png'], ['boss2', '07_throne_boss.png']]) {
    await pg.evaluate((kk) => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== kk) i++; c.G.ci = i - 1; c.goNext('next'); c.G.tut = -1; }, k);
    await pg.waitForTimeout(2600); await freeze(); await pg.waitForTimeout(200);
    log.push(n + ' ' + await pg.evaluate(() => window.__game.core.room.kind + ' hearts ' + window.__game.core.G.hearts));
    await shot(n); await run();
  }
  log.push('errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''));
  console.log(log.join('\n'));
  await browser.close();
})().catch((e) => { console.log('RUNNER ' + (e && e.stack || e)); process.exit(1); });

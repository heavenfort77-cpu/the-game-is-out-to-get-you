// Panel play of the served release: desktop fresh-player path + a real-time climb, then phone landscape with touch.
// Usage: node panel_play.js <url> <outDir>
const path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const URL = process.argv[2], OUT = process.argv[3];
const log = (s) => console.log(s);
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  // ---------- desktop ----------
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    const shot = (n) => pg.screenshot({ path: path.join(OUT, n) });
    const ev = (f, a) => pg.evaluate(f, a);
    const t0 = Date.now(); await pg.goto(URL);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 20000 });
    log('desktop splash after ' + (Date.now() - t0) + ' ms');
    await pg.waitForTimeout(500); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 5000 });
    await pg.keyboard.press('Enter');
    const ti = Date.now();
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 30000 }).catch(() => log('intro idx timeout'));
    log('intro to full line ' + (Date.now() - ti) + ' ms');
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 });
    await pg.waitForTimeout(1500);
    log('build tutorial: ' + JSON.stringify(await ev(() => { const G = window.__game.core.G; return { tut: G.tut, tutOn: G.tutOn, budget: G.budget }; })));
    await shot('p01_build_first.png');
    // place like a player: tap legal tiles per room (found first, as a player tries tiles), lantern + spikes + turret + skeleton + tar + laser
    const plan = await ev(() => {
      const c = window.__game.core, G = c.G, kinds = ['spike', 'lantern', 'turret', 'skeleton', 'tar', 'laser', 'glyph'], out = [];
      for (let room = 0; room < G.nRooms; room++) { const L = c.layouts[room], got = [];
        for (let pi = 0; pi < kinds.length; pi++) { const t = kinds[(pi + room) % kinds.length];
          for (let k = 0; k < 338; k++) { const idx = (k * 37 + room * 55) % 338, x = idx % 26, y = (idx / 26) | 0; if (x < 3 || x > 22) continue; const np = L.np;
            if (c.placeAt(room, t, x, y) === '' && L.np > np) { if (L.pieces[L.np - 1].ok) { got.push([t, x, y]); break; } c.placeAt(room, 'erase', x, y); } } }
        for (let i = got.length - 1; i >= 0; i--) c.placeAt(room, 'erase', got[i][1], got[i][2]); out.push(got); }
      return out; });
    for (let room = 0; room < plan.length; room++) for (const [t, x, y] of plan[room]) {
      await ev(([r, tt, xx, yy]) => { const c = window.__game.core, g = c.ui.grid, B = c.cfg.BUILD_TILE; c.G.buildRoom = r; c.G.tool = c.TOOLS.indexOf(tt); c.queueTap(g.ox + (xx + 0.5) * B, g.oy + (yy + 0.5) * B); }, [room, t, x, y]);
      await pg.waitForTimeout(120);
    }
    log('built: ' + await ev(() => { const c = window.__game.core; return c.layouts.slice(0, c.G.nRooms).map((L) => c.SHAPES[L.shape].name + ':' + L.np).join(' ') + ' cruelty ' + c.G.cruelty + '/' + c.G.budget; }));
    // Test on Hero once, as a fresh player would
    const toh = await ev(() => { const c = window.__game.core; return typeof c.startTest === 'function'; });
    await ev(() => window.__game.core.lockBuild());
    const ta = Date.now();
    await pg.waitForFunction(() => window.__game.core.G.scene >= 0, null, { timeout: 8000 }).catch(() => {});
    await pg.waitForTimeout(4000); await shot('p02_ambush.png');
    await pg.waitForFunction(() => window.__game.core.G.scene < 0, null, { timeout: 25000 }).catch(() => log('scene stuck'));
    log('ambush scene ' + (Date.now() - ta) + ' ms');
    await pg.waitForTimeout(500); await shot('p03_betrayal_card.png');
    log('card: ' + JSON.stringify(await ev(() => window.__game.core.G.cardLines)).slice(0, 600));
    for (let i = 0; i < 6 && !(await ev(() => window.__game.core.G.state === 'room')); i++) { await pg.waitForTimeout(700); await pg.keyboard.press('Enter'); }
    // real-time climb: arrows toward the exit along the distance field, E when an enemy is close, Space now and then
    const held = new Set();
    const setKeys = async (want) => { for (const k of [...held]) if (!want.includes(k)) { await pg.keyboard.up(k); held.delete(k); } for (const k of want) if (!held.has(k)) { await pg.keyboard.down(k); held.add(k); } };
    const tc = Date.now(); let lastT = -1, frozen = 0, tutLog = [], lastCi = -1, rooms = [], deaths = 0, card = null, hitsLog = [];
    while (Date.now() - tc < (+process.env.CLIMB_MS || 150000)) {
      const s = await ev(() => { const c = window.__game.core, G = c.G, p = c.player, C = c.cfg.COLS; if (G.state !== 'room') return { st: G.state };
        const tx = Math.floor(p.x / 16), ty = Math.floor(p.y / 16), d = c.distField; let best = d[ty * C + tx], bx = 0, by = 0;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const v = d[(ty + dy) * C + tx + dx]; if (v >= 0 && (best < 0 || v < best)) { best = v; bx = dx; by = dy; } }
        let near = 0; for (const e of c.enemies) if (e.on && Math.hypot(e.x - p.x, e.y - p.y) < 36) near = 1;
        if (!c.room.exitOpen) { let gd = 1e9, g = null; for (const e of c.enemies) if (e.on && e.guard) { const dd = Math.hypot(e.x - p.x, e.y - p.y); if (dd < gd) { gd = dd; g = e; } }
          if (g) { const ex = Math.floor(g.x / 16), ey = Math.floor(g.y / 16); let bd = 1e9; bx = 0; by = 0;
            for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (c.solid(tx + dx, ty + dy)) continue; const v = Math.abs(ex - tx - dx) + Math.abs(ey - ty - dy); if (v < bd) { bd = v; bx = dx; by = dy; } }
            if (gd < 30) { bx = 0; by = 0; p.fx = Math.sign(g.x - p.x); p.fy = Math.abs(g.y - p.y) > Math.abs(g.x - p.x) ? Math.sign(g.y - p.y) : 0; if (p.fy) p.fx = 0; near = 1; } } }
        return { st: 'room', ci: G.ci, kind: c.room.kind, t: c.room.t, hearts: G.hearts, bx, by, near, open: c.room.exitOpen, guards: c.room.guards }; });
      if (s.st !== 'room') {
        await setKeys([]);
        if (s.st === 'card' || s.st === 'over' || s.st === 'dead') { card = await ev(() => ({ st: window.__game.core.G.state, lines: window.__game.core.G.cardLines })); if (!/climb back|next/i.test(JSON.stringify(card.lines))) { deaths++; await shot('p05_death_card_' + deaths + '.png'); log('card ' + JSON.stringify(card).slice(0, 700)); if (deaths >= 2) break; } await pg.waitForTimeout(800); await pg.keyboard.press('Enter'); await pg.waitForTimeout(600); }
        else { await pg.waitForTimeout(300); await pg.keyboard.press('Enter'); }
        continue;
      }
      if (s.ci !== lastCi) { rooms.push(s.kind + '@' + ((Date.now() - tc) / 1000).toFixed(0) + 's h' + s.hearts + ' g' + s.guards); lastCi = s.ci; if (rooms.length === 2) await shot('p04_climb_room2.png'); }
      // a frozen room clock = a tutorial step waiting: try E first (keyboard player), then a click
      if (s.t === lastT) { frozen++; if (frozen === 8) { const b = await ev(() => window.__game.core.G.tut); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(400); const a = await ev(() => [window.__game.core.G.tut, +window.__game.core.room.t.toFixed(2)]); tutLog.push('E: tut ' + b + '->' + a[0] + ' t ' + a[1]); }
        if (frozen === 20) { const b = await ev(() => window.__game.core.G.tut); await pg.mouse.click(640, 400); await pg.waitForTimeout(400); const a = await ev(() => [window.__game.core.G.tut, +window.__game.core.room.t.toFixed(2)]); tutLog.push('click: tut ' + b + '->' + a[0] + ' t ' + a[1]); frozen = 0; } }
      else frozen = 0;
      lastT = s.t;
      const want = []; if (s.bx > 0) want.push('ArrowRight'); if (s.bx < 0) want.push('ArrowLeft'); if (s.by > 0) want.push('ArrowDown'); if (s.by < 0) want.push('ArrowUp');
      await setKeys(want);
      if (s.near) await pg.keyboard.press('KeyE');
      await pg.waitForTimeout(80);
    }
    await setKeys([]);
    await shot('p06_stall.png');
    log('stall ' + JSON.stringify(await ev(() => { const c = window.__game.core, p = c.player; return { p: [+(p.x / 16).toFixed(1), +(p.y / 16).toFixed(1)], shape: c.room.layout, t: +c.room.t.toFixed(1), open: c.room.exitOpen, guards: c.room.guards,
      en: c.enemies.filter((e) => e.on).map((e) => e.type + (e.guard ? 'G' : '') + '@' + (e.x / 16).toFixed(1) + ',' + (e.y / 16).toFixed(1) + ' hp' + e.hp + ' st' + e.st + ' own ' + e.owner) }; })));
    log('tutorial waits: ' + tutLog.slice(0, 12).join(' | ')); log('climb rooms: ' + rooms.join(', ') + ' | deaths ' + deaths + ' | wall ' + ((Date.now() - tc) / 1000).toFixed(0) + ' s');
    log('stats ' + JSON.stringify(await ev(() => { const G = window.__game.core.G; return { hits: G.climbHits, last: G.lastName, state: G.state, frames: window.__game.stats.frames }; })));
    log('desktop errors ' + errs.length + (errs.length ? ' ' + errs.slice(0, 4).join(' | ') : ''));
    await ctx.close();
  }
  // ---------- phone landscape, touch ----------
  if (!process.env.NOPHONE) {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await pg.goto(URL);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 20000 });
    await pg.waitForTimeout(500); await pg.touchscreen.tap(422, 195);
    const menu = await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 5000 }).then(() => true, () => false);
    await pg.waitForTimeout(400); await pg.screenshot({ path: path.join(OUT, 'p10_phone_menu.png') });
    log('phone menu ' + menu + ' music ' + JSON.stringify(await pg.evaluate(() => window.__game.music ? window.__game.music() : null)).slice(0, 120));
    await pg.evaluate(() => { const c = window.__game.core; c.goNext('build'); });
    await pg.waitForTimeout(800); await pg.screenshot({ path: path.join(OUT, 'p11_phone_build.png') });
    await pg.evaluate(() => { const c = window.__game.core; c.G.tut = -1; c.lockBuild(); });
    await pg.waitForFunction(() => window.__game.core.G.scene < 0 && !window.__game.core.G.lockPend, null, { timeout: 30000 }).catch(() => {});
    for (let i = 0; i < 6 && !(await pg.evaluate(() => window.__game.core.G.state === 'room')); i++) { await pg.evaluate(() => { window.__game.core.G.cardT = 9; }); await pg.touchscreen.tap(422, 195); await pg.waitForTimeout(500); }
    await pg.waitForTimeout(1500); await pg.screenshot({ path: path.join(OUT, 'p12_phone_climb.png') });
    log('phone state ' + await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind) + ' errors ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
    // portrait: rotate prompt
    await pg.setViewportSize({ width: 390, height: 844 }); await pg.waitForTimeout(600);
    await pg.screenshot({ path: path.join(OUT, 'p13_phone_portrait.png') });
    await ctx.close();
  }
  await browser.close();
})().catch((e) => { console.log('RUNNER ' + (e && e.stack || e)); process.exit(1); });

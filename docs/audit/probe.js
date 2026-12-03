// Audit probe (read-only): runs the SHIPPED build (index.html, all switches as shipped) in Chrome and reports what each
// build-screen input really does. Prints one line per probe. usage: node probe.js <game.html>
const { chromium } = require(process.env.PW || 'playwright');
const GAME = process.argv[2];
(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const out = (k, v) => console.log(k + ' | ' + (typeof v === 'string' ? v : JSON.stringify(v)));
  async function open(phone, front) {
    const ctx = await browser.newContext(phone ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : { viewport: { width: 1248, height: 624 } });
    if (!front) await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto('file://' + GAME);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    const b = await pg.locator('canvas').boundingBox();
    const css = (x, y) => [b.x + x * b.width / 416, b.y + y * b.height / 208];
    return { pg, ctx, errs, css };
  }
  const S = (pg) => pg.evaluate(() => { const c = window.__game.core, G = c.G, L = c.layouts[G.buildRoom];
    return { st: G.state, room: G.buildRoom + 1, np: c.layouts.slice(0, G.nRooms).map((l) => l.np).join(','), npl: L.npl, tut: G.tut, msg: G.buildMsg, kind: G.choiceKind, tool: c.TOOLS[G.tool],
      pcs: L.pieces.slice(0, L.np).map((p) => p.type + '@' + p.c + ',' + p.r + ':' + p.dir).join(' ') }; });
  // a fresh shipped build screen; shape 0 in every room; tutorial off unless asked
  const fresh = (pg, tut) => pg.evaluate((t) => { const c = window.__game.core; c.G.tutOn = !!t; c.G.tutDone = 0; c.G.cycle = 1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.G.uiVersion++; window.__taps = []; if (!c.__w) { c.__w = 1; const q = c.queueTap; c.queueTap = function (x, y) { window.__taps.push(Math.round(x) + ',' + Math.round(y)); return q(x, y); }; } }, tut);
  const tileXY = (pg, cc, r, dy) => pg.evaluate(([cc, r, dy]) => { const g = window.__game.core.ui.grid, BT = window.__game.core.cfg.BUILD_TILE; return [g.ox + (cc + 0.5) * BT, g.oy + (r + 0.5) * BT + (dy || 0)]; }, [cc, r, dy]);
  const setTool = (pg, t) => pg.evaluate((tt) => { const c = window.__game.core; c.G.tool = c.TOOLS.indexOf(tt); if (c.G.tool < 12) c.G.cat = c.G.tool >> 2; c.G.uiVersion++; }, t);
  // fill room 1 to 8 pieces with skeletons (budget lifted for the fill, then restored), keeping one spike and one turret at known tiles
  const fillRoom = (pg) => pg.evaluate(() => { const c = window.__game.core, G = c.G, L = c.layouts[0], b0 = G.budget; G.budget = 999;
    const put = (t) => { for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (c.fits(L, t, x, r) && c.placeAt(0, t, x, r) === '') return [x, r]; return null; };
    const sp = put('spike'), tu = put('turret'); while (L.np < c.cfg.MAX_PIECES) if (!put('skeleton')) break; G.budget = b0; c.recalcCruelty && c.recalcCruelty(); G.uiVersion++; return { sp, tu, np: L.np }; });
  const emptyTile = (pg) => pg.evaluate(() => { const c = window.__game.core, L = c.layouts[c.G.buildRoom];
    for (let r = 3; r < 10; r++) for (let x = 4; x < 22; x++) if (c.fits(L, 'skeleton', x, r) && c.fits(L, 'skeleton', x, r - 1)) return [x, r]; return null; });

  // ---------- phone ----------
  {
    const P = await open(true), pg = P.pg;
    const tap = async (x, y) => { const q = P.css(x, y); await pg.touchscreen.tap(q[0], q[1]); await pg.waitForTimeout(250); };
    // P1 (own page, real front end so her lines are prepared): new player taps through splash / START / intro to the build screen,
    // then, with her line 1 up, taps the middle of her box (where a player taps to move her on)
    {
      const F = await open(true, true), fp = F.pg;
      const ftap = async (x, y) => { const q = F.css(x, y); await fp.touchscreen.tap(q[0], q[1]); await fp.waitForTimeout(700); };
      for (let i = 0; i < 25; i++) { const st = await fp.evaluate(() => window.__game.core.G.state); if (st === 'build') break; await ftap(208, 104); }
      await fp.waitForTimeout(800);
      const st0 = await S(fp);
      const hk = await fp.evaluate(() => { const t = window.__game.tut(); return { boxY: t.boxY, rect: t.rect, nl: t.b[t.line] ? 2 : 1 }; });
      const by = hk.boxY + Math.round((14 + 15 * hk.nl) / 2);
      await ftap(208, by);
      const st1 = await S(fp);
      out('P1 phone, real front end, her build line ' + (st0.tut + 1) + ' up, tap centre of her box', { box: 'top ' + hk.boxY + ', tapped y ' + by + ', target ' + JSON.stringify(hk.rect), before: 'np ' + st0.np + ' line ' + (st0.tut + 1) + ' tool ' + st0.tool, after: 'np ' + st1.np + ' line ' + (st1.tut + 1) + ' msg ' + st1.msg, pieces: st1.pcs, err: await fp.evaluate(() => window.__game.getError()) });
      await F.ctx.close();
    }
    // P2: full room 1; Skeleton picked; tap ON the spike grid (centre tile) and ON a skeleton
    await fresh(pg, false);
    const f = await fillRoom(pg);
    await setTool(pg, 'skeleton');
    let a = await S(pg); let xy = await tileXY(pg, f.sp[0], f.sp[1]); await tap(xy[0], xy[1]); let z = await S(pg);
    out('P2a phone, room full, Skeleton picked, tap on own Spike Grid centre', { fill: f, before: 'room ' + a.room, after: 'room ' + z.room + ' msg ' + z.msg + ' np ' + z.np });
    await pg.evaluate(() => { window.__game.core.G.buildRoom = 0; window.__game.core.G.buildMsg = ''; });
    const sk = await pg.evaluate(() => { const L = window.__game.core.layouts[0]; for (let i = 0; i < L.np; i++) if (L.pieces[i].type === 'skeleton') return [L.pieces[i].c, L.pieces[i].r]; });
    xy = await tileXY(pg, sk[0], sk[1]); await tap(xy[0], xy[1]); z = await S(pg);
    out('P2b phone, room full, Skeleton picked, tap on own Skeleton ' + sk, { after: 'room ' + z.room + ' msg ' + z.msg + ' np ' + z.np });
    // P3: full room, Pillar picked, tap on the turret: turns?
    await pg.evaluate(() => { window.__game.core.G.buildRoom = 0; window.__game.core.G.buildMsg = ''; });
    await setTool(pg, 'pillar');
    a = await S(pg); xy = await tileXY(pg, f.tu[0], f.tu[1]); await tap(xy[0], xy[1]); z = await S(pg);
    const d = (s) => (s.pcs.split(' ').find((q) => q.startsWith('turret')) || '');
    out('P3 phone, room full, Pillar picked, tap on turret', { before: d(a), after: d(z), room: z.room, msg: z.msg, npl: z.npl });
    // P4: touch pointercancel after a pointerdown on an empty tile (system gesture / scroll steals the touch)
    await fresh(pg, false);
    const e = await emptyTile(pg); xy = await tileXY(pg, e[0], e[1]);
    a = await S(pg);
    await pg.evaluate(([x, y]) => { const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), k = r.width / 416, o = { pointerId: 77, pointerType: 'touch', clientX: r.left + x * k, clientY: r.top + y * k, bubbles: true, isPrimary: true };
      cv.dispatchEvent(new PointerEvent('pointerdown', o)); window.dispatchEvent(new PointerEvent('pointercancel', o)); }, xy);
    await pg.waitForTimeout(250); z = await S(pg);
    out('P4 phone, pointerdown then pointercancel (no lift-off) on empty floor ' + e, { before: a.np, after: z.np, pieces: z.pcs });
    // P5: top grid row: finger on row 1 and finger on row 2 (centres)
    await fresh(pg, false); await setTool(pg, 'tesla');
    const top = await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[0]; for (let x = 4; x < 22; x++) if (c.fits(L, 'tesla', x, 1) && c.fits(L, 'tesla', x, 2) && c.fits(L, 'tesla', x, 3)) return x; return -1; });
    xy = await tileXY(pg, top, 1); await tap(xy[0], xy[1]); const r1 = (await S(pg)).pcs;
    await fresh(pg, false); await setTool(pg, 'tesla');
    xy = await tileXY(pg, top, 2); await tap(xy[0], xy[1]); const r2 = (await S(pg)).pcs;
    xy = await tileXY(pg, top, 3); await tap(xy[0], xy[1]); const r3 = (await S(pg)).pcs;
    out('P5 phone, Tesla picked, finger on rows 1 / 2 / 3 of column ' + top, { row1: r1, row2: r2, 'row3 after row2': r3 });
    // P6: full room 1, a tap on empty floor: ghost colour under the finger vs what the tap does
    await fresh(pg, false); await fillRoom(pg); await setTool(pg, 'tar');
    const e2 = await emptyTile(pg); xy = await tileXY(pg, e2[0], e2[1]);
    const q = P.css(xy[0], xy[1]);
    await pg.evaluate(([x, y]) => { const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), k = r.width / 416, o = { pointerId: 78, pointerType: 'touch', clientX: r.left + x * k, clientY: r.top + y * k, bubbles: true, isPrimary: true };
      cv.dispatchEvent(new PointerEvent('pointerdown', o)); }, xy);
    const ghost = await pg.evaluate(() => ({ ok: window.__game.core.G.ghostOk, c: window.__game.core.G.hc, r: window.__game.core.G.hr }));
    await pg.evaluate(([x, y]) => { const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), k = r.width / 416, o = { pointerId: 78, pointerType: 'touch', clientX: r.left + x * k, clientY: r.top + y * k, bubbles: true, isPrimary: true };
      window.dispatchEvent(new PointerEvent('pointerup', o)); }, xy);
    await pg.waitForTimeout(250); z = await S(pg);
    out('P6 phone, room full, Tar picked, finger on empty floor ' + e2, { ghost: ghost.ok ? 'green' : 'red', ghostTile: ghost.c + ',' + ghost.r, after: 'room ' + z.room + ' msg ' + z.msg });
    // P7: every room full, tap on a pillar with Spike picked: which message
    await fresh(pg, false);
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.budget = 999; for (let k = 0; k < G.nRooms; k++) { const L = c.layouts[k]; for (let r = 2; r < 10 && L.npl < 1; r++) for (let x = 4; x < 22 && L.npl < 1; x++) c.placeAt(k, 'pillar', x, r);
      for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (L.np < 8 && c.fits(L, 'skeleton', x, r)) c.placeAt(k, 'skeleton', x, r); } G.uiVersion++; });
    const pil = await pg.evaluate(() => { const p = window.__game.core.layouts[0].pillars[0]; return [p.c, p.r]; });
    await setTool(pg, 'spike'); await pg.evaluate(() => { window.__game.core.G.buildRoom = 0; });
    xy = await tileXY(pg, pil[0], pil[1], 18); await tap(xy[0], xy[1]); z = await S(pg);
    out('P7 phone, every room full, Spike picked, lifted tap lands on a pillar ' + pil, { np: z.np, room: z.room, msg: z.msg });
    out('phone page errors', P.errs.length ? P.errs.slice(0, 3) : 'none');
    await P.ctx.close();
  }
  // ---------- desktop ----------
  {
    const D = await open(false), pg = D.pg;
    const at = (x, y) => D.css(x, y);
    // D1: mouse down on LOCK & ARM, drag onto the grid, release there
    await fresh(pg, false); await setTool(pg, 'skeleton');
    const ui = await pg.evaluate(() => window.__game.core.ui);
    const e = await emptyTile(pg); let xy = await tileXY(pg, e[0], e[1]);
    let a = await S(pg);
    let q = at(ui.lock.x + 40, ui.lock.y + 12); await pg.mouse.move(q[0], q[1]); await pg.mouse.down();
    q = at(xy[0], xy[1]); await pg.mouse.move(q[0], q[1], { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(200);
    let z = await S(pg);
    out('D1 desktop, press on LOCK & ARM, drag to empty floor ' + e + ', release', { before: a.st + ' np ' + a.np, after: z.st + ' np ' + z.np + ' kind ' + z.kind });
    // D2: press on the grid, drag onto LOCK & ARM, release
    await fresh(pg, false);
    q = at(xy[0], xy[1]); await pg.mouse.move(q[0], q[1]); await pg.mouse.down();
    q = at(ui.lock.x + 40, ui.lock.y + 12); await pg.mouse.move(q[0], q[1], { steps: 5 }); await pg.mouse.up(); await pg.waitForTimeout(200);
    z = await S(pg);
    out('D2 desktop, press on floor, drag to LOCK & ARM, release', { after: z.st + ' kind ' + z.kind + ' np ' + z.np });
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(100);
    // D3: right click on empty floor
    await fresh(pg, false); await setTool(pg, 'skeleton');
    q = at(xy[0], xy[1]); await pg.mouse.click(q[0], q[1], { button: 'right' }); await pg.waitForTimeout(200);
    const cm = await pg.evaluate(() => { const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true }); return document.querySelector('canvas').dispatchEvent(ev) ? 'menu not prevented' : 'menu prevented'; });
    z = await S(pg);
    out('D3 desktop, right click on empty floor', { np: z.np, pieces: z.pcs, contextmenu: cm });
    // D4: keys on the build screen: Esc, P, Space, E, 1-9
    await fresh(pg, false);
    const keys = ['Escape', 'KeyP', 'Space', 'KeyE', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9'], kr = [];
    for (const k of keys) { await pg.keyboard.press(k); await pg.waitForTimeout(80); const s = await S(pg); kr.push(k + '->' + s.st + '/' + s.tool + (s.kind ? '/' + s.kind : '')); }
    out('D4 desktop build keys (tutorial off)', kr.join(' '));
    // D5: test running: Esc, P, Space, E, a digit, a click
    const tk = [];
    for (const k of ['Escape', 'KeyP', 'Digit3', 'Space', 'KeyE', 'Enter', 'click']) {
      await fresh(pg, false); await pg.evaluate(() => { const c = window.__game.core; for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (c.layouts[0].np < 1) c.placeAt(0, 'spike', x, r); c.startTest(); });
      await pg.waitForTimeout(300);
      if (k === 'click') { const m = at(208, 100); await pg.mouse.click(m[0], m[1]); } else await pg.keyboard.press(k);
      await pg.waitForTimeout(150); tk.push(k + '->' + (await S(pg)).st);
    }
    out('D5 desktop keys during TEST ON HERO (state after one press)', tk.join(' '));
    // D6: test confirm window: Esc, Space; lock window: Space with half the budget spent, tap outside both buttons
    await fresh(pg, false); await pg.evaluate(() => { const c = window.__game.core; for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (c.layouts[0].np < 1) c.placeAt(0, 'spike', x, r); });
    q = at(ui.test.x + 50, ui.test.y + 15); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(600); const t0 = await S(pg);
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(100); const t1 = await S(pg);
    q = at(ui.test.x + 50, ui.test.y + 15); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(600); await pg.keyboard.press('Space'); await pg.waitForTimeout(100); const t2 = await S(pg);
    out('D6a desktop TEST window: open / Esc / Space', [t0.st + ' ' + t0.kind, t1.st, t2.st]);
    await fresh(pg, false); await pg.evaluate(() => { const c = window.__game.core; c.G.budget = 60; c.G.cruelty = 30; });
    q = at(ui.lock.x + 40, ui.lock.y + 12); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(600); const l0 = await pg.evaluate(() => window.__game.core.G.choice);
    q = at(208, 40); await pg.mouse.click(q[0], q[1]); await pg.waitForTimeout(100); const l1 = await S(pg);
    await pg.keyboard.press('Space'); await pg.waitForTimeout(150); const l2 = await S(pg);
    out('D6b desktop LOCK window at half spent: default / click outside buttons / Space', ['choice ' + l0, l1.st + ' ' + l1.kind, l2.st + ' ' + l2.kind]);
    out('desktop page errors', D.errs.length ? D.errs.slice(0, 3) : 'none');
    await D.ctx.close();
  }
  await browser.close();
})().catch((e) => { console.log('PROBE ERROR ' + e.message); process.exit(2); });

// E4c0 browser checks (frame cost, warm-up, no-rebuild, frame cap, pixel-font cards, phone TEST tap). Called from tests/ui_checks.js.
// Each fails cleanly on game_before_E4c0.html (no stats.draws, setFrameCap, warm, cardFit or layers hooks).
const fs = require('fs');
const path = require('path');

const BT = 14;
const PIECES = [['spike', 6, 5], ['turret', 14, 2], ['lantern', 18, 4], ['skeleton', 12, 6], ['saw', 8, 9]];
const PINNED = () => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const raf = (pg, n) => pg.evaluate((n) => new Promise((r) => { let i = 0; const f = () => (++i >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n || 3);
const shot = (pg) => pg.locator('canvas').screenshot();
// 3js2 (owner 2026-12-06 pick (a)): the drawn canvas pixels as a PNG (a GL build under tests/gl_harness.js reads its kept GL frame)
const cvShot = (pg) => pg.evaluate(() => { const cv = document.querySelector('canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').putImageData(d, 0, 0); return t.toDataURL('image/png').slice(22); }).then((b) => Buffer.from(b, 'base64'));
const ready = (pg) => pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && (!window.__game.art || window.__game.art().state !== 'loading') && (!window.__game.ui || window.__game.ui().state !== 'loading'), null, { timeout: 15000 });

module.exports = async function e4c0Checks(o, stage, tmp) {
  const { browser, errors, check, GAME, pixelDiff } = o;
  const src = fs.readFileSync(GAME, 'utf8');
  const befPath = path.join(path.dirname(GAME), 'game_before_E4c0.html');
  // url: a file path (file://) or an http URL (same origin: the cached layers can be read back for the stale-cache check)
  // blocked: a page with an asset left out on purpose (its "Failed to load resource" lines are expected, as in the E4b blocked check)
  async function open(file, opts, inits, blocked) {
    const ctx = await browser.newContext(opts || { viewport: { width: 1248, height: 624 } });
    for (const s of inits || []) await ctx.addInitScript(s);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !(blocked && /Failed to load resource/.test(m.text()))) errors.push(m.text()); });
    await pg.goto(/^http/.test(file) ? file : 'file://' + file);
    await ready(pg);
    return pg;
  }
  const diff = async (a, b) => (a.equals(b) ? 0 : pixelDiff(browser, a, b));

  // ---- 1. render on change: draws over 3 s on the static screens (title, build idle, card, paused), loop frames still run ----
  {
    const pg = await open(GAME);
    const cnt = async (ms) => { const a = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws]); await pg.waitForTimeout(ms); const b = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws]); return [b[0] - a[0], b[1] - a[1]]; };
    const res = {};
    await pg.waitForTimeout(300);
    res.title = await cnt(3000);
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.core.G.state === 'build');
    await pg.waitForTimeout(300);
    res.build = await cnt(3000);
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } G.uiVersion++; });
    await pg.keyboard.press('Enter');
    // probe1 (CI 64, 65: this wait timed out on the runner, never here): on a timeout, print what the game was doing, then fail as before
    try { await pg.waitForFunction(() => window.__game.core.G.state === 'card'); } catch (e) {
      console.log('E4C0 DIAG ' + JSON.stringify(await pg.evaluate(() => { const c = window.__game.core, G = c.G; return { state: G.state, tut: G.tut, tutOn: G.tutOn, choice: G.choiceKind, msg: G.buildMsg, np: c.layouts.map((L) => L.np), ok: c.layouts.map((L) => c.layoutOk(L)), focus: document.hasFocus(), active: document.activeElement && document.activeElement.tagName, frames: window.__game.stats.frames }; })));
      throw e;
    }
    // ask1: Enter opens the LOCK & ARM window first; 1 + Enter sends him in, and the betrayal card is the static card measured below
    if (await pg.evaluate(() => window.__game.core.G.choiceKind === 'lock')) {
      await pg.waitForTimeout(500); await pg.keyboard.press('Digit1'); await pg.keyboard.press('Enter');
      await pg.waitForFunction(() => window.__game.core.G.state === 'card' && window.__game.core.G.choiceKind === '');
    }
    await pg.waitForTimeout(600);
    res.card = await cnt(3000);
    // audit1 (shipped settings): the betrayal is up to 3 short cards (kid1); Enter through them
    await require('./wait_util.js').enterUntil(pg, 'room', 40);
    await pg.waitForFunction(() => window.__game.core.G.state === 'room');
    await pg.evaluate(() => { window.__game.core.player.inv = 99; });
    await pg.keyboard.press('KeyP');
    await pg.waitForTimeout(300);
    res.paused = await cnt(3000);
    await pg.keyboard.press('KeyP'); await pg.waitForTimeout(200);
    const live = await cnt(1000);
    const k = await pg.evaluate(() => window.__game.k ? window.__game.k() : 0);
    // build: the preview's beat flips twice per 2.4 s beat -> at most 4 flips in 3 s, plus 2
    const ok = res.title && res.title[1] <= 2 && res.card[1] <= 2 && res.paused[1] <= 2 && res.build[1] <= 6 && ['title', 'build', 'card', 'paused'].every((s) => res[s][0] >= 120) && live[1] >= live[0] - 2 && k === 2;
    check('E4c0 render on change: static screens draw only on change over 3 s (draws/frames title ' + res.title.join('/') + ', build idle ' + res.build.join('/') + ', card ' + res.card.join('/') + ', paused ' + res.paused.join('/') + '; live room ' + live.join('/') + '), k ' + k,
      ok, JSON.stringify({ res, live, k }));
    await pg.context().close();
  }

  // ---- 2. same pixels as game_before_E4c0.html (item 1-3, 5: no look change): build idle, hover and placement path, plain, paused,
  // dash refilling, 1 heart, boss1 with the Hero bar at 60 %; phone: touch strip at rest and with the stick held. Then a context
  // restore (full rebuild of every cache) must give the same pixels as the fresh page ----
  // 3js2: the same 832 x 416 pixels on a 2D and a WebGL canvas, no game: screenshot diff per viewport (reported with the phone scenes)
  async function compositorControl() {
    const f = path.join(__dirname, 'compositor_control.html'), r = [];
    for (const [n, opts] of [['desktop', { viewport: { width: 1248, height: 624 } }], ['phone', PHONE]]) {
      const ctx = await browser.newContext(opts), pg = await ctx.newPage();
      await pg.goto('file://' + f); await pg.waitForFunction(() => window.ready, null, { timeout: 10000 });
      await pg.evaluate(() => { document.getElementById('b').style.visibility = 'hidden'; }); const A = await pg.locator('#a').screenshot();
      await pg.evaluate(() => { document.getElementById('b').style.visibility = 'visible'; document.getElementById('a').style.visibility = 'hidden'; }); const B = await pg.locator('#b').screenshot();
      r.push(n + ' ' + await diff(A, B) + ' px'); await ctx.close();
    }
    return r.join(', ');
  }
  async function scenes(file, phone) {
    const pg = await open(file, phone ? PHONE : { viewport: { width: 1248, height: 624 } }, [PINNED]);
    const out = [], cvo = [];
    await pg.evaluate((pieces) => {
      const c = window.__game.core; window.__game.setTimeScale(0);
      c.G.state = 'build'; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      for (const [t, x, y] of pieces) c.placeAt(0, t, x, y);
      c.G.uiVersion++;
    }, PIECES);
    const hv = (cc, rr) => pg.evaluate(([cc, rr]) => { const c = window.__game.core, g = c.ui.grid; c.hover(g.ox + (cc + 0.5) * 14, g.oy + (rr + 0.5) * 14); }, [cc, rr]);
    if (!phone) {
      await raf(pg); out.push(await shot(pg));
      await pg.evaluate(() => { window.__game.core.G.tool = 1; window.__game.core.G.uiVersion++; });
      for (const [cc, rr] of [[10, 4], [11, 4], [16, 7], [10, 10]]) { await hv(cc, rr); await raf(pg); out.push(await shot(pg)); }
      await pg.evaluate(() => { const c = window.__game.core; c.placeAt(0, 'turret', 10, 4); c.G.uiVersion++; });
      await hv(10, 4); await raf(pg); out.push(await shot(pg));
      await pg.evaluate(() => { const c = window.__game.core; c.placeAt(0, 'turret', 10, 4); c.G.uiVersion++; c.G.tool = 0; c.G.uiVersion++; });
      await hv(9, 10); await raf(pg); out.push(await shot(pg));
    }
    await pg.evaluate(() => {
      const c = window.__game.core; c.G.hc = -1; c.G.hr = -1;
      for (let r = 0; r < c.G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); }
      c.lockBuild(); c.goNext('climb');
      for (let n = 0; n < 90; n++) c.update(c.cfg.STEP);
      for (const q of [c.player, c.hero].concat(c.enemies, c.shots)) { q.px = q.x; q.py = q.y; }
    });
    // 3js1: game time frozen for the room scenes (both builds): the 3 frames before each shot ran 3 or 4 logic steps by wall clock
    // (room.t +0.05 or +0.0667 s in either build), so two builds could be shot at different moments (boss1 39528 px on the GL build)
    await pg.evaluate(() => window.__game.setTimeScale(0));
    if (phone) {
      const b = await pg.locator('canvas').boundingBox(), css = (x, y) => ({ x: b.x + x * b.width / 416, y: b.y + y * b.height / 208 });
      const p = css(150, 100); await pg.touchscreen.tap(p.x, p.y);
      await raf(pg); out.push(await shot(pg)); cvo.push(await cvShot(pg));
      const cdp = await pg.context().newCDPSession(pg), s0 = css(60, 150), s1 = css(80, 138);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: s0.x, y: s0.y, id: 1 }] });
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: s1.x, y: s1.y, id: 1 }] });
      await raf(pg); out.push(await shot(pg)); cvo.push(await cvShot(pg));
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await raf(pg);
    } else {
      await raf(pg); out.push(await shot(pg));
      await pg.evaluate(() => { window.__game.core.G.paused = true; }); await raf(pg); out.push(await shot(pg));
      await pg.evaluate(() => { const c = window.__game.core; c.G.paused = false; c.player.dashCd = 0.7; }); await raf(pg); out.push(await shot(pg));
      await pg.evaluate(() => { const c = window.__game.core; c.player.dashCd = 0; c.G.hearts = 1; }); await raf(pg); out.push(await shot(pg));
      await pg.evaluate(() => {
        const c = window.__game.core; let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== 'boss1') i++; c.G.ci = i - 1; c.goNext('next');
        for (let n = 0; n < 90; n++) c.update(c.cfg.STEP);
        c.hero.hp = c.hero.maxhp * 0.6;
        for (const q of [c.player, c.hero].concat(c.enemies, c.shots)) { q.px = q.x; q.py = q.y; }
      });
      await raf(pg); out.push(await shot(pg));
    }
    let restored = null, cvr = null;
    const isGL = await pg.evaluate(() => !!(window.__game.glx && window.__game.glx.isGL));
    // the page under test (E4e1: or its compared copy), not the old build
    if (!/_e4c0_before_cmp|game_before_E4c0/.test(file)) { await pg.evaluate(() => document.getElementById('c').dispatchEvent(new Event('contextrestored'))); await raf(pg); restored = await shot(pg); if (phone) cvr = await cvShot(pg); }
    await pg.context().close();
    return { out, restored, cvo, cvr, isGL };
  }
  {
    const names = ['build idle', 'hover 10,4', 'hover 11,4', 'hover 16,7', 'hover 10,10', 'turret placed', 'turned + spikes hover 9,10', 'plain', 'paused', 'dash refilling', '1 heart', 'boss1 bar 60%'];
    const pnames = ['phone touch at rest', 'phone stick held'];
    const res = [];
    let ctrl = 0, rest = [], pExp = pnames.length, ctlRep = '', backOk = true;
    const gscr = [];
    // E4e1 fix 5 (panel 3, game changed on purpose): the pause bar now names Esc; the compared copy shows the old pause text so the paused
    // scene still proves no other look change (the new text's fit is checked in tests/e4e1_checks.js)
    // E4e3: the new side with SPAWN_SAFE off; the old build with the new shapes and retuned values (tests/cmp_copy.js)
    const CMP = require('./cmp_copy.js');
    const cmpSrc = CMP.spawnOff(src.replace("paused: 'PAUSED (tap, P or Esc to resume)',", "paused: 'PAUSED (tap or P to resume)',"));
    const cmpFile = cmpSrc === src ? GAME : path.join(path.dirname(GAME), '_e4c0_cmp.html');
    if (cmpFile !== GAME) fs.writeFileSync(cmpFile, cmpSrc);
    const befCmp = path.join(path.dirname(GAME), '_e4c0_before_cmp.html');
    if (fs.existsSync(befPath)) fs.writeFileSync(befCmp, CMP.oldWithNew(fs.readFileSync(befPath, 'utf8'), src));
    if (fs.existsSync(befPath)) {
      const a = await scenes(cmpFile, false), b = await scenes(befCmp, false);
      for (let i = 0; i < names.length; i++) res.push(names[i] + ' ' + (a.out[i] && b.out[i] ? await diff(a.out[i], b.out[i]) : 'missing'));
      ctrl = b.out[0] && b.out[1] ? await diff(b.out[0], b.out[1]) : 0;
      rest.push(a.restored ? await diff(a.restored, b.out[b.out.length - 1]) : 'missing');
      // 3js2 (owner 2026-12-06 pick (a), docs/NEXT_SESSION.md "3js1"): at the phone's 2.81 screen px per canvas px Chrome composites a
      // WebGL canvas with another pixel phase than a 2D canvas (control page, no game: tests/compositor_control.html). A GL build's phone
      // scenes are proven as a chain: its drawn canvas pixels equal the Canvas2D path of the same file (CONFIG.GL.ON false, same buffer
      // size), and that Canvas2D screen equals the old build's screen (the assertion as before). GL screen vs old screen is reported.
      // A Canvas2D build has no GL block: the chain is the old assertion alone.
      const c2dSrc = cmpSrc.replace(/(  GL: \{\n[^\n]*\n\s*ON: )true,/, '$1false,');
      const c2dFile = c2dSrc === cmpSrc ? cmpFile : path.join(path.dirname(GAME), '_e4c0_cmp2d.html');
      if (c2dFile !== cmpFile) fs.writeFileSync(c2dFile, c2dSrc);
      const pa = await scenes(cmpFile, true), pc = c2dFile === cmpFile ? pa : await scenes(c2dFile, true), pb = await scenes(befCmp, true);
      if (c2dFile !== cmpFile) fs.unlinkSync(c2dFile);
      pExp = pa === pc ? pnames.length : 2 * pnames.length;
      for (let i = 0; i < pnames.length; i++) res.push(pnames[i] + (pa === pc ? ' ' : ' (Canvas2D screen) ') + (pc.out[i] && pb.out[i] ? await diff(pc.out[i], pb.out[i]) : 'missing'));
      if (pa !== pc) for (let i = 0; i < pnames.length; i++) res.push(pnames[i] + ' (GL vs Canvas2D drawn canvas px) ' + (pa.cvo[i] && pc.cvo[i] ? await diff(pa.cvo[i], pc.cvo[i]) : 'missing'));
      if (pa !== pc) for (let i = 0; i < pnames.length; i++) gscr.push(pnames[i] + ' ' + (pa.out[i] && pb.out[i] ? await diff(pa.out[i], pb.out[i]) : 'missing'));
      // the phone restore is taken after the stick is released: compare with the at-rest scene (GL build: its drawn canvas pixels)
      rest.push(pa === pc ? (pa.restored ? await diff(pa.restored, pb.out[0]) : 'missing') : (pa.cvr && pc.cvo[0] ? await diff(pa.cvr, pc.cvo[0]) : 'missing'));
      if (pa !== pc) { ctlRep = await compositorControl(); backOk = pa.isGL && !pc.isGL; }
    }
    if (cmpFile !== GAME) fs.unlinkSync(cmpFile);
    if (fs.existsSync(befCmp)) fs.unlinkSync(befCmp);
    const ok = res.length === names.length + pExp && res.every((s) => / 0$/.test(s)) && ctrl > 100 && rest.every((x) => x === 0) && backOk;
    check('E4c0 same pixels as game_before_E4c0.html at play size (desktop 1248x624, phone 844x390 dpr 3: ' + res.length + ' scenes; after a context restore ' + rest.join(', ') + ' px; control: hover changes ' + ctrl + ' px' + (gscr.length ? '; reported, not gated: GL phone screen vs old ' + gscr.join(', ') + ' px, compositor control ' + ctlRep : '') + ')', ok, res.join(' | ') + ' restore ' + rest.join(',') + (backOk ? '' : ' | phone backends not GL vs Canvas2D'));
  }

  // ---- 3. cached layers never show an old frame: after each invalidating event (N build edits and room visits, rotate, hover, resize,
  // orientation, frame cap, tab hidden and shown, room HUD values, pause, a new run in the same page) the screen and the cached layers
  // equal a full rebuild of every cache (context restore) ----
  {
    const root = path.dirname(GAME), MIME = { '.html': 'text/html', '.png': 'image/png', '.js': 'text/javascript' };
    const srv = require('http').createServer((q, s) => {
      if (q.url === '/favicon.ico') { s.writeHead(204); s.end(); return; }
      const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
      if (!f.startsWith(root) || !fs.existsSync(f)) { s.writeHead(404); s.end(); return; }
      s.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f));
    });
    await new Promise((r) => srv.listen(0, '127.0.0.1', r));
    const pg = await open('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME), null, [PINNED]);
    const bad = [], done = [];
    const hooks = await pg.evaluate(() => !!(window.__game.layers && window.__game.setFrameCap));
    async function same(tag) {
      if (!hooks) { if (!bad.length) bad.push('no layers / setFrameCap hook'); return; }
      await raf(pg);
      const s = await pg.evaluate(() => window.__game.core.G.state), keys = s === 'build' ? ['build0', 'build1'] : (s === 'room' || s === 'test' ? ['hud', 'room'] : ['card']);
      const a = await shot(pg), la = await pg.evaluate(() => window.__game.layers());
      await pg.evaluate(() => document.getElementById('c').dispatchEvent(new Event('contextrestored')));
      await raf(pg);
      const b = await shot(pg), lb = await pg.evaluate(() => window.__game.layers());
      const d = await diff(a, b), lk = keys.filter((k) => la[k] !== lb[k]);
      if (d || lk.length) bad.push(tag + ': screen ' + d + ' px, layers ' + lk.join(','));
      done.push(tag);
    }
    const css = async (x, y) => { const b = await pg.locator('canvas').boundingBox(); return { x: b.x + x * b.width / 416, y: b.y + y * b.height / 208 }; };
    const click = async (x, y) => { const p = await css(x, y); await pg.mouse.click(p.x, p.y); await pg.waitForTimeout(40); };
    const move = async (x, y) => { const p = await css(x, y); await pg.mouse.move(p.x, p.y); await pg.waitForTimeout(30); };
    await same('title');
    await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.core.G.state === 'build');
    await pg.evaluate(() => { for (let i = 0; i < 6; i++) window.__game.core.setShape(i, i % 3); });
    const ui = await pg.evaluate(() => window.__game.core.ui);
    // N = 40 edits and visits with real mouse input: tool and category picks, hovers, placements, a turn, erases, room tabs
    let z = 7; const rnd = (n) => { z = (z * 1103515245 + 12345) & 0x7fffffff; return z % n; };
    for (let n = 0; n < 40; n++) {
      const op = rnd(6);
      if (op === 0) { const t = rnd(4); await click(ui.tools[t].x + 20, ui.tools[t].y + 12); }
      else if (op === 1) { const c = rnd(3); await click(ui.cats[c].x + 8, ui.cats[c].y + 12); }
      else if (op === 2) { const r = rnd(4); await click(ui.tabs[r].x + 20, ui.tabs[r].y + 12); }
      else if (op === 3) { await click(ui.tools[5].x + 20, ui.tools[5].y + 12); await click(ui.grid.x + rnd(22) * BT + 7, ui.grid.y + rnd(10) * BT + 7); }
      else { const x = ui.grid.x + rnd(22) * BT + 7, y = ui.grid.y + rnd(10) * BT + 7; await move(x, y); if (op === 4) { await click(x, y); if (rnd(2)) await click(x, y); } }
    }
    await pg.evaluate(() => window.__game.setTimeScale(0));
    await same('build after 40 edits / visits');
    for (let r = 0; r < 4; r++) for (let v = 0; v < 3; v++) { await pg.evaluate((r) => { const G = window.__game.core.G; G.buildRoom = r; G.testOk = window.__game.core.layoutOk(window.__game.core.layouts[r]); G.uiVersion++; }, (r + v) % 4); await raf(pg, 1); }
    await same('build after 12 room visits');
    await move(ui.grid.x + 9 * BT + 7, ui.grid.y + 4 * BT + 7); await same('build hover');
    await pg.setViewportSize({ width: 1000, height: 520 }); await raf(pg); await pg.setViewportSize({ width: 1248, height: 624 }); await same('build after resize');
    await pg.setViewportSize({ width: 390, height: 844 }); await same('rotate screen (portrait)');
    await pg.setViewportSize({ width: 1248, height: 624 }); await same('build after orientation back');
    await pg.evaluate(() => window.__game.setFrameCap && window.__game.setFrameCap(30)); await raf(pg, 4); await same('build at frame cap 30');
    await pg.evaluate(() => window.__game.setFrameCap && window.__game.setFrameCap(60));
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; document.dispatchEvent(new Event('visibilitychange')); });
    await same('build after tab hidden and shown');
    await pg.evaluate(() => { const c = window.__game.core; for (let r = 0; r < c.G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } c.lockBuild(); });
    await same('betrayal card');
    const room = async (fn, tag) => { await pg.evaluate(fn); await pg.evaluate(() => { const c = window.__game.core; for (const q of [c.player, c.hero].concat(c.enemies, c.shots)) { q.px = q.x; q.py = q.y; } }); await same(tag); };
    await room(() => { const c = window.__game.core; c.goNext('climb'); for (let n = 0; n < 90; n++) c.update(c.cfg.STEP); }, 'chamber 1');
    await room(() => { const c = window.__game.core; c.G.hearts = 2; }, 'chamber 1, 2 hearts');
    await room(() => { const c = window.__game.core; c.player.dashCd = 0.9; }, 'chamber 1, dash refilling');
    await room(() => { const c = window.__game.core; c.player.dashCd = 0; c.G.paused = true; }, 'chamber 1 paused');
    await room(() => { const c = window.__game.core; c.G.paused = false; c.G.ci = 0; c.goNext('next'); for (let n = 0; n < 60; n++) c.update(c.cfg.STEP); }, 'chamber 2 (room visit)');
    await room(() => { const c = window.__game.core; let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== 'boss1') i++; c.G.ci = i - 1; c.goNext('next'); for (let n = 0; n < 60; n++) c.update(c.cfg.STEP); c.hero.hp = c.hero.maxhp * 0.45; }, 'boss1, Hero bar 45%');
    await room(() => { const c = window.__game.core; c.hero.hp = c.hero.maxhp * 0.2; c.G.hearts = 3; }, 'boss1, Hero bar 20%, hearts 3');
    // a new run in the same page: back to the title, a new build with the first layout again
    await pg.evaluate(() => { const c = window.__game.core; c.goNext('title'); });
    await same('title of a new run');
    await pg.evaluate(() => { const c = window.__game.core; c.G.state = 'build'; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, i % 3); c.G.uiVersion++; });
    await same('build of a new run');
    const ok = bad.length === 0 && done.length === 19;
    check('E4c0 no stale cache: ' + done.length + ' events (40 edits + 12 room visits, hover, resize, orientation, frame cap, tab hidden, card, 4 HUD changes, pause, room visits, new run) each equal a full rebuild (screen and layers)',
      ok, bad.join(' | ') + ' (' + done.length + ' done)');
    await pg.context().close();
    srv.close();
  }

  // ---- 4. warm-up into the canvas that draws: every image and cached canvas is first drawn on the main canvas on the title, then a
  // phone journey (build, Test, card, chamber with stick, SLASH, DASH, pause, boss1, boss2) draws no source for the first time ----
  {
    const INST = () => {
      const C2 = CanvasRenderingContext2D.prototype, o = C2.drawImage, seen = new WeakSet();
      window.__firsts = [];
      C2.drawImage = function (s) {
        if (this.canvas && this.canvas.id === 'c' && !seen.has(s)) { seen.add(s); const g = window.__game; window.__firsts.push([g ? g.core.G.state : 'boot', g ? g.stats.frames : -1, s.src ? s.src.split('/').pop() : 'canvas ' + s.width + 'x' + s.height]); }
        return o.apply(this, arguments);
      };
    };
    const pg = await open(GAME, PHONE, [INST]);
    await pg.waitForTimeout(400);
    // F1 (game changed on purpose: on this title without the front end's loading screen the textures go up one page per idle period, ~40
    // frames): the journey starts once the warm-up is done (hook texWarm; builds without it start as before). Assertion unchanged.
    await pg.waitForFunction(() => !window.__game.texWarm || window.__game.texWarm() === 0, null, { timeout: 10000 }).catch(() => {});
    const b = await pg.locator('canvas').boundingBox(), tap = async (x, y) => { await pg.touchscreen.tap(b.x + x * b.width / 416, b.y + y * b.height / 208); await pg.waitForTimeout(120); };
    // 3js1 (rule "cards ignore input until CARD_MIN: tests wait on G.cardT, not a timer"): each card is tapped once it takes input, until
    // the wanted state (the fixed 500 / 600 ms waits left the betrayal cards up by 0.1 s luck on either build; then SLASH / DASH hit a card)
    const cardsTo = async (want) => {
      for (let i = 0; i < 8 && await pg.evaluate((w) => window.__game.core.G.state !== w, want); i++) {
        await pg.waitForFunction((w) => { const G = window.__game.core.G; return G.state === w || (G.state === 'card' && G.cardT >= window.__game.core.cfg.CARD_MIN); }, want, { timeout: 8000 }).catch(() => {});
        if (await pg.evaluate(() => window.__game.core.G.state === 'card')) await tap(208, 104);
      }
    };
    await tap(208, 150);
    await pg.waitForFunction(() => window.__game.core.G.state === 'build');
    const ui = await pg.evaluate(() => window.__game.core.ui);
    await tap(ui.grid.x + 8 * BT + 7, ui.grid.y + 4 * BT + 25);
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } c.G.testOk = true; c.G.uiVersion++; });
    await tap(ui.test.x + ui.test.w / 2, ui.test.y + ui.test.h / 2);
    // ask1: START TEST on the confirm window
    await pg.waitForTimeout(500); await tap(ui.choice[0].x + 60, ui.choice[0].y + 15);
    await pg.evaluate(() => window.__game.setTimeScale(8));
    await pg.waitForFunction(() => window.__game.core.G.state !== 'test', null, { timeout: 8000 }).catch(() => {});
    await pg.evaluate(() => window.__game.setTimeScale(1));
    await cardsTo('build');
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 4000 }).catch(() => {});
    await tap(ui.lock.x + ui.lock.w / 2, ui.lock.y + ui.lock.h / 2);
    // ask1: SEND HIM IN on the confirm window
    await pg.waitForTimeout(500); await tap(ui.choice[0].x + 60, ui.choice[0].y + 15);
    await cardsTo('room');
    await pg.evaluate(() => { window.__game.core.player.inv = 99; });
    const cdp = await pg.context().newCDPSession(pg), c0 = { x: b.x + 60 * b.width / 416, y: b.y + 150 * b.height / 208 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: c0.x, y: c0.y, id: 1 }] });
    for (let i = 0; i < 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: c0.x + i * 8, y: c0.y - i * 3, id: 1 }] }); await pg.waitForTimeout(40); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await tap(382, 176); await tap(332, 176); await pg.waitForTimeout(300);
    await tap(405, 8); await pg.waitForTimeout(200); await tap(208, 104);
    for (const kind of ['remix', 'boss1', 'boss2']) {
      await pg.evaluate((k) => { const c = window.__game.core; c.G.state = 'room'; let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== k) i++; c.G.ci = i - 1; c.goNext('next'); c.player.inv = 99; }, kind);
      await pg.waitForTimeout(700); await tap(382, 176); await pg.waitForTimeout(300);
    }
    const r = await pg.evaluate(() => ({ firsts: window.__firsts, warm: window.__game.warm ? window.__game.warm() : null, s: window.__game.core.G.state, k: window.__game.core.room.kind, pfx: window.__game.ui().pfx.drawn }));
    const late = r.firsts.filter((f) => f[0] !== 'title'), wl = r.warm || [];
    const ok = !!r.warm && wl.length >= 20 && wl.every((w) => w.state === 'title') && r.firsts.length >= 20 && late.length === 0 && r.k === 'boss2' && r.pfx.every((n) => n > 0);
    check('E4c0 warm-up: every image and cached canvas first drawn on the main canvas on the title (hook: ' + wl.length + ' sources, frames ' + [...new Set(wl.map((w) => w.frame))].join(',') + '; instrumented: ' + r.firsts.length + ' sources, ' + late.length + ' first drawn later in a phone journey to ' + r.k + ', pfx ' + r.pfx.join('/') + ')',
      ok, JSON.stringify({ late, warm: wl.filter((w) => w.state !== 'title'), k: r.k, s: r.s, pfx: r.pfx }));
    await pg.context().close();
  }

  // ---- 5. frame cap: (a) the same seeded bot gives the same game state after 7200 logic steps with FRAMECAP 60 and 30 (frames pumped by
  // hand at 60 Hz); (b) auto: slow drawn frames (26 ms) switch to every 2nd vsync after about 2 s, fast ones back after about 4 s ----
  {
    const MANUAL = () => {
      const q = []; window.__q = q;
      window.requestAnimationFrame = function (cb) { q.push(cb); return q.length; };
      window.__pump = function (ts) { const cb = q.shift(); if (cb) cb(ts); };
    };
    const BOTJS = { path: path.join(__dirname, 'bot.js') };
    const N = 7200, snaps = [];
    for (const cap of [60, 30, 60]) {
      const pg = await (async () => {
        const ctx = await browser.newContext(PHONE);
        for (const s of [MANUAL, PINNED, BOTJS]) await ctx.addInitScript(s);
        const p = await ctx.newPage();
        p.on('pageerror', (e) => errors.push(String(e)));
        await p.goto('file://' + GAME);
        return p;
      })();
      let ts = 1000;
      for (let i = 0; i < 200; i++) {
        const st = await pg.evaluate((t) => { for (let j = 0; j < 5; j++) window.__pump(t + j * 16.667); return window.__game ? [window.__game.art().state, window.__game.ui().state] : ['', '']; }, ts);
        ts += 5 * 16.667;
        if (st[0] && st[0] !== 'loading' && st[1] !== 'loading') break;
        await pg.waitForTimeout(25);
      }
      let out = await pg.evaluate(([cap, N, ts0]) => {
        const g = window.__game, c = g.core;
        if (!g.setFrameCap) return { err: 'no setFrameCap hook' };
        g.setFrameCap(cap);
        const bot = window.makeBot(c, { skill: 'mid', seed: 7 }), ou = c.update;
        let n = 0, snap = null;
        c.update = function (dt) {
          bot(dt); ou(dt); n++;
          if (n === N) {
            const G = c.G, p = c.player, h = c.hero, r = (v) => Math.round(v * 1e4) / 1e4;
            let es = 0, en = 0; for (const e of c.enemies) if (e.on) { en++; es += e.x * 3 + e.y; }
            let ss = 0, sn = 0; for (const s of c.shots) if (s.on) { sn++; ss += s.x + s.y * 7; }
            snap = JSON.stringify({ st: G.state, ci: G.ci, kind: c.room.kind, cyc: G.cycle, t: r(c.room.t), p: [r(p.x), r(p.y)], hearts: G.hearts, hero: [h.on, r(h.x), r(h.y), r(h.hp)], en, es: r(es), sn, ss: r(ss), stats: G.stats, score: G.banked });
          }
        };
        let ts = ts0, f = 0; const f0 = g.stats.frames, d0 = g.stats.draws;
        // 3js2: pumped in slices with a yield between them (same frame times, same steps). Up to 14400 GL frames in one task killed the
        // GPU process on this 2-core session machine (25 "WebGL context could not be created" page errors in every later page: Chrome then
        // blocks WebGL for file: pages, so later checks ran the Canvas2D fallback). Players' frames always yield (real rAF).
        window.__fcRun = function (k) {
          const f1 = f + k;
          while (!snap && f < N * 2 && f < f1) { ts += 16.667; window.__pump(ts); f++; }
          return snap || f >= N * 2 ? { snap, frames: g.stats.frames - f0, draws: g.stats.draws - d0, steps: n, err: g.getError() } : null;
        };
        return null;
      }, [cap, N, ts]);
      while (!out) out = await pg.evaluate(() => window.__fcRun(300));
      snaps.push(out);
      await pg.context().close();
    }
    const okA = snaps.every((s) => s.snap && !s.err) && snaps[0].snap === snaps[1].snap && snaps[0].snap === snaps[2].snap && snaps[1].draws < snaps[0].draws * 0.75;
    // (b) auto, real time: measured by module.exports.frameCapAuto below, which browser.js calls after this suite's browser is closed
    // (3js2). The one check is reported there, from okA here and okB there.
    module.exports.capA = { okA, N, snaps };
  }

  // ---- 6. pixel-font cards fit: every card bots meet (3 skills x 2 seeds, to cycle 7) and the worst cases (cycle 6 betrayal with the
  // greed line and Hero fill, pact, ending choice, death card) wrap inside the width, keep 11+ px lines, stay inside their text area ----
  {
    const pg = await open(GAME, null, [{ path: path.join(__dirname, 'bot.js') }]);
    const r = await pg.evaluate(() => {
      const g = window.__game;
      if (!g.cardFit) return { err: 'no cardFit hook' };
      const cards = [], seen = new Set();
      const add = (lines, next, state) => { const key = state + next + lines.join('|'); if (!seen.has(key)) { seen.add(key); cards.push([lines.slice(), next, state]); } };
      for (const skill of ['good', 'mid', 'weak']) for (let seed = 1; seed <= 2; seed++) {
        const cfg = JSON.parse(JSON.stringify(CONFIG)), core = createGame(cfg, TEXT, seed), bot = window.makeBot(core, { skill, seed });
        for (let t = 0; t < 1500; t += cfg.STEP) {
          bot(cfg.STEP); core.update(cfg.STEP);
          const G = core.G;
          if ((G.state === 'card' || G.state === 'over') && G.cardLines) add(G.cardLines, G.cardNext, G.state);
          if (G.state === 'build' && G.cycle > 7) break;
        }
      }
      // worst cases on the live game (as the betrayal check of batch 7d1 builds them)
      const core = g.core, G = core.G;
      G.cycle = 6; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
      for (const k of core.LEARN_KEYS) core.learnBag[k] = core.cfg.LEARN_CAP - 1;
      for (let rr = 1; rr < 11 && G.cruelty < core.cfg.GREED_STEP; rr++) for (let c = 3; c < 23 && G.cruelty < core.cfg.GREED_STEP; c++) if (core.placeAt(0, 'spike', c, rr) === '') { const L = core.layouts[0]; if (!L.pieces[L.np - 1].ok) core.placeAt(0, 'erase', c, rr); }
      core.lockBuild(); add(G.cardLines, G.cardNext, G.state);
      core.goNext('pact'); add(G.cardLines, G.cardNext, G.state);
      core.goNext('end'); add(G.cardLines, G.cardNext, G.state);
      // the ending choice (heroDefeated, cycle 5 and multiverse), with a 6-digit score
      for (const names of [TEXT.rangers, TEXT.rangersMulti]) add([names[4] + ' ' + TEXT.endOut, TEXT.victory2, '', TEXT.victory3 + ': 999999', '', TEXT.endAsk, TEXT.endWarn], 'choice', 'card');
      for (const k of core.LEARN_KEYS) core.learnBag[k] = 0;
      const res = cards.map((c) => g.cardFit(c[0], c[1], c[2]));
      const bad = []; res.forEach((x, i) => { if (x.bad.length) bad.push(cards[i][1] + ' ' + cards[i][0][0].slice(0, 30) + ': ' + x.bad.join('; ')); });
      return { n: cards.length, bad, maxLines: Math.max(...res.map((x) => x.n)), minSp: Math.min(...res.map((x) => x.sp)), wrapped: res.filter((x) => x.wrapped > 0).length, widest: Math.max(...res.map((x) => x.widest)), nexts: [...new Set(cards.map((c) => c[1]))].join(',') };
    });
    check('E4c0 pixel-font cards fit: ' + (r.err || r.n + ' cards (' + r.nexts + '), up to ' + r.maxLines + ' lines, tightest spacing ' + r.minSp + ' px, ' + r.wrapped + ' with a wrapped line, widest ' + r.widest + ' px; ' + r.bad.length + ' over'),
      !r.err && r.n >= 20 && r.bad.length === 0 && /choice/.test(r.nexts) && /pact/.test(r.nexts), JSON.stringify(r).slice(0, 1500));
    await pg.context().close();
  }

  // ---- 7. phone: a touch tap at the centre of TEST ON HERO starts the test and one at the centre of LOCK & ARM locks (side finding) ----
  {
    const one = async (which) => {
      const pg = await open(GAME, PHONE);
      const b = await pg.locator('canvas').boundingBox(), tap = (x, y) => pg.touchscreen.tap(b.x + x * b.width / 416, b.y + y * b.height / 208);
      await tap(208, 150);
      await pg.waitForFunction(() => window.__game.core.G.state === 'build');
      await pg.evaluate(() => { const c = window.__game.core, G = c.G; for (let i = 0; i < 6; i++) c.setShape(i, 0); for (let r = 0; r < G.nRooms; r++) c.placeAt(r, 'spike', 8, 5); for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } G.testOk = c.layoutOk(c.layouts[G.buildRoom]); G.uiVersion++; });
      const u = await pg.evaluate((w) => window.__game.core.ui[w], which);
      await tap(u.x + u.w / 2, u.y + u.h / 2);
      await pg.waitForTimeout(300);
      // ask1: the tap opens the confirm window (checked here); its first button at its centre starts the test / locks
      const ask = await pg.evaluate(() => window.__game.core.G.choiceKind);
      if (ask !== which) { await pg.context().close(); return 'no window: ' + ask; }
      await pg.waitForTimeout(300);
      const c0 = await pg.evaluate(() => window.__game.core.ui.choice[0]);
      await tap(c0.x + c0.w / 2, c0.y + c0.h / 2);
      await pg.waitForTimeout(300);
      const s = await pg.evaluate(() => window.__game.core.G.state + ':' + window.__game.core.G.cardNext);
      await pg.context().close();
      return s;
    };
    const t = await one('test'), l = await one('lock');
    check('E4c0 phone 844x390: a touch tap at the centre of TEST ON HERO / LOCK & ARM opens its window, a tap at the centre of its first button starts the test (' + t + ') / locks (' + l + ')', /^test/.test(t) && /^card/.test(l), t + ' / ' + l);
  }

  // ---- 8. font blocked (fallback): the old system-font title and the old k cap (4), same pixels as game_before_E4c0.html ----
  {
    let d = -1, ks = [];
    if (fs.existsSync(befPath)) {
      const a = await open(stage(tmp, 'e4c0_font_blocked', src, 'font_ark10.png'), null, null, true);
      await a.waitForFunction(() => window.__game.ui().state === 'fallback', null, { timeout: 15000 }).catch(() => {});
      await raf(a); const sa = await shot(a); ks.push(await a.evaluate(() => window.__game.k ? window.__game.k() : 0));
      const b = await open(befPath); await raf(b); const sb = await shot(b);
      d = await diff(sa, sb);
      await a.context().close(); await b.context().close();
    }
    check('E4c0 font blocked: the old title (system font, backing store k ' + ks[0] + ') draws exactly what game_before_E4c0.html draws (' + d + ' px)', d === 0 && ks[0] === 3, 'diff ' + d + ' k ' + ks[0]);
  }
};

// 3js2: E4c0 frame cap (b), the auto mode in real time. A frame-time measurement, so (as the E4c0b gate) it runs in its own browser with
// no other page open. cause: with the suite's other live game pages open, this machine's software GPU presents a WebGL canvas at
// 20-30 Hz (ladder /tmp/r3js2/crowd_live.js, plain room, no slowdown: p95 seen by the cap 0.7 ms alone, 33-50 ms and half speed with 7
// other live pages; Canvas2D build 0.4 ms with the same 7), so the cap was half before the test began and could not come back
// (suite: tPre 14.6 s, p95fast 33.3). Limits unchanged.
module.exports.frameCapAuto = async function ({ errors, check, GAME }) {
  const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  // as browser.js CAP_LOCK: no front end, cap 60 until the check sets 'auto'
  const LOCK = 'window.__noFrontEnd = true; (function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
  async function open(file, opts, inits) {
    const ctx = await browser.newContext(opts || { viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript(LOCK);
    for (const s of inits || []) await ctx.addInitScript(s);
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await pg.goto('file://' + file);
    await ready(pg);
    return pg;
  }
  {
    // (b) auto, real time: a 26 ms busy wait inside every main-canvas draw (setTransform runs once per drawn frame)
    const SLOW = () => { const C2 = CanvasRenderingContext2D.prototype, o = C2.setTransform; window.__slow = 0; C2.setTransform = function () { if (this.canvas && this.canvas.id === 'c' && window.__slow) { const t = performance.now(); while (performance.now() - t < window.__slow); } return o.apply(this, arguments); }; };
    const pg = await open(GAME, null, [SLOW]);
    const { okA, N, snaps } = module.exports.capA || { okA: false, N: 0, snaps: [] };
    let auto = { err: 'no hook' };
    if (await pg.evaluate(() => !!window.__game.setFrameCap)) {
      await pg.evaluate(() => { const c = window.__game.core; window.__game.setFrameCap('auto'); c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); c.player.inv = 99; });
      // 3js2: the slowdown starts once the cap itself reports a fast game (its last-second p95 under CAP_SLOW_MS, so its slow timer is
      // at 0), not after a fixed 1.5 s: in the full suite the first second in the room already had slow frames, the slow timer was
      // running before the slowdown began and the switch came "early" (1.04 s, 1.65 s). The wait and the p95 before are reported.
      await pg.waitForTimeout(1500);
      const tw = Date.now();
      await pg.waitForFunction(() => { const f = window.__game.frameCap(); return !f.half && f.p95 > 0 && f.p95 < window.__game.core.cfg.CAP_SLOW_MS; }, null, { timeout: 15000, polling: 50 }).catch(() => {});
      const pre = await pg.evaluate(() => window.__game.frameCap());
      const tPre = (Date.now() - tw) / 1000;
      const t0 = Date.now(); await pg.evaluate(() => { window.__slow = 26; });
      await pg.waitForFunction(() => window.__game.frameCap().half, null, { timeout: 7000 }).catch(() => {});
      const tSlow = (Date.now() - t0) / 1000, s1 = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws, window.__game.frameCap()]);
      await pg.waitForTimeout(1000);
      const s2 = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws]);
      const t1 = Date.now(); await pg.evaluate(() => { window.__slow = 0; });
      await pg.waitForFunction(() => !window.__game.frameCap().half, null, { timeout: 9000 }).catch(() => {});
      const tFast = (Date.now() - t1) / 1000, s3 = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws, window.__game.frameCap()]);
      await pg.waitForTimeout(1000);
      const s4 = await pg.evaluate(() => [window.__game.stats.frames, window.__game.stats.draws]);
      auto = { tSlow, tFast, halfRatio: +((s2[1] - s1[1]) / Math.max(1, s2[0] - s1[0])).toFixed(2), fullRatio: +((s4[1] - s3[1]) / Math.max(1, s4[0] - s3[0])).toFixed(2), p95slow: +s1[2].p95.toFixed(1), half: s1[2].half, back: !s3[2].half,
        // 3js2 diagnostic (reported only): p95 and vsync estimate when the wait for full speed ended (3js2 suite: still half after 9.1 s)
        p95fast: +s3[2].p95.toFixed(1), vsFast: +s3[2].vs.toFixed(1), p95pre: +pre.p95.toFixed(1), halfPre: pre.half, tPre };
    }
    await pg.context().close();
    const okB = auto.half && auto.back && !auto.halfPre && auto.p95pre < 20 && auto.tSlow >= 2 && auto.tSlow <= 4 && auto.tFast >= 4 && auto.tFast <= 7 && auto.halfRatio <= 0.6 && auto.fullRatio >= 0.9;
    check('E4c0 frame cap: state after ' + N + ' steps identical at FRAMECAP 60 / 30 / 60 (draws ' + snaps.map((s) => s.draws).join(' / ') + ' over ' + snaps.map((s) => s.frames).join(' / ') + ' frames); auto: slow -> every 2nd vsync after ' + auto.tSlow + ' s (draws/frames ' + auto.halfRatio + ', p95 ' + auto.p95slow + ' ms), fast -> every vsync after ' + auto.tFast + ' s (' + auto.fullRatio + ')',
      okA && okB, JSON.stringify({ snaps: snaps.map((s) => ({ err: s.err, steps: s.steps, snap: s.snap && s.snap.slice(0, 160) })), auto }));
  }
  await browser.close();
};

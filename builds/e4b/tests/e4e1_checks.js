require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// E4e1 checks (panel 3 fixes, owner decisions 2026-12-03 00:50). Pages are served over http from the game's folder, frame cap locked
// at 60, WITHOUT window.__noFrontEnd. Each check fails cleanly on game_before_E4e1.html. Called from tests/browser.js; standalone:
// node tests/e4e1_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const PW = '/opt/npm-tools/node_modules/playwright';
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const DESK = { viewport: { width: 1248, height: 624 } };
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
// owner 2026-12-03 00:50, verbatim
const GUARD_BANNER = 'Guards first. Then the door.', GUARD_LINE = 'The door is locked. Of course. Kill the monsters, then the door.'; // T1 text v2 (owner 2026-12-09)

// the paths the server answered 404 (the browser's own /favicon.ico request is not a Playwright page event)
const served404 = [];
function serve(dir) {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const f = path.join(dir, u === '/' ? name : u);
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { served404.push(u); r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
}

module.exports = async function e4e1Checks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const html = fs.readFileSync(GAME, 'utf8');
  const BASE = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { TEXT, CONFIG };')();
  const TEXT = BASE.TEXT, U = BASE.CONFIG.UI;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const srv = await serve(dir);
  let nChecks = 0;
  const check0 = check;
  check = function (n, ok, d) { nChecks++; check0(n, ok, d); };
  // a block that throws (the old build lacks a hook or a line) fails its remaining checks instead of stopping the run
  async function safe(label, n, fn) {
    const before = nChecks;
    try { await fn(); } catch (e) { for (let i = nChecks - before; i < n; i++) check('E4e1 ' + label + ' (' + (i + 1) + ' of ' + n + ')', false, 'runner: ' + String(e && e.message || e).slice(0, 160)); }
  }
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  async function open(opts, init) {
    const ctx = await browser.newContext(opts || DESK);
    await ctx.addInitScript({ content: CAP60 });
    if (init) await ctx.addInitScript({ content: init });
    const pg = await ctx.newPage(), errs = [], failed = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    pg.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
    pg.on('requestfailed', (r) => failed.push('failed ' + r.url().replace(/^https?:\/\/[^/]+/, '')));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.scene && window.__game.scene().state === 'ready' && window.__game.fe().on, null, { timeout: 15000 }).catch(() => {});
    return { pg, ctx, errs, failed };
  }
  const ev = (pg, f, a) => pg.evaluate(f, a);
  const tut = (pg) => ev(pg, () => (window.__game.tut ? window.__game.tut() : null));
  async function key(pg, k, ms) { await pg.keyboard.press(k); await pg.waitForTimeout(ms || 120); }
  // logical-px rectangle of the main canvas -> RGBA arrays
  const grab = (pg, r) => ev(pg, (rr) => {
    const c = document.getElementById('c'), g = c.getContext('2d'), kk = window.__game.k();
    const x0 = Math.floor(rr[0] * kk), y0 = Math.floor(rr[1] * kk), w = Math.ceil(rr[2] * kk), h = Math.ceil(rr[3] * kk);
    return Array.from(g.getImageData(x0, y0, w, h).data);
  }, r);
  async function flashAt(pg, r) {
    for (let k = 0; k < 8; k++) {
      const d = await grab(pg, [r[0] - 2, r[1] - 2, r[2] + 4, r[3] + 4]);
      for (let i = 0; i < d.length; i += 4) if (d[i] === 255 && d[i + 1] === 242 && d[i + 2] === 168) return true;
      await pg.waitForTimeout(45);
    }
    return false;
  }
  const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
  // pixels in d that are not colour col
  const notCol = (d, col) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] !== col[0] || d[i + 1] !== col[1] || d[i + 2] !== col[2]) n++; return n; };
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  // a legal room 0 (spikes until it is ok) and Test on Hero started from the build screen
  const toTest = (pg) => ev(pg, () => {
    const c = window.__game.core, G = c.G, L = c.layouts[0];
    G.tut = -1; G.tutDone = 1; G.buildRoom = 0;
    for (let r = 1; r < 11 && !(L.np >= c.cfg.MIN_PIECES && c.layoutOk(L)); r++) for (let cc = 4; cc < 22 && !(L.np >= c.cfg.MIN_PIECES && c.layoutOk(L)); cc += 3) {
      if (c.placeAt(0, 'spike', cc, r) !== '') continue;
      if (!L.pieces[L.np - 1].ok) c.placeAt(0, 'erase', cc, r);
    }
    c.startTest();
    return G.state;
  });
  // the HUD's hearts + Dash meter area (left of the Hero name) and the three touch controls (stick knob, SLASH and DASH disc centres)
  const HUD_L = [0, 1, U.NAME_X - 4, U.HUD_H - 2];
  const TOUCH = [[U.STICK[0] - 4, U.STICK[1] - 4, 8, 8], [U.SLASH_AT[0] - 4, U.SLASH_AT[1] - 4, 8, 8], [U.DASH_AT[0] - 4, U.DASH_AT[1] - 4, 8, 8]];

  // 1. Test on Hero (MAJOR, the twist): no hearts, no Dash meter, no touch controls, desktop and phone; the climb (control) shows them
  await safe('Test on Hero HUD', 1, async () => {
    const out = [];
    for (const [label, opts] of [['desktop', DESK], ['phone', PHONE]]) {
      const { pg, ctx, errs } = await open(opts);
      await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(200);
      // control: the climb with the same input (a touch on the phone) draws hearts, the meter and the controls
      await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.G.tutDone = 7; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.G.scene = -1; c.goNext('climb'); });
      await pg.waitForTimeout(300);
      if (label === 'phone') { const b = await pg.locator('canvas').boundingBox(); await pg.touchscreen.tap(b.x + 5, b.y + b.height - 5); await pg.waitForTimeout(200); }
      await ev(pg, () => { window.__game.core.G.paused = true; }); await pg.waitForTimeout(150);
      const ctlHud = notCol(await grab(pg, HUD_L), hex(U.BG)), ctlTouch = [];
      for (const r of TOUCH) ctlTouch.push(await grab(pg, r));
      const st = await ev(pg, () => { const c = window.__game.core; c.G.paused = false; c.goNext('build'); return c.G.state; });
      await pg.waitForTimeout(200);
      const ts = await toTest(pg);
      await pg.waitForTimeout(400);
      const inTest = await ev(pg, () => window.__game.core.G.state);
      const hudPx = notCol(await grab(pg, HUD_L), hex(U.BG));
      // phone only: the control patches are the drawn controls (desktop has none to compare)
      let touchSame = 0;
      if (label === 'phone') for (let i = 0; i < 3; i++) if (same(await grab(pg, TOUCH[i]), ctlTouch[i])) touchSame++;
      if (label === 'phone') await pg.screenshot({ path: path.join(dir, 'shots', 'e4e1_test_phone.png') });
      out.push({ label, st, ts, inTest, ctlHud, hudPx, touchSame });
      errors.push(...errs); await ctx.close();
    }
    const ok = out.every((o) => o.inTest === 'test' && o.ctlHud > 20 && o.hudPx === 0 && o.touchSame === 0);
    check('E4e1 Test on Hero shows no climb HUD: 0 heart / Dash meter pixels left of the Hero name (climb control has them) and the stick and DASH / SLASH discs not drawn, desktop and phone (' +
      out.map((o) => o.label + ' hud px ' + o.hudPx + ' (climb ' + o.ctlHud + '), controls matching the climb ' + o.touchSame + '/3').join('; ') + ')', ok, JSON.stringify(out));
  });

  // 2. guard chambers (MAJOR): the banner after the entry banner, and her line once, flashing the exit; then never again
  await safe('guard banner and line', 2, async () => {
    const { pg, ctx, errs } = await open(DESK);
    await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(200);
    // a player who has done the build and chamber parts this session (not the guard line)
    // the first chamber, then on to the first plain or remix chamber whose exit waits for its guards (chamber 1 has none on some dice)
    const s0 = await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.G.tutDone = 3; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.G.scene = -1; c.goNext('climb');
      const seen = [];
      for (let n = 0; n < 8 && !((c.room.kind === 'plain' || c.room.kind === 'remix') && c.room.guards > 0 && !c.room.exitOpen); n++) {
        seen.push(c.G.tut); let i = c.G.ci + 1; while (i < c.chambers.length - 1 && c.chambers[i].kind !== 'plain' && c.chambers[i].kind !== 'remix') i++; c.G.ci = i - 1; c.goNext('next'); }
      return { ci: c.G.ci, kind: c.room.kind, guards: c.room.guards, exit: c.room.exitOpen, line: c.G.tut, before: seen }; });
    await pg.waitForTimeout(250);
    const t1 = await tut(pg);
    const text1 = t1 && t1.a[13] !== undefined ? t1.a[13] + (t1.b[13] ? ' ' + t1.b[13] : '') : '';
    const exitR = [(BASE.CONFIG.COLS - 1) * 16, 16 + 5 * 16, 16, 32];
    const fl = !!t1 && !!t1.rect && await flashAt(pg, t1.rect);
    const rectOk = !!t1 && !!t1.rect && t1.rect[0] === exitR[0] && t1.rect[1] === exitR[1] && t1.rect[2] === exitR[2] && t1.rect[3] === exitR[3];
    // the entry banner, then the guard banner (game time, not wall time)
    await pg.waitForFunction(() => { const u = window.__game.ui(); return u.banner.shown && u.banner.text === 'Guards first. Then the door.'; }, null, { timeout: 6000 }).catch(() => {});
    const ban = await ev(pg, () => { const u = window.__game.ui(); return { shown: u.banner.shown, text: u.banner.text, fit: u.fit ? u.fit.bad : null, guards: window.__game.core.room.guards }; });
    await pg.screenshot({ path: path.join(dir, 'shots', 'e4e1_guard_banner.png') });
    // T1 barks (owner 2026-12-09, game changed on purpose): the line goes by itself after TUT.BARK_SHOW s of game time (no Enter)
    await ev(pg, () => { window.__game.core.player.inv = 99; });
    // exact2 (T1 batch 4 taunts, owner 2026-12-09, game changed on purpose: a Hero taunt can be waiting behind her line): wait for her
    // line to go, not for an empty strip
    await pg.waitForFunction(() => window.__game.core.G.tut !== window.__game.core.TUT_GUARD, null, { timeout: 9000 }).catch(() => {});
    const after = await ev(pg, () => ({ line: window.__game.core.G.tut, done: window.__game.core.G.tutDone }));
    // the next guard chamber: no line (plays once); a new page with the stored parts: no line either
    const again = await ev(pg, () => { const c = window.__game.core;
      for (let n = 0; n < 8; n++) { let i = c.G.ci + 1; while (i < c.chambers.length - 1 && c.chambers[i].kind !== 'plain' && c.chambers[i].kind !== 'remix') i++; c.G.ci = i - 1; c.goNext('next');
        if (c.room.guards > 0 && !c.room.exitOpen) break; }
      return { ci: c.G.ci, kind: c.room.kind, guards: c.room.guards, line: c.G.tut }; });
    await pg.waitForTimeout(700);
    const stored = await ev(pg, () => { try { return localStorage.getItem('tgiootgy.tut'); } catch (e) { return 'err'; } });
    errors.push(...errs); await ctx.close();
    check('E4e1 guard chamber banner (owner 00:50): a chamber whose exit waits for the guards shows "' + GUARD_BANNER + '" after its entry banner (' + JSON.stringify(ban) + ', chamber ' + s0.kind + ' guards ' + s0.guards + ')',
      s0.guards > 0 && !s0.exit && ban.shown && ban.text === GUARD_BANNER && TEXT.guardBanner === GUARD_BANNER && !!ban.fit && ban.fit.length === 0, JSON.stringify({ s0, ban }));
    check('E4e1 guard line (owner 00:50): her line "' + GUARD_LINE + '" comes up once in the first guard chamber, flashes the exit (' + JSON.stringify(t1 && t1.rect) + ' frame ' + fl + '), goes after BARK_SHOW s, never comes back (next guard chamber line ' + again.line + ', stored ' + stored + ')',
      !!t1 && t1.line === 13 && s0.before.every((l) => l === -1) && text1 === GUARD_LINE && TEXT.tut14 === GUARD_LINE && rectOk && fl && after.line !== 13 && (after.done & 4) === 4 && again.guards > 0 && again.line === -1 && stored === '7',
      JSON.stringify({ s0, text1, rect: t1 && t1.rect, fl, after, again, stored }));
  });
  // 2b. returning player with the parts stored (also from the previous release, '3'): no guard line
  await safe('guard line returning player', 1, async () => {
    const res = [];
    for (const v of ['3', '7']) {
      const { pg, ctx, errs } = await open(DESK, "try { localStorage.setItem('tgiootgy.intro', '1'); localStorage.setItem('tgiootgy.tut', '" + v + "'); } catch (e) {}");
      await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(200);
      // the first chamber, then on to the first plain or remix chamber whose exit waits for guards
      // audit1 (2026-12-04, one full run reached no guard chamber in 8 tries): a skeleton in every room, so the guard chambers are there
      const r = await ev(pg, () => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0);
        for (let k = 0; k < c.G.nRooms; k++) { let n = 0; for (let y = 2; y < 10 && !n; y++) for (let x = 4; x < 22 && !n; x++) if (c.placeAt(k, 'skeleton', x, y) === '') n++; }
        c.lockBuild(); c.G.scene = -1; c.goNext('climb');
        for (let n = 0; n < 8 && !((c.room.kind === 'plain' || c.room.kind === 'remix') && c.room.guards > 0 && !c.room.exitOpen); n++) {
          let i = c.G.ci + 1; while (i < c.chambers.length - 1 && c.chambers[i].kind !== 'plain' && c.chambers[i].kind !== 'remix') i++; c.G.ci = i - 1; c.goNext('next'); }
        return { ci: c.G.ci, guards: c.room.guards, line: c.G.tut, done: c.G.tutDone, on: c.G.tutOn }; });
      res.push(r); errors.push(...errs); await ctx.close();
    }
    check('E4e1 guard line: a returning player (stored parts 3 from the previous release, or 7) gets no line in a guard chamber and reads as parts 7 (' + JSON.stringify(res) + ')',
      res.every((r) => r.on === true && r.guards > 0 && r.line === -1 && r.done === 7), JSON.stringify(res));
  });

  // 3. T1 barks (owner 2026-12-09 "never hold game time"): chamber 1 of a new player, walking at once: the room time moves on every logic
  // step with a bark up; a bark replaced by a waiting one had been up at least TUT.NEXT_MIN, one that ends with none waiting TUT.BARK_SHOW
  await safe('chamber bark times', 1, async () => {
    const { pg, ctx, errs } = await open(DESK);
    await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(200);
    await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.G.tutDone = 1; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.G.scene = -1; c.goNext('climb');
      // exact2 (the gate, owner 2026-12-13, game changed on purpose): a new player's climb opens outside the door; chamber 1 is c1i()
      if (c.room.kind === 'gate') { c.G.ci = c.c1i() - 1; c.goNext('next'); } });
    // one record per logic step: the line up after the step, how long it has been up, room time before and after; her shield on (times, not the fight)
    await ev(pg, () => { const c = window.__game.core, o = window.__rec = [], u = c.update; c.update = function (dt) { c.player.inv = 99; const t0 = c.room.t, st = c.G.state, hs = c.G.hitStop > 1e-6; u(dt); if (o.length < 900 && st === 'room' && c.G.state === 'room' && !hs) o.push([c.G.tut, c.G.tutT, t0, c.room.t, dt]); }; });
    await pg.keyboard.down('KeyD');
    await pg.waitForFunction(() => window.__rec.length >= 900, null, { timeout: 25000 }).catch(() => {});
    await pg.keyboard.up('KeyD');
    const rec = await ev(pg, () => window.__rec);
    errors.push(...errs); await ctx.close();
    const C = BASE.CONFIG.TUT, bad = [], lines = [];
    let held = 0, up = 0;
    for (let i = 0; i < rec.length; i++) {
      const [l, , t0, t1, dt] = rec[i];
      if (l >= 0) { up++; if (Math.abs(t1 - t0 - dt) > 1e-9) held++; if (lines[lines.length - 1] !== l) lines.push(l); }
      if (i === 0) continue;
      const [pl, ptt] = rec[i - 1];
      if (pl >= 0 && l !== pl) {
        if (l >= 0 && ptt < C.NEXT_MIN - 1 / 60) bad.push('line ' + pl + ' replaced by ' + l + ' after ' + ptt.toFixed(2) + ' s');
        if (l < 0 && ptt < C.BARK_SHOW - 1 / 60) bad.push('line ' + pl + ' gone after ' + ptt.toFixed(2) + ' s');
      }
    }
    check('E4e1 chamber barks (T1): the room time runs on every step with a bark up (' + held + ' held of ' + up + '); a replaced bark was up >= ' + C.NEXT_MIN + ' s, an ending one ' + C.BARK_SHOW + ' s (lines ' + lines.join(',') + ', ' + rec.length + ' steps)',
      // twist1 (owner 2026-12-13 14:13): with twistHold the strip waits behind the held banner, so the first line may be SLASH, fire or the guard line
      rec.length >= 600 && up > 0 && held === 0 && bad.length === 0 && (BASE.CONFIG.FEATURES.twistHold ? [8, 9, 11, 13].includes(lines[0]) : lines[0] === 8), bad.slice(0, 4).join(' | ') + ' rec ' + rec.length);
  });

  // 4. T1 build barks (no target: the arrow points): her box (name tag included) sits at TUT.BOX_LOW on every build line, clear of the
  // room and category tabs, TEST ON HERO and LOCK & ARM, on screen; desktop and phone
  await safe('build line box placement', 1, async () => {
    const bad = [], seen = [];
    for (const [label, opts] of [['desktop', DESK], ['phone', PHONE]]) {
      const { pg, ctx, errs } = await open(opts);
      await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(200);
      const lay = await ev(pg, () => { const u = window.__game.core.ui; return { tabs: u.tabs.slice(0, 4).map((t) => [t.x, t.y, t.w, t.h]), cats: u.cats.map((t) => [t.x, t.y, t.w, t.h]), test: [u.test.x, u.test.y, u.test.w, u.test.h], lock: [u.lock.x, u.lock.y, u.lock.w, u.lock.h] }; });
      const keep = lay.tabs.concat(lay.cats, [lay.test, lay.lock]);
      for (let i = 0; i < 8; i++) {
        await ev(pg, (q) => { const G = window.__game.core.G; G.tut = q; G.tutT = 0; G.barkPend = 0; }, i);
        await pg.waitForTimeout(120);
        const t = await tut(pg);
        if (!t || t.line !== i) { bad.push(label + ' line ' + (i + 1) + ' not up'); continue; }
        // f1 barkLow (owner 2026-12-10 "The build talk box covers the lower map and trap buttons"): her box is the pattern strip
        const box = await ev(pg, () => window.__game.barkFit().box);
        const ov = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];
        seen.push(label[0] + (i + 1) + '@' + t.boxY);
        if (t.boxY !== box[1]) bad.push(label + ' line ' + (i + 1) + ' box at ' + t.boxY);
        if (t.rect) bad.push(label + ' line ' + (i + 1) + ' has a target ' + JSON.stringify(t.rect));
        if (keep.some((r) => ov(box, r))) bad.push(label + ' line ' + (i + 1) + ' box ' + JSON.stringify(box) + ' covers a tab or button');
        if (box[1] + box[3] > 208) bad.push(label + ' line ' + (i + 1) + ' box off screen');
        if (label === 'phone' && i === 4) await pg.screenshot({ path: path.join(dir, 'shots', 'e4e1_build_line5.png') });
      }
      errors.push(...errs); await ctx.close();
    }
    check('E4e1 build barks (T1): her box (name tag included) is the pattern strip with no target on every build line, clear of the room and category tabs, TEST ON HERO and LOCK & ARM (desktop and phone: ' + seen.length + ' cases)',
      bad.length === 0 && seen.length === 16, bad.slice(0, 4).join(' | '));
  });

  // 5. the pause bar names Esc too and fits (label-fit check)
  await safe('pause text', 1, async () => {
    const { pg, ctx, errs } = await open(DESK);
    const fit = await ev(pg, () => { const u = window.__game.ui(); return u.fit ? u.fit.bad : null; });
    errors.push(...errs); await ctx.close();
    check('E4e1 pause bar names Esc and P ("' + TEXT.paused + '") and fits on screen (label-fit: ' + (fit ? fit.length : '-') + ' bad)', /\bEsc\b/.test(TEXT.paused) && /\bP\b/.test(TEXT.paused) && !!fit && fit.length === 0, JSON.stringify(fit));
  });

  // 6. THE END card: one prompt (the card's lines carry none; the tap line names the title)
  await safe('end card prompt', 1, async () => {
    const { pg, ctx, errs } = await open(DESK);
    await ev(pg, () => window.__game.core.goNext('build')); await pg.waitForTimeout(200);
    await ev(pg, () => { const c = window.__game.core; c.G.tut = -1; c.G.tutDone = 7; c.goNext('end'); c.G.scene = -1; c.G.uiVersion++; });
    await pg.waitForTimeout(150);
    const band = [60, 208 - U.CARD_TAP_DY - 4, 296, 18], before = await grab(pg, band);
    await pg.waitForFunction(() => { const G = window.__game.core.G; return G.state === 'card' && G.cardT >= window.__game.core.cfg.CARD_MIN; }, null, { timeout: 6000 }).catch(() => {});
    await pg.waitForTimeout(300);
    const r = await ev(pg, () => { const G = window.__game.core.G; return { st: G.state, next: G.cardNext, lines: G.cardLines.slice() }; });
    // the tap line's band at the bottom of the card changes once the prompt is due (one prompt is drawn there)
    const after = await grab(pg, band);
    let tapPx = 0;
    for (let i = 0; i < after.length; i += 4) if (after[i] !== before[i] || after[i + 1] !== before[i + 1] || after[i + 2] !== before[i + 2]) tapPx++;
    await pg.screenshot({ path: path.join(dir, 'shots', 'e4e1_end_card.png') });
    errors.push(...errs); await ctx.close();
    const prompts = r.lines.filter((s) => /tap|press/i.test(s));
    check('E4e1 THE END card shows one prompt (card lines with a prompt: ' + prompts.length + ', tap line drawn: ' + tapPx + ' px)', r.st === 'card' && r.next === 'title' && r.lines[0] === TEXT.endTitle && prompts.length === 0 && tapPx > 20, JSON.stringify(r));
  });

  // 7. the http page logs no failed request (it asked for /favicon.ico before)
  await safe('failed requests', 1, async () => {
    const n0 = served404.length;
    const { pg, ctx, errs, failed } = await open(PHONE);
    await pg.waitForTimeout(1500);
    errors.push(...errs); await ctx.close();
    const nf = served404.slice(n0).map((u) => '404 ' + u);
    check('E4e1 http-served page: 0 failed requests (page: ' + (failed.join(', ') || 'none') + '; server 404s: ' + (nf.join(', ') || 'none') + ')', failed.length === 0 && nf.length === 0, failed.concat(nf).join(', '));
  });

  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const res = [], errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => res.push({ n, ok, d }) }).then(() => {
    for (const r of res) { console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok) console.log('     ' + r.d); }
    if (errors.length) console.log('PAGE ERRORS ' + errors.slice(0, 5).join(' | '));
    console.log(res.filter((r) => r.ok).length + ' of ' + res.length + ' E4e1 checks pass');
    process.exit(res.every((r) => r.ok) && !errors.length ? 0 : 1);
  }, (e) => { console.log('RUNNER ERROR ' + (e && e.stack || e)); process.exit(2); });
}

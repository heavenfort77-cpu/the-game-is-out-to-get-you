// E4b UI browser checks (build screen, HUD, touch, effects). Called from tests/browser.js. Each fails cleanly on
// game_before_E4b.html (no __game.ui hook, no FEATURES.ui switch, no "ui" entry in the index block).
const fs = require('fs');
const os = require('os');
const path = require('path');

const BT = 14;
const PIECES = [['spike', 6, 5], ['turret', 14, 2], ['lantern', 18, 4], ['skeleton', 12, 6], ['saw', 8, 9]];
const PINNED = () => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; };

// a game copy in a temp folder that sees the real assets (symlink), optionally with one asset left out
function stage(tmp, name, src, skip) {
  const dir = path.join(tmp, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'game.html'), src);
  const adir = path.join(path.dirname(GAME_REF.file), 'assets');
  if (!skip) { fs.symlinkSync(adir, path.join(dir, 'assets')); return path.join(dir, 'game.html'); }
  fs.mkdirSync(path.join(dir, 'assets'));
  for (const f of fs.readdirSync(adir)) if (f !== skip) fs.symlinkSync(path.join(adir, f), path.join(dir, 'assets', f));
  return path.join(dir, 'game.html');
}
const GAME_REF = { file: '' };

module.exports = async function uiChecks(o) {
  const { browser, errors, page, check, GAME, pixelDiff } = o;
  GAME_REF.file = GAME;
  const src = fs.readFileSync(GAME, 'utf8');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'e4b-'));
  const hasHook = (pg) => pg.evaluate(() => !!(window.__game && window.__game.ui));

  // 1. build screen draws with the UI on: atlases loaded, 2 cached layers per frame, no errors
  const a = await page({ viewport: { width: 1248, height: 624 } });
  await a.waitForFunction(() => !window.__game.ui || window.__game.ui().state !== 'loading', null, { timeout: 10000 });
  await a.keyboard.press('Enter');
  await a.waitForFunction(() => window.__game.core.G.state === 'build');
  const b1 = await a.evaluate((tries) => {
    const core = window.__game.core;
    for (let i = 0; i < 6; i++) core.setShape(i, 0);
    for (const [t, c, r] of tries) { core.placeAt(0, t, c, r); core.placeAt(1, t, c + 1, r); }
    core.placeAt(1, 'erase', 13, 6);
    core.G.uiVersion++;
    return null;
  }, PIECES);
  await a.waitForTimeout(300);
  const bs = await a.evaluate(() => ({ ui: window.__game.ui ? window.__game.ui() : null, rects: window.__game.stats.rects, err: window.__game.getError(), s: window.__game.core.G.state }));
  check('E4b UI: build screen draws with the UI on (font, UI atlas and effects atlas loaded; ' + bs.rects + ' draws per frame), no errors',
    !!bs.ui && bs.ui.state === 'loaded' && bs.ui.on && bs.s === 'build' && bs.rects >= 2 && bs.rects <= 4 && !bs.err, JSON.stringify(bs) + (b1 || ''));

  // 2. pattern preview = core markThreat tiles (an instrumented copy of the game's own CORE in node), and the ghost's facing = the one a tap gives
  const html = src;
  const coreSrc = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')).replace('    climbL, SHAPES, shapeMask,', '    climbL, markThreatT: function (p) { markThreat(p); return threat; }, layoutScratchT: layoutScratch, SHAPES, shapeMask,');
  const oracle = new Function(coreSrc + '\nreturn { CONFIG, TEXT, createGame };')();
  const ref = oracle.createGame(oracle.CONFIG, oracle.TEXT, 1);
  ref.startBuild();
  const got = [];
  const ok = [];
  const hook = await hasHook(a);
  for (const type of ['turret', 'lantern', 'saw', 'spike', 'laser', 'tesla']) {
    if (!hook) break;
    const r = await a.evaluate((type) => {
      const core = window.__game.core, L = core.layouts[1], ui = core.ui, ti = core.TOOLS.indexOf(type);
      core.G.buildRoom = 1; core.G.cat = (ti / 4) | 0; core.G.tool = ti; core.G.uiVersion++;
      let spot = null;
      for (let r = 2; r < 10 && !spot; r++) for (let c = 4; c < 21 && !spot; c++) if (core.fits(L, type, c, r) && (c + r) % 3 === 0) spot = [c, r];
      core.hover(ui.grid.ox + (spot[0] + 0.5) * 14, ui.grid.oy + (spot[1] + 0.5) * 14);
      return spot;
    }, type);
    await a.evaluate(() => new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res))));
    const pv = await a.evaluate(() => window.__game.ui().preview);
    const lay = await a.evaluate(() => { const L = window.__game.core.layouts[1]; return { shape: L.shape, np: L.np, pieces: L.pieces.slice(0, L.np).map(p => [p.type, p.c, p.r, p.dir]), pillars: L.pillars.slice(0, L.npl).map(p => [p.c, p.r]) }; });
    const placed = await a.evaluate(([type, c, r]) => {
      const core = window.__game.core, L = core.layouts[1], n = L.np;
      if (core.placeAt(1, type, c, r) !== '' || L.np !== n + 1) return -1;
      const d = L.pieces[L.np - 1].dir; core.placeAt(1, 'erase', c, r); return d;
    }, [type, r[0], r[1]]);
    const L = ref.layouts[0];
    L.shape = lay.shape; L.np = lay.np; L.npl = lay.pillars.length;
    lay.pieces.forEach((p, i) => { L.pieces[i].type = p[0]; L.pieces[i].c = p[1]; L.pieces[i].r = p[2]; L.pieces[i].dir = p[3]; });
    lay.pillars.forEach((p, i) => { L.pillars[i].c = p[0]; L.pillars[i].r = p[1]; });
    ref.layoutScratchT(L);
    const th = ref.markThreatT({ type, c: r[0], r: r[1], dir: pv.dir });
    const want = []; for (let k = 0; k < th.length; k++) if (th[k]) want.push(k);
    const same = pv.type === type && pv.c === r[0] && pv.r === r[1] && want.join() === pv.tiles.join() && want.length > 0;
    const dirOk = !ref.DIRECTED[type] || placed === pv.dir;
    got.push(type + ' ' + pv.tiles.length + (ref.DIRECTED[type] ? ' dir ' + pv.dir + '/' + placed : ''));
    if (!same || !dirOk) ok.push(type + ': preview ' + JSON.stringify(pv) + ' want ' + want.join(',') + ' placed dir ' + placed);
  }
  check('E4b UI: attack-pattern preview tiles = the game\'s markThreat tiles, ghost facing = the facing a tap gives (' + got.join(', ') + ')',
    hook && got.length === 6 && ok.length === 0, hook ? ok.join(' | ') : 'no __game.ui hook');

  // 3. switch off: the same canvas pixels as game_before_E4b.html on the build screen and in chamber 1 (frozen, Math.random pinned).
  // The one owner-approved text change (TEXT.cats[0] 'Base' -> 'Kaymuse', 2026-12-02 10:20) is applied to the before copy as well,
  // so the comparison differs only in the code. Control: the UI on must differ, or the comparison proves nothing.
  const offSrc = src.replace('art: true, ui: true }', 'art: true, ui: false }');
  const offOk = offSrc !== src;
  const befPath = path.join(path.dirname(GAME), 'game_before_E4b.html');
  const befSrc = fs.existsSync(befPath) ? fs.readFileSync(befPath, 'utf8').replace("cats: ['Base', 'Myst', 'Tech']", "cats: ['Kaymuse', 'Myst', 'Tech']") : '';
  async function frozen(file) {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript(PINNED);
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errors.push(String(e)));
    pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await pg.goto('file://' + file);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await pg.waitForFunction(() => (!window.__game.art || window.__game.art().state !== 'loading') && (!window.__game.ui || window.__game.ui().state !== 'loading'), null, { timeout: 10000 });
    await pg.evaluate(() => window.__game.setTimeScale(0));
    await pg.evaluate((tries) => {
      const core = window.__game.core;
      core.G.state = 'build'; core.startBuild();
      for (let i = 0; i < 6; i++) core.setShape(i, 0);
      for (const [t, c, r] of tries) core.placeAt(0, t, c, r);
      core.G.uiVersion++;
    }, PIECES);
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    const out = [await pg.locator('canvas').screenshot()];
    await pg.evaluate(() => {
      const c = window.__game.core;
      c.lockBuild(); c.goNext('climb');
      for (let n = 0; n < 90; n++) c.update(c.cfg.STEP);
      for (const o of [c.player, c.hero].concat(c.enemies, c.shots)) { o.px = o.x; o.py = o.y; }
    });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    out.push(await pg.locator('canvas').screenshot());
    await ctx.close();
    return out;
  }
  let diffs = [], ctrl = 0;
  if (offOk && befSrc) {
    const offShots = await frozen(stage(tmp, 'off', offSrc));
    const befShots = await frozen(stage(tmp, 'before', befSrc));
    for (let i = 0; i < 2; i++) diffs.push(offShots[i].equals(befShots[i]) ? 0 : await pixelDiff(browser, offShots[i], befShots[i]));
    const onShots = await frozen(stage(tmp, 'on', src));
    ctrl = await pixelDiff(browser, onShots[0], befShots[0]);
  }
  check('E4b UI: switch off draws exactly what game_before_E4b.html draws (build screen and chamber 1, frozen, canvas pixels; control: UI on differs by ' + ctrl + ' px)',
    offOk && !!befSrc && diffs.length === 2 && diffs.every(x => x === 0) && ctrl > 1000,
    offOk ? 'differing px per scene: ' + diffs.join(', ') + ' control ' + ctrl : 'no FEATURES.ui switch in ' + path.basename(GAME));

  // 4. phone 844x390: every touch target of the UI (discs, padded pause area, build buttons) at least 44 CSS px
  const m = await page({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 });
  await m.waitForFunction(() => !window.__game.ui || window.__game.ui().state !== 'loading', null, { timeout: 10000 });
  await m.evaluate(() => { const core = window.__game.core; core.G.state = 'build'; core.startBuild(); });
  await m.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
  const tg = await m.evaluate(() => ({ ui: window.__game.ui ? window.__game.ui() : null, k: document.querySelector('canvas').getBoundingClientRect().height / 208 }));
  const small = [];
  if (tg.ui) for (const [name, wh] of Object.entries(tg.ui.targets)) { const v = Math.min(wh[0], wh[1]) * tg.k; if (v < 44) small.push(name + ' ' + v.toFixed(0) + 'px'); }
  check('E4b UI: phone 844x390: every touch target at least 44 CSS px (' + (tg.ui ? Object.keys(tg.ui.targets).length + ' targets, smallest ' + Math.min(...Object.values(tg.ui.targets).map(w => Math.min(w[0], w[1]) * tg.k)).toFixed(0) + ' px, pause area padded' : 'no hook') + ')',
    !!tg.ui && tg.ui.state === 'loaded' && Object.keys(tg.ui.targets).length >= 9 && small.length === 0, tg.ui ? small.join(', ') : 'no __game.ui hook');

  // 5. font or UI atlas blocked: retried, then the E4a drawing for that load, no errors, game playable
  const blocked = [];
  for (const file of ['font_ark10.png', 'ui_atlas.png']) {
    const bctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const bp = await bctx.newPage();
    const berr = [];
    bp.on('pageerror', e => berr.push(String(e)));
    bp.on('console', mm => { if (mm.type() === 'error' && !/Failed to load resource/.test(mm.text())) berr.push(mm.text()); });
    await bp.goto('file://' + stage(tmp, 'blocked_' + file, src, file));
    await bp.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    const st = await bp.waitForFunction(() => window.__game.ui && window.__game.ui().state !== 'loading', null, { timeout: 10000 }).then(() => bp.evaluate(() => window.__game.ui())).catch(() => null);
    await bp.keyboard.press('Enter');
    await bp.waitForFunction(() => window.__game.core.G.state === 'build');
    await bp.waitForTimeout(200);
    const brects = await bp.evaluate(() => window.__game.stats.rects);
    await bp.evaluate(() => { const core = window.__game.core; core.lockBuild(); core.G.cardT = 1; core.input.confirm = true; });
    await bp.waitForFunction(() => window.__game.core.G.state === 'room');
    await bp.waitForTimeout(300);
    const x0 = await bp.evaluate(() => window.__game.core.player.x);
    await bp.keyboard.down('KeyD'); await bp.waitForTimeout(500); await bp.keyboard.up('KeyD');
    const fin = await bp.evaluate(() => ({ x: window.__game.core.player.x, s: window.__game.core.G.state, err: window.__game.getError() }));
    await bctx.close();
    const good = !!st && st.state === 'fallback' && st.failed.indexOf(file) >= 0 && brects === 1 && fin.x > x0 + 10 && !fin.err && berr.length === 0;
    blocked.push({ file, good, st, brects, x0, fin, berr: berr.slice(0, 2) });
  }
  check('E4b UI: font or UI atlas blocked (font_ark10.png, ui_atlas.png): retried, then the E4a drawing for that load (old build screen), no errors, playable (D moves her)',
    blocked.every(x => x.good), JSON.stringify(blocked.filter(x => !x.good)));

  // 6. the UI images the game loads have 0 semi-transparent pixels (read through data URLs, so file:// does not taint the canvas)
  const idx = (() => { const i = src.indexOf('"ui": {'); return i < 0 ? null : JSON.parse(src.slice(i + 6, src.indexOf('\n', i)).replace(/,\s*$/, '')); })();
  const alpha = [];
  if (idx) {
    const ap = await (await browser.newContext()).newPage();
    for (const f of idx.files) {
      const b64 = fs.readFileSync(path.join(path.dirname(GAME), f)).toString('base64');
      alpha.push(await ap.evaluate(async ([name, b]) => {
        const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode();
        const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data; let semi = 0, opaque = 0;
        for (let i = 3; i < d.length; i += 4) { if (d[i] > 0 && d[i] < 255) semi++; if (d[i] === 255) opaque++; }
        return { name, w: im.width, h: im.height, semi, opaque };
      }, [f, b64]));
    }
    await ap.context().close();
  }
  const fxA = alpha.find(x => /fx_atlas/.test(x.name));
  check('E4b UI: effects atlas (and the font and UI atlas) have 0 semi-transparent pixels (' + alpha.map(x => path.basename(x.name) + ' ' + x.w + 'x' + x.h + ' semi ' + x.semi).join(', ') + ')',
    !!fxA && fxA.opaque > 1000 && alpha.length === 3 && alpha.every(x => x.semi === 0), idx ? JSON.stringify(alpha) : 'no "ui" entry in the index block');

  await e4b2Checks(o, src, tmp, idx);
};

// ---------- E4b2 (lead brief 2026-12-02 13:50). Both fail cleanly on game_before_E4b2.html: no "pfx" entry in the index block and
// no pfx / hud / fit fields in the __game.ui hook ----------
// decode a PNG (buffer or file) in a page; returns RGBA counts for one exact colour inside a box, or alpha stats for the whole image
async function pngStats(browser, buf, box, hex) {
  const ap = await (await browser.newContext()).newPage();
  const r = await ap.evaluate(async ([b, box, hex]) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data, rgb = hex ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) : null;
    let semi = 0, opaque = 0, hit = 0;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 0 && d[i + 3] < 255) semi++;
      if (d[i + 3] === 255) opaque++;
      if (!rgb) continue;
      const x = (i >> 2) % c.width, y = ((i >> 2) / c.width) | 0;
      if (x >= box[0] && x < box[2] && y >= box[1] && y < box[3] && d[i] === rgb[0] && d[i + 1] === rgb[1] && d[i + 2] === rgb[2]) hit++;
    }
    return { w: im.width, h: im.height, semi, opaque, hit };
  }, [buf.toString('base64'), box, hex]);
  await ap.context().close();
  return r;
}

async function e4b2Checks(o, src, tmp, idx) {
  const { browser, errors, page, check, GAME } = o;
  const pfx = idx && idx.pfx;
  // 8. real pixelfx effects: the 3 rows draw after a slash and a tap on each disc (phone 844x390, touch); 0 semi-transparent px in
  // fx_pixelfx.png; the hand-drawn burst / press rows are gone from the index; fx_pixelfx.png blocked -> no effect, no error, playable
  const pst = pfx ? await pngStats(browser, fs.readFileSync(path.join(path.dirname(GAME), pfx.file))) : null;
  async function phoneSlash(file, ownCtx) {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const pg = await ctx.newPage(), perr = [];
    pg.on('pageerror', e => perr.push(String(e)));
    pg.on('console', m => { if (m.type() === 'error' && !(ownCtx && /Failed to load resource/.test(m.text()))) perr.push(m.text()); });
    await pg.goto('file://' + file);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await pg.waitForFunction(() => !window.__game.ui || (window.__game.ui().state !== 'loading' && (!window.__game.ui().pfx || window.__game.ui().pfx.state !== 'loading')), null, { timeout: 10000 });
    await pg.evaluate(() => { const c = window.__game.core; c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room' && window.__game.core.G.bannerT <= 0, null, { timeout: 10000 });
    const b = await pg.locator('canvas').boundingBox(), at = (x, y) => [b.x + x * b.width / 416, b.y + y * b.height / 208];
    const id0 = await pg.evaluate(() => window.__game.core.player.slashId);
    let q = at(382, 176); await pg.touchscreen.tap(q[0], q[1]);
    await pg.waitForTimeout(250);
    q = at(332, 176); await pg.touchscreen.tap(q[0], q[1]);
    await pg.waitForTimeout(250);
    const r = await pg.evaluate(() => ({ ui: window.__game.ui ? window.__game.ui() : null, id: window.__game.core.player.slashId, err: window.__game.getError() }));
    await ctx.close();
    return { pfx: r.ui && r.ui.pfx, ui: r.ui && r.ui.state, slashes: r.id - id0, err: r.err, perr: perr.slice(0, 2) };
  }
  const on = await phoneSlash(GAME, false);
  const off = pfx ? await phoneSlash(stage(tmp, 'blocked_pfx', src, 'fx_pixelfx.png'), true) : null;
  const drawn = on.pfx ? on.pfx.drawn : [0, 0, 0];
  const handGone = !!idx && !!idx.fx && !idx.fx.burst && !idx.fx.press;
  const offOk = !!off && !!off.pfx && off.pfx.state === 'fallback' && off.pfx.failed.indexOf('fx_pixelfx.png') >= 0 && off.ui === 'loaded' && off.slashes >= 1 && off.pfx.drawn.every(n => n === 0) && !off.err && off.perr.length === 0;
  check('E4b2 pixelfx: slash burst / SLASH press / DASH press drawn after a slash and a tap on each disc (frames ' + drawn.join(' / ') + '); fx_pixelfx.png ' + (pst ? pst.w + 'x' + pst.h + ' semi ' + pst.semi : 'missing') + '; hand-drawn rows gone; atlas blocked -> no effect, no error, playable',
    !!pfx && !!pst && pst.semi === 0 && pst.opaque > 1000 && !!on.pfx && on.pfx.state === 'loaded' && drawn.every(n => n >= 1) && on.slashes >= 1 && !on.err && on.perr.length === 0 && handGone && offOk,
    JSON.stringify({ pfx: !!pfx, pst, on, off, handGone }));

  // 9. HUD (panel 2026-12-02 13:37): chamber = C<n> label, no Hero bar; boss1 = bar + 'C1 Midway Boss'; boss2 with brutal = crimson
  // Brutal tag + 'C1 Throne Room'; every HUD label and strip pattern line fits its slot with the real Ark widths (canvas pixels, 3x)
  const d = await page({ viewport: { width: 1248, height: 624 } });
  await d.waitForFunction(() => !window.__game.ui || window.__game.ui().state !== 'loading', null, { timeout: 10000 });
  const hasNew = await d.evaluate(() => !!(window.__game.ui && window.__game.ui().hud));
  const rows = [];
  const UIc = await d.evaluate(() => window.__game.core.cfg.UI);
  const box = (x0, x1, y0, y1) => [x0 * 3, y0 * 3, x1 * 3, y1 * 3];
  async function hudAt(tag, go) {
    await d.evaluate(go);
    await d.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    const u = await d.evaluate(() => window.__game.ui ? window.__game.ui() : null);
    const shot = await d.locator('canvas').screenshot();
    const bar = await pngStats(browser, shot, box(UIc.BAR_X + 1, UIc.BAR_X + 1 + UIc.BAR_W, 6, 11), UIc.BAR_FILL);
    const tagPx = await pngStats(browser, shot, box(UIc.BRUTAL_X, UIc.NAME_X, 0, 16), UIc.BRUTAL_COL);
    rows.push({ tag, hud: u && u.hud, bar: bar.hit, brutal: tagPx.hit });
  }
  if (hasNew) {
    await hudAt('chamber', () => { const c = window.__game.core; c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); window.__game.setTimeScale(0); });
    await hudAt('boss1', () => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss1') i++; c.G.ci = i - 1; c.goNext('next'); });
    await hudAt('boss2', () => { const c = window.__game.core; let i = 0; while (c.chambers[i].kind !== 'boss2') i++; c.G.brutal = true; c.G.ci = i - 1; c.goNext('next'); });
  }
  const fit = hasNew ? await d.evaluate(() => window.__game.ui().fit) : null;
  const want = [['chamber', false, /^C1 Chamber 1\//, 0], ['boss1', true, /^C1 Midway Boss$/, 0], ['boss2', true, /^C1 Throne Room$/, 1]];
  const bad = want.filter(([tag, bar, re, br], i) => { const r = rows[i]; return !r || !r.hud || r.hud.bar !== bar || !re.test(r.hud.mid) || (bar ? r.bar === 0 : r.bar !== 0) || (br ? r.brutal === 0 : r.brutal !== 0); });
  check('E4b2 HUD and labels: C<n> chamber label, Hero bar only in boss1/boss2, crimson Brutal tag; ' + (fit ? fit.n + ' labels measured, ' + fit.bad.length + ' over their slot' : 'no fit hook'),
    hasNew && rows.length === 3 && bad.length === 0 && !!fit && fit.n >= 20 && fit.bad.length === 0,
    JSON.stringify({ rows, fit }));
}

// 7. heaviest scene with the UI on: run from browser.js on its timed throne page (draws and UI state), plus 3 s of touch controls,
// slashes and dashes (press flashes, bursts, after-images on screen)
module.exports.heavy = async function uiHeavy(d, check, perf) {
  const ui0 = await d.evaluate(() => window.__game.ui ? window.__game.ui() : null);
  let fxMax = 0;
  if (ui0) {
    await d.evaluate(() => {
      const cv = document.querySelector('canvas'), r = cv.getBoundingClientRect(), x = r.left + r.width * 0.8, y = r.top + r.height * 0.3;
      cv.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 9, clientX: x, clientY: y, bubbles: true }));
      window.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', pointerId: 9, clientX: x, clientY: y, bubbles: true }));
    });
    fxMax = await d.evaluate(() => new Promise(res => {
      const core = window.__game.core, end = performance.now() + 3000; let maxR = 0, n = 0;
      function f(now) {
        if (window.__game.stats.rects > maxR) maxR = window.__game.stats.rects;
        if (++n % 20 === 0) { core.input.slash = true; core.input.dash = true; }
        if (now < end) requestAnimationFrame(f); else res(maxR);
      }
      requestAnimationFrame(f);
    }));
  }
  const ui1 = await d.evaluate(() => window.__game.ui ? window.__game.ui() : null);
  const worst = Math.max(perf.maxRects, fxMax);
  check('E4b UI: heaviest scene with the UI on (throne HUD; then touch controls, slashes and dashes for 3 s): draws per frame under 400 (' + perf.maxRects + ' / ' + fxMax + ')',
    !!ui0 && ui0.state === 'loaded' && !!ui1 && ui1.on && fxMax > 0 && worst < 400 && !perf.err, JSON.stringify({ ui0, maxRects: perf.maxRects, fxMax }));
};

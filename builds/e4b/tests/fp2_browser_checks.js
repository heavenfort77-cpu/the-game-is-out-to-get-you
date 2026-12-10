require('./gl_harness.js');
// fp2 (owner 2026-12-10 10:28): what the batch draws. Called from tests/browser.js; standalone: node tests/fp2_browser_checks.js [game.html]
// 1 pits: fallen tiles never cover her (bright pixels of hers that turn dark when the tiles at her body fall), the warning crack is amber;
//   with the switch off both fail. 2 brightRooms / youRim / ages: the same frozen frame with the switch on and off. 3 revenge: for all five
//   rangers the beaten one sits on the throne, then he is gone and the window is broken; a copy with the switch off shows neither.
// 4 cruelBark: the second build's info box shows the slash number; the first build's does not. 5 death card, Enter: the climb, no build.
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
module.exports = async function fp2Browser({ errors, check, GAME }) {
  const { chromium } = require(PW), sharp = require('/opt/npm-tools/node_modules/sharp');
  const dir = path.dirname(GAME), name = path.basename(GAME), SHOTS = process.env.FP2_SHOTS || '';
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' || u === '/off.html' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
    if (u === '/off.html') { r.end(fs.readFileSync(f, 'utf8').replace('revenge: true,', 'revenge: false,')); return; }
    fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + srv.address().port + '/', browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const open = async (u) => {
    const pg = await (await browser.newContext({ viewport: { width: 1248, height: 624 } })).newPage();
    pg.on('pageerror', (e) => errors.push('fp2: ' + String(e)));
    await pg.goto(base + u);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.art().state !== 'loading', null, { timeout: 60000 });
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    await pg.evaluate(() => window.__game.setTimeScale(0));
    return pg;
  };
  let nShot = 0;
  // the page as game pixels: 416 x 208 (the mean of each 3 x 3), RGB
  const grab = async (pg, tag) => {
    const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 3, f0, { timeout: 15000 });
    const buf = await pg.screenshot();
    if (SHOTS && tag) { fs.mkdirSync(SHOTS, { recursive: true }); fs.writeFileSync(path.join(SHOTS, String(++nShot).padStart(2, '0') + '_' + tag + '.png'), buf); }
    const { data, info } = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true }), out = new Float32Array(416 * 208 * 3);
    for (let y = 0; y < 208; y++) for (let x = 0; x < 416; x++) for (let c = 0; c < 3; c++) out[(y * 416 + x) * 3 + c] = data[((y * 3 + 1) * info.width + x * 3 + 1) * 3 + c];
    return out;
  };
  const lum = (a, i) => 0.2126 * a[i * 3] + 0.7152 * a[i * 3 + 1] + 0.0722 * a[i * 3 + 2];
  const diff = (a, b, x0, y0, w, h) => { let n = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = y * 416 + x; if (Math.abs(a[i * 3] - b[i * 3]) + Math.abs(a[i * 3 + 1] - b[i * 3 + 1]) + Math.abs(a[i * 3 + 2] - b[i * 3 + 2]) > 24) n++; } return n; };
  try {
    const pg = await open('');
    // ---------- 4. the info box, first and second build ----------
    const strip = async (cyc, on) => { await pg.evaluate(([c, o]) => { const g = window.__game.core; g.cfg.FEATURES.cruelBark = o; g.G.cycle = c; g.G.tut = -1; g.G.barkPend = 0; g.G.tutOn = false; g.G.uiVersion++; }, [cyc, on]); return grab(pg, on && cyc === 2 ? 'build2' : ''); };
    const S = [100, 178, 210, 30], b1on = await strip(1, true), b1off = await strip(1, false), b2on = await strip(2, true), b2off = await strip(2, false);
    const d1 = diff(b1on, b1off, ...S), d2 = diff(b2on, b2off, ...S);
    check('fp2 info box: the second build shows the slash number (' + d2 + ' px), the first build shows nothing new (' + d1 + ' px)', d2 >= 40 && d1 === 0, d2 + ' / ' + d1);
    await pg.evaluate(() => { const g = window.__game.core; g.cfg.FEATURES.cruelBark = true; g.G.cycle = 1; });
    // ---------- 2. a frozen chamber ----------
    await pg.evaluate(() => {
      const c = window.__game.core, G = c.G; for (let i = 0; i < 6; i++) c.setShape(i, 1);
      c.placeAt(0, 'tar', 9, 3); c.lockBuild(); let k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 4000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      for (const e of c.enemies) e.on = false; G.tut = -1; G.barkPend = 0; G.bannerT = 0; c.room.t = 6; c.player.inv = 0;
      let q = -1; for (let i = 150; i < 312 && q < 0; i++) if (!(c.map[i] & c.F.WALL) && i % 26 > 9 && i % 26 < 18) q = i;
      c.player.x = c.player.px = (q % 26 + 0.5) * 16; c.player.y = c.player.py = (Math.floor(q / 26) + 0.5) * 16;
    });
    const mode = async (o, tag) => { await pg.evaluate((o) => { const c = window.__game.core; for (const k in o) if (k !== 'st') c.cfg.FEATURES[k] = o[k]; if ('st' in o) { c.room.stN = o.st; if (o.st) c.room.stK[0] = Math.floor(c.player.y / 16) * 26 + Math.floor(c.player.x / 16) + 2; } c.room.version++; }, o); await pg.waitForTimeout(500); return grab(pg, tag); };
    const info = await pg.evaluate(() => { const c = window.__game.core, f = []; for (let i = 0; i < c.map.length; i++) if (!(c.map[i] & (c.F.WALL | c.F.EXIT)) && i % 26 > 4) f.push(i); return { f, x: Math.round(c.player.x), y: Math.round(c.player.y) + c.cfg.HUD }; });
    const full = await mode({ brightRooms: true, youRim: true, st: 0 }, 'room'), dark = await mode({ brightRooms: false }, 'room_lift_off');
    const med = (a) => { const l = []; for (const k of info.f) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) l.push(lum(a, (16 + Math.floor(k / 26) * 16 + y) * 416 + (k % 26) * 16 + x)); l.sort((p, q) => p - q); return l[l.length >> 1]; };
    const mOn = med(full), mOff = med(dark);
    check('fp2 brightRooms: the floor\'s median brightness rises at least 15% (' + mOff.toFixed(1) + ' -> ' + mOn.toFixed(1) + ' of 255)', mOn >= mOff * 1.15, mOn + ' / ' + mOff);
    await mode({ brightRooms: true }, '');
    const noRim = await mode({ youRim: false }, ''), rimPx = diff(full, noRim, info.x - 20, info.y - 30, 40, 44);
    check('fp2 youRim: her pale rim shows with nobody near her (' + rimPx + ' px)', rimPx >= 50, String(rimPx));
    const st0 = await mode({ youRim: true, st: 0 }, ''), st1 = await mode({ st: 1 }, 'stain'), stPx = diff(st0, st1, info.x + 10, info.y - 24, 48, 40);
    // fp3 (owner 2026-12-10 12:27): every remark fits one strip; the four kinds of remains differ, a tally shows from the second death
    const wide = await pg.evaluate(async () => {
      const g = window.__game, c = g.core, G = c.G, A = c.text.ages, all = A.once.concat(A.many, A.old, ...Object.values(A.by)), o = [];
      for (const l of all) { G.tauntTx[c.T_AGE - c.TAUNT0] = l.replace('{n}', '16').replace('{c}', '12'); G.tauntVer++; G.tut = c.T_AGE; G.tutT = 0.1; const f = g.stats.frames; while (g.stats.frames - f < 3) await new Promise((q) => requestAnimationFrame(q)); const w = g.tut().w[c.T_AGE]; if (!(w <= g.strip().max)) o.push(l + ' ' + w); }
      G.tut = -1; return { n: all.length, o };
    });
    check('fp3 remarks: all ' + wide.n + ' fit the strip (' + wide.o.length + ' too wide)', wide.n >= 40 && wide.o.length === 0, wide.o.slice(0, 4).join(' | '));
    const kinds = []; for (let k = 0; k < 4; k++) { await pg.evaluate((k) => { const r = window.__game.core.room; r.stC[0] = k; r.stD[0] = 1; }, k); kinds.push(await mode({ st: 1 }, k ? 'remains' + k : '')); }
    await pg.evaluate(() => { const r = window.__game.core.room; r.stC[0] = 0; r.stD[0] = 7; }); const tally = await mode({ st: 1 }, 'tally');
    const kd = []; for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) kd.push(diff(kinds[a], kinds[b], info.x + 10, info.y - 24, 48, 40)); const ty = diff(kinds[0], tally, info.x + 10, info.y - 24, 48, 40);
    check('fp3 remains: four kinds, each its own picture (' + kd.join(' ') + ' px apart), a tally from the second death (' + ty + ' px)', Math.min(...kd) >= 20 && ty >= 15, kd.join(' ') + ' / ' + ty);
    check('fp2 ages: a stain is drawn on its tile (' + stPx + ' px)', stPx >= 30 && stPx <= 200, String(stPx));
    // ---------- 1. the fallen throne floor ----------
    await pg.evaluate(() => {
      const c = window.__game.core, G = c.G; let i = 0; while (c.chambers[i].kind !== 'boss2') i++; G.ci = i - 1; c.goNext('next'); let k = 0; while (G.state === 'card' && k++ < 200) { G.cardT = 9; c.input.confirm = true; c.update(1 / 60); }
      for (const e of c.enemies) e.on = false; c.startPhase3(); G.tut = -1; G.barkPend = 0; G.bannerT = 0; c.hero.x = c.hero.px = 300; c.hero.y = c.hero.py = 60; c.hero.st = 0; c.player.inv = 0;
      c.player.x = c.player.px = 10.5 * 16; c.player.y = c.player.py = 8.6 * 16; c.crumble.fill(0);
    });
    const floor = async (pits, v, tag) => { await pg.evaluate(([p, v]) => { const c = window.__game.core; c.cfg.FEATURES.pits = p; c.crumble.fill(0); for (let r = 6; r <= 9; r++) for (let q = 9; q <= 11; q++) c.crumble[r * 26 + q] = v; }, [pits, v]); return grab(pg, tag); };
    // her own pixels: what changes when she stands elsewhere, without her light (you1, owner 2026-12-11 "light", game changed on purpose: it
    // moves with her, and a hole in the lit floor is rightly dark); the holes are then judged with her light on, as players see them
    const light = (on) => pg.evaluate((v) => { window.__game.core.cfg.FEATURES.youLight = v; }, on);
    await light(false);
    await pg.evaluate(() => { const p = window.__game.core.player; p.x = p.px = 22.5 * 16; }); const gone = await floor(true, 0, ''); await pg.evaluate(() => { const p = window.__game.core.player; p.x = p.px = 10.5 * 16; });
    const bare = await floor(true, 0, ''); await light(true);
    const holes = await floor(true, 2, 'pits'), old = await floor(false, 2, 'pits_off'), crack = await floor(true, 1, 'cracks'), oldCrack = await floor(false, 1, '');
    const eaten = (a) => { let n = 0; for (let y = 130; y < 166; y++) for (let x = 154; x < 184; x++) { const i = y * 416 + x; if (lum(bare, i) > 70 && lum(gone, i) < 70 && lum(a, i) < 24) n++; } return n; };
    const amber = (a) => { let n = 0; for (let y = 16 + 96; y < 16 + 160; y++) for (let x = 144; x < 192; x++) { const i = (y * 416 + x) * 3; if (a[i] > 130 && a[i + 1] > 50 && a[i + 2] < 90 && a[i] > a[i + 2] * 2) n++; } return n; };
    check('fp2 pits: fallen tiles never cover her (' + eaten(holes) + ' of her bright px dark; the old way ' + eaten(old) + '); cracks are amber (' + amber(crack) + ' px, the old way ' + amber(oldCrack) + ', bare ' + amber(bare) + ')',
      eaten(holes) <= 6 && eaten(old) >= 25 && amber(crack) >= amber(bare) + 150 && amber(oldCrack) < amber(bare) + 50, [eaten(holes), eaten(old), amber(crack), amber(oldCrack), amber(bare)].join(' '));
    await pg.evaluate(() => { window.__game.core.cfg.FEATURES.pits = true; window.__game.core.crumble.fill(0); });
    // ---------- 5. the death card, Enter: the climb again, never the build screen ----------
    const seq = await pg.evaluate(() => { const c = window.__game.core, G = c.G, seen = []; G.ci = -1; c.goNext('next'); let k = 0; while (G.state === 'card' && k++ < 200) { G.cardT = 9; c.input.confirm = true; c.update(1 / 60); } c.room.t = 9; c.player.inv = 0; c.player.dashInv = 0; G.hearts = 1; c.hurt('yours', 'spike', 1); seen.push(G.state); return seen; });
    await grab(pg, 'death');
    await pg.evaluate(() => { const c = window.__game.core; c.G.cardT = 9; window.__seen = []; const o = c.update; c.update = function (d) { o(d); window.__seen.push(c.G.state); }; window.__game.setTimeScale(1); });
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }).catch(() => {});
    const after = await pg.evaluate(() => ({ s: window.__game.core.G.state, ci: window.__game.core.G.ci, b: window.__seen.filter((x) => x === 'build').length }));
    check('fp2 death card: Enter climbs again at once (' + seq.join() + ' -> ' + after.s + ' chamber ' + (after.ci + 1) + '), the build screen never shows', seq[0] === 'over' && after.s === 'room' && after.ci === 0 && after.b === 0, JSON.stringify(after));
    // ---------- 3. the revenge scene ----------
    const SUITS = JSON.parse(fs.readFileSync(path.join(dir, 'assets/scene/ambush_scripts.json'), 'utf8')).config.SUITS, ORDER = ['blue', 'yellow', 'green', 'pink', 'red'];
    const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
    const count = (a, col, x0, y0, w, h) => { let n = 0; for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const i = (y * 416 + x) * 3; if (Math.abs(a[i] - col[0]) < 6 && Math.abs(a[i + 1] - col[1]) < 6 && Math.abs(a[i + 2] - col[2]) < 6) n++; } return n; };
    const scene = async (p, ri, t, tag) => { await p.evaluate(([ri, t]) => { const c = window.__game.core, G = c.G; window.__game.setTimeScale(0); c.ranger.i = ri; if (window.__ri !== ri) { window.__ri = ri; G.state = 'card'; G.cardLines = ['x']; G.cardNext = 'cycle'; G.cardT = 0; G.scene = c.scn.ret; G.sceneTap = 0; G.sceneN++; } G.sceneT = t; }, [ri, t]); return grab(p, tag); };
    const rows = [], bad = [], run = async (p, ri, tags) => { const s = rgb(SUITS[ORDER[ri]][1]), a = await scene(p, ri, 1.5, tags), w = await scene(p, ri, 4.45, tags), z = await scene(p, ri, 5.2, tags); return { seat0: count(a, s, 192, 90, 32, 32), seat1: count(z, s, 192, 90, 32, 32), plate: count(a, rgb(SUITS[ORDER[ri]][0]), 14, 160, 90, 30), hole0: count(a, rgb('#140d22'), 180, 20, 56, 48), hole1: count(z, rgb('#140d22'), 180, 20, 56, 48), flash: diff(a, w, 0, 70, 416, 60) }; };
    for (let ri = 0; ri < 5; ri++) { const o = await run(pg, ri, 'scene_' + ORDER[ri]); rows.push(ORDER[ri] + ' ' + o.seat0 + '>' + o.seat1 + ' hole ' + o.hole0 + '>' + o.hole1); if (o.seat0 < 25 || o.seat1 > 4 || o.plate < 40 || o.hole1 < o.hole0 + 250 || o.flash < 2000) bad.push(ORDER[ri] + ' ' + JSON.stringify(o)); }
    check('fp2 revenge: the beaten ranger (' + rows.join(', ') + ') sits on her throne under his own name, then is gone and the window broken', bad.length === 0, bad.join('; '));
    const off = await open('off.html'), o = await run(off, 0, '');
    check('fp2 revenge off: the old scene (seat ' + o.seat0 + ', hole ' + o.hole0 + '>' + o.hole1 + ')', o.seat0 < 10 && o.hole1 < o.hole0 + 50, JSON.stringify(o));
  } catch (e) { check('fp2 browser checks ran', false, String(e && e.stack || e).slice(0, 400)); }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

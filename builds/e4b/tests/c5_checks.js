require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// c5 (owner 2026-12-08 12:39 "mixed"): the corruption look A (palette swap to his colours) + B (dithered creep) + C (takeover: tendrils,
// then a flash) in the game. Real page, three.js, game time frozen and stepped by hand, canvas pixels on desktop. Cycle 3 build with 8
// lanterns (the most-spent type, so the corrupted one) + a spike, a tar, a glyph and a skeleton in room 1; lock; chamber 1.
//   1 rules: corrupt 'lantern'; every lantern on has k > LANTERN_R; room.corN = lanterns on; the takeover is set in this chamber
//     (G.ctRoom = room.entryIndex), and not in chamber 2 (G.ctRoom -1: plays once per corruption).
//   2 A per kind (lantern, tesla, turret, laser, saw, spike, tar, glyph, skeleton; each made corrupted the way the rules mark it): px in
//     its box that move >= 30 levels with corruptSwap on vs off (creep off, after the takeover; spikes up, past the trap flash; the
//     skeleton shows by its outline). Every kind >= MIN_A.
//   3 B: px in a 48 px box round a lantern (sprite excluded) that move >= 20 levels with corruptCreep on vs off: >= 60.
//   4 C: 0.5 s into the takeover >= 10 px of the tendril colour (his colour x 0.45) round the lanterns, 0 after it ends; in the flash
//     >= 30 px of his colour in a lantern's box.
//   5 a retry of chamber 1 does not replay the takeover (G.ctRoom -1); chamber 2 (no takeover there): the lantern is already swapped from its first frame (A on vs off >= MIN_A).
// All FAIL on the build before c5 (game_before_c5.html: no switches, nothing drawn, no corN / ctRoom). Called from tests/browser.js;
// standalone: node tests/c5_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const MIN_A = 12;

module.exports = async function c5Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  try {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('c5: ' + String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    const frame = async () => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 }); };
    const sw = (k, on) => pg.evaluate(([k2, o]) => { const F = window.__game.core.cfg.FEATURES; for (const x of [].concat(k2)) F[x] = o; }, [k, on]);
    const block = (bx, by, bw, bh) => pg.evaluate(([x, y, w, h]) => {
      const c = window.__game.core, cv = document.querySelector('canvas'), k = cv.width / 416, g = cv.getContext('2d');
      return Array.from(g.getImageData(Math.round(x * k), Math.round((c.cfg.HUD + y) * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))).data);
    }, [bx, by, bw, bh]);
    // canvas px per logical px (the counts below are in logical px)
    const K = await pg.evaluate(() => { const cv = document.querySelector('canvas'); return cv.width / 416; }), KK = K * K;
    const moved = (a, b, lv, skip) => { let n = 0; for (let i = 0; i < a.length; i += 4) { if (skip && skip(i)) continue; if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) >= lv) n++; } return Math.round(n / KK); };
    const near = (d, rgb, tol) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - rgb[0]) <= tol && Math.abs(d[i + 1] - rgb[1]) <= tol && Math.abs(d[i + 2] - rgb[2]) <= tol) n++; return Math.round(n / KK); };
    const step = (s) => pg.evaluate((s2) => { const c = window.__game.core; for (let i = 0; i < Math.round(s2 * 60); i++) { c.G.hearts = 5; c.player.inv = 99; c.update(1 / 60); } return c.room.t; }, s);

    // build: 8 lanterns over the 4 rooms + a spike, tar, glyph and skeleton in room 1; cycle 3; lock; into chamber 1
    const r1 = await pg.evaluate(() => {
      const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0); G.tutOn = false; G.tut = -1; G.cycle = 3; c.startBuild(); G.tut = -1;
      const put = (room, t, x, r) => { for (let d = 0; d < 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!c.placeAt(room, t, x + dx, r + dy)) return 1; return 0; };
      let nl = 0;
      for (let room = 0; room < G.nRooms; room++) { G.budget = 99; nl += put(room, 'lantern', 8, 3); nl += put(room, 'lantern', 16, 8); }
      G.budget = 99; put(0, 'spike', 11, 8); put(0, 'tar', 14, 3); put(0, 'glyph', 19, 4); put(0, 'skeleton', 12, 5);
      // T1 batch 4 (game changed on purpose): the Hero's taunts are hushed with her lines below (bits 14-25: TAUNT0..TAUNT0+TAUNT_N-1)
      c.lockBuild(); let k = 0;
      while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      G.tut = -1; G.barkPend = 0; G.barkSeen |= 0x3ffc000; c.room.fire = false;
      const R = c.cfg.LANTERN_R, lan = c.lanterns.filter((o) => o.on);
      return { st: G.state, corrupt: G.corrupt, nl, lanOn: lan.length, lanCor: lan.filter((o) => o.k > R).length, corN: c.room.corN, ctRoom: G.ctRoom, entry: c.room.entryIndex,
        col: c.ranger.col, lan: lan.map((o) => [o.x, o.y]) };
    });
    check('c5 rules: corrupt "' + r1.corrupt + '", lanterns on ' + r1.lanOn + ' (k > LANTERN_R ' + r1.lanCor + '), corN ' + r1.corN + ', takeover chamber ' + r1.ctRoom + ' = entry ' + r1.entry + ' (' + r1.st + ', ' + r1.nl + ' lanterns placed)',
      r1.st === 'room' && r1.corrupt === 'lantern' && r1.lanOn > 0 && r1.lanCor === r1.lanOn && r1.corN === r1.lanOn && r1.ctRoom === r1.entry);
    const hc = [parseInt(r1.col.slice(1, 3), 16), parseInt(r1.col.slice(3, 5), 16), parseInt(r1.col.slice(5, 7), 16)], hd = hc.map((v) => Math.round(v * 0.45));
    await sw(['lightPool', 'chamberGrade', 'embers', 'footShadow'], false);
    await pg.evaluate(() => { const c = window.__game.core; c.player.x = c.player.px = 22.5 * 16; c.player.y = c.player.py = 10.5 * 16; for (const e of c.enemies) if (e.type !== 'skeleton') e.on = false; });
    const L0 = r1.lan[0] || [0, 0], lb = [L0[0] - 24, L0[1] - 24, 48, 48];

    // 4 C: takeover (starts TAKE[3] s into the chamber): 0.5 s into the tendrils, the flash, after it
    const TK = await pg.evaluate(() => window.__game.core.cfg.ART.TAKE || [0.8, 0.1, 5, 0.5]);
    await step(TK[3] + 0.5); await frame();
    let tend = 0; for (const L of r1.lan) tend += near(await block(L[0] - 24, L[1] - 24, 48, 48), hd, 2);
    await step(TK[0] - 0.5 + TK[1] * 0.5); await frame();
    const flash = near(await block(L0[0] - 8, L0[1] - 8, 16, 16), hc, 2);
    await step(1.0); await frame();
    let tendAfter = 0; for (const L of r1.lan) tendAfter += near(await block(L[0] - 24, L[1] - 24, 48, 48), hd, 2);
    check('c5 C takeover: tendril-colour px round ' + r1.lan.length + ' lanterns 0.5 s in ' + tend + ', after ' + tendAfter + '; his-colour px in a lantern in the flash ' + flash, tend >= 10 && tendAfter === 0 && flash >= 30);

    // quiet moment for A / B: just after his strike (no counter warn)
    await pg.evaluate(() => { const c = window.__game.core; let n = 0; while (c.spikeState(c.room.t, c.cfg.COUNTER_OFFSET) !== 0 && n++ < 600) { c.player.inv = 99; c.G.hearts = 5; c.update(1 / 60); } });
    // 3 B creep: 48 px round the lantern, its 18 px sprite box skipped
    await sw('corruptSwap', true);
    await sw('corruptCreep', false); await frame(); const bOff = await block(...lb);
    await sw('corruptCreep', true); await frame(); const bOn = await block(...lb);
    const side = Math.round(48 * K), inner = (i) => { const p = i / 4, x = p % side, y = (p / side) | 0; return x >= 15 * K && x < 33 * K && y >= 15 * K && y < 33 * K; };
    const creepN = moved(bOff, bOn, 20, inner);
    check('c5 B creep: px round a lantern moved >= 20 levels with corruptCreep on vs off ' + creepN, creepN >= 60);
    await sw('corruptCreep', false);

    // 2 A per kind: lantern as placed; the rest made corrupted the way placeTrap marks them, one at a time
    const kinds = await pg.evaluate(() => {
      const c = window.__game.core, T = 16, out = {};
      const free = (pool) => pool.find((o) => !o.on);
      const tu = free(c.turrets); Object.assign(tu, { on: true, spd: 1, x: 4.5 * T, y: 2.5 * T, phase: 0, dir: 0, spread: false, owner: 'yours', mini: false, shot: 'fireball' }); out.turret = [tu.x, tu.y];
      const la = free(c.lasers); Object.assign(la, { on: true, x: 4.5 * T, y: 9.5 * T, dir: 0, len: 0, both: false }); out.laser = [la.x, la.y];
      const te = free(c.teslas); Object.assign(te, { on: true, x: 7.5 * T, y: 10.5 * T, arc: 0, r: c.cfg.TESLA_R }); out.tesla = [te.x, te.y];
      const sa = free(c.saws); Object.assign(sa, { on: true, x0: 20.5 * T, y0: 2.5 * T, dx: 0, dy: 1, len: 0, x: 20.5 * T, y: 2.5 * T, spd: 1 }); out.saw = [sa.x, sa.y];
      out.lantern = [c.lanterns.find((o) => o.on).x, c.lanterns.find((o) => o.on).y];
      const C = c.cfg.COLS, R = c.cfg.ROWS, m = c.map;
      const tile = (fl) => { for (let r = 1; r < R - 1; r++) for (let x = 1; x < C - 1; x++) if (m[r * C + x] & fl) return [(x + 0.5) * T, (r + 0.5) * T]; return null; };
      out.spike = tile(c.F.SPA); out.tar = tile(c.F.TAR); out.glyph = tile(c.F.GLYPH);
      const sk = c.enemies.find((e) => e.on && e.type === 'skeleton'); out.skeleton = sk ? [sk.x, sk.y] : null;
      return out;
    });
    const corrupt = (k, on) => pg.evaluate(([k2, o]) => {
      const c = window.__game.core, G = c.G, C = c.cfg.COLS, m = c.map;
      if (k2 === 'turret') c.turrets.forEach((t) => { if (t.on && t.owner === 'yours') t.spd = o ? c.cfg.CORRUPT_SPEED : 1; });
      if (k2 === 'laser') c.lasers.forEach((t) => { if (t.on) t.both = o; });
      if (k2 === 'tesla') c.teslas.forEach((t) => { if (t.on) t.r = c.cfg.TESLA_R + (o ? 1 : 0); });
      if (k2 === 'saw') c.saws.forEach((t) => { if (t.on) t.spd = o ? c.cfg.CORRUPT_SPEED : 1; });
      if (k2 === 'spike') { G.corrupt = o ? 'spike' : 'lantern'; for (let i = 0; i < m.length; i++) if (m[i] & c.F.SPA) { if (o) m[i] |= c.F.SPB; else m[i] &= ~c.F.SPB; } }
      if (k2 === 'tar' || k2 === 'glyph') { G.corrupt = o ? k2 : 'lantern'; c.room.version++; }
      if (k2 === 'skeleton') c.enemies.forEach((e) => { if (e.on && e.type === 'skeleton') e.cor = o; });
    }, [k, on]);
    // spikes up for the spike box
    const res = {};
    for (const k of ['lantern', 'tesla', 'turret', 'laser', 'saw', 'spike', 'tar', 'glyph', 'skeleton']) {
      const p = kinds[k];
      if (!p) { res[k] = 'none'; continue; }
      // the skeleton's box from where it stands now (time ran for the spike step)
      const q = k === 'skeleton' ? await pg.evaluate(() => { const e = window.__game.core.enemies.find((o) => o.on && o.type === 'skeleton'); return e ? [e.x, e.y] : null; }) : p;
      // art pass (2026-12-10, game changed on purpose): the standing pieces' 32 px sprites stand 23 px above the tile centre, spikes 16
      const tall = k === 'lantern' || k === 'tesla' || k === 'turret' || k === 'laser' || k === 'saw';
      const bx = k === 'skeleton' ? [q[0] - 14, q[1] - 30, 28, 40] : tall ? [p[0] - 14, p[1] - 24, 28, 34] : k === 'spike' ? [p[0] - 9, p[1] - 17, 18, 26] : [p[0] - 9, p[1] - 9, 18, 18];
      if (k !== 'lantern') await corrupt(k, true);
      // spikes up, past the strike's trap flash (TRAP_FLASH)
      if (k === 'spike') await pg.evaluate(() => { const c = window.__game.core; let n = 0; while (c.spikeState(c.room.t, 0) !== 2 && n++ < 600) { c.player.inv = 99; c.G.hearts = 5; c.update(1 / 60); } for (let i = 0; i < 9; i++) c.update(1 / 60); });
      await sw('corruptSwap', false); await frame(); await frame(); const a = await block(...bx);
      await sw('corruptSwap', true); await frame(); await frame(); const b = await block(...bx);
      res[k] = moved(a, b, 30);
      if (k !== 'lantern') await corrupt(k, false);
    }
    const lowA = Object.keys(res).filter((k) => !(res[k] >= MIN_A));
    check('c5 A swap per kind (px moved >= 30 levels, swap on vs off): ' + Object.keys(res).map((k) => k + ' ' + res[k]).join(', ') + (lowA.length ? ' | under ' + MIN_A + ': ' + lowA.join(' ') : ''), lowA.length === 0);

    // 1b / 5: chamber 2: no takeover, lantern swapped from its first frame
    const r2 = await pg.evaluate(() => { const c = window.__game.core, G = c.G; for (const s of c.saws) s.on = false; for (const t of c.turrets) t.on = false;
      c.goNext('retry'); const retryCt = G.ctRoom, retryEntry = c.room.entryIndex;
      c.goNext('next'); let k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      G.tut = -1; G.barkPend = 0; G.barkSeen |= 0x3ffc000; /* the entry banner's strip covers row 0, where a tall lantern's head now is */ G.bannerT = 0; c.room.fire = false; c.player.x = c.player.px = 22.5 * 16; c.player.y = c.player.py = 10.5 * 16; for (const e of c.enemies) e.on = false;
      const l = c.lanterns.find((o) => o.on); return { st: G.state, entry: c.room.entryIndex, ctRoom: G.ctRoom, retryCt, retryEntry, l: l ? [l.x, l.y] : null, t: c.room.t }; });
    let a2 = -1;
    if (r2.l) { const bx = [r2.l[0] - 14, r2.l[1] - 24, 28, 34]; await sw('corruptSwap', false); await frame(); const a = await block(...bx); await sw('corruptSwap', true); await frame(); a2 = moved(a, await block(...bx), 30); }
    check('c5 no replay: retry of chamber ' + r2.retryEntry + ' takeover chamber ' + r2.retryCt + ' (want -1)', r2.retryEntry === r1.entry && r2.retryCt === -1);
    check('c5 chamber 2: takeover chamber ' + r2.ctRoom + ' (entry ' + r2.entry + ', ' + r2.st + ', t ' + (r2.t || 0).toFixed(2) + '), lantern swap px ' + a2, r2.st === 'room' && r2.entry !== r1.entry && r2.ctRoom === -1 && a2 >= MIN_A);
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = []; let pass = 0, fail = 0;
  const check = (n, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (ok) pass++; else fail++; };
  module.exports({ errors, check, GAME }).then(() => { errors.forEach((e) => console.log('PAGE ERROR ' + e)); console.log('c5: ' + pass + '/' + (pass + fail) + (errors.length ? ', ' + errors.length + ' page errors' : '')); process.exit(fail || errors.length ? 1 : 0); })
    .catch((e) => { console.log('FAIL c5 threw: ' + e.message); process.exit(1); });
}

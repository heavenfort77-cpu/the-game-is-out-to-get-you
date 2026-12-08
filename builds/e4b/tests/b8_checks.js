require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// b8 (owner 2026-12-08 10:08 "the rest is ok"): the approved b6 / b7 looks in the game. Real page, three.js, game time frozen and
// stepped by hand, canvas pixels on desktop:
//   1 placement pop: 0.05 s of game time after placing, >= 20 pixels around the new piece are >= 40 levels brighter than the same
//     pixels once POP[0] s have passed (the piece itself is in both pictures).
//   2 kill flash: a skeleton killed shows as a white silhouette (>= 40 near-white pixels in its figure box) on the next frame, and the
//     box has < 10 once KFLASH s of game time have passed.
//   3 wall face: on a floor tile under a wall top, >= 50% of the top 3 px band is the face colour FACE[1] (light pool, grade off).
//   4 chamber grade: a floor block's mean colour moves >= 2 levels with the switch on, and comes back with it off.
//   5 fire look: with the switch on, more fire pixels in the front column and the SPILL px past it than with it off (summed over 4
//     time steps); with embers on,
//     ember pixels (EMBERS colours) right of the front that are not there with them off.
// All five FAIL on 52c8eea3 (game_before_b8.html: no switches, nothing drawn). Called from tests/browser.js; standalone:
// node tests/b8_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');

module.exports = async function b8Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  try {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('b8: ' + String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 20000 });
    const frame = async () => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 }); };
    const sw = (k, on) => pg.evaluate(([k2, o]) => { window.__game.core.cfg.FEATURES[k2] = o; }, [k, on]);
    // pixels of a block in logical px; room = true adds the HUD offset
    const block = (bx, by, bw, bh, room) => pg.evaluate(([x, y, w, h, rm]) => {
      const c = window.__game.core, cv = document.querySelector('canvas'), k = cv.width / 416, g = cv.getContext('2d');
      return Array.from(g.getImageData(Math.round(x * k), Math.round(((rm ? c.cfg.HUD : 0) + y) * k), Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))).data);
    }, [bx, by, bw, bh, !!room]);
    // the build screen through a page screenshot (CSS px = 3 per logical px at 1248 wide; the GL frame reader returned an unchanged
    // picture there), decoded in the page
    const shot = async (bx, by, bw, bh) => { const b64 = (await pg.screenshot({ clip: { x: bx * 3, y: by * 3, width: bw * 3, height: bh * 3 } })).toString('base64');
      return pg.evaluate(async (s) => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height;
        const g = cv.getContext('2d'); g.drawImage(im, 0, 0); return Array.from(g.getImageData(0, 0, im.width, im.height).data); }, b64); };
    const white = (d, lo) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] >= lo && d[i + 1] >= lo && d[i + 2] >= lo) n++; return n; };
    const mean = (d) => { const m = [0, 0, 0]; for (let i = 0; i < d.length; i += 4) { m[0] += d[i]; m[1] += d[i + 1]; m[2] += d[i + 2]; } return m.map((v) => v / (d.length / 4)); };
    const ART = await pg.evaluate(() => { const A = window.__game.core.cfg.ART; return { POP: A.POP || [0.24, 6, 3], KFLASH: A.KFLASH || 0.1, FACE: A.FACE || [4, '#2b2338'], SPILL: A.FIRE_SPILL || 8, BT: window.__game.core.cfg.BUILD_TILE }; });

    // 1 placement pop on the build screen (pieces at 3x the room tile, build grid)
    const pop = await pg.evaluate(() => {
      const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0);
      G.tutOn = false; G.tut = -1; c.startBuild(); G.buildRoom = 0; G.hc = -1; for (let i = 0; i < 6; i++) c.setShape(i, 0);
      const L = c.layouts[0];
      for (let r = 2; r < 10; r++) for (let x = 6; x < 20; x++) if (c.fits(L, 'lantern', x, r)) return { c: x, r, ox: c.ui.grid.ox, oy: c.ui.grid.oy, st: G.state };
      return { c: -1, st: G.state };
    });
    for (let i = 0; i < 4; i++) await frame();
    const BT = ART.BT, pb = [pop.ox + (pop.c - 1) * BT, pop.oy + (pop.r - 1) * BT, 3 * BT, 3 * BT];
    const placed = await pg.evaluate(([c0, r0]) => { const c = window.__game.core; const m = c.placeAt(0, 'lantern', c0, r0); c.G.uiVersion++; for (let i = 0; i < 3; i++) c.update(1 / 60); return m + '|' + (c.G.popT !== undefined ? c.G.popT.toFixed(3) : 'none'); }, [pop.c, pop.r]);
    await frame();
    const popDuring = await shot(...pb);
    await pg.evaluate((s) => { const c = window.__game.core; for (let i = 0; i < Math.ceil(s * 60) + 2; i++) c.update(1 / 60); }, ART.POP[0]);
    for (let i = 0; i < 3; i++) await frame();
    const popAfter = await shot(...pb), lum = (d, i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    let popLit = 0; for (let i = 0; i < popAfter.length; i += 4) if (lum(popDuring, i) >= lum(popAfter, i) + 40) popLit++;
    check('b8 placement pop: ' + popLit + ' px around the new lantern >= 40 levels brighter 0.05 s after placing than after ' + ART.POP[0] + ' s (place "' + placed + '", ' + pop.st + ' tile ' + pop.c + ',' + pop.r + ')',
      pop.c >= 0 && popLit >= 20);

    // into a chamber: enemies off, her parked, before the fire
    const rm = await pg.evaluate(() => {
      const c = window.__game.core, G = c.G; c.lockBuild(); while (G.state === 'card' || G.scene >= 0) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      G.tut = -1; for (const e of c.enemies) e.on = false;
      c.player.x = c.player.px = 20.5 * 16; c.player.y = c.player.py = 8.5 * 16; c.player.inv = 99; c.update(1 / 60);
      return { st: G.state, t: c.room.t, fire: c.room.fire };
    });
    await sw('lightPool', false); await sw('chamberGrade', false);
    // 2 kill flash: a skeleton mid-room, drawn, then killed
    const sk = await pg.evaluate(() => { const c = window.__game.core; const e = c.spawnEnemy('skeleton', 12.5 * 16, 6.5 * 16, 'test', 3); e.px = e.x; e.py = e.y; return e ? [e.x, e.y] : null; });
    for (let i = 0; i < 4; i++) await frame();
    const kb = [sk[0] - 14, sk[1] - 30, 28, 40];
    const kAlive = white(await block(...kb, true), 225);
    const kk = await pg.evaluate(() => { const c = window.__game.core; const e = c.enemies.find((o) => o.on && o.type === 'skeleton'); if (!e || !c.killEnemy) return 'no kill hook'; c.killEnemy(e); return 'killed at t ' + c.room.t.toFixed(2); });
    await frame();
    const kFlash = white(await block(...kb, true), 225);
    await pg.evaluate((s) => { const c = window.__game.core; for (let i = 0; i < Math.ceil(s * 60) + 2; i++) { c.player.inv = 99; c.update(1 / 60); } }, ART.KFLASH);
    for (let i = 0; i < 3; i++) await frame();
    const kAfter = white(await block(...kb, true), 225);
    check('b8 kill flash: near-white px in the skeleton\'s box alive ' + kAlive + ', the frame after the kill ' + kFlash + ', after ' + ART.KFLASH + ' s ' + kAfter + ' (' + kk + ', ' + rm.st + ')',
      rm.st === 'room' && kFlash >= 40 && kAfter < 10);

    // 3 wall face: the first floor tile under a wall top with nothing on it, top band 3 px
    const wf = await pg.evaluate(() => { const c = window.__game.core, C = c.cfg.COLS, m = c.map;
      for (let x = 4; x < C - 4; x++) for (let r = 1; r < c.cfg.ROWS - 1; r++) if ((m[(r - 1) * C + x] & c.F.WALL) && !(m[r * C + x] & (c.F.WALL | c.F.EXIT)) && !c.flagsAt(x, r) ) return [x, r];
      return null; });
    const face = ART.FACE[1], fr = parseInt(face.slice(1, 3), 16), fg = parseInt(face.slice(3, 5), 16), fb = parseInt(face.slice(5, 7), 16);
    let faceShare = -1;
    if (wf) { const d = await block(wf[0] * 16 + 1, wf[1] * 16, 14, 3, true); let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - fr) <= 3 && Math.abs(d[i + 1] - fg) <= 3 && Math.abs(d[i + 2] - fb) <= 3) n++; faceShare = n / (d.length / 4); }
    check('b8 wall face: ' + (faceShare * 100).toFixed(0) + '% of the top 3 px of floor tile ' + JSON.stringify(wf) + ' (wall above) is the face colour ' + face, wf && faceShare >= 0.5);

    // 4 chamber grade: a floor block 4 x 4 tiles mid-room
    const gb = [8 * 16, 3 * 16, 64, 64];
    await frame(); const g0 = mean(await block(...gb, true));
    await sw('chamberGrade', true); await frame(); const g1 = mean(await block(...gb, true));
    await sw('chamberGrade', false); await frame(); const g2 = mean(await block(...gb, true));
    const dOn = Math.max(...g1.map((v, i) => Math.abs(v - g0[i]))), dOff = Math.max(...g2.map((v, i) => Math.abs(v - g0[i])));
    check('b8 chamber grade: floor mean colour moves ' + dOn.toFixed(1) + ' levels with it on, ' + dOff.toFixed(1) + ' off again', dOn >= 2 && dOff < 1);

    // 5 fire look: run room time until the front is in column 2+, her kept alive far right
    const fr2 = await pg.evaluate(() => { const c = window.__game.core, G = c.G; let k = 0;
      while (c.room.t < 20 && k++ < 3000) { G.hearts = 5; c.player.inv = 99; for (const e of c.enemies) e.on = false; c.player.x = c.player.px = 22.5 * 16; c.player.y = c.player.py = 8.5 * 16; c.update(1 / 60); }
      return { fc: c.fireCol(c.room.t), st: G.state, t: c.room.t }; });
    const spillB = [fr2.fc * 16, 16, 16 + ART.SPILL, (await pg.evaluate(() => window.__game.core.cfg.ROWS)) * 16 - 32];
    const fireN = (d) => { let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] > 150 && d[i] > d[i + 2] + 60 && d[i] >= d[i + 1]) n++; return n; };
    const fireSum = async () => { let n = 0; for (let s = 0; s < 4; s++) { await pg.evaluate(() => { const c = window.__game.core; c.player.inv = 99; c.G.hearts = 5; c.update(0.1); }); await frame(); n += fireN(await block(...spillB, true)); } return n; };
    await sw('fireLook', false); await sw('embers', false);
    const sOff = await fireSum();
    await sw('fireLook', true);
    const sOn = await fireSum();
    // embers: 1 px motes in the 24 px right of the front, compared over 6 time steps (they move with time)
    const eb = [(fr2.fc + 1) * 16, 0, 24, (await pg.evaluate(() => window.__game.core.cfg.ROWS)) * 16];
    const embCount = async () => { let n = 0; for (let s = 0; s < 6; s++) { await pg.evaluate(() => { const c = window.__game.core; c.player.inv = 99; c.G.hearts = 5; c.update(0.05); }); await frame(); const d = await block(...eb, true);
      for (let i = 0; i < d.length; i += 4) if ((d[i] === 255 && d[i + 1] === 213 && d[i + 2] === 106) || (d[i] === 255 && d[i + 1] === 154 && d[i + 2] === 60) || (d[i] === 168 && d[i + 1] === 40 && d[i + 2] === 26)) n++; } return n; };
    const eOff = await embCount(); await sw('embers', true); const eOn = await embCount();
    check('b8 fire look: fire px in the front column + ' + ART.SPILL + ' px past it ' + sOff + ' off -> ' + sOn + ' on; ember px right of the front ' + eOff + ' off -> ' + eOn + ' on (front column ' + fr2.fc + ', t ' + fr2.t.toFixed(1) + ', ' + fr2.st + ')',
      fr2.st === 'room' && fr2.fc >= 1 && sOn > sOff * 1.5 + 20 && eOn > eOff);
    await ctx.close();
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = []; let pass = 0, fail = 0;
  const check = (n, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (ok) pass++; else fail++; };
  module.exports({ errors, check, GAME }).then(() => { errors.forEach((e) => console.log('PAGE ERROR ' + e)); console.log('b8: ' + pass + '/' + (pass + fail) + (errors.length ? ', ' + errors.length + ' page errors' : '')); process.exit(fail || errors.length ? 1 : 0); });
}

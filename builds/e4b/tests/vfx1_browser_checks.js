require('./gl_harness.js');
// VFX passes 1-3 (T1, 2026-12-09). Called from tests/browser.js; standalone: node tests/vfx1_browser_checks.js [game.html]
// 1 tellTop: chamber 1 with 3x3 spike grids injected, clock frozen in beat A's warning: the light pool, embers and grade on. The warn
//   dots keep >= 90% of their undecorated contrast with the switch on, and lose > 30% with it off (the cause, docs/vfx1/NOTES.md);
//   the same draws per frame both ways.
// 2 throwFx / 3 retakeFx: the same scene frame with the switch on and off (same page, clock set): pixels differ in the effect's region
//   at its time (throw smear, leaves, rim dust, gulp, thud; ring, flare, embers) and not at all at a time with no effect.
// Fails on game_before_vfx1.html (no switches: nothing changes).
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
module.exports = async function vfx1Checks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const frame = async (pg) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 }); };
  try {
    // ---------- 1. tells above the decoration ----------
    {
      const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
      await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
      const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
      await pg.goto(url);
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.art().state !== 'loading', null, { timeout: 20000 });
      const tA = await pg.evaluate(() => {
        const g = window.__game, c = g.core, G = c.G, F = c.F, cfg = c.cfg;
        G.tutOn = false; G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
        c.lockBuild(); let k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 4000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
        G.tut = -1; g.setTimeScale(0);
        for (const e of c.enemies) e.on = false;
        for (let y = 4; y < 7; y++) for (let x = 8; x < 11; x++) { const i = y * cfg.COLS + x; if (!(c.map[i] & F.WALL)) c.map[i] |= F.SPA; }
        let n = 0; for (let i = 0; i < c.map.length; i++) if (c.map[i] & (F.SPA | F.SPB | F.PAD | F.RING | F.JET | F.RIP | F.ROD)) c.hazList[n++] = i;
        c.room.hazCount = n; c.player.x = c.player.px = 3.5 * 16; c.player.y = c.player.py = 9.5 * 16; c.player.inv = 0;
        for (let t = 0.01; t < 6; t += 0.01) if (c.spikeState(t, 0) === 1) return +(t + 0.05).toFixed(2);
        return -1;
      });
      // per warn tile (spike A, not a wall): bright-dot luminance (top 60 px) over the dark socket (bottom 400 px), WCAG style; mean.
      // Read from a screenshot of the page (the test-mirror canvas is not the picture on screen); room top = HUD + the 16 px banner row
      const sharp = require('/opt/npm-tools/node_modules/sharp');
      // fp2 (owner 2026-12-10, game changed on purpose: DARK_A 0.38 -> 0.2): measured under the old, harder darkness, so the limits stand
      const meas = async (deco, top) => {
        const info = await pg.evaluate(([t, d, tp]) => {
          const c = window.__game.core, Fe = c.cfg.FEATURES, F = c.F; c.cfg.ART.LIGHT.DARK_A = 0.38; Fe.lightPool = d; Fe.embers = d; Fe.chamberGrade = d; Fe.tellTop = tp; c.room.t = t;
          const tiles = []; for (let y = 4; y < 7; y++) for (let x = 8; x < 11; x++) if (c.map[y * c.cfg.COLS + x] & F.SPA) tiles.push([x, y]);
          return { tiles, OY: c.cfg.HUD + 16 };
        }, [tA, deco, top]);
        await frame(pg); await frame(pg);
        const draws = await pg.evaluate(() => window.__game.stats.rects);
        const { data, info: im } = await sharp(await pg.locator('canvas').screenshot()).raw().toBuffer({ resolveWithObject: true });
        const k = im.width / 416, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        let sum = 0;
        for (const [x, y] of info.tiles) {
          const L = [];
          for (let yy = Math.round((info.OY + y * 16 + 2) * k); yy < Math.round((info.OY + y * 16 + 14) * k); yy++) for (let xx = Math.round((x * 16 + 2) * k); xx < Math.round((x * 16 + 14) * k); xx++) {
            const i = (yy * im.width + xx) * im.channels; L.push(0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]));
          }
          L.sort((a, b) => a - b); const hi = L.slice(-60).reduce((a, b) => a + b, 0) / 60, lo = L.slice(0, 400).reduce((a, b) => a + b, 0) / 400;
          sum += (hi + 0.05) / (lo + 0.05);
        }
        return { con: info.tiles.length ? sum / info.tiles.length : 0, n: info.tiles.length, draws };
      };
      const bare = await meas(false, false), off = await meas(true, false), on = await meas(true, true);
      const kOff = off.con / bare.con, kOn = on.con / bare.con;
      check('VFX1 tellTop: spike warn dots keep ' + Math.round(kOn * 100) + '% of their contrast under the light pool, embers and grade (switch off: ' + Math.round(kOff * 100) + '%; need >= 90 and < 70), ' + on.n + ' tiles, draws ' + on.draws + ' = ' + off.draws,
        tA > 0 && on.n >= 4 && kOn >= 0.9 && kOff < 0.7 && on.draws === off.draws && errs.length === 0, JSON.stringify({ tA, bare, off, on, errs: errs.slice(0, 2) }));
      errors.push(...errs.map((e) => 'vfx1: ' + e));
      await ctx.close();
    }
    // ---------- 2 and 3. scene effects ----------
    {
      const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
      await ctx.addInitScript({ content: "try { localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}" });
      const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
      await pg.goto(url);
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
      await pg.waitForFunction(() => window.__game.scene && window.__game.scene().state === 'ready' && window.__game.fe().on, null, { timeout: 20000 }).catch(() => {});
      const play = (nm) => pg.evaluate((n) => { const g = window.__game, G = g.core.G; g.setTimeScale(0); const i = g.scene().names.indexOf(n);
        G.state = 'card'; G.cardLines = ['']; G.cardNext = 'title'; G.cardT = 0; G.uiVersion++; G.scene = i; G.sceneT = 0; G.sceneTap = 0; G.sceneN++; return i; }, nm);
      // pixels that differ, switch on vs off, at scene time t, in the rect [x, y, w, h] (game px of the 416 x 208 scene)
      const diff = (sw, t, r) => pg.evaluate(async ([s, tt, R]) => {
        const g = window.__game, G = g.core.G, Fe = g.core.cfg.FEATURES, cv = document.querySelector('canvas'), k = cv.width / 416, c2 = cv.getContext('2d');
        const grab = async (on) => { Fe[s] = on; G.sceneN++; G.sceneT = tt; const f0 = g.stats.frames; while (g.stats.frames - f0 < 3) await new Promise((q) => requestAnimationFrame(q));
          return c2.getImageData(Math.round(R[0] * k), Math.round(R[1] * k), Math.round(R[2] * k), Math.round(R[3] * k)).data; };
        const a = await grab(true), b = await grab(false); Fe[s] = true;
        let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++;
        return Math.round(n / (k * k));
      }, [sw, t, r]);
      const okScene = (await play('blue')) >= 0;
      const B = {
        smear: await diff('throwFx', 5.47, [190, 70, 36, 70]), leaves: await diff('throwFx', 5.47, [193, 142, 30, 16]),
        rim: await diff('throwFx', 5.6, [180, 128, 56, 40]), gulp: await diff('throwFx', 6.05, [160, 130, 96, 40]),
        thud: await diff('throwFx', 6.26, [0, 0, 416, 208]), still: await diff('throwFx', 3.0, [0, 0, 416, 208])
      };
      check('VFX2 throwFx (Blue): afterimages ' + B.smear + ' px, leaves ' + B.leaves + ', rim dust ' + B.rim + ', gulp ' + B.gulp + ', thud ' + B.thud + ' differ with the switch; at 3.0 s ' + B.still + ' (need 0)',
        okScene && B.smear >= 20 && B.leaves >= 20 && B.rim >= 6 && B.gulp >= 10 && B.thud >= 2000 && B.still === 0, JSON.stringify(B));
      // fp2 revenge (owner 2026-12-10, game changed on purpose): the scene after a win is 'retake'; these effects start as she sits
      const t0 = await pg.evaluate(() => { const g = window.__game; return g.scene().names[g.core.scn.ret] === 'retake' ? g.core.cfg.SCENE.FX_RETAKE_T0 : 0; });
      await play(t0 ? 'retake' : 'return');
      const R = { ring: await diff('retakeFx', t0 + 0.3, [0, 0, 416, 208]), flare: await diff('retakeFx', t0 + 0.2, [28, 16, 12, 14]), embers: await diff('retakeFx', t0 + 1.5, [160, 60, 96, 90]) };
      await play('blue');
      R.other = await diff('retakeFx', 5.47, [0, 0, 416, 208]);
      check('VFX3 retakeFx (return scene): ring ' + R.ring + ' px, torch flare ' + R.flare + ', embers ' + R.embers + ' differ with the switch; in an ambush ' + R.other + ' (need 0)',
        R.ring >= 200 && R.flare >= 3 && R.embers >= 6 && R.other === 0 && errs.length === 0, JSON.stringify({ R, errs: errs.slice(0, 2) }));
      errors.push(...errs.map((e) => 'vfx1 scenes: ' + e));
      await ctx.close();
    }
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const errors = []; let pass = 0, n = 0;
  module.exports({ errors, check: (nm, ok, d) => { n++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + nm + (ok ? '' : '\n     ' + d)); }, GAME })
    .then(() => { console.log(pass + ' of ' + n + ' checks pass' + (errors.length ? '; page errors: ' + errors.slice(0, 3).join(' | ') : '')); });
}

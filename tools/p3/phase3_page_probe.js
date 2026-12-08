require('../../builds/e4b/tests/gl_harness.js');
// P3 page probe (2026-12-08, tools only): the perf gate's phase 3 flow in the real page (pinned dice, cap 60, lantern dungeon, boss2, good
// bot seed 1, hearts / HP / p3T held), without the heap part. Logs every 2 s of the 26 s: her tile, his tile, holes, slashes, her state
// (dash, hurt), whether a 4-way path over floor that is not a hole joins her to him, and his own state. Usage:
// node tools/p3/phase3_page_probe.js [game.html] [runs] [desktop|phone]
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html')), N = +(process.argv[3] || 6), VIEW = process.argv[4] || 'desktop';
const BOT = process.env.PERF_BOT || path.join(__dirname, '../../builds/e4b/tests/bot.js');
const opts = VIEW === 'phone' ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true } : { viewport: { width: 1920, height: 1080 } };
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
(async () => {
  console.log('testing ' + GAME + ' sha256 ' + require('crypto').createHash('sha256').update(require('fs').readFileSync(GAME)).digest('hex').slice(0, 12) + ' ' + VIEW + ' bot ' + path.basename(BOT));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  let zero = 0;
  for (let run = 1; run <= N; run++) {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript(() => { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; });
    await ctx.addInitScript({ content: CAP60 });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto('file://' + GAME);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    await pg.waitForFunction(() => !window.__game.art || window.__game.art().state !== 'loading', null, { timeout: 20000 });
    for (let i = 0; i < 80 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    await pg.addScriptTag({ path: BOT });
    await pg.evaluate(() => {
      const core = window.__game.core;
      core.G.state = 'build'; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
      for (let room = 0; room < core.G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
      core.lockBuild(); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(1 / 60); }
    });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 20000 });
    await pg.evaluate(() => {
      const core = window.__game.core; let i = 0; while (core.chambers[i].kind !== 'boss2') i++;
      for (let k = 0; k < 3000 && core.room.kind !== 'boss2'; k++) {
        core.G.ci = i - 1; core.G.tut = -1; core.G.tutOn = false; core.player.x = 25.5 * 16; core.player.y = 6 * 16;
        core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false;
        core.update(core.cfg.STEP); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(core.cfg.STEP); }
      }
    });
    await pg.waitForFunction(() => window.__game.core.room.kind === 'boss2' && window.__game.core.G.state === 'room', null, { timeout: 10000 });
    await pg.evaluate(() => {
      const core = window.__game.core, bot = window.makeBot(core, { skill: 'good', seed: 1 }), orig = core.update;
      core.update = function (dt) { bot(dt); orig(dt); if (core.G.state === 'room') { core.G.hearts = core.cfg.HEARTS; core.hero.hp = 1e9; if (core.hero.phase === 3) core.hero.p3T = 0; } };
      core.hero.ringT = 0; window.__game.setTimeScale(1);
      window.__seedInfo = window.__gameSeed;
      if (core.startPhase3) core.startPhase3();
      window.__probe = function () {
        const C = core.cfg.COLS, R = core.cfg.ROWS, T = 16, p = core.player, h = core.hero;
        const s = Math.floor(p.y / T) * C + Math.floor(p.x / T), g = Math.floor(h.y / T) * C + Math.floor(h.x / T);
        const seen = new Uint8Array(C * R), q = [s]; seen[s] = 1; let free = false;
        for (let i = 0; i < q.length; i++) { const k = q[i]; if (k === g) { free = true; break; } const c = k % C, r = (k / C) | 0;
          for (let d = 0; d < 4; d++) { const nc = c + core.DX[d], nr = r + core.DY[d], nk = nr * C + nc; if (nc < 0 || nr < 0 || nc >= C || nr >= R || seen[nk] || core.solid(nc, nr) || core.crumble[nk] === 2) continue; seen[nk] = 1; q.push(nk); } }
        let holes = 0; for (let k = 0; k < C * R; k++) if (core.crumble[k] === 2) holes++;
        return { t: +core.room.t.toFixed(1), her: Math.floor(p.x / T) + ',' + Math.floor(p.y / T), him: Math.floor(h.x / T) + ',' + Math.floor(h.y / T), hOn: h.on ? 1 : 0, ph: h.phase, holes, sl: p.slashId, free, inp: (+core.input.mx).toFixed(2) + ',' + (+core.input.my).toFixed(2), st: core.G.state, hs: core.G.hitStop ? 1 : 0, hst: h.state || '' };
      };
    });
    const log = [];
    for (let k = 0; k < 13; k++) { await pg.waitForTimeout(2000); log.push(await pg.evaluate(() => window.__probe())); }
    const seed = await pg.evaluate(() => window.__seedInfo);
    const sl = log[log.length - 1].sl - log[2].sl;
    if (sl <= 0) zero++;
    console.log('run ' + run + ' seed ' + seed + ' slashes in the last 20 s ' + sl + ' errs ' + errs.length);
    for (const e of log) console.log('  ' + JSON.stringify(e));
    await ctx.close();
  }
  await browser.close();
  console.log('slashes 0 in ' + zero + ' of ' + N); console.log('exit');
})();

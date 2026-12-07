// b3 capture: stills (look off | on) and short clips of builds/e4b/sample_b3.html at desktop play size (canvas 1664 x 832, 4x).
// Game time is frozen (setTimeScale 0) and stepped by hand (core.update at 1/30 s) with one drawn frame per step, so every frame is
// deterministic. Writes PNGs into <out>/ and clip frames into <out>/clip_<name>/; tools/b3/assemble.sh makes the sheet and the MP4s.
// usage: node tools/b3/capture.js <out dir>
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b'), OUT = path.resolve(process.argv[2] || '/tmp/b3');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const LOOKS = ['placePop', 'corruptGlitch', 'wallFace', 'killPunch', 'motes', 'chamberGrade', 'fireLook'];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1664, height: 832 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/sample_b3.html');
  await pg.waitForFunction(() => window.__game && window.__game.core && window.__game.core.G.state === 'title', null, { timeout: 30000 });
  await pg.waitForFunction(() => window.__game.coreWarm() === -1, null, { timeout: 30000 }).catch(() => {});
  const gl = await pg.evaluate(() => !!(window.__game.glx && window.__game.glx.isGL));
  const frame = () => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const looks = (on) => pg.evaluate(([L, o]) => { const f = window.__game.core.cfg.FEATURES; for (const k of L) f[k] = o; }, [LOOKS, on]);
  const shot = async (name, clip) => { await frame(); await pg.screenshot({ path: path.join(OUT, name + '.png'), clip }); };
  // a chamber with 2 lanterns, a tesla and spikes, tutorial off, game time frozen; ci = chamber index
  const toRoom = (ci, corrupt) => pg.evaluate(([ci2, cor]) => {
    const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0); G.tut = -1;
    c.startBuild(); G.tut = -1;
    const put = (t, x, r) => { for (let d = 0; d < 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!c.placeAt(0, t, x + dx, r + dy)) return 1; return 0; };
    put('lantern', 8, 4); put('lantern', 17, 8); put('tesla', 12, 6); put('spike', 6, 9);
    c.lockBuild(); let k = 0;
    while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; if (ci2 > 0) { G.ci = ci2 - 1; c.goNext('next'); k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); } }
    G.tut = -1; G.corrupt = cor || ''; c.player.hp = 99; G.hearts = 5; return G.state + ' ' + c.room.kind + ' ci ' + G.ci;
  }, [ci, corrupt]);
  // step game time to t (her kept alive, standing near the entry)
  const stepTo = (t) => pg.evaluate((tt) => { const c = window.__game.core, G = c.G; let n = 0; while (c.room.t < tt && n++ < 40000 && G.state === 'room') { G.hearts = 5; c.player.inv = 1; c.update(1 / 60); } return c.room.t; }, t);
  const log = [];
  log.push('GL ' + gl + ', room: ' + await toRoom(0, ''));
  // 1 room at t 22 (fire 2-3 columns in): all looks off | all on, full screen
  await stepTo(22); await looks(false); await shot('room_off'); await looks(true); await shot('room_on');
  // wall faces alone (baked into the room layer: rebuilt on each switch), full scale crop of the room's middle
  const wclip = { x: 416, y: 64, width: 832, height: 416 };
  await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.wallFace = false; c.room.version++; }); await shot('wall_off', wclip);
  await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.wallFace = true; c.room.version++; }); await shot('wall_on', wclip);
  // 2 fire close-up at t 30: fire look + motes off | on (left 640 px)
  await stepTo(30); await looks(false); await shot('fire_off', { x: 0, y: 0, width: 760, height: 832 });
  await pg.evaluate(() => { const f = window.__game.core.cfg.FEATURES; f.fireLook = true; f.motes = true; f.lightPool = true; }); await shot('fire_on', { x: 0, y: 0, width: 760, height: 832 });
  // 3 glitch on the corrupted lanterns at a glitch moment
  await looks(true); await pg.evaluate(() => { window.__game.core.G.corrupt = 'lantern'; });
  const tg = await pg.evaluate(() => { const c = window.__game.core, P = c.cfg.ART.GLITCH[0]; return (Math.floor(c.room.t / P) + 1) * P + 0.03; });
  await stepTo(tg); await shot('glitch_on');
  await pg.evaluate(() => { window.__game.core.cfg.FEATURES.corruptGlitch = false; }); await shot('glitch_off');
  // 4 kill punch at its peak, centred on her (a kill near her)
  await looks(true); await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.punchAt = c.room.t - c.cfg.ART.PUNCH[0] / 2; G.punchX = c.player.x; G.punchY = c.player.y; });
  await shot('punch_on'); await pg.evaluate(() => { window.__game.core.G.punchAt = -9; }); await shot('punch_off');
  // 5 chamber grade: chamber 7 (warm end), on | off
  log.push('room 7: ' + await toRoom(6, '')); await looks(true); await stepTo(4); await shot('grade7_on');
  await pg.evaluate(() => { window.__game.core.cfg.FEATURES.chamberGrade = false; }); await shot('grade7_off');
  // 6 placement pop on the build screen (pop slowed x10 for the stills: frames at 10% and 40% of it)
  await looks(true);
  await pg.evaluate(() => { const g = window.__game, c = g.core; g.setTimeScale(1); c.cfg.ART.POP[0] = 2.4; c.startBuild(); c.G.tut = -1; });
  await frame(); await frame();
  await pg.evaluate(() => { const c = window.__game.core; for (let d = 0; d < 6; d++) for (let r = 5 - d; r <= 5 + d; r++) for (let x = 12 - d; x <= 12 + d; x++) if (!c.placeAt(0, 'spike', x, r)) return; });
  await pg.waitForTimeout(240); await shot('pop_a'); await pg.waitForTimeout(720); await shot('pop_b');
  await pg.evaluate(() => { window.__game.core.cfg.ART.POP[0] = 0.24; });
  // clips: game time stepped 1/30 s per frame, one screenshot each
  const clip = async (name, n, before) => {
    const d = path.join(OUT, 'clip_' + name); fs.mkdirSync(d, { recursive: true });
    for (let i = 0; i < n; i++) { if (before) await before(i); await frame(); await pg.screenshot({ path: path.join(d, String(i).padStart(4, '0') + '.png'), type: 'png', clip: { x: 0, y: 0, width: 1664, height: 832 } }); }
  };
  const adv = () => pg.evaluate(() => { const c = window.__game.core, G = c.G; G.hearts = 5; c.player.inv = 1; c.update(1 / 60); c.update(1 / 60); });
  // fire: 4 s each, old look then new look (same chamber, same time window)
  log.push('fire room: ' + await toRoom(0, '')); await stepTo(24);
  await looks(false); await clip('fire_old', 120, adv);
  log.push('fire room 2: ' + await toRoom(0, '')); await stepTo(24);
  await looks(true); await pg.evaluate(() => { window.__game.core.cfg.FEATURES.killPunch = false; }); await clip('fire_new', 120, adv);
  // glitch: 3 s with a corrupted lantern
  await pg.evaluate(() => { window.__game.core.G.corrupt = 'lantern'; }); await clip('glitch', 90, adv);
  // punch: a kill every 0.6 s of game time over 3 s (the punch set by hand at her feet)
  await pg.evaluate(() => { window.__game.core.cfg.FEATURES.killPunch = true; window.__game.core.G.corrupt = ''; });
  await clip('punch', 90, async (i) => { await adv(); if (i % 18 === 0) await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.punchAt = c.room.t; G.punchX = c.player.x + 10; G.punchY = c.player.y; }); });
  // pop: build screen, real time (the pop runs on the wall clock): place 3 pieces 0.5 s apart, 30 frames each
  await pg.evaluate(() => { const g = window.__game, c = g.core; g.setTimeScale(1); c.startBuild(); c.G.tut = -1; });
  // the pop runs on performance.now: a virtual clock for the clip (capture only), 1/30 s per frame
  await pg.evaluate(() => { const real = performance.now.bind(performance); window.__vt = real(); performance.now = () => window.__vt; });
  const dp = path.join(OUT, 'clip_pop'); fs.mkdirSync(dp, { recursive: true }); let fi = 0;
  for (const [t, x, r] of [['spike', 8, 5], ['turret', 14, 3], ['tar', 18, 8]]) {
    await pg.evaluate(([t2, x2, r2]) => { const c = window.__game.core; for (let d = 0; d < 6; d++) for (let rr = r2 - d; rr <= r2 + d; rr++) for (let xx = x2 - d; xx <= x2 + d; xx++) if (!c.placeAt(0, t2, xx, rr)) return; }, [t, x, r]);
    for (let i = 0; i < 15; i++) { await frame(); await pg.screenshot({ path: path.join(dp, String(fi++).padStart(4, '0') + '.png'), clip: { x: 0, y: 0, width: 1664, height: 832 } }); await pg.evaluate(() => { window.__vt += 1000 / 30; }); }
  }
  log.push('pop frames ' + fi + ' (virtual clock, 30 fps)');
  log.push('page errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n') + '\n'); console.log(log.join('\n'));
  await browser.close(); srv.close();
})();

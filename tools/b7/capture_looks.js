// b7 capture: builds/e4b/sample_b7.html at desktop play size (canvas 1664 x 832, 4x). Game time frozen and stepped by hand.
// Writes PNG stills and clip frame folders into <out>; tools/b7/assemble.py labels and lays them out.
// usage: node tools/b7/capture_looks.js <out dir>
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b'), OUT = path.resolve(process.argv[2] || '/tmp/b7');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const LOOKS = ['placePop', 'corruptGlitch', 'wallFace', 'killPunch', 'killFlash', 'chamberGrade'];
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1664, height: 832 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage(), errs = [], log = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/sample_b7.html');
  await pg.waitForFunction(() => window.__game && window.__game.core && window.__game.core.G.state === 'title', null, { timeout: 30000 });
  await pg.waitForFunction(() => window.__game.coreWarm() === -1, null, { timeout: 30000 }).catch(() => {});
  const frame = () => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const set = (k, on) => pg.evaluate(([k2, o]) => { const f = window.__game.core.cfg.FEATURES; for (const x of [].concat(k2)) f[x] = o; }, [k, on]);
  const shot = async (name, clip) => { await frame(); await pg.screenshot({ path: path.join(OUT, name + '.png'), clip }); };
  // chamber ci (0-based), 2 lanterns + a tesla, her parked, enemies kept, time frozen
  const toRoom = (ci, bare) => pg.evaluate(([ci2, bare2]) => {
    const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0); G.tut = -1; c.startBuild(); G.tut = -1;
    const put = (t, x, r) => { for (let d = 0; d < 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!c.placeAt(0, t, x + dx, r + dy)) return 1; return 0; };
    if (!bare2) { put('lantern', 9, 4); put('lantern', 17, 8); put('tesla', 13, 6); }
    c.lockBuild(); let k = 0;
    const skip = () => { k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); } };
    skip(); if (ci2 > 0) { G.ci = ci2 - 1; c.goNext('next'); skip(); }
    G.tut = -1; G.corrupt = ''; return G.state + ' ' + c.room.kind + ' ci ' + G.ci;
  }, [ci, !!bare]);
  const step = (n) => pg.evaluate((n2) => { const c = window.__game.core, G = c.G; for (let i = 0; i < n2; i++) { G.hearts = 5; c.player.inv = 1; c.update(1 / 60); } return c.room.t; }, n);
  // ---- wall faces: chamber 1, off | on (room layer rebuilt)
  log.push('room ' + await toRoom(0)); await set(LOOKS, false); await step(60);
  await pg.evaluate(() => { window.__game.core.room.version++; }); await shot('wall_off');
  await set('wallFace', true); await pg.evaluate(() => { window.__game.core.room.version++; }); await shot('wall_on');
  // ---- glitch: corrupted lanterns at a glitch moment, off | on; clip 3 s
  await set(LOOKS, false); await set('wallFace', true);
  await pg.evaluate(() => { const c = window.__game.core; c.G.corrupt = 'lantern'; c.room.version++; });
  const tg = await pg.evaluate(() => { const c = window.__game.core, P = c.cfg.ART.GLITCH[0]; return (Math.floor(c.room.t / P) + 1) * P + 0.03; });
  await pg.evaluate((tt) => { const c = window.__game.core; let n = 0; while (c.room.t < tt && n++ < 2000) { c.G.hearts = 5; c.player.inv = 1; c.update(1 / 60); } }, tg);
  await shot('glitch_off'); await set('corruptGlitch', true); await shot('glitch_on');
  const lan = await pg.evaluate(() => window.__game.core.lanterns.filter((l) => l.on).map((l) => [l.x, l.y]));
  log.push('lanterns ' + JSON.stringify(lan));
  const clipDir = async (name, n, before) => { const d = path.join(OUT, 'clip_' + name); fs.mkdirSync(d, { recursive: true });
    for (let i = 0; i < n; i++) { if (before) await before(i); await frame(); await pg.screenshot({ path: path.join(d, String(i).padStart(4, '0') + '.png') }); } };
  await clipDir('glitch', 90, () => step(2));
  await pg.evaluate(() => { window.__game.core.G.corrupt = ''; });
  // ---- kill: the same staged kill (an enemy near her taken off at a set room time) with the punch-in, then with the white flash
  const stageKill = () => pg.evaluate(() => {
    const c = window.__game.core, G = c.G, en = c.enemies; let bi = -1, bd = 1e9;
    for (let i = 0; i < en.length; i++) if (en[i].on) { const d = Math.hypot(en[i].x - c.player.x, en[i].y - c.player.y); if (d < bd) { bd = d; bi = i; } }
    if (bi < 0) return null;
    const e = en[bi]; e.on = false; G.punchAt = c.room.t; G.punchX = e.x; G.punchY = e.y; G.kfAt = c.room.t; G.kfI = bi; return [e.x, e.y, bi, e.type];
  });
  const killClip = async (name, feature) => {
    // no traps here (a trap kill would flash too), the kill markers cleared, then 12 quiet frames before the staged kill
    log.push(name + ' room ' + await toRoom(0, true)); await set(LOOKS, false); await set(['wallFace', feature], true); await step(150);
    await pg.evaluate(() => { const G = window.__game.core.G; G.kfAt = -9; G.punchAt = -9; G.kfI = -1; });
    const d = path.join(OUT, 'clip_' + name); fs.mkdirSync(d, { recursive: true }); let k = null;
    for (let i = 0; i < 45; i++) {
      if (i === 12) k = await stageKill();
      await step(1); await frame(); await pg.screenshot({ path: path.join(d, String(i).padStart(4, '0') + '.png') });
    }
    log.push(name + ' kill at ' + JSON.stringify(k));
    return k;
  };
  const kp = await killClip('punch', 'killPunch');
  const kf = await killClip('flash', 'killFlash');
  fs.writeFileSync(path.join(OUT, 'kills.json'), JSON.stringify({ kp, kf }));
  // ---- chamber tint: chambers 1, 3, 5, 7 with it on, and chamber 7 off
  for (const ci of [0, 2, 4, 6]) { log.push('tint room ' + await toRoom(ci)); await set(LOOKS, false); await set(['wallFace', 'chamberGrade'], true); await step(30); await shot('tint_on_c' + (ci + 1)); if (ci === 6 || ci === 0) { await set('chamberGrade', false); await shot('tint_off_c' + (ci + 1)); } }
  // ---- placement pop: build screen, the pop on a virtual clock (performance.now) at 30 fps
  await set(LOOKS, false); await set('placePop', true);
  await pg.evaluate(() => { const g = window.__game, c = g.core; g.setTimeScale(1); c.startBuild(); c.G.tut = -1; });
  await frame(); await frame();
  await pg.evaluate(() => { const real = performance.now.bind(performance); window.__vt = real(); performance.now = () => window.__vt; });
  const dp = path.join(OUT, 'clip_pop'); fs.mkdirSync(dp, { recursive: true }); let fi = 0; const popAt = [];
  for (const [t, x, r] of [['spike', 8, 5], ['turret', 14, 3], ['tar', 18, 8]]) {
    const where = await pg.evaluate(([t2, x2, r2]) => { const c = window.__game.core; for (let d = 0; d < 6; d++) for (let rr = r2 - d; rr <= r2 + d; rr++) for (let xx = x2 - d; xx <= x2 + d; xx++) if (!c.placeAt(0, t2, xx, rr)) return [xx, rr, c.ui.grid.ox, c.ui.grid.oy, c.cfg.BUILD_TILE]; return null; }, [t, x, r]);
    popAt.push([fi, where]);
    // a real tap marks the build screen for redraw; placing through the core does not: move the pointer onto the piece's tile
    if (where) { const box = await pg.locator('canvas').boundingBox(), kk = box.width / 416; await pg.mouse.move(box.x + (where[2] + (where[0] + 0.5) * where[4]) * kk, box.y + (where[3] + (where[1] + 0.5) * where[4]) * kk); }
    for (let i = 0; i < 15; i++) { await frame(); await pg.screenshot({ path: path.join(dp, String(fi++).padStart(4, '0') + '.png') }); await pg.evaluate(() => { window.__vt += 1000 / 30; }); }
  }
  fs.writeFileSync(path.join(OUT, 'pop.json'), JSON.stringify(popAt));
  log.push('page errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n') + '\n'); console.log(log.join('\n'));
  await browser.close(); srv.close();
})();

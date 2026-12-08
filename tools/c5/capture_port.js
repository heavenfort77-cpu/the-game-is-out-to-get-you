// c5 port capture: builds/e4b/index.html at desktop play size (1664 x 832, 4 screen px per game px), game time frozen and stepped by hand.
// Cycle 3 build, 8 lanterns (the corrupted type) + spike, tar, glyph, skeleton; chamber 1. Writes <out>/<scene>_now.png and _new.png
// (c5 switches off | on, same moment): lantern (quiet beat), warn (his beat's warn: outline), take1 / take2 / take3 (tendrils 0.3 s, 0.6 s,
// flash), kinds (tesla, turret, laser, saw added and every kind made corrupted the way the rules mark it, one at a time: kinds_<k>).
// usage: node tools/c5/capture_port.js <out dir>
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b'), OUT = path.resolve(process.argv[2] || '/tmp/c5port');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const SW = ['corruptSwap', 'corruptCreep', 'corruptTake'];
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
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
  await pg.waitForFunction(() => window.__game && window.__game.core && window.__game.core.G.state === 'title', null, { timeout: 30000 });
  await pg.waitForFunction(() => window.__game.art().state !== 'loading', null, { timeout: 30000 });
  const frame = () => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const set = (on) => pg.evaluate((o) => { const f = window.__game.core.cfg.FEATURES; for (const x of ['corruptSwap', 'corruptCreep', 'corruptTake']) f[x] = o; }, on);
  const room = await pg.evaluate(() => {
    const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0); G.tutOn = false; G.tut = -1; G.cycle = 3; c.startBuild(); G.tut = -1;
    const put = (rm, t, x, r) => { for (let d = 0; d < 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!c.placeAt(rm, t, x + dx, r + dy)) return 1; return 0; };
    for (let rm = 0; rm < G.nRooms; rm++) { G.budget = 99; put(rm, 'lantern', 8, 3); put(rm, 'lantern', 16, 8); }
    G.budget = 99; put(0, 'spike', 11, 8); put(0, 'tar', 14, 3); put(0, 'glyph', 19, 4); put(0, 'skeleton', 12, 5);
    c.lockBuild(); let k = 0;
    while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; c.room.fire = false;
    c.player.x = c.player.px = 22.5 * 16; c.player.y = c.player.py = 10.5 * 16;
    return { st: G.state, corrupt: G.corrupt, col: c.ranger.col, hud: c.cfg.HUD, ct: G.ctRoom };
  });
  log.push(JSON.stringify(room));
  const K = 4, clip = { x: 0, y: room.hud * K, width: 416 * K, height: 192 * K };
  const pair = async (name) => { await set(false); await frame(); await pg.screenshot({ path: path.join(OUT, name + '_now.png'), clip });
    await set(true); await frame(); await pg.screenshot({ path: path.join(OUT, name + '_new.png'), clip }); };
  const toT = (tt) => pg.evaluate((t2) => { const c = window.__game.core; let n = 0; while (c.room.t < t2 && n++ < 9000) { c.G.hearts = 5; c.player.inv = 99; c.update(1 / 60); } return c.room.t; }, tt);
  const TK = await pg.evaluate(() => window.__game.core.cfg.ART.TAKE);
  // takeover (the switches only change the drawing, so now / new is the same moment)
  await toT(TK[3] + 0.3); await pair('take1');
  await toT(TK[3] + 0.6); await pair('take2');
  await toT(TK[3] + TK[0] + TK[1] * 0.5); await pair('take3');
  // a quiet moment and his beat's warn
  const quiet = await pg.evaluate(() => { const c = window.__game.core; let n = 0; while (c.spikeState(c.room.t, c.cfg.COUNTER_OFFSET) !== 0 && n++ < 600) { c.player.inv = 99; c.G.hearts = 5; c.update(1 / 60); } return c.room.t; });
  await pair('lantern');
  await pg.evaluate(() => { const c = window.__game.core; let n = 0; while (c.spikeState(c.room.t, c.cfg.COUNTER_OFFSET) !== 1 && n++ < 600) { c.player.inv = 99; c.G.hearts = 5; c.update(1 / 60); } for (let i = 0; i < 10; i++) c.update(1 / 60); });
  await pair('warn');
  // kinds: add tesla, turret, laser, saw; one kind corrupted at a time (lanterns stay corrupted: they are the real one)
  await pg.evaluate(() => { const c = window.__game.core, T = 16, free = (p) => p.find((o) => !o.on);
    Object.assign(free(c.turrets), { on: true, spd: 1, x: 4.5 * T, y: 2.5 * T, phase: 0, dir: 0, spread: false, owner: 'yours', mini: false, shot: 'fireball' });
    Object.assign(free(c.lasers), { on: true, x: 4.5 * T, y: 9.5 * T, dir: 0, len: 0, both: false });
    Object.assign(free(c.teslas), { on: true, x: 7.5 * T, y: 10.5 * T, arc: 0, r: c.cfg.TESLA_R });
    Object.assign(free(c.saws), { on: true, x0: 20.5 * T, y0: 2.5 * T, dx: 0, dy: 1, len: 0, x: 20.5 * T, y: 2.5 * T, spd: 1 });
    while (c.spikeState(c.room.t, 0) !== 2) { c.player.inv = 99; c.G.hearts = 5; c.update(1 / 60); } for (let i = 0; i < 9; i++) c.update(1 / 60); });
  const corrupt = (k, o) => pg.evaluate(([k2, on]) => { const c = window.__game.core, G = c.G, m = c.map;
    if (k2 === 'turret') c.turrets.forEach((t) => { if (t.on && t.owner === 'yours') t.spd = on ? c.cfg.CORRUPT_SPEED : 1; });
    if (k2 === 'laser') c.lasers.forEach((t) => { if (t.on) t.both = on; });
    if (k2 === 'tesla') c.teslas.forEach((t) => { if (t.on) t.r = c.cfg.TESLA_R + (on ? 1 : 0); });
    if (k2 === 'saw') c.saws.forEach((t) => { if (t.on) t.spd = on ? c.cfg.CORRUPT_SPEED : 1; });
    if (k2 === 'spike') { G.corrupt = on ? 'spike' : 'lantern'; for (let i = 0; i < m.length; i++) if (m[i] & c.F.SPA) { if (on) m[i] |= c.F.SPB; else m[i] &= ~c.F.SPB; } }
    if (k2 === 'tar' || k2 === 'glyph') { G.corrupt = on ? k2 : 'lantern'; c.room.version++; }
    if (k2 === 'skeleton') c.enemies.forEach((e) => { if (e.on && e.type === 'skeleton') e.cor = on; }); }, [k, o]);
  for (const k of ['tesla', 'turret', 'laser', 'saw', 'spike', 'tar', 'glyph', 'skeleton']) { await corrupt(k, true); await pair('kinds_' + k); await corrupt(k, false); }
  log.push('quiet t ' + quiet.toFixed(2) + '; errors ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n') + '\n');
  console.log(log.join('\n'));
  await browser.close(); srv.close();
})();

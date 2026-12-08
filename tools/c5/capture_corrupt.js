// c5 capture: builds/e4b/sample_c5.html at desktop play size (1664 x 832, 4 screen px per game px), game time frozen and stepped by hand.
// Chamber 1 with 2 lanterns + a tesla, the lanterns corrupted (G.corrupt = 'lantern', cycle 3 ranger colour). Writes into <out>:
//   now.png / new.png (same moment: today's game | A + B), warn.png (his beat's warn: outline), clip_take/ (takeover, C), clip_loop/ (A + B
//   over one beat). Crops: the whole room (below the HUD). usage: node tools/c5/capture_corrupt.js <out dir>
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b'), OUT = path.resolve(process.argv[2] || '/tmp/c5');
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
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/sample_c5.html');
  await pg.waitForFunction(() => window.__game && window.__game.core && window.__game.core.G.state === 'title', null, { timeout: 30000 });
  await pg.waitForFunction(() => window.__game.coreWarm() === -1, null, { timeout: 30000 }).catch(() => {});
  const frame = () => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const set = (k, on) => pg.evaluate(([k2, o]) => { const f = window.__game.core.cfg.FEATURES; for (const x of [].concat(k2)) f[x] = o; }, [k, on]);
  const room = await pg.evaluate(() => {
    const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0); G.tut = -1; G.cycle = 3; c.startBuild(); G.tut = -1;
    const put = (t, x, r) => { for (let d = 0; d < 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!c.placeAt(0, t, x + dx, r + dy)) return 1; return 0; };
    put('lantern', 9, 4); put('lantern', 17, 8); put('tesla', 13, 6);
    c.lockBuild(); let k = 0;
    while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; G.corrupt = 'lantern'; for (const e of c.enemies) e.on = false; c.room.fire = false;
    c.player.x = c.player.px = 22.5 * 16; c.player.y = c.player.py = 2.5 * 16;
    return { st: G.state, col: c.ranger.col, lan: c.lanterns.filter((l) => l.on).map((l) => [l.x, l.y]), hud: c.cfg.HUD };
  });
  log.push(JSON.stringify(room)); fs.writeFileSync(path.join(OUT, 'room.json'), JSON.stringify(room));
  const K = 4, clip = { x: 0, y: room.hud * K, width: 416 * K, height: 192 * K };
  const shot = async (name) => { await frame(); await pg.screenshot({ path: path.join(OUT, name + '.png'), clip }); };
  const toT = (tt) => pg.evaluate((t2) => { const c = window.__game.core; let n = 0; while (c.room.t < t2 && n++ < 5000) { c.G.hearts = 5; c.player.inv = 1; for (const e of c.enemies) e.on = false; c.update(1 / 60); } return c.room.t; }, tt);
  const beat = await pg.evaluate(() => [window.__game.core.cfg.BEAT, window.__game.core.cfg.COUNTER_OFFSET, window.__game.core.cfg.SPIKE_WARN]);
  // a quiet moment (no ring, no warn): just after his strike ends
  const b0 = await pg.evaluate(() => Math.ceil(window.__game.core.room.t / window.__game.core.cfg.BEAT + 1) * window.__game.core.cfg.BEAT);
  await pg.evaluate(() => { window.__game.core.G.ctAt = -9; });
  await toT(b0 + 1.4);
  await set(SW, false); await shot('now'); await set(SW, true); await shot('new');
  // his warn: counter beat offset, mid-warn
  await toT(b0 + beat[0] + beat[1] + beat[2] * 0.5); await set(SW, false); await shot('warn_now'); await set(SW, true); await shot('warn_new');
  // loop: A + B over one beat at 30 fps
  const clipDir = async (name, n, dt) => { const d = path.join(OUT, 'clip_' + name); fs.mkdirSync(d, { recursive: true });
    for (let i = 0; i < n; i++) { await pg.evaluate((s) => { const c = window.__game.core; for (let j = 0; j < s; j++) { c.G.hearts = 5; c.player.inv = 1; c.update(1 / 60); } }, dt); await frame(); await pg.screenshot({ path: path.join(d, String(i).padStart(4, '0') + '.png'), clip }); } };
  await clipDir('loop', 72, 2);
  // takeover: from its start, 1.4 s at 30 fps
  await pg.evaluate(() => { const c = window.__game.core; c.G.ctAt = c.room.t; });
  await clipDir('take', 42, 2);
  log.push('errors ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n') + '\n');
  console.log(log.join('\n'));
  await browser.close(); srv.close();
})();

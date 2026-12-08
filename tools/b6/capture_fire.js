// b6 capture: the fire in builds/e4b/sample_b6.html, the same game frame twice (fireLook + embers off | on), desktop play size.
// Game time frozen and stepped by hand (1/30 s per frame). Writes <out>/old/NNNN.png and <out>/new/NNNN.png.
// usage: node tools/b6/capture_fire.js <out dir> [frames]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b'), OUT = path.resolve(process.argv[2] || '/tmp/b6'), N = +(process.argv[3] || 90);
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
(async () => {
  for (const d of ['old', 'new']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 1664, height: 832 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/sample_b6.html');
  await pg.waitForFunction(() => window.__game && window.__game.core && window.__game.core.G.state === 'title', null, { timeout: 30000 });
  await pg.waitForFunction(() => window.__game.coreWarm() === -1, null, { timeout: 30000 }).catch(() => {});
  const info = await pg.evaluate(() => {
    const g = window.__game, c = g.core, G = c.G; g.setTimeScale(0); G.tut = -1; c.startBuild(); G.tut = -1;
    const put = (t, x, r) => { for (let d = 0; d < 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!c.placeAt(0, t, x + dx, r + dy)) return 1; return 0; };
    put('lantern', 9, 4); put('lantern', 17, 8);
    c.lockBuild(); let k = 0;
    while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; k = 0;
    // her parked away from the fire's path (right side), kept alive; room time to 22 s (fire 2+ columns in)
    while (c.room.t < 22 && k++ < 4000) { G.hearts = 5; c.player.inv = 1; c.player.x = c.player.px = 22.5 * 16; c.player.y = c.player.py = 3.5 * 16; c.update(1 / 60); }
    return G.state + ' t ' + c.room.t.toFixed(1) + ' fire col ' + c.fireCol(c.room.t) + ' GL ' + !!(g.glx && g.glx.isGL);
  });
  const frame = () => pg.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const look = (on) => pg.evaluate((o) => { const f = window.__game.core.cfg.FEATURES; f.fireLook = o; f.embers = o; }, on);
  for (let i = 0; i < N; i++) {
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; for (let s = 0; s < 2; s++) { G.hearts = 5; c.player.inv = 1; c.player.x = c.player.px = 22.5 * 16; c.player.y = c.player.py = 3.5 * 16; c.update(1 / 60); } });
    await look(false); await frame(); await pg.screenshot({ path: path.join(OUT, 'old', String(i).padStart(4, '0') + '.png') });
    await look(true); await frame(); await pg.screenshot({ path: path.join(OUT, 'new', String(i).padStart(4, '0') + '.png') });
  }
  console.log(info + ' | frames ' + N + ' | page errors ' + errs.length + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close();
})();

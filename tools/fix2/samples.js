// fix2 samples: the turn scene (current vs map table) and outside the door (current vs outline). Usage: node samples.js <dir> <outdir>
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW);
const dir = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]);
fs.mkdirSync(OUT, { recursive: true });
const TY = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u);
    if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const open = async (name) => {
    const pg = await (await browser.newContext({ viewport: { width: 832, height: 416 } })).newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 120000 });
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; window.__game.setTimeScale(0);
      for (let room = 0; room < G.nRooms; room++) for (const t of ['spike', 'turret', 'skeleton', 'tar']) for (let k = 30; k < 280; k++) { const L = c.layouts[room], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(room, t, x, y) !== '' || L.np <= n) continue; if (c.layoutOk(L)) break; c.placeAt(room, 'erase', x, y); }
      G.uiVersion++; c.lockBuild(); });
    return { pg, errs };
  };
  const frames = async (pg, n) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction(([f, n]) => window.__game.stats.frames - f > n, [f0, n], { timeout: 20000 }); };
  const at = (pg, u) => pg.evaluate((u) => { const g = window.__game, G = g.core.G, cap = g.scene().capT; let n = 0; while (G.scene >= 0 && G.sceneT < cap + u && n++ < 4000) g.core.update(1 / 60); }, u);
  const res = [];
  for (const [name, tag] of [['index.html', 'now'], ['sample_f2.html', 'table']]) {
    const { pg, errs } = await open(name);
    for (const u of [0.3, 1.3, 3.0, 4.2]) { await at(pg, u); await frames(pg, 4); await pg.screenshot({ path: path.join(OUT, 'turn_' + tag + '_' + u + '.png') }); }
    res.push(name + ' errors ' + errs.length); await pg.context().close();
  }
  for (const [name, tag] of [['index.html', 'now'], ['sample_outline.html', 'rim']]) {
    const { pg, errs } = await open(name);
    await at(pg, 99);
    const k = await pg.evaluate(() => { const c = window.__game.core, G = c.G; let n = 0; while (G.state !== 'room' && n++ < 2000) { if (G.scene >= 0) G.sceneT = 1e3; c.update(1 / 60); }
      for (let i = 0; i < 60 * 7 && c.room.kind === 'gate'; i++) { c.input.mx = i > 120 ? 1 : 0; c.input.my = i > 120 ? -0.4 : 0; c.player.inv = 9; c.update(1 / 60); }
      c.input.mx = 0; c.input.my = 0; return c.room.kind + ' t ' + c.room.t.toFixed(1) + ' x ' + c.player.x.toFixed(0); });
    await frames(pg, 6); await pg.screenshot({ path: path.join(OUT, 'gate_' + tag + '.png') });
    res.push(name + ' gate ' + k + ' errors ' + errs.length); await pg.context().close();
  }
  console.log(res.join('\n')); await browser.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });

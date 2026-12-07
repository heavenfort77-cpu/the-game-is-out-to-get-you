// b2 probe: frame-callback CPU while Kaymuse walks in a lit chamber (2 lanterns + 1 tesla placed, fire running), the light pool switched
// on and off in turns in the same page (reference in the same run, rule 25: software GPU = CPU side only). Prints median / p95 / worst
// frame callback ms per switch state. Usage: node tools/b2/light_cost.js [game dir] [desktop|phone] [rounds]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b')), PHONE = process.argv[3] === 'phone', ROUNDS = +(process.argv[4] || 3);
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext(PHONE ? { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } : { viewport: { width: 1920, height: 1080 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true; (function(){ var r = window.requestAnimationFrame.bind(window); window.__ft = []; window.requestAnimationFrame = function (cb) { return r(function (t) { var a = performance.now(); cb(t); if (window.__ftOn) window.__ft.push(performance.now() - a); }); }; })();' });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
  await pg.waitForFunction(() => window.__game && window.__game.core && window.__game.core.G.state === 'title', null, { timeout: 30000 });
  await pg.waitForFunction(() => window.__game.coreWarm() === -1, null, { timeout: 30000 }).catch(() => {});
  const setup = await pg.evaluate(() => {
    const c = window.__game.core, G = c.G; c.startBuild(); G.tut = -1;
    const put = (t, x, r) => { for (let d = 0; d < 6; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) if (!c.placeAt(0, t, x + dx, r + dy)) return 1; return 0; };
    const n = put('lantern', 8, 4) + put('lantern', 16, 8) + put('tesla', 12, 6);
    c.lockBuild(); let k = 0;
    while ((G.state === 'card' || G.scene >= 0) && k++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; c.room.t = 12; return { st: G.state, placed: n, lan: c.lanterns.filter((l) => l.on).length, tes: c.teslas.filter((t) => t.on).length };
  });
  console.log((PHONE ? 'phone' : 'desktop') + ' setup ' + JSON.stringify(setup));
  const keys = ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'];
  const res = { on: [], off: [] };
  for (let r = 0; r < ROUNDS; r++) for (const on of [true, false]) {
    await pg.evaluate((o) => { const c = window.__game.core; c.cfg.FEATURES.lightPool = o; c.player.hp = 99; c.G.hearts = 5; window.__ft.length = 0; }, on);
    await pg.waitForTimeout(500);
    await pg.evaluate(() => { window.__ft.length = 0; window.__ftOn = true; });
    // 4 s of walking: each direction 1 s (game keeps her alive: hearts topped up)
    for (const k of keys) { await pg.keyboard.down(k); await pg.waitForTimeout(1000); await pg.keyboard.up(k); await pg.evaluate(() => { const c = window.__game.core; c.G.hearts = 5; c.player.inv = 1; }); }
    const ft = await pg.evaluate(() => { window.__ftOn = false; return window.__ft.slice(); });
    res[on ? 'on' : 'off'].push(...ft);
  }
  const st = (a) => { const b = a.slice().sort((x, y) => x - y), q = (p) => b[Math.min(b.length - 1, Math.floor(p * b.length))]; return 'frames ' + b.length + ' median ' + q(0.5).toFixed(2) + ' p95 ' + q(0.95).toFixed(2) + ' worst ' + b[b.length - 1].toFixed(2) + ' ms'; };
  const state = await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind);
  console.log('  light pool ON : ' + st(res.on)); console.log('  light pool OFF: ' + st(res.off)); console.log('  end state ' + state + ', page errors ' + errs.length + (errs.length ? ': ' + errs[0] : ''));
  await browser.close(); srv.close();
})();

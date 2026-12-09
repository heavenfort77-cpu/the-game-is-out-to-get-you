// Probe: play a served zip as a new player (or a returning one) WITHOUT touching tutorial state; log every change of
// game state, tutorial line, cutscene on show and cutscene loader state. usage: node journey_probe.js <root> <urlpath> [returning]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = process.argv[2], URLP = process.argv[3], RET = process.argv[4] === 'returning';
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  if (RET) await ctx.addInitScript(() => { try { localStorage.setItem('tgiootgy.tut', '7'); localStorage.setItem('tgiootgy.scenes', '1'); localStorage.setItem('tgiootgy.intro', '1'); } catch (e) {} });
  await ctx.addInitScript(() => { window.__pl = []; let last = '';
    setInterval(() => { const g = window.__game; if (!g || !g.scene) return; const s = g.scene(), t = g.tut(), G = g.core.G;
      const k = G.state + ' | tut ' + t.line + ' | scene ' + s.cur + ' | loader ' + s.state + (s.failed ? ' (' + s.failed + ')' : '');
      if (k !== last) { last = k; window.__pl.push((performance.now() / 1000).toFixed(1) + 's ' + k); } }, 50); });
  const st = () => pg.evaluate(() => { const g = window.__game, G = g.core.G; return { s: G.state, m: g.fe().mode, tut: g.tut().line, sc: g.scene().cur, ready: G.state !== 'card' || G.cardT >= g.core.cfg.CARD_MIN }; });
  const click = async (r) => { const box = await pg.locator('canvas').boundingBox(), k = box.width / 416; await pg.mouse.click(box.x + (r.x + r.w / 2) * k, box.y + (r.y + r.h / 2) * k); };
  try {
    await pg.goto('http://127.0.0.1:' + srv.address().port + URLP);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 40000 });
    for (let i = 0; i < 120; i++) { const g = await st(); if (g.s === 'build') break; await pg.waitForTimeout(500); await pg.keyboard.press('Enter'); }
    // build (T1 barks: never pressed on, they go by themselves; Enter would ask LOCK & ARM): see the first bark, place one spike by a real click
    for (let i = 0; i < 20; i++) { const g = await st(); if (g.tut >= 0 || g.s !== 'build') break; await pg.waitForTimeout(200); }
    await pg.waitForTimeout(1500);
    const spot = await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[0];
      for (let y = 2; y < 11; y++) for (let x = 4; x < 23; x++) { if (c.placeAt(0, 'spike', x, y)) { c.placeAt(0, 'erase', x, y); const g = c.ui.grid, B = c.cfg.BUILD_TILE; return { x: g.ox + x * B, y: g.oy + y * B, w: B, h: B }; } } return null; });
    await pg.keyboard.press('1'); if (spot) await click(spot); await pg.waitForTimeout(300);
    const np = await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[0]; if (!L.np) for (let y = 2; y < 11 && !L.np; y++) for (let x = 4; x < 23 && !L.np; x++) c.placeAt(0, 'spike', x, y); return L.np; }); console.log('pieces in room 1: ' + np);
    for (let i = 0; i < 40; i++) { const g = await st(); if (g.tut < 0) break; await pg.waitForTimeout(500); }
    await click(await pg.evaluate(() => window.__game.core.ui.lock)); await pg.waitForTimeout(1200); console.log('after lock: ' + JSON.stringify(await st()));
    await click(await pg.evaluate(() => window.__game.core.ui.choice[0]));
    // cards / cutscene: never press while a cutscene is on show (first view must play out by itself)
    for (let i = 0; i < 400; i++) { const g = await st(); if (g.s === 'room') break; await pg.waitForTimeout(150); if (g.sc < 0 && g.ready) await pg.keyboard.press('Enter'); }
    // chamber 1: barks never hold the room; watch them come and go (her shield on: this logs lines, not the fight)
    for (let i = 0; i < 60; i++) { await pg.evaluate(() => { window.__game.core.player.inv = 99; }); const g = await st(); if (g.s !== 'room') break; await pg.waitForTimeout(250); if (i > 8 && g.tut < 0) break; }
    await pg.waitForTimeout(3000);
  } catch (e) { console.log('stopped: ' + String(e.message).split('\n')[0]); }
  console.log((RET ? 'RETURNING' : 'NEW') + ' player, ' + URLP); console.log((await pg.evaluate(() => window.__pl)).join('\n'));
  console.log('page errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
})();

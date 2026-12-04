// OpenGame drop check: serve the unzipped export under a nested path (relative paths only), play front end -> build (real clicks)
// -> Test on Hero -> LOCK & ARM -> cards -> chamber with keys held; every request must be 200 and inside the game folder.
// usage: node play_check.js <served root> <url path to index.html>
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const ROOT = process.argv[2], URLP = process.argv[3], BASE = URLP.replace(/index\.html$/, '');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.txt': 'text/plain', '.md': 'text/markdown' };
(async () => {
  const reqs = [];
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(ROOT, u); let code = 200;
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) code = 404;
    reqs.push([code, u]); if (code !== 200) { r.writeHead(code); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), pg = await ctx.newPage(), errs = [], log = [];
  pg.on('pageerror', (e) => errs.push('pageerror ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  pg.on('requestfailed', (q) => errs.push('requestfailed ' + q.url()));
  const step = async (name, fn) => { try { await fn(); log.push('ok   ' + name); } catch (e) { log.push('FAIL ' + name + ': ' + String(e.message).split('\n')[0]); throw e; } };
  // windows and cards take input once open for CARD_MIN (the game ignores early presses so a held key cannot skip them)
  const cardReady = () => pg.waitForFunction(() => { const c = window.__game.core; return c.G.state !== 'card' || c.G.cardT >= c.cfg.CARD_MIN; }, null, { timeout: 5000 });
  const G = () => pg.evaluate(() => { const c = window.__game.core; return { s: c.G.state, m: window.__game.fe ? window.__game.fe().mode : -1 }; });
  try {
    await step('loads ' + URLP, async () => { await pg.goto('http://127.0.0.1:' + srv.address().port + URLP); await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 10, null, { timeout: 30000 }); });
    await step('art loaded (ui state ready)', () => pg.waitForFunction(() => window.__game.ui && window.__game.ui().state !== 'loading', null, { timeout: 20000 }));
    await step('splash -> menu -> intro (Enter)', async () => { await pg.waitForFunction(() => window.__game.fe().mode === 2, null, { timeout: 15000 }); await pg.waitForTimeout(500); await pg.keyboard.press('Enter');
      await pg.waitForFunction(() => window.__game.fe().mode === 3, null, { timeout: 10000 }); await pg.waitForTimeout(400); await pg.keyboard.press('Enter');
      await pg.waitForFunction(() => window.__game.fe().mode === 6, null, { timeout: 10000 }); });
    await step('intro -> build', async () => { for (let i = 0; i < 60; i++) { await pg.waitForTimeout(500); const g = await G(); if (g.s === 'build') break; if (g.m === 6) await pg.keyboard.press('Enter'); }
      await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 5000 }); });
    let placed = '';
    await step('build: pieces placed by real clicks', async () => {
      await pg.evaluate(() => { const G = window.__game.core.G; G.tut = -1; G.tutDone = 7; });
      const spots = await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[0], out = [];
        for (const t of ['spike', 'turret', 'skeleton', 'tar', 'spike', 'turret']) for (let y = 2; y < 11 && out.length < 12; y++) { let ok = false; for (let x = 4 + out.length * 3; x < 23; x++) { const np = L.np; if (c.placeAt(0, t, x, y) === '' && L.np > np && L.pathOk) { out.push([t, x, y]); ok = true; break; } if (L.np > np) c.placeAt(0, 'erase', x, y); } if (ok) break; }
        for (let i = out.length - 1; i >= 0; i--) c.placeAt(0, 'erase', out[i][1], out[i][2]);
        const g = c.ui.grid, B = c.cfg.BUILD_TILE; return out.map(([t, x, y]) => [t, g.ox + (x + 0.5) * B, g.oy + (y + 0.5) * B]); });
      const box = await pg.locator('canvas').boundingBox(), k = box.width / 416, key = { spike: '1', turret: '2', skeleton: '3', tar: '4' };
      const st = await pg.evaluate(() => window.__game.core.G.state); if (st !== 'build') throw new Error('not on the build screen before clicking: ' + st);
      for (const [t, gx, gy] of spots) { await pg.keyboard.press(key[t]); await pg.mouse.click(box.x + gx * k, box.y + gy * k); await pg.waitForTimeout(150); }
      placed = await pg.evaluate(() => { const c = window.__game.core, L = c.layouts[0]; return L.np + ' pieces, route open ' + L.pathOk + ', cruelty ' + c.G.cruelty; });
      if (!/^[1-9]/.test(placed)) throw new Error('nothing placed: ' + placed);
      log.push('     ' + placed); });
    await step('Test on Hero runs, Esc ends it', async () => { const t = await pg.evaluate(() => window.__game.core.ui.test), box = await pg.locator('canvas').boundingBox(), k = box.width / 416;
      await pg.mouse.click(box.x + (t.x + t.w / 2) * k, box.y + (t.y + t.h / 2) * k); await pg.waitForFunction(() => window.__game.core.G.state === 'card', null, { timeout: 3000 }); await cardReady(); await pg.keyboard.press('Enter');
      await pg.waitForFunction(() => window.__game.core.G.state === 'test', null, { timeout: 5000 }).catch(async () => { throw new Error('test did not start: ' + JSON.stringify(await G())); });
      await pg.waitForTimeout(2500); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
      const after = await pg.evaluate(() => { const c = window.__game.core; return c.G.state + (c.G.state === 'card' ? ' (' + c.G.cardLines + ')' : ''); });
      log.push('     after Esc: ' + String(after).slice(0, 160));
      for (let i = 0; i < 10 && (await G()).s === 'card'; i++) { await cardReady(); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200); }
      await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 5000 }).catch(async () => { throw new Error('not back on build: ' + JSON.stringify(await G())); }); });
    await step('LOCK & ARM -> confirm -> cards -> chamber', async () => { await pg.waitForTimeout(400);
      const l = await pg.evaluate(() => window.__game.core.ui.lock), box = await pg.locator('canvas').boundingBox(), k = box.width / 416;
      await pg.mouse.click(box.x + (l.x + l.w / 2) * k, box.y + (l.y + l.h / 2) * k); await pg.waitForFunction(() => window.__game.core.G.state === 'card', null, { timeout: 3000 }); await cardReady();
      const c0 = await pg.evaluate(() => window.__game.core.ui.choice[0]); await pg.mouse.click(box.x + (c0.x + c0.w / 2) * k, box.y + (c0.y + c0.h / 2) * k);
      for (let i = 0; i < 80; i++) { const s = (await G()).s; if (s === 'room') break; await cardReady().catch(() => {}); await pg.waitForTimeout(100); await pg.keyboard.press('Enter'); }
      await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 5000 }); });
    await step('chamber: player moves with keys, game clock runs', async () => {
      const a = await pg.evaluate(() => { const c = window.__game.core; return [c.player.x, c.player.y, c.room.t]; });
      for (const kk of ['KeyD', 'KeyS', 'KeyA', 'KeyW']) { await pg.keyboard.down(kk); await pg.waitForTimeout(600); await pg.keyboard.up(kk); }
      const b = await pg.evaluate(() => { const c = window.__game.core; return [c.player.x, c.player.y, c.room.t, c.G.state]; });
      log.push('     you ' + a[0].toFixed(0) + ',' + a[1].toFixed(0) + ' -> ' + b[0].toFixed(0) + ',' + b[1].toFixed(0) + '; room clock ' + a[2].toFixed(1) + ' -> ' + b[2].toFixed(1) + ' s; state ' + b[3]);
      if (!(b[2] > a[2] + 1)) throw new Error('clock did not run'); if (a[0] === b[0] && a[1] === b[1]) throw new Error('player did not move'); });
  } catch (e) { /* logged */ }
  await pg.screenshot({ path: '/home/claude/opengame-export/tools/play_check_last.png' });
  const bad = reqs.filter(([c, u]) => c !== 200 || !u.startsWith(BASE)), files = new Set(reqs.map((r) => r[1]));
  console.log(log.join('\n'));
  console.log('requests ' + reqs.length + ' (' + files.size + ' files), not 200 or outside ' + BASE + ': ' + (bad.length ? JSON.stringify(bad.slice(0, 5)) : 0));
  console.log('page/console errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
  console.log('music fetched: ' + [...files].filter((u) => /\.mp3$/.test(u)).map((u) => path.basename(u)).join(', '));
  await browser.close(); srv.close();
})();

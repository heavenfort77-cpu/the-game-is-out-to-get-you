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
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'same-origin' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript({ content: '(function () { var o = window.requestAnimationFrame.bind(window), B = window.__FT = new Float64Array(40000), n = 0, last = 0; window.__FTn = function () { return n; };' +
    ' window.requestAnimationFrame = function (cb) { if (cb.name !== "frame") return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts); var t1 = performance.now(); if (n < 20000) { B[n * 2] = t1 - t0; B[n * 2 + 1] = last ? t0 - last : 0; n++; } last = t0; }); }; })();' });
  const pg = await ctx.newPage(), errs = [], log = [];
  pg.on('pageerror', (e) => errs.push('pageerror ' + e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  pg.on('requestfailed', (q) => errs.push('requestfailed ' + q.url()));
  // 3 s settle, 10 s measured while act() keeps playing; frame JS ms and frame-to-frame ms
  const measure = async (name, act, settle = 3000, dur = 10000) => { await pg.waitForTimeout(settle); const a = await pg.evaluate(() => window.__FTn());
    const end = Date.now() + dur; while (Date.now() < end) await act();
    const r = await pg.evaluate((a0) => { const n = window.__FTn(), B = window.__FT, js = [], iv = []; for (let i = a0; i < n; i++) { js.push(B[i * 2]); if (B[i * 2 + 1]) iv.push(B[i * 2 + 1]); }
      const q = (l, p) => { const s = l.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
      return { n: js.length, med: q(js, 0.5), p95: q(js, 0.95), max: Math.max(...js), over4: js.filter((x) => x > 4).length, over8: js.filter((x) => x > 8).length, ivMed: q(iv, 0.5), ivP95: q(iv, 0.95), ivMax: Math.max(...iv), state: window.__game.core.G.state, iso: self.crossOriginIsolated }; }, a);
    log.push('MEAS ' + name + ' [ends in ' + r.state + (r.iso ? ', us timers' : ', 0.1 ms timers') + ']: ' + r.n + ' frames; frame JS median ' + r.med.toFixed(2) + ' ms, p95 ' + r.p95.toFixed(2) + ', worst ' + r.max.toFixed(2) + ', over 4 ms ' + r.over4 + ', over 8 ms ' + r.over8 + ' | frame-to-frame median ' + r.ivMed.toFixed(1) + ' ms, p95 ' + r.ivP95.toFixed(1) + ', worst ' + r.ivMax.toFixed(1)); };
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
    await step('measure build screen', async () => { const box = await pg.locator('canvas').boundingBox(); let i = 0;
      await measure('build screen (hover sweep + tool keys)', async () => { i++; await pg.mouse.move(box.x + box.width * (0.1 + 0.08 * (i % 10)), box.y + box.height * (0.3 + 0.05 * (i % 7))); if (i % 9 === 0) await pg.keyboard.press(String(1 + (i % 4))); await pg.waitForTimeout(80); }); });
    await step('Test on Hero runs, Esc ends it', async () => { const t = await pg.evaluate(() => window.__game.core.ui.test), box = await pg.locator('canvas').boundingBox(), k = box.width / 416;
      await pg.mouse.click(box.x + (t.x + t.w / 2) * k, box.y + (t.y + t.h / 2) * k); await pg.waitForFunction(() => window.__game.core.G.state === 'card', null, { timeout: 3000 }); await cardReady(); await pg.keyboard.press('Enter');
      await pg.waitForFunction(() => window.__game.core.G.state === 'test', null, { timeout: 5000 }).catch(async () => { throw new Error('test did not start: ' + JSON.stringify(await G())); });
      await measure('Test on Hero (hero walking the traps)', async () => { await pg.waitForTimeout(100); }, 500, 6000); await pg.keyboard.press('Escape'); await pg.waitForTimeout(300);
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
    await step('measure chamber 1', async () => { let i = 0; const keys = ['KeyD', 'KeyS', 'KeyA', 'KeyW'];
      await measure('chamber 1 (moving, slashing, dashing)', async () => { const k = keys[i++ % 4]; await pg.keyboard.down(k); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(150); if (i % 3 === 0) await pg.keyboard.press('Space'); await pg.waitForTimeout(200); await pg.keyboard.up(k); }); });
    await step('trace chamber 1 (all threads)', async () => { let i = 0; const keys = ['KeyD', 'KeyS', 'KeyA', 'KeyW'];
      await browser.startTracing(pg, { categories: ['toplevel', 'devtools.timeline', 'cc', 'gpu', 'viz', 'disabled-by-default-devtools.timeline'] });
      const t0 = Date.now(); while (Date.now() - t0 < 5000) { const k = keys[i++ % 4]; await pg.keyboard.down(k); await pg.keyboard.press('KeyE'); await pg.waitForTimeout(250); await pg.keyboard.up(k); }
      const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
      const names = {}, pn = {}; for (const e of ev) { if (e.name === 'thread_name') names[e.pid + ':' + e.tid] = e.args.name; if (e.name === 'process_name') pn[e.pid] = e.args.name; }
      const xs = ev.filter((e) => e.ph === 'X' && e.dur > 0); let lo = Infinity, hi = 0; for (const e of xs) { if (e.ts < lo) lo = e.ts; if (e.ts + e.dur > hi) hi = e.ts + e.dur; }
      const busy = {}; const top = xs.filter((e) => /^(ThreadControllerImpl::RunTask|ThreadPool_RunTask|RunTask)$/.test(e.name));
      for (const e of top) { const k = e.pid + ':' + e.tid; busy[k] = (busy[k] || 0) + e.dur; }
      const span = (hi - lo) / 1000, rows = Object.entries(busy).sort((a, b) => b[1] - a[1]).slice(0, 7);
      log.push('TRACE ' + span.toFixed(0) + ' ms of chamber play; busy time per thread (top tasks): ' + rows.map(([k, v]) => (pn[k.split(':')[0]] || '?').replace(' Process', '') + '/' + (names[k] || '?') + ' ' + (v / 1000).toFixed(0) + ' ms = ' + (100 * v / 1000 / span).toFixed(1) + '%').join(', '));
      const per = {}; for (const e of xs) if (/^(Paint|RasterTask|DrawFrame|Display::DrawAndSwap|GPUTask|CommandBufferStub::OnAsyncFlush|ProxyMain::BeginMainFrame|FireAnimationFrame|Commit|Canvas2DLayerBridge::FlushRecording|CanvasResourceProvider::FlushCanvas)$/.test(e.name)) { per[e.name] = (per[e.name] || 0) + e.dur; }
      log.push('TRACE work by kind (ms over the span): ' + Object.entries(per).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + ' ' + (v / 1000).toFixed(0)).join(', ')); });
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
  console.log('cores ' + require('os').cpus().length + ', headless Chrome, software rendering (no real GPU)');
  console.log('requests ' + reqs.length + ' (' + files.size + ' files), not 200 or outside ' + BASE + ': ' + (bad.length ? JSON.stringify(bad.slice(0, 5)) : 0));
  console.log('page/console errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 4).join(' | ') : ''));
  console.log('music fetched: ' + [...files].filter((u) => /\.mp3$/.test(u)).map((u) => path.basename(u)).join(', '));
  await browser.close(); srv.close();
})();

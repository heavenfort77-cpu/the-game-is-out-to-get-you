// VFX passes 2 and 3 samples (2026-12-09): one cutscene's frames at play size (1248x624, 3x), scene clock set per frame (time scale 0).
// Usage: node tools/vfx1/scene_frames.js <game.html> <outDir> <script> <t0> <t1> [features k=v,...]   (one PNG per 1/12 s)
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const [, , G0, OUT, NAME, T0, T1, EXTRA] = process.argv, GAME = path.resolve(G0);
fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const dir = path.dirname(GAME);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? path.basename(GAME) : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(fs.readFileSync(f)); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await b.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: "try { localStorage.setItem('tgiootgy.tut', '3'); } catch (e) {}" });
  const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
  await pg.waitForFunction(() => window.__game.scene && window.__game.scene().state === 'ready' && window.__game.fe().on, null, { timeout: 20000 });
  const idx = await pg.evaluate((a) => {
    const g = window.__game, c = g.core, G = c.G;
    for (const kv of (a[1] || '').split(',').filter(Boolean)) { const [k, v] = kv.split('='); c.cfg.FEATURES[k] = v === 'true'; }
    g.setTimeScale(0);
    const i = g.scene().names.indexOf(a[0]);
    G.state = 'card'; G.cardLines = ['']; G.cardNext = 'title'; G.cardT = 0; G.uiVersion++;
    G.scene = i; G.sceneT = 0; G.sceneTap = 0; G.sceneN++;
    return i;
  }, [NAME, EXTRA]);
  const t0 = +T0, t1 = +T1; let n = 0;
  for (let k = Math.round(t0 * 12); k <= Math.round(t1 * 12); k++) {
    await pg.evaluate((t) => { window.__game.core.G.sceneT = t; }, k / 12 + 0.001);
    const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 });
    await pg.locator('canvas').screenshot({ path: path.join(OUT, NAME + '_' + String(n++).padStart(3, '0') + '.png') });
  }
  const sc = await pg.evaluate(() => window.__game.scene());
  console.log(JSON.stringify({ idx, frames: n, cur: sc.cur, puts: sc.puts, errors: errs }));
  await b.close(); srv.close();
})();

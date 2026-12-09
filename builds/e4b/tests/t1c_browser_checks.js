// T1 batch 3 hit tint (owner 2026-12-09: "Hit tint (tiles where the picked trap would hit his path) replaces the fits-here tint"), on the
// real page over http, desktop 1248x624, returning player, time frozen (no beat or bob between the two pictures). For Spikes, Turret and
// Lantern in room 1: the screen with the tint against the same screen with hitTint and fitShow off; every grid tile in view that differs
// is a tinted tile, and the tinted set must equal core.hitMap (and be smaller than core.fitMap: the tint left the tiles that hit nothing).
// FAILs on builds without hitMap. Standalone: node tests/t1c_browser_checks.js [game.html]
require('./gl_harness.js');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const SEEN = `try { localStorage.setItem('tgiootgy.tut', '7'); localStorage.setItem('tgiootgy.scenes', '1'); localStorage.setItem('tgiootgy.intro', '1'); } catch (e) {}`;
module.exports = async function t1cChecks({ errors, check, GAME }) {
  const NAME = 'T1 hit tint (desktop, drawn): the tinted tiles are exactly the tiles where the picked trap would hit his path (core.hitMap), fewer than where it fits';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  try {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: SEEN });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('t1c: ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode >= 2 && window.__game.ui && window.__game.ui().state !== 'loading', null, { timeout: 30000 });
    for (let i = 0; i < 60; i++) {
      const st = await pg.evaluate(() => ({ s: window.__game.core.G.state, m: window.__game.fe().mode }));
      if (st.s === 'build') break;
      await pg.waitForTimeout(400);
      if (st.m === 2 || st.m === 3 || st.m === 6) await pg.keyboard.press('Enter');
    }
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 10000 });
    if (!(await pg.evaluate(() => typeof window.__game.core.hitMap === 'function'))) throw new Error('no hitMap in this build');
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); window.__game.setTimeScale(0); });
    // one drawn frame after a uiVersion bump, then the grid's tiles as numbers (one task: the hook and the read together)
    const shot = async () => {
      const d0 = await pg.evaluate(() => { window.__game.core.G.uiVersion++; return window.__game.stats.draws; });
      // the static build screen draws only on change (render on change): one or more draws, the layer slices done by then
      await pg.waitForFunction((a) => window.__game.stats.draws > a, d0, { timeout: 5000 });
      await pg.waitForTimeout(500);
      return pg.evaluate(() => {
        const c = document.getElementById('c'), g = c.getContext('2d'), k = window.__game.k(), core = window.__game.core, cf = core.cfg, BT = cf.BUILD_TILE, gr = core.ui.grid;
        const d = g.getImageData(0, 0, c.width, c.height).data, out = {};
        for (let r = cf.BUILD_R0; r < cf.BUILD_R0 + cf.BUILD_ROWS; r++) for (let col = cf.BUILD_C0; col < cf.BUILD_C0 + cf.BUILD_COLS; col++) {
          // the tile's inner 10 x 10 px (game px), summed per channel
          let s = 0; const x0 = gr.ox + col * BT + 2, y0 = gr.oy + r * BT + 2;
          for (let y = y0; y < y0 + BT - 4; y++) for (let x = x0; x < x0 + BT - 4; x++) { const i = ((Math.floor(y * k) * c.width) + Math.floor(x * k)) * 4; s += d[i] * 3 + d[i + 1] * 7 + d[i + 2]; }
          out[r * cf.COLS + col] = s;
        }
        return out;
      });
    };
    const rows = [], bad = [];
    for (const tool of ['spike', 'turret', 'lantern']) {
      await pg.evaluate((t) => { const c = window.__game.core; c.G.tool = c.TOOLS.indexOf(t); c.cfg.FEATURES.hitTint = true; c.cfg.FEATURES.fitShow = true; }, tool);
      const on = await shot();
      await pg.evaluate(() => { const F = window.__game.core.cfg.FEATURES; F.hitTint = false; F.fitShow = false; });
      const off = await shot();
      await pg.evaluate(() => { const F = window.__game.core.cfg.FEATURES; F.hitTint = true; F.fitShow = true; });
      const want = await pg.evaluate((t) => { const c = window.__game.core, N = c.cfg.COLS * c.cfg.ROWS, a = new Uint8Array(N), b = new Uint8Array(N);
        const nh = c.hitMap(c.layouts[0], t, a), nf = c.fitMap(c.layouts[0], t, b); return { hit: Array.from(a), nh, nf }; }, tool);
      let tinted = 0, miss = 0, extra = 0;
      for (const kk of Object.keys(on)) { const t = on[kk] !== off[kk]; if (t) tinted++; if (t && !want.hit[kk]) extra++; if (!t && want.hit[kk]) miss++; }
      rows.push(tool + ' tinted ' + tinted + ' (hit ' + want.nh + ', fit ' + want.nf + ')');
      if (extra || miss) bad.push(tool + ': ' + extra + ' tinted tiles that hit nothing, ' + miss + ' hit tiles not tinted');
      if (!(tinted > 0 && want.nh < want.nf)) bad.push(tool + ': tinted ' + tinted + ', hit ' + want.nh + ' not fewer than fit ' + want.nf);
    }
    await pg.evaluate(() => window.__game.setTimeScale(1));
    check(NAME + ' (' + rows.join('; ') + ')', bad.length === 0, bad.join(' | '));
    await ctx.close();
  } catch (e) { check(NAME, false, 'threw: ' + String(e && e.message || e).split('\n')[0]); }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [], res = [];
  module.exports({ errors, GAME, check: (n, ok, d) => res.push((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '\n     ' + d)) }).then(() => {
    console.log(res.join('\n')); console.log('page errors ' + errors.length + (errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''));
  });
}

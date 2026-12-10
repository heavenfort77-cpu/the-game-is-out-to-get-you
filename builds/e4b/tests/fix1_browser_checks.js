require('./gl_harness.js');
// fix1 (owner 2026-12-10 22:52). Called from tests/browser.js; standalone: node tests/fix1_browser_checks.js [game.html] [folder for pictures]
// 1 petSide: with her turret standing exactly on her, she is drawn as without one (switch off: covered). 2 the spike line fits its strip.
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
module.exports = async function fix1Browser({ errors, check, GAME, OUT }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const pg = await (await browser.newContext({ viewport: { width: 832, height: 416 } })).newPage(), mine = [];
    pg.on('pageerror', (e) => { mine.push(String(e)); errors.push('fix1: ' + String(e)); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 120000 });
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    const frames = async (n) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction(([f, n]) => window.__game.stats.frames - f > n, [f0, n], { timeout: 20000 }); };
    await pg.evaluate(() => {
      const g = window.__game, c = g.core, G = c.G; G.tutOn = false; G.tut = -1; g.setTimeScale(0);
      for (let room = 0; room < G.nRooms; room++) for (const t of ['spike', 'turret', 'skeleton']) for (let k = 30; k < 280; k++) { const L = c.layouts[room], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(room, t, x, y) !== '' || L.np <= n) continue; if (c.layoutOk(L)) break; c.placeAt(room, 'erase', x, y); }
      c.lockBuild();
      for (let i = 0; i < 400 && G.state !== 'room'; i++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      for (const e of c.enemies) e.on = false; for (const s of c.shots) s.on = false;
      G.tut = -1; G.barkPend = 0; G.bannerT = 0; const p = c.player; p.x = p.px; p.y = p.py; p.inv = 0; p.fx = 0; p.fy = 1; c.rc.any = 1; c.rc.gap = 9;
    });
    const take = async (lv, side, nm) => {
      await pg.evaluate(([lv, side]) => { const c = window.__game.core, p = c.player, rc = c.rc; c.cfg.FEATURES.petSide = side; rc.lv.fill(0); rc.lv[1] = lv; rc.px = p.x; rc.py = p.y - 10; }, [lv, side]);
      await frames(6); const png = await pg.screenshot(); if (OUT) fs.writeFileSync(path.join(OUT, nm + '.png'), png); return png;
    };
    // the share of the pixels of her head and body (10 x 18 px round her middle) that two pictures draw differently
    const OY = 16, at = await pg.evaluate(() => { const p = window.__game.core.player; return [p.x, p.y]; });
    const share = async (a, b) => pg.evaluate(async ([a, b, x, y]) => {
      const px = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(x, y, 20, 36).data; };
      const p = await px(a), q = await px(b); let n = 0; for (let k = 0; k < p.length; k += 4) if (Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]) > 48) n++;
      return n / (p.length / 4);
    }, [a.toString('base64'), b.toString('base64'), (at[0] - 5) * 2, (OY + at[1] - 18) * 2]);
    const bare = await take(0, true, 'bare'), on = await take(1, true, 'on'), off = await take(1, false, 'off'), a = await share(bare, on), b = await share(bare, off);
    await pg.evaluate(() => { window.__game.core.cfg.FEATURES.petSide = true; });
    check('fix1 petSide: a turret right on top of her hides at most 15% of her head and body (' + Math.round(a * 100) + '%; switch off: ' + Math.round(b * 100) + '%)', a <= 0.15 && b >= 0.3 && mine.length === 0, a.toFixed(2) + ' / ' + b.toFixed(2) + ' ' + mine.join('; '));
    const w = await pg.evaluate(async () => { const g = window.__game, c = g.core, G = c.G; G.tauntTx[c.T_SPIKE - c.TAUNT0] = c.text.spikeWarn; G.tauntVer++; G.tut = c.T_SPIKE; G.tutT = 0.1; const f = g.stats.frames; while (g.stats.frames - f < 5) await new Promise((q) => requestAnimationFrame(q)); return [g.tut().w[c.T_SPIKE], g.strip().max, c.text.spikeWarn.length]; });
    if (OUT) { await frames(4); fs.writeFileSync(path.join(OUT, 'line1.png'), await pg.screenshot()); await pg.evaluate(() => { window.__game.core.G.tutT = 3.2; }); await frames(6); fs.writeFileSync(path.join(OUT, 'line2.png'), await pg.screenshot()); }
    check('fix1 spikeWarn: the line fits two strip pages (' + w[0] + ' of ' + w[1] + ' px)', w[0] > 0 && w[0] <= w[1], JSON.stringify(w));
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) (async () => {
  const errors = []; let bad = 0;
  await module.exports({ errors, GAME: path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), OUT: process.argv[3], check: (n, ok, d) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)); } });
  if (errors.length) console.log('errors ' + errors.join('; ')); process.exit(bad || errors.length ? 1 : 0);
})().catch((e) => { console.log('RUNNER ' + e.stack); process.exit(1); });

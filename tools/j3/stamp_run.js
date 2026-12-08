// J3 probe: the gate flow (tools/j2/fair_gate.js) on a stamped copy (tools/j3/mkstamp.py); prints every entry frame (the check's
// window: 3 frames, longer until a drawn frame, at most 12) at or over MIN ms with its parts, then per entry key the median of each part.
// slice ids and ms per frame too when the copy is from tools/j3/mkslice.py
// NOWAIT=1: the climb starts right after the build screen comes (E4c2's flow: its room entry follows the build entry within a frame)
// usage: PW=... node tools/j3/stamp_run.js <stamp.html> [runs=10] [MIN=3]   (file inside builds/e4b)
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b');
const FILE = process.argv[2], N = +(process.argv[3] || 10), MIN = +(process.argv[4] || 3);
const W = 18, PARTS = ['pre', 'fe', 'upd', 'aud', 'prep', 'sync', 'draw', 'warm', 'rest'];
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const med = (v) => { const s = v.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const lab = (k) => (k >> 1) + '/' + (k & 1);

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: process.env.JSFLAGS ? ['--js-flags=' + process.env.JSFLAGS] : [] });
  const agg = {}, steady = {};
  let over = 0;
  for (let run = 1; run <= N; run++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 });
    const pg = await ctx.newPage();
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + FILE);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
    await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); if (!process.env.NOWAIT) await pg.waitForTimeout(800);
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(1200);
    const fs_ = await pg.evaluate((w) => Array.from(window.__FS.subarray(0, window.__FN * w)), W);
    const sl_ = await pg.evaluate(() => window.__SL ? Array.from(window.__SL.subarray(0, window.__FN * 16)) : []);
    const slTxt = (f) => { let t = ''; for (let k = 0; k < 16 && sl_.length; k += 2) if (sl_[f * 16 + k]) t += ' ' + sl_[f * 16 + k] + ':' + sl_[f * 16 + k + 1].toFixed(2); return t ? ' | slices' + t : ''; };
    await ctx.close();
    let last = -9, left = 0, n = 0, drew = false;
    for (let f = 0; f * W < fs_.length; f++) {
      const o = f * W, k = fs_[o];
      if (k !== last) { last = k; left = 3; n = 0; drew = false; }
      if (!left) { if (fs_[o + 11]) { const st = steady[k] = steady[k] || { b: [], f: [], t: [] }; st.b.push(fs_[o + 13]); st.f.push(fs_[o + 14]); st.t.push(fs_[o + 12]); } continue; }
      if (k === 2 * 1) continue;
      left--; n++; if (fs_[o + 11]) drew = true;
      if (!left && !drew && n < 12) left = 1;
      const parts = PARTS.map((p, i) => fs_[o + 1 + i]), tot = fs_[o + 12];
      const a = agg[k] = agg[k] || { tot: [], parts: PARTS.map(() => []) };
      a.tot.push(tot); parts.forEach((v, i) => a.parts[i].push(v));
      if (tot >= 4) over++;
      if (tot >= MIN) console.log('run ' + run + ' ' + lab(k) + ' f' + n + ' ' + tot.toFixed(2) + ' ms | ' + PARTS.map((p, i) => parts[i] >= 0.1 ? p + ' ' + parts[i].toFixed(2) : '').filter(Boolean).join(', ') + (fs_[o + 10] >= 0 ? ' | prepJob ' + fs_[o + 10] : '') + (fs_[o + 11] ? ' | drew body ' + fs_[o + 13].toFixed(2) + ' flush ' + fs_[o + 14].toFixed(2) + ' up ' + fs_[o + 15].toFixed(0) + ' kpx (last ' + fs_[o + 16] + 'x' + fs_[o + 17] + ')' : '') + slTxt(f));
    }
  }
  for (const k of Object.keys(agg).sort((x, y) => x - y)) {
    const a = agg[k];
    console.log('entry ' + lab(+k) + ': frames ' + a.tot.length + ', median total ' + med(a.tot).toFixed(2) + ' | median parts ' + PARTS.map((p, i) => p + ' ' + med(a.parts[i]).toFixed(2)).join(', '));
  }
  for (const k of Object.keys(steady).sort((x, y) => x - y)) { const st = steady[k]; console.log('after entry ' + lab(+k) + ': drawn frames ' + st.t.length + ', median total ' + med(st.t).toFixed(2) + ' body ' + med(st.b).toFixed(2) + ' flush ' + med(st.f).toFixed(2) + ', p95 total ' + st.t.slice().sort((x, y) => x - y)[Math.floor(st.t.length * 0.95)].toFixed(2)); }
  console.log('entry frames >= 4 ms: ' + over);
  await browser.close(); srv.close();
})();

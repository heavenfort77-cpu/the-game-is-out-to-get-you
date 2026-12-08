// J3 batch 2 probe: same pixels, old vs new build. Each build in its own context (pinned dice, new player, desktop 1248x624, GL over
// http), the same states set through hooks, then per state the cached layers (window.__game.layers(): build0, hud, card, room) and the
// main canvas (GL frame read through tests/gl_harness.js) compared pixel by pixel. Time scale 0 after the front end (no animation).
// usage: PW=... node tools/j3/same_px.js <old.html> <new.html>   (files inside builds/e4b). Exit 0 when every compared image is equal.
require('../../builds/e4b/tests/gl_harness.js');
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const DIR = path.join(__dirname, '../../builds/e4b');
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const PINNED = '(function () { let s = 12345; Math.random = function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; })();';
const raf = (pg, n) => pg.evaluate((n) => new Promise((r) => { let i = 0; const f = () => (++i >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n || 6);
const main = (pg) => pg.evaluate(() => { const cv = document.querySelector('canvas'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), t = document.createElement('canvas'); t.width = cv.width; t.height = cv.height; t.getContext('2d').putImageData(d, 0, 0); return t.toDataURL('image/png'); });

async function states(browser, port, file) {
  const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: PINNED });
  const pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + port + '/' + file);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
  const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
  // the title prep has run (idle jobs: slabs, minis, grid backgrounds, her first box) before the run starts
  await pg.waitForFunction(() => window.__game.prep().left === 0, null, { timeout: 20000 }).catch(() => {});
  await mode(2); await pg.waitForTimeout(300); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
  await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
  await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 });
  await pg.evaluate(() => window.__game.setTimeScale(0));
  const out = [];
  const snap = async (name, layers, withMain) => {
    await raf(pg, 8);
    const L = await pg.evaluate(() => window.__game.layers());
    for (const k of layers) out.push([name + ' ' + k, L[k]]);
    if (withMain) out.push([name + ' screen', await main(pg)]);
  };
  await snap('build tut0 shape' + await pg.evaluate(() => window.__game.core.layouts[0].shape), ['build0'], true);
  const ns = await pg.evaluate(() => window.__game.core.SHAPES.length);
  for (let s = 0; s < ns; s++) { await pg.evaluate((s) => window.__game.core.setShape(0, s), s); await snap('build shape ' + s, ['build0'], s === 3); }
  // pieces of every kind, a red (blocking) one, aimed pieces with ray dots, then the other categories, tools and a build message
  await pg.evaluate(() => { const c = window.__game.core; c.setShape(0, 0); const P = [['spike', 6, 5], ['turret', 14, 2], ['lantern', 18, 4], ['skeleton', 12, 6], ['saw', 8, 9], ['laser', 20, 8], ['tar', 10, 3], ['glyph', 16, 9]]; for (const p of P) c.placeAt(0, p[0], p[1], p[2]); c.G.uiVersion++; });
  await snap('build pieces', ['build0'], true);
  for (let cat = 0; cat < 3; cat++) for (const t of [0, 3]) { await pg.evaluate((a) => { const G = window.__game.core.G; G.cat = a[0]; G.tool = a[0] * 4 + a[1]; G.uiVersion++; }, [cat, t]); await snap('build cat ' + cat + ' tool ' + t, ['build0'], false); }
  await pg.evaluate(() => { const G = window.__game.core.G; G.tool = 12; G.uiVersion++; });
  await snap('build tool remove', ['build0'], false);
  await pg.evaluate(() => { const G = window.__game.core.G; G.buildMsg = 'msgLockEmpty'; G.buildMsgOk = false; G.buildMsgT = 99; G.uiVersion++; });
  await snap('build message', ['build0'], true);
  for (let r = 1; r < 4; r++) { await pg.evaluate((r) => { const c = window.__game.core; c.G.buildRoom = r; c.G.buildMsg = ''; c.G.uiVersion++; }, r); await snap('build room ' + r, ['build0'], false); }
  // the climb: room layer and HUD, then a card
  await pg.evaluate(() => { const c = window.__game.core; c.G.tut = -1; c.lockBuild(); c.goNext('climb'); });
  await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }).catch(() => {});
  await snap('room', ['room', 'hud'], false);
  await pg.evaluate(() => { const c = window.__game.core; c.G.state = 'card'; c.G.cardLines = ['Room 1 is empty. He would thank me.', 'Second line of the card']; c.G.cardNext = 'title'; c.G.cardT = 5; c.G.uiVersion++; });
  await snap('card', ['card'], true);
  await ctx.close();
  return { out, errs };
}

(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const port = srv.address().port, A = await states(browser, port, process.argv[2]), B = await states(browser, port, process.argv[3]);
  const cmp = await browser.newPage();
  let bad = 0;
  for (let i = 0; i < Math.max(A.out.length, B.out.length); i++) {
    const a = A.out[i], b = B.out[i];
    if (!a || !b || a[0] !== b[0]) { console.log('MISMATCH state list at ' + i + ': ' + (a && a[0]) + ' / ' + (b && b[0])); bad++; continue; }
    let d = 0;
    if (a[1] !== b[1]) d = await cmp.evaluate(async (u) => { const im = async (s) => { const i = new Image(); i.src = s; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; }; const x = await im(u[0]), y = await im(u[1]); if (x.length !== y.length) return -1; let n = 0; for (let k = 0; k < x.length; k += 4) if (x[k] !== y[k] || x[k + 1] !== y[k + 1] || x[k + 2] !== y[k + 2] || x[k + 3] !== y[k + 3]) n++; return n; }, [a[1], b[1]]);
    if (d) bad++;
    console.log((d ? 'DIFF ' : 'same ') + a[0] + (d ? ' ' + d + ' px' : ''));
  }
  console.log('page errors old ' + A.errs.length + ' new ' + B.errs.length + (B.errs.length ? ': ' + B.errs.slice(0, 2).join(' | ') : ''));
  console.log(bad ? 'FAIL ' + bad + ' of ' + A.out.length + ' images differ' : 'PASS all ' + A.out.length + ' images equal');
  await browser.close(); srv.close();
  process.exit(bad || A.errs.length || B.errs.length ? 1 : 0);
})();

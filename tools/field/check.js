// Check a field copy (tools/field/make.sh) before handing it over: served over http, desktop + phone viewport, the game reaches its
// menu and the build screen, the overlay records frames per screen, its button does not pass taps to the game, saving goes through a
// stand-in db, and there are 0 page errors. usage: node tools/field/check.js DIR
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.resolve(process.argv[2]);
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const FAKE_DB = `window.__saved = []; window.claude = { use: function (n) { return Promise.resolve(n !== 'db' ? null : { doc: function (p) {
  return { set: function (v) { window.__saved.push([p, v.seconds]); return Promise.resolve(); } }; } }); } };`;
let fails = 0;
function check(name, ok, d) { if (!ok) fails++; console.log((ok ? 'PASS ' : 'FAIL ') + name + ' (' + d + ')'); }
(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(DIR, u === '/' ? 'index.html' : u);
    if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const PH = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
  // 'phone-nodb' = served as on itch: no artifact db, the summary leaves by the Copy button
  for (const [label, opts] of [['desktop', { viewport: { width: 1248, height: 624 } }], ['phone', PH], ['phone-nodb', PH]]) {
    const nodb = label === 'phone-nodb';
    const ctx = await browser.newContext(opts), page = await ctx.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    page.on('requestfailed', (q) => errors.push('request failed ' + q.url()));
    await page.addInitScript(nodb ? 'window.__saved = [];' : FAKE_DB);
    await page.goto(url);
    // through splash and menu into the game: Enter (desktop) or taps on the canvas centre (phone), until the build screen
    let reached = false;
    for (let i = 0; i < 40 && !reached; i++) {
      await page.waitForTimeout(500);
      if (label === 'desktop') await page.keyboard.press('Enter');
      else {
        // game pixels (416 x 208) -> page: START sits at (122, 100) on the menu (mode 3), elsewhere tap the middle (as e4c2_checks)
        const p = await page.evaluate(() => { const c = Array.from(document.querySelectorAll('canvas')).sort((a, b) => b.clientWidth - a.clientWidth)[0], r = c.getBoundingClientRect();
          const g = window.__game, m = g && g.fe ? g.fe().mode : 0, gx = m === 3 ? 122 : 208, gy = m === 3 ? 100 : 104;
          return [r.left + gx / 416 * r.width, r.top + gy / 208 * r.height]; });
        await page.touchscreen.tap(p[0], p[1]);
      }
      reached = await page.evaluate(() => { const g = window.__game; return !!(g && g.fe && g.fe().game === 'build' && !(g.fe().on && g.fe().mode > 0)); });
    }
    // a tap on the perf button must not reach the game: the game's front end / state stays the same
    const before = await page.evaluate(() => JSON.stringify(window.__game.fe()));
    if (label === 'desktop') await page.click('#pf-b'); else await page.tap('#pf-b');
    await page.waitForTimeout(400);
    const panel = await page.evaluate(() => document.getElementById('pf-p').style.display);
    const after = await page.evaluate(() => JSON.stringify(window.__game.fe()));
    await page.waitForTimeout(1500);
    await page.evaluate((n) => { document.getElementById(n ? 'pf-c' : 'pf-s').click(); }, nodb);
    await page.waitForTimeout(300);
    const s = await page.evaluate(() => window.__perfField.summary());
    const saved = await page.evaluate(() => window.__saved.length);
    const screens = Object.keys(s.screens), frames = screens.reduce((a, k) => a + s.screens[k].frames, 0);
    check(label + ' game reaches the build screen', reached, 'screens seen ' + screens.join(' '));
    check(label + ' overlay records frames per screen', frames > 60 && s.build.length === 12, frames + ' frames, build ' + s.build + ', gpu ' + s.gpu);
    check(label + ' perf button opens its panel and does not touch the game', panel === 'block' && before === after, 'panel ' + panel + ', state same ' + (before === after));
    if (!nodb) check(label + ' summary saved to the db', saved >= 1, saved + ' saves');
    else { const st = await page.evaluate(() => [document.getElementById('pf-status').textContent, document.getElementById('pf-t').value.length]);
      check(label + ' no db: Copy puts the summary in the text box and copies or selects it', /copied|selected/.test(st[0]) && st[1] > 200, st[0] + ', ' + st[1] + ' chars'); }
    check(label + ' 0 page errors', errors.length === 0, errors.join(' | ') || 'none');
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log(fails ? fails + ' FAIL' : 'all pass');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.log('FAIL ' + e.message); process.exit(1); });

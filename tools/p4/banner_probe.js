require('../../builds/e4b/tests/gl_harness.js');
// P4 probe (2026-12-08, tools only): the E4b3 banner (M1) flow (time frozen, lock + climb into chamber 1, then 'next' into chamber 2),
// and for the first 6 animation frames after each entry: was a frame drawn (stats.draws went up), the hook's banner text and shown flag.
// "Empty drawn" = a drawn frame with shown true and no text. Usage: node tools/p4/banner_probe.js [game.html] [runs] [desktop|phone]
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html')), N = +(process.argv[3] || 5), VIEW = process.argv[4] || 'phone';
const opts = VIEW === 'phone' ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 1248, height: 624 } };
(async () => {
  console.log('testing ' + GAME + ' sha256 ' + require('crypto').createHash('sha256').update(require('fs').readFileSync(GAME)).digest('hex').slice(0, 12) + ' ' + VIEW);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let emptyDrawn = 0, emptyHook = 0, entries = 0;
  for (let run = 1; run <= N; run++) {
    const ctx = await browser.newContext(opts), pg = await ctx.newPage();
    await pg.goto('file://' + GAME);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await pg.waitForFunction(() => !window.__game.ui || window.__game.ui().state !== 'loading', null, { timeout: 10000 });
    for (let k = 0; k < 2; k++) {
      const rows = await pg.evaluate((k) => new Promise((res) => {
        const g = window.__game, c = g.core, rows = [];
        g.setTimeScale(0);
        if (k === 0) { c.G.state = 'build'; c.startBuild(); c.lockBuild(); c.goNext('climb'); } else { c.G.ci = 0; c.goNext('next'); }
        let d0 = g.stats.draws, n = 0;
        const f = () => { const u = g.ui(), d = g.stats.draws; rows.push({ f: ++n, drew: d > d0 ? 1 : 0, shown: u.banner.shown ? 1 : 0, text: u.banner.text || '', st: c.G.state, ci: c.G.ci }); d0 = d; if (n < 6) requestAnimationFrame(f); else res(rows); };
        requestAnimationFrame(f);
      }), k);
      entries++;
      const firstDrawn = rows.find((r) => r.drew);
      if (rows[0].shown && !rows[0].text) emptyHook++;
      if (firstDrawn && firstDrawn.shown && !firstDrawn.text) emptyDrawn++;
      console.log('run ' + run + ' entry ' + (k + 1) + ' ' + rows.map((r) => r.f + ':' + (r.drew ? 'D' : 'h') + (r.shown ? 's' : '-') + '[' + r.text.slice(0, 14) + ']').join(' '));
    }
    await ctx.close();
  }
  await browser.close();
  console.log('entries ' + entries + ': hook text empty on the first frame ' + emptyHook + ', first DRAWN frame shows an empty banner ' + emptyDrawn);
  console.log('exit');
})();

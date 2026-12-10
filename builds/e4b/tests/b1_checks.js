require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// b1 (owner 2026-12-07 22:01 "do point 2"): the death card can be read. Owner's phone recording 14:53: the card was up 0.45 s
// (4:10.70-4:11.15). Cause: a death in a room switches to the card and every touch from then on is the card's tap (onDown: not room /
// build -> queueTap), so SLASH taps still coming skip it once CARD_MIN (0.4 s) has passed; on desktop E / Space count as confirm too.
// Checked through the real page, at game time (G.cardT), never wall clock:
//   1 phone (touch): she dies, the SLASH button is tapped every 0.1 s of card time: the card is still up at 1.0 s; after the guard
//     one tap rises again.
//   2 desktop: same with the E key (her slash key) pressed every 0.1 s.
//   3 the other cards keep their guard: a test-result card takes a tap at CARD_MIN as before.
// 1 and 2 FAIL on c7431ee0 (the card goes at about 0.4 s). Called from tests/browser.js; standalone: node tests/b1_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const DESK = { viewport: { width: 1248, height: 624 } };
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
// the touch SLASH button (index.html btnSlash: x W - 34, y H - 34 on the 416 x 208 game screen)
const SLASH = { x: 416 - 34, y: 208 - 34 };

module.exports = async function b1Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const open = async (opts) => {
    const ctx = await browser.newContext(opts);
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('b1: ' + e.message));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.core && window.__game.core.G.state === 'title', null, { timeout: 30000 });
    return { ctx, pg };
  };
  // into chamber 1 past its safe start, tutorial off; then one hit with one heart left: the real death path (hurt -> die)
  const toDeath = (pg) => pg.evaluate(() => {
    const c = window.__game.core, G = c.G; c.startBuild(); G.tut = -1; c.lockBuild(); let n = 0;
    while ((G.state === 'card' || G.scene >= 0) && n++ < 3000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
    G.tut = -1; c.room.t = Math.max(c.cfg.SAFE_START, c.cfg.ENTRY_GRACE) + 0.5; c.player.inv = 0; c.player.dashInv = 0; G.hearts = 1;
    c.hurt('yours', 'spike', 0); return G.state;
  });
  const cardT = (pg) => pg.evaluate(() => { const G = window.__game.core.G; return { s: G.state, t: G.cardT }; });
  // presses every 0.1 s of card time until the card has been up 1.0 s or has gone; returns the card time it was last seen at
  const mash = async (pg, press) => {
    let seen = 0, st = await cardT(pg);
    for (let i = 0; i < 40 && st.s === 'over' && st.t < 1.0; i++) {
      await press();
      const want = st.t + 0.1;
      await pg.waitForFunction((w) => { const G = window.__game.core.G; return G.state !== 'over' || G.cardT >= w; }, want, { timeout: 5000 }).catch(() => {});
      st = await cardT(pg); if (st.s === 'over') seen = st.t;
    }
    return { seen, st };
  };
  try {
    // 1 phone: SLASH taps
    {
      const { ctx, pg } = await open(PHONE);
      const s0 = await toDeath(pg);
      const box = await pg.locator('canvas').boundingBox(), k = box.width / 416;
      const r = await mash(pg, () => pg.touchscreen.tap(box.x + SLASH.x * k, box.y + SLASH.y * k));
      let after = r.st.s;
      if (r.st.s === 'over') {
        await pg.waitForFunction(() => { const c = window.__game.core; return c.G.cardT >= (c.cfg.OVER_MIN || c.cfg.CARD_MIN); }, null, { timeout: 5000 }).catch(() => {});
        // f1 riseAgain (game changed on purpose): the card's RISE AGAIN button, not a tap anywhere
        const rb = await pg.evaluate(() => window.__game.core.ui.choice[0]);
        await pg.touchscreen.tap(box.x + (rb.x + rb.w / 2) * k, box.y + (rb.y + rb.h / 2) * k);
        await pg.waitForFunction(() => window.__game.core.G.state !== 'over', null, { timeout: 3000 }).catch(() => {});
        after = (await cardT(pg)).s;
      }
      check('b1 phone: death card stays up through SLASH taps every 0.1 s until 1.0 s (died: ' + s0 + ', last seen up at ' + r.seen.toFixed(2) + ' s)', s0 === 'over' && r.st.s === 'over' && r.st.t >= 1.0);
      check('b1 phone: after the guard one tap rises again (state ' + after + ')', after !== 'over');
      await ctx.close();
    }
    // 2 desktop: E (her slash key)
    {
      const { ctx, pg } = await open(DESK);
      const s0 = await toDeath(pg);
      const r = await mash(pg, () => pg.keyboard.press('KeyE'));
      check('b1 desktop: death card stays up through E every 0.1 s until 1.0 s (died: ' + s0 + ', last seen up at ' + r.seen.toFixed(2) + ' s)', s0 === 'over' && r.st.s === 'over' && r.st.t >= 1.0);
      // 3 a non-death card keeps CARD_MIN: the test-result card takes Enter at CARD_MIN
      const s3 = await pg.evaluate(() => { const c = window.__game.core, G = c.G; c.startBuild(); G.tut = -1; c.startTest ? c.startTest() : 0; return G.state; });
      let ok3 = false, how = s3;
      if (s3 === 'test') {
        await pg.evaluate(() => { const c = window.__game.core; c.input.pause = true; });
        await pg.waitForFunction(() => window.__game.core.G.state === 'card', null, { timeout: 5000 }).catch(() => {});
        await pg.waitForFunction(() => { const c = window.__game.core; return c.G.cardT >= c.cfg.CARD_MIN; }, null, { timeout: 5000 }).catch(() => {});
        const t0 = (await cardT(pg)).t; await pg.keyboard.press('Enter');
        await pg.waitForFunction(() => window.__game.core.G.state !== 'card', null, { timeout: 3000 }).catch(() => {});
        const st = await cardT(pg); ok3 = st.s === 'build' && t0 < 1.0; how = 'Enter at ' + t0.toFixed(2) + ' s -> ' + st.s;
      }
      check('b1 desktop: a test-result card still takes Enter at CARD_MIN (' + how + ')', ok3);
      await ctx.close();
    }
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = []; let pass = 0, fail = 0;
  const check = (n, ok) => { console.log((ok ? 'PASS ' : 'FAIL ') + n); if (ok) pass++; else fail++; };
  module.exports({ errors, check, GAME }).then(() => { errors.forEach((e) => console.log('PAGE ERROR ' + e)); console.log('b1: ' + pass + '/' + (pass + fail) + (errors.length ? ', ' + errors.length + ' page errors' : '')); process.exit(fail || errors.length ? 1 : 0); });
}

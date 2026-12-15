require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// ret1 (owner 2026-12-06 00:56 "after defeat each ranger, kaymuse should be back at her throne first before continuing next build"):
// the real page with its scene files (served over http), desktop. Beat the throne Hero of cycle 1: the 'return' scene plays first (no
// ranger in the script, Kaymuse on her throne, her two lines), then the victory card, then the cycle-2 build. Shot of the scene at its
// second line (tests/../shots/ret1_return.png). Fails on game_before_ret1.html. Called from tests/browser.js; standalone too.
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
module.exports = async function ret1Checks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.json') ? 'application/json' : 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const res = {};
  try {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    // scenes load only with the front end on (no __noFrontEnd); the climb is entered by hand from the title
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('ret1: ' + String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    await pg.waitForFunction(() => window.__game.scene().state === 'ready' && window.__game.art().state !== 'loading', null, { timeout: 30000 });
    // through the front end as a player (Enter) to the build screen, so the front end is off when the scene draws
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(500); }
    const r = await pg.evaluate(() => {
      const g = window.__game, c = g.core, G = c.G, S = 1 / 60; g.setTimeScale(0);
      G.tut = -1; for (let i = 0; i < 6; i++) c.setShape(i, 0);
      c.lockBuild(); let n = 0; while ((G.state === 'card' || G.scene >= 0) && n++ < 3000) { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(S); }
      let j = 0; while (c.chambers[j].kind !== 'boss2') j++; G.ci = j - 1; c.goNext('next'); while (G.state === 'card') { G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(S); }
      const h = c.hero, p = c.player;
      for (let k = 0; k < 600 && G.state === 'room'; k++) { for (const e of c.enemies) e.on = false; if (h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; } p.inv = 99; if (p.slashCd <= 0) c.input.slash = true; c.update(S); }
      const sc = g.scene();
      return { ret: c.scn.ret, names: sc.names, cur: sc.cur, state: G.state, next: G.cardNext, scState: sc.state, fe: g.fe().mode };
    });
    // fp2 revenge (owner 2026-12-10 10:28, game changed on purpose): the scene after a win is 'retake'; its last two lines are these
    const ri = r.ret; if (['return', 'retake'].indexOf(r.names[ri]) < 0) throw new Error('the win scene is ' + r.names[ri]);
    // to the second line, draw, shoot
    await pg.evaluate(() => { const c = window.__game.core; for (let k = 0; k < 8.9 * 60 && c.G.scene >= 0; k++) c.update(1 / 60); });
    const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 2, f0, { timeout: 10000 });
    const mid = await pg.evaluate(() => window.__game.scene().cur);
    await pg.screenshot({ path: path.join(dir, 'shots', 'ret1_return.png') });
    const after = await pg.evaluate(() => { const c = window.__game.core, G = c.G; let k = 0; while (G.scene >= 0 && k++ < 2000) c.update(1 / 60);
      const card = G.state === 'card' && G.cardNext === 'cycle', cyc = G.cycle; G.cardT = c.cfg.CARD_MIN; c.input.confirm = true; c.update(1 / 60);
      return { card, state: G.state, cycle: G.cycle, was: cyc }; });
    res.d = 'scenes ' + r.scState + ', return index ' + ri + '; after the win: scene ' + r.cur + ' (still ' + mid + ' at 8.9 s), card under ' + r.next + '; scene end: victory card ' + after.card + ', then ' + after.state + ' cycle ' + after.cycle;
    // exact2: keepScene (owner 2026-12-13, game changed on purpose): from cycle 2 the victory card leads to the keep-or-build choice in the
    // throne room when a dungeon was kept (G.kept), then the build; otherwise straight to the build
    const nextSt = await pg.evaluate(() => (window.__game.core.G.kept && window.__game.core.cfg.FEATURES.keepScene ? 'keep' : 'build'));
    res.ok = r.fe === 0 && ri >= 0 && r.cur === ri && mid === ri && r.next === 'cycle' && after.card && after.state === nextSt && after.cycle === after.was + 1;
    await ctx.close();
  } catch (e) { res.d = 'error ' + String(e && e.message || e).slice(0, 200); }
  await browser.close(); srv.close();
  check('ret1 desktop: beating the ranger plays Kaymuse back on her throne first, then the victory card, then the next build (' + res.d + ')', !!res.ok, res.d);
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  console.log('game ' + GAME + ' sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ').slice(0, 400)); });
}

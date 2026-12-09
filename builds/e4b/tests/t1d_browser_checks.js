// T1 batch 4 Hero taunts (owner 2026-12-09 "Betrayal: scene only; fill / greed / learned / imp lines move to Hero taunt barks in the
// climb"), on the real page over http, desktop 1248x624, returning player (tutorial done, scenes seen). LOCK & ARM -> the ambush scene
// (Enter skips) -> the climb with no card in between. In chamber 1, time frozen: the longest possible text of every taunt kind is shown
// in the box; each must fit (its two wrapped lines give the text back word for word, each at most TUT.TEXT_W px: the box clips the
// rest), and the name tag shows the ranger's name colour (his line, not hers). FAILs on builds without taunts.
// Standalone: node tests/t1d_browser_checks.js [game.html]
require('./gl_harness.js');
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const SEEN = `try { localStorage.setItem('tgiootgy.tut', '7'); localStorage.setItem('tgiootgy.scenes', '1'); localStorage.setItem('tgiootgy.intro', '1'); } catch (e) {}`;
module.exports = async function t1dChecks({ errors, check, GAME }) {
  const NAME = 'T1 Hero taunts (desktop, drawn): no card after the ambush scene; every taunt kind at its longest fits his box; his name tag in his colour';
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
    pg.on('pageerror', (e) => errors.push('t1d: ' + String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode >= 2 && window.__game.ui && window.__game.ui().state !== 'loading', null, { timeout: 30000 });
    for (let i = 0; i < 60; i++) {
      const st = await pg.evaluate(() => ({ s: window.__game.core.G.state, m: window.__game.fe().mode }));
      if (st.s === 'build') break;
      await pg.waitForTimeout(400);
      if (st.m === 2 || st.m === 3 || st.m === 6) await pg.keyboard.press('Enter');
    }
    await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 10000 });
    if (!(await pg.evaluate(() => Array.isArray(window.__game.core.G.tauntTx)))) throw new Error('no taunts in this build');
    const bad = [];
    // the ambush scene, then the climb: a card with no scene on it in between is the old betrayal card
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); });
    let cards = 0, scene = 0;
    for (let i = 0; i < 80; i++) {
      const st = await pg.evaluate(() => ({ s: window.__game.core.G.state, sc: window.__game.core.G.scene }));
      if (st.s === 'room') break;
      if (st.s === 'card' && st.sc >= 0) scene++;
      if (st.s === 'card' && st.sc < 0) cards++;
      await pg.keyboard.press('Enter');
      await pg.waitForTimeout(150);
    }
    const st = await pg.evaluate(() => window.__game.core.G.state);
    if (st !== 'room') bad.push('no climb after LOCK & ARM (state ' + st + ')');
    if (!scene) bad.push('no ambush scene seen');
    if (cards) bad.push('a card with no scene showed ' + cards + ' times');
    if (!bad.length) {
      await pg.evaluate(() => { window.__game.setTimeScale(0); const G = window.__game.core.G; G.tut = -1; G.barkPend = 0; });
      // one drawn frame after the change, then the canvas (game px x k)
      const shot = async () => {
        const d0 = await pg.evaluate(() => window.__game.stats.draws);
        await pg.waitForFunction((a) => window.__game.stats.draws > a + 2, d0, { timeout: 5000 });
        return pg.evaluate(() => { const c = document.getElementById('c'); return { w: c.width, h: c.height, k: window.__game.k(), d: Array.from(c.getContext('2d').getImageData(0, 0, c.width, Math.ceil((window.__game.core.cfg.FEATURES.oneStrip ? 208 : 130) * window.__game.k())).data) }; });
      };
      const cf = await pg.evaluate(() => { const c = window.__game.core; /* art pass oneStrip (game changed on purpose): the name stands in the bottom strip */ const os = c.cfg.FEATURES.oneStrip; return { bx: os ? -8 : c.cfg.FE.BOX_X, bw: c.cfg.FE.BOX_W, top: os ? c.cfg.TUT.STRIP_Y + 8 : c.cfg.TUT.BOX_ROOM, col: c.cfg.UI.NAME_COL[c.ranger.i], W: c.cfg.W }; });
      // the longest text each taunt kind can have (names: the two longest; counts: two digits)
      const worst = await pg.evaluate(() => {
        const T = window.__game.core.text, N = Object.keys(T.names).map((k) => T.names[k]).sort((x, y) => y.length - x.length), q = /"/g, out = {};
        out.learn = (T.learnLead + ' ' + N[0] + ' +10, ' + N[1] + ' +10').replace(q, '');
        out.imp = T.impReveal;
        out.greed = (T.greedLine + ' ' + N[0] + ' +10').replace(q, '');
        out.cor = T.corruptLine.replace('{p}', N[0]).replace(q, '');
        out.corw = Object.keys(T.corruptWhat).map((k) => T.corruptWhat[k]).sort((x, y) => y.length - x.length)[0];
        out.nofill = T.noFill.replace(q, '');
        out.fill = (T.fillLead + ' ' + N[0] + ', ' + N[1]).replace(q, '');
        return out;
      });
      const px = (s, x, y) => { const i = (Math.floor(y * s.k) * s.w + Math.floor(x * s.k)) * 4; return [s.d[i], s.d[i + 1], s.d[i + 2]]; };
      const hex = [parseInt(cf.col.slice(1, 3), 16), parseInt(cf.col.slice(3, 5), 16), parseInt(cf.col.slice(5, 7), 16)];
      const rows = [];
      for (const kind in worst) {
        await pg.evaluate((t) => { const G = window.__game.core.G; G.tauntTx[0] = t; G.tauntVer++; G.tut = window.__game.core.TAUNT0; G.tutT = 1; }, worst[kind]);
        const s = await shot();
        // the whole text in the box: line 1 + line 2 give it back word for word, neither wider than TUT.TEXT_W (the box clips the rest)
        const t = await pg.evaluate(() => { const h = window.__game.tut(), i = window.__game.core.TAUNT0; return { a: h.a[i], b: h.b[i], w: h.w[i], max: window.__game.core.cfg.TUT.TEXT_W }; });
        const lost = (t.a + (t.b ? ' ' + t.b : '')) !== worst[kind], over = !(t.w <= t.max) ? t.w : 0;
        // his colour in the name tag
        let tag = 0;
        for (let y = cf.top - 8; y < cf.top + 5; y++) for (let x = cf.bx + 8; x < cf.bx + 120; x++) { const p = px(s, x, y); if (Math.abs(p[0] - hex[0]) + Math.abs(p[1] - hex[1]) + Math.abs(p[2] - hex[2]) < 40) tag++; }
        rows.push(kind + ' widest ' + t.w + ' tag ' + tag);
        if (lost) bad.push(kind + ': text lost in the box');
        if (over) bad.push(kind + ': a line ' + over + ' px wide (max ' + t.max + ')');
        if (!tag) bad.push(kind + ': no ranger colour in the name tag');
      }
      await pg.evaluate(() => { const G = window.__game.core.G; G.tut = -1; window.__game.setTimeScale(1); });
      console.log('  t1d: ' + rows.join('; '));
    }
    check(NAME, bad.length === 0, bad.join('; '));
  } catch (e) {
    check(NAME, false, String(e && e.message || e));
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  let pass = 0, n = 0;
  module.exports({ errors, check: (nm, ok, d) => { n++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + nm + (ok ? '' : '\n     ' + d)); }, GAME })
    .then(() => { if (errors.length) console.log('page errors: ' + errors.join(' | ')); console.log(pass + ' of ' + n + ' pass'); process.exitCode = pass === n && !errors.length ? 0 : 1; });
}

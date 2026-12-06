require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// E4f continue checks (owner 2026-12-03 12:21-12:23): the continue point is saved on the device (localStorage 'tgiootgy.cont') and
// survives a reload; the title offers CONTINUE / NEW RUN; an armed point costs a quarter of the banked cruelty points; NEW RUN removes
// the save; a malformed save is ignored; the 'over' death card draws the two buttons. Pages over http, front end on (no __noFrontEnd).
// Fails cleanly on game_before_E4f.html (no continue). Called from tests/browser.js; standalone: node tests/cont_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const PW = '/opt/npm-tools/node_modules/playwright';
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const KEY = 'tgiootgy.cont';
const ARMED = { cycle: 3, banked: 4000, pact: 0, cruelPts: 1000, conts: 0, armed: true, bag: { ispike: 2 } };

function serve(dir) {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      const f = path.join(dir, u === '/' ? 'index.html' : u);
      if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
}

module.exports = async function contChecks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const srv = await serve(dir);
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  async function open(opts, save) {
    const ctx = await browser.newContext(opts || { viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    // a returning player (intro seen) with the given save, then a real reload so the game reads it at start
    await pg.evaluate(([k, v]) => { localStorage.setItem('tgiootgy.intro', '1'); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }, [KEY, save]);
    await reload(pg);
    return { pg, ctx, errs };
  }
  async function reload(pg) { await pg.reload(); await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 }); }
  const waitMode = (pg, m, ms) => pg.waitForFunction((mm) => window.__game.fe && window.__game.fe().mode === mm, m, { timeout: ms || 10000 }).then(() => true, () => false);
  const waitFn = (pg, fn, arg, ms) => pg.waitForFunction(fn, arg, { timeout: ms || 10000 }).then(() => true, () => false);
  const g = (pg) => pg.evaluate(() => { const G = window.__game.core.G; return { s: G.state, c: G.cycle, b: G.banked, n: G.conts, next: G.cardNext, kind: G.choiceKind, lines: G.cardLines.slice(0, 4) }; });
  const stored = (pg, k) => pg.evaluate((kk) => { try { return localStorage.getItem(kk); } catch (e) { return 'err'; } }, k);
  // splash -> menu -> START -> (intro skips for a returning player) -> the title's first confirm: the resume card or the build screen
  async function toStart(pg) {
    await waitMode(pg, 2, 6000); await pg.waitForTimeout(400); await pg.keyboard.press('Enter');
    await waitMode(pg, 3, 4000); await pg.keyboard.press('Enter');
    await waitMode(pg, 6, 4000); await pg.waitForTimeout(450); await pg.keyboard.press('Enter');
    return waitFn(pg, () => { const G = window.__game.core.G; return G.state === 'build' || (G.state === 'card' && G.cardNext === 'choice'); }, null, 8000);
  }
  const T = await (async () => { const { pg, ctx } = await open(null, null); const t = await pg.evaluate(() => window.__game.core.text); await ctx.close(); return t; })();
  const hasCont = !!(T && T.contFled);

  // 1. desktop, keyboard: armed save -> resume card (paid line) -> CONTINUE -> cycle 3 build, banked 3750, 1 continue, saved unarmed;
  //    reload -> free line with the new score -> NEW RUN (right arrow + Enter) -> cycle 1 build and the save removed
  {
    const { pg, ctx, errs } = await open(null, JSON.stringify(ARMED));
    const steps = [];
    await toStart(pg);
    const a = await g(pg); steps.push('card ' + a.s + '/' + a.next + '/' + a.kind);
    const wantA = hasCont ? T.contFled.replace('{c}', '3').replace('{n}', '250') : '-';
    const cardOk = a.s === 'card' && a.next === 'choice' && a.kind === 'cont' && a.lines[2] === wantA;
    await pg.waitForTimeout(700); await pg.keyboard.press('Enter');
    await waitFn(pg, () => window.__game.core.G.state === 'build', null, 4000);
    const b = await g(pg); steps.push('continue ' + b.s + ' c' + b.c + ' banked ' + b.b + ' conts ' + b.n);
    await pg.waitForTimeout(200);
    const s1 = JSON.parse((await stored(pg, KEY)) || 'null'); steps.push('saved ' + JSON.stringify(s1));
    const contOk = b.s === 'build' && b.c === 3 && b.b === 3750 && b.n === 1 && !!s1 && s1.armed === false && s1.conts === 1 && s1.banked === 3750 && s1.cruelPts === 750 && s1.bag.ispike === 2;
    await reload(pg); await toStart(pg);
    const c = await g(pg); steps.push('reload ' + c.s + '/' + c.kind + ' "' + c.lines[2] + '"');
    const wantC = hasCont ? T.contFree.replace('{c}', '3').replace('{s}', '3750') : '-';
    const freeOk = c.s === 'card' && c.kind === 'cont' && c.lines[2] === wantC;
    // a held arrow like a player's key tap (about 150 ms; the game reads held keys each frame, so a 1 ms press is never seen)
    await pg.waitForTimeout(700); await pg.keyboard.down('ArrowRight'); await pg.waitForTimeout(150); await pg.keyboard.up('ArrowRight'); await pg.waitForTimeout(100); await pg.keyboard.press('Enter');
    await waitFn(pg, () => window.__game.core.G.state === 'build', null, 4000);
    const d = await g(pg); await pg.waitForTimeout(200); const s2 = await stored(pg, KEY); steps.push('new run ' + d.s + ' c' + d.c + ' banked ' + d.b + ' save ' + s2);
    const newOk = d.s === 'build' && d.c === 1 && d.b === 0 && s2 === null;
    check('E4f continue, desktop keyboard: armed save -> paid resume card, CONTINUE -> cycle 3 build at 3750 and the save rewritten unarmed; reload -> free card; NEW RUN removes the save (' + steps.join(', ') + ')',
      hasCont && cardOk && contOk && freeOk && newOk && errs.length === 0, steps.join(' | ') + ' | ' + errs.slice(0, 3).join(' | '));
    errors.push(...errs); await ctx.close();
  }
  // 2. phone, tap: armed save -> resume card -> tap NEW RUN (its button) -> cycle 1 build, save removed
  {
    const { pg, ctx, errs } = await open(PHONE, JSON.stringify(ARMED));
    await toStart(pg);
    const a = await g(pg);
    await pg.waitForTimeout(700);
    const r = await pg.evaluate(() => { const b = window.__game.core.ui.choice[1]; return { x: b.x + b.w / 2, y: b.y + b.h / 2, W: window.__game.core.cfg.W, H: window.__game.core.cfg.H }; });
    const box = await pg.locator('canvas').first().boundingBox();
    await pg.touchscreen.tap(box.x + r.x * box.width / r.W, box.y + r.y * box.height / r.H);
    await waitFn(pg, () => window.__game.core.G.state === 'build', null, 4000);
    const d = await g(pg); await pg.waitForTimeout(200); const s2 = await stored(pg, KEY);
    check('E4f continue, phone tap: the resume card\'s NEW RUN button starts cycle 1 and removes the save (card ' + a.kind + ', after ' + d.s + ' c' + d.c + ', save ' + s2 + ')',
      hasCont && a.kind === 'cont' && d.s === 'build' && d.c === 1 && s2 === null && errs.length === 0, errs.slice(0, 3).join(' | '));
    errors.push(...errs); await ctx.close();
  }
  // 3. a malformed save is ignored: straight to the build screen, no error; the death card ('over') draws the two choice buttons
  //    (button rects differ from the same card without the choice: control)
  {
    const { pg, ctx, errs } = await open(null, '{not json');
    const reached = await toStart(pg);
    const a = await g(pg);
    const clipOf = async () => { const box = await pg.locator('canvas').first().boundingBox(); const u = await pg.evaluate(() => { const c = window.__game.core; return { b: c.ui.choice, W: c.cfg.W, H: c.cfg.H }; });
      const sx = box.width / u.W, sy = box.height / u.H, b0 = u.b[0], b1 = u.b[1];
      return { x: box.x + b0.x * sx, y: box.y + b0.y * sy, width: (b1.x + b1.w - b0.x) * sx, height: b0.h * sy }; };
    const setCard = (choice) => pg.evaluate((ch) => { const G = window.__game.core.G; G.state = 'over'; G.cardLines = ['KILLED', '', 'line']; G.cardNext = ch ? 'choice' : 'restart'; G.choiceKind = ch ? 'cont' : ''; G.choice = 0; G.cardT = 0; G.uiVersion++; }, choice);
    await setCard(false); await pg.waitForTimeout(300); const clip = await clipOf(); const off = await pg.screenshot({ clip });
    await setCard(true); await pg.waitForTimeout(300); const on = await pg.screenshot({ clip });
    const drawn = Buffer.compare(off, on) !== 0;
    check('E4f continue: a malformed save is ignored (build screen, no error); the death card draws CONTINUE / NEW RUN buttons (differs from the no-choice control: ' + drawn + ')',
      hasCont && reached && a.s === 'build' && a.c === 1 && drawn && errs.length === 0, 'state ' + a.s + ' drawn ' + drawn + ' | ' + errs.slice(0, 3).join(' | '));
    errors.push(...errs); await ctx.close();
  }
  srv.close();
  await browser.close();
};
if (require.main === module) {
  const results = [];
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => results.push({ n, ok, d }) }).then(() => {
    let pass = 0; for (const r of results) { if (r.ok) pass++; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok && r.d) console.log('     ' + r.d); }
    console.log(pass + ' of ' + results.length + ' E4f continue checks pass'); process.exit(pass === results.length ? 0 : 1);
  }, (e) => { console.log('RUNNER ERROR ' + (e && e.stack || e)); process.exit(2); });
}

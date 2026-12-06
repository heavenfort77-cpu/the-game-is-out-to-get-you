require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// Desktop keys (owner 2026-12-02 23:12, PC layout reference; 23:41 E instead of J): in a room Space = dash (not slash), E and left click = slash, J = nothing,
// Shift and K = dash, Esc / P = pause; on a card Space and Enter confirm. Logic held (time scale 0) so the edges are read before a
// step clears them. Fails on game_before_keys.html (Space slashed there). Called from tests/browser.js; standalone: node tests/keys_checks.js [game.html]
const path = require('path');
module.exports = async function keysChecks({ browser, errors, check, GAME }) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => errors.push(String(e)));
  await pg.goto('file://' + GAME);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
  const r = {};
  await pg.evaluate(() => { const c = window.__game.core; c.G.state = 'build'; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
  await pg.waitForFunction(() => window.__game.core.G.state === 'room');
  await pg.evaluate(() => window.__game.setTimeScale(0));
  const edge = async (fn) => { await pg.evaluate(() => { const i = window.__game.core.input; i.slash = false; i.dash = false; i.confirm = false; i.pause = false; }); await fn();
    return pg.evaluate(() => { const i = window.__game.core.input; return (i.slash ? 'slash ' : '') + (i.dash ? 'dash ' : '') + (i.confirm ? 'confirm ' : '') + (i.pause ? 'pause' : ''); }); };
  r.space = await edge(() => pg.keyboard.press('Space'));
  r.e = await edge(() => pg.keyboard.press('KeyE'));
  r.j = await edge(() => pg.keyboard.press('KeyJ'));
  r.shift = await edge(() => pg.keyboard.press('ShiftLeft'));
  r.k = await edge(() => pg.keyboard.press('KeyK'));
  r.click = await edge(async () => { const b = await pg.locator('canvas').boundingBox(); await pg.mouse.click(b.x + b.width / 2, b.y + b.height / 2); });
  r.esc = await edge(() => pg.keyboard.press('Escape'));
  await pg.evaluate(() => { const c = window.__game.core; c.goNext('next'); });
  await pg.evaluate(() => { const c = window.__game.core; c.G.state = 'card'; c.G.cardNext = 'next'; c.G.cardT = 9; });
  r.cardSpace = await edge(() => pg.keyboard.press('Space'));
  r.cardEnter = await edge(() => pg.keyboard.press('Enter'));
  const ok = r.space.trim() === 'dash' && r.e.trim() === 'slash' && r.j.trim() === '' && r.shift.trim() === 'dash' && r.k.trim() === 'dash' && r.click.trim() === 'slash' && r.esc.trim() === 'pause' &&
    /confirm/.test(r.cardSpace) && /confirm/.test(r.cardEnter);
  check('desktop keys: room Space=' + r.space.trim() + ', E=' + r.e.trim() + ', J=' + (r.j.trim() || 'nothing') + ', Shift=' + r.shift.trim() + ', K=' + r.k.trim() + ', click=' + r.click.trim() + ', Esc=' + r.esc.trim() + '; card Space=' + r.cardSpace.trim() + ', Enter=' + r.cardEnter.trim(), ok, JSON.stringify(r));
  await ctx.close();
};
if (require.main === module) {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  (async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const res = []; const errors = [];
    await module.exports({ browser: b, errors, GAME, check: (n, ok, d) => res.push({ n, ok, d }) }); await b.close();
    for (const x of res) { console.log((x.ok ? 'PASS ' : 'FAIL ') + x.n); if (!x.ok) console.log('     ' + x.d); } console.log('errors ' + errors.length); process.exit(res.every((x) => x.ok) && !errors.length ? 0 : 1); })();
}

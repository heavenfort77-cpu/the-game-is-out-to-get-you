require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// kid1 (owner 2026-12-03 18:13, kid review): the shipped settings end to end on a phone (844x390 touch, no front end): LOCK & ARM -> SEND HIM IN ->
// the betrayal lines as short cards (none over 5 lines) -> chamber 1 with no damage in its first SAFE_START s -> a first-sight name banner ->
// a cycle-1 death card with no "Put there by" / tally / cycle lines -> rising again keeps the pieces placed. Fails on game_before_kid1.html.
// Called from tests/browser.js; standalone: node tests/kid_checks.js [game.html]
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
module.exports = async function kidChecks({ errors, check, GAME }) {
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const r = { cards: [], err: '' };
  try {
    const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => errors.push('kid1: ' + String(e)));
    await pg.goto('file://' + GAME);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    const b = await pg.locator('canvas').boundingBox();
    const tap = async (x, y) => { await pg.touchscreen.tap(b.x + x * b.width / 416, b.y + y * b.height / 208); await pg.waitForTimeout(500); };
    const ev = (f, a) => pg.evaluate(f, a);
    r.placed = await ev(() => {
      const c = window.__game.core; c.G.tut = -1; c.startBuild(); for (let i = 0; i < 6; i++) c.setShape(i, 0);
      for (let k = 0; k < 2; k++) { let n = 0; for (let y = 2; y < 10 && n < 2; y++) for (let x = 4; x < 22 && n < 2; x++) if (c.placeAt(k, 'skeleton', x, y) === '') n++; }
      c.G.uiVersion++; return c.layouts.slice(0, 2).map((L) => L.pieces.slice(0, L.np).map((p) => p.type + p.c + ',' + p.r).join(' ')).join(' | ');
    });
    const ui = await ev(() => window.__game.core.ui);
    await tap(ui.lock.x + ui.lock.w / 2, ui.lock.y + ui.lock.h / 2);
    await tap(ui.choice[0].x + ui.choice[0].w / 2, ui.choice[0].y + ui.choice[0].h / 2);
    for (let i = 0; i < 8; i++) {
      const s = await ev(() => ({ st: window.__game.core.G.state, scene: window.__game.core.G.scene, n: window.__game.core.G.cardLines.filter((l) => l !== '').length }));
      if (s.st === 'room') break;
      if (s.st === 'card' && s.scene < 0) r.cards.push(s.n);
      await tap(208, 104);
    }
    r.room = await ev(() => window.__game.core.G.state + ' ' + window.__game.core.room.kind + ' ci ' + window.__game.core.G.ci);
    // no damage in the safe start: the player is put on the bonfire column's tile with no i-frames at room time 1 s
    r.safe = await ev(() => { const c = window.__game.core; c.player.inv = 0; c.player.dashInv = 0; const t = c.room.t; c.room.t = 1; const h = c.hurt('hero', 'fire', 1); c.room.t = t; return h; });
    await ev(() => window.__game.setTimeScale(4));
    await pg.waitForFunction(() => window.__game.core.G.banner === 'seen' || window.__game.core.room.t > 10, null, { timeout: 15000 }).catch(() => {});
    r.banner = await ev(() => window.__game.core.G.banner + ':' + window.__game.core.G.seenKey + ':' + (window.__game.core.text.seen[window.__game.core.G.seenKey] || ''));
    await ev(() => { window.__game.setTimeScale(1); const c = window.__game.core; c.room.t = Math.max(c.room.t, 5); c.player.inv = 0; c.player.dashInv = 0; c.G.hearts = 1; c.G.lastVia = 'grabber'; c.hurt('yours', 'skeleton', 0.5); });
    r.death = await ev(() => window.__game.core.G.state + ' | ' + window.__game.core.G.cardLines.join(' | '));
    // b1 (game changed on purpose: the death card ignores input for OVER_MIN): wait on the card's own guard (game time), not 600 ms wall clock
    await pg.waitForFunction(() => { const c = window.__game.core; return c.G.state !== 'over' || c.G.cardT >= (c.cfg.OVER_MIN || c.cfg.CARD_MIN); }, null, { timeout: 8000 }).catch(() => {});
    // fp2 noRebuild (owner 2026-12-10 10:29, game changed on purpose): RISE AGAIN climbs again with the pieces kept; no build screen
    await tap(ui.choice[0].x + ui.choice[0].w / 2, ui.choice[0].y + ui.choice[0].h / 2);
    r.rebuild = await ev(() => { const c = window.__game.core; return c.G.state + ' ' + c.layouts.slice(0, 2).map((L) => L.pieces.slice(0, L.np).filter((p) => !p.hero).map((p) => p.type + p.c + ',' + p.r).join(' ')).join(' | '); });
    r.err = await ev(() => window.__game.getError());
    const t = await ev(() => window.__game.core.text);
    const cardsOk = r.cards.length >= 2 && r.cards.every((n) => n <= 5);
    const deathOk = r.death.startsWith('over') && r.death.indexOf(t.killedBy + ': ') >= 0 && r.death.indexOf(t.via) < 0 && r.death.indexOf(t.tally) < 0 && r.death.indexOf(t.reached) < 0;
    check('kid1 phone: SEND HIM IN -> the betrayal in ' + r.cards.length + ' short cards (lines ' + r.cards.join('/') + ') -> chamber 1 (' + r.room + ')', cardsOk && r.room.startsWith('room plain') && !r.err, JSON.stringify(r));
    check('kid1 phone: no damage in the safe start; a first-sight name banner (' + r.banner.split(':').slice(0, 2).join(' ') + ')', r.safe === false && r.banner.startsWith('seen:') && r.banner.split(':')[2] !== '' && !r.err, JSON.stringify(r));
    check('kid1 phone: cycle-1 death card in plain words, then RISE AGAIN climbs with the pieces placed', deathOk && r.rebuild === 'room ' + r.placed && !r.err, JSON.stringify(r));
  } catch (e) {
    check('kid1 phone: shipped settings end to end ran', false, String(e.message || e).split('\n')[0] + ' ' + JSON.stringify(r));
  }
  await browser.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => console.log((ok ? 'ok   ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)) }).then(() => { if (errors.length) console.log('errors: ' + errors.join(' | ')); });
}

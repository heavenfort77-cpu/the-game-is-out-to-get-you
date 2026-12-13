// arrow1 (owner 2026-12-13 15:10, testers Darius256 and Ghost522): the arrow points at what clears it (arrowSpend); the build header
// counts Cruelty down (cruelLeft). Headless core, from tests/run.js. Each check runs on the shipped switches and again with its switch
// off, where it must FAIL. The label and the header are drawing work: tests/arrow1_browser.js.
module.exports = function arrow1Checks(html, check) {
  const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
  const S = 1 / 60;
  const mk = (seed, mut) => {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = S; for (const k of ['scenes', 'taunts']) cfg.FEATURES[k] = false; if (mut) mut(cfg);
    const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = true; c.startBuild(); return c;
  };
  const both = (name, key, f) => {
    try {
      const on = f(() => {}), off = f((cf) => { cf.FEATURES[key] = false; });
      check(name + ' (' + on.say + '; switch off: ' + (off.errs.length ? 'fails, as it must' : 'NOT caught') + ')', on.errs.length === 0 && off.errs.length > 0, on.errs.slice(0, 5).join('; '));
    } catch (err) { check(name, false, 'threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }
  };
  // one trap of type t on room ri's route (the first free tile that fits and keeps the route)
  const one = (c, ri, t) => {
    const L = c.layouts[ri];
    for (let k = 0; k < 312; k++) {
      if (!L.route[k]) continue;
      const x = k % 26, y = (k / 26) | 0;
      if (c.occupiedBy(L, x, y) !== -1 || !c.fits(L, t, x, y)) continue;
      const n0 = L.np; c.placeAt(ri, t, x, y);
      if (L.np > n0 && !c.layoutOk(L)) { c.placeAt(ri, 'erase', x, y); continue; }
      if (L.np > n0) return [x, y];
    }
    return null;
  };
  const seeded = (mut) => {
    const c = mk(7, mut), G = c.G;
    for (let i = 0; i < G.nRooms; i++) one(c, i, 'spike');
    G.roomSeen = (1 << G.nRooms) - 1; G.testRan = true; c.update(S);
    return c;
  };

  // ---- 1. where the arrow stands while it waits for half the budget
  both('arrow1 arrowSpend: every room trapped under half the budget, the arrow is on a path tile of the open room with the Cruelty still to spend; on > only once that room takes no more (full, or his path covered); LOCK & ARM at half the budget', 'arrowSpend', (mut) => {
    const errs = [], c = seeded(mut), G = c.G, half = G.budget * c.cfg.LOCK_SEND_AT;
    const want = Math.ceil(half - G.cruelty), at0 = G.cruelty + '/' + G.budget;
    if (G.arrow !== c.ARR_TILE || G.arrowRoom !== G.buildRoom) errs.push('at ' + at0 + ': arrow ' + G.arrow + ' room ' + G.arrowRoom + ', not a tile of room ' + G.buildRoom);
    if (G.arrowMore !== want) errs.push('label ' + G.arrowMore + ', want ' + want);
    // the open room filled with the cheapest trap: under half the budget still, so the arrow must leave the full room for >
    const L = c.layouts[G.buildRoom]; let g = 0;
    // cheapest first; a 3x3 patch (tar, glyph) stops fitting before the slots run out, the one-tile skeleton takes the rest
    while (L.np < c.cfg.MAX_PIECES && g++ < 20) if (!one(c, G.buildRoom, 'tar') && !one(c, G.buildRoom, 'glyph')) one(c, G.buildRoom, 'skeleton');
    c.update(S);
    const atFull = G.cruelty + '/' + G.budget;
    // tar is a 3x3 patch: the room's path can be covered before the 8 slots are used; either way the room takes no more on his path
    let freeTile = 0;
    for (let k = 0; k < 312; k++) if (L.route[k] && c.buildable(L, k % 26, (k / 26) | 0) && c.occupiedBy(L, k % 26, (k / 26) | 0) === -1) freeTile++;
    if ((L.np !== c.cfg.MAX_PIECES && freeTile > 0) || G.cruelty >= half) errs.push('set-up: room ' + L.np + '/' + c.cfg.MAX_PIECES + ', ' + freeTile + ' free path tiles at ' + atFull);
    else if (G.arrow !== c.ARR_STEP || G.arrowMore !== Math.ceil(half - G.cruelty)) errs.push('room full at ' + atFull + ': arrow ' + G.arrow + ', label ' + G.arrowMore);
    // the next room: the arrow is back on a tile there
    G.buildRoom = (G.buildRoom + 1) % G.nRooms; c.update(S);
    if (G.arrow !== c.ARR_TILE || G.arrowRoom !== G.buildRoom) errs.push('next room: arrow ' + G.arrow + ' room ' + G.arrowRoom);
    g = 0; while (G.cruelty < half && g++ < 40) one(c, G.buildRoom, 'spike');
    c.update(S);
    if (G.arrow !== c.ARR_LOCK || G.arrowMore !== 0) errs.push('at ' + G.cruelty + '/' + G.budget + ': arrow ' + G.arrow + ', label ' + G.arrowMore);
    return { errs, say: at0 + ' tile, label ' + want + '; room ' + L.np + '/' + c.cfg.MAX_PIECES + ' with ' + freeTile + ' free path tiles at ' + atFull + ' >; ' + G.cruelty + '/' + G.budget + ' LOCK' };
  });

  // ---- 2. the literal player: does only what the arrow points at. A lap of > presses that changes nothing is a loop
  both('arrow1 arrowSpend: a player who does only what the arrow points at reaches LOCK & ARM with no lap of > that changes nothing', 'arrowSpend', (mut) => {
    const errs = [], c = seeded(mut), G = c.G;
    let loops = 0, lap = 0, placed = 0, steps = 0, sig = '';
    while (G.arrow !== c.ARR_LOCK && steps++ < 400) {
      const s = G.cruelty + ':' + c.layouts.slice(0, G.nRooms).map((L) => L.np).join('');
      if (G.arrow === c.ARR_TILE) { if (G.buildRoom !== G.arrowRoom) G.buildRoom = G.arrowRoom; else if (one(c, G.buildRoom, 'spike')) placed++; else { errs.push('tile arrow in room ' + G.buildRoom + ' but no spike fits'); break; } lap = 0; }
      else if (G.arrow === c.ARR_STEP || G.arrow === c.ARR_TAB) {
        lap = s === sig ? lap + 1 : 1; sig = s;
        if (lap > G.nRooms) { loops++; lap = 0; if (loops >= 3) break; }
        G.buildRoom = G.arrow === c.ARR_TAB ? G.arrowRoom : (G.buildRoom + 1) % G.nRooms;
      } else { errs.push('no arrow at ' + G.cruelty + '/' + G.budget); break; }
      c.update(S);
    }
    if (loops) errs.push('laps of > with nothing changed: ' + loops + ' at ' + G.cruelty + '/' + G.budget);
    else if (G.arrow !== c.ARR_LOCK) errs.push('never reached LOCK & ARM: arrow ' + G.arrow + ' at ' + G.cruelty + '/' + G.budget);
    return { errs, say: placed + ' traps placed by the arrow, ' + G.cruelty + '/' + G.budget + ' at LOCK, loops ' + loops };
  });

  // ---- 3. the words exist and carry their number
  {
    const T = B.TEXT, bad = [];
    for (const k of ['arrowSpend', 'cruelLeft', 'cruelLeftTight']) if (typeof T[k] !== 'string' || T[k].indexOf('{r}') < 0) bad.push('TEXT.' + k + ' ' + JSON.stringify(T[k]));
    for (const k of ['arrowSpend', 'cruelLeft']) if (B.CONFIG.FEATURES[k] !== true) bad.push('FEATURES.' + k + ' ' + B.CONFIG.FEATURES[k]);
    check('arrow1: TEXT.arrowSpend, TEXT.cruelLeft and TEXT.cruelLeftTight exist with their {r}; both switches on', bad.length === 0, bad.join('; '));
  }
};
if (require.main === module) {
  const fs = require('fs'), path = require('path');
  module.exports(fs.readFileSync(path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), 'utf8'), (n, ok, d) => console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '\n     ' + d)));
}

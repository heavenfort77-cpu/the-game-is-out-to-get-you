// T1 batch 2 (owner 2026-12-09: next-step arrow, barks, text v2): headless core, from tests/run.js.
//   arrow order, cycle 1 new player: Room 1 floor tile (Room 1 tab while another room shows) > TEST ON HERO > the > stepper > LOCK & ARM;
//   later builds: the room tab new this cycle until opened, else LOCK & ARM only once nothing is left (lockNudge); returning player in
//   cycle 1 the same; one arrow value at a time; switch off = no arrow.
//   barks: fired by events (tut1 at the first build, tut3 first trap, tut2 second trap, tut7 arrow on TEST, tut8 arrow on LOCK, tut9
//   chamber 1, tut12 fire lit), each shown once; never hold game time (room.t moves by every step while a chamber bark is up; the
//   build screen takes Enter for LOCK & ARM while a bark is up); none in cycle 2; parts stored (bit 1 at the lock, bit 2 at cycle 2).
// FAILs (does not throw) on builds without the arrow / barks (game_before_t1b.html), and on a mutant where a bark holds the chamber.
module.exports = function t1bChecks(html, check, mutate) {
  const raw = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
  const src = mutate ? mutate(raw) : raw;
  const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
  const STEP = 1 / 60;
  const mk = (tutOn, cycle, seed, mut) => {
    // gate1 (2026-12-13): these checks test chamber 1's lessons directly; the gate before it is tested in gate1_checks.js
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (cfg.FEATURES) cfg.FEATURES.gate = false; if (mut) mut(cfg);
    const core = B.createGame(cfg, B.TEXT, seed || 7), G = core.G;
    G.tutOn = tutOn; G.tutDone = 0; G.cycle = cycle || 1; core.startBuild();
    for (let i = 0; i < 6; i++) core.setShape(i, 0);
    core.startBuild();
    return core;
  };
  const step = (c, n) => { for (let i = 0; i < (n || 1); i++) c.update(STEP); };
  // Test on Hero from the build screen and back: the run, a tap to stop it, its card(s) passed
  const testRun = (c) => {
    const G = c.G; c.startTest();
    for (let i = 0; i < 900 && G.state !== 'build'; i++) {
      if (G.state === 'test' && i === 30) c.input.tap = true;
      if (G.state === 'card') { G.cardT = 9; c.input.confirm = true; }
      step(c);
    }
  };
  const tap = (c, b) => { c.queueTap(b.x + (b.w >> 1), b.y + (b.h >> 1)); step(c); };
  // a legal trap in the shown room: the first route tile a skeleton fits on
  const place = (c, room) => {
    const L = c.layouts[room], COLS = c.cfg.COLS;
    for (let k = 0; k < L.route.length; k++) {
      if (!L.route[k]) continue;
      const col = k % COLS, row = (k / COLS) | 0;
      const np = L.np; c.placeAt(room, 'skeleton', col, row);
      if (L.np > np) { return true; }
    }
    return false;
  };
  const A = (c) => c.G.arrow;
  // ---- 1. arrow order ----
  {
    const NAME = 'T1 arrow: cycle 1 new player Room 1 tile > TEST ON HERO > stepper > > LOCK & ARM; later builds new-room tab, else LOCK & ARM only when nothing is left; switch off = none';
    const errs = [];
    try {
      const c = mk(true, 1), G = c.G, K = c;
      if (K.ARR_TILE === undefined) throw new Error('no arrow in this build');
      const seq = [];
      const note = (what) => seq.push(what + ':' + A(c) + (A(c) === K.ARR_TAB ? '/' + G.arrowRoom : ''));
      step(c); note('start');
      if (A(c) !== K.ARR_TILE) errs.push('start arrow ' + A(c) + ' want tile');
      // a detour (own game: a seen room 2 skips the stepper step): room 2 while room 1 is empty points at the Room 1 tab
      const v = mk(true, 1); step(v); tap(v, v.ui.stepR); step(v);
      if (A(v) !== K.ARR_TAB || v.G.arrowRoom !== 0) errs.push('room 2 with room 1 empty: arrow ' + A(v) + '/' + v.G.arrowRoom + ' want Room 1 tab');
      if (!place(c, 0)) errs.push('could not place in room 1');
      step(c); note('trap');
      if (A(c) !== K.ARR_TEST) errs.push('after the first trap: arrow ' + A(c) + ' want TEST');
      testRun(c); step(c); note('tested');
      if (A(c) !== K.ARR_STEP) errs.push('after Test on Hero: arrow ' + A(c) + ' want stepper (state ' + G.state + ')');
      tap(c, c.ui.stepR); step(c); note('room2');
      // f1 arrowAll (owner 2026-12-10, "The arrow says LOCK & ARM while rooms 2-4 are empty"): an empty room shows its tile, a done one the
      // stepper, and LOCK & ARM only comes once every room has a trap and half the Cruelty is spent
      for (let ri = 1; ri < G.nRooms; ri++) {
        if (A(c) !== K.ARR_TILE || G.arrowRoom !== ri) errs.push('room ' + (ri + 1) + ' empty: arrow ' + A(c) + '/' + G.arrowRoom + ' want its tile');
        place(c, ri); step(c);
        if (ri < G.nRooms - 1) { if (A(c) !== K.ARR_STEP) errs.push('room ' + (ri + 1) + ' has a trap: arrow ' + A(c) + ' want stepper'); tap(c, c.ui.stepR); step(c); }
      }
      if (G.cruelty >= G.budget / 2) errs.push('test set-up: half the budget spent too early');
      // arrow1 (owner 2026-12-13 15:10, game changed on purpose): under half the budget the arrow is on a free path tile of the open
      // room (arrowSpend), no longer on the stepper; with that switch off it is the stepper as before
      if (A(c) !== (c.cfg.FEATURES.arrowSpend ? K.ARR_TILE : K.ARR_STEP)) errs.push('every room has a trap, ' + G.cruelty + ' of ' + G.budget + ' spent: arrow ' + A(c) + ' want ' + (c.cfg.FEATURES.arrowSpend ? 'a path tile' : 'stepper'));
      { const sp0 = c.cfg.FEATURES.arrowSpend; c.cfg.FEATURES.arrowSpend = false; step(c); if (A(c) !== K.ARR_STEP) errs.push('arrowSpend off, every room has a trap: arrow ' + A(c) + ' want stepper'); c.cfg.FEATURES.arrowSpend = sp0; step(c); }
      const bud = G.budget; G.budget = G.cruelty * 2; step(c); note('half spent');
      if (A(c) !== K.ARR_LOCK) errs.push('half the budget spent: arrow ' + A(c) + ' want LOCK');
      G.budget = bud;
      c.lockBuild(); step(c);
      if (A(c) !== 0) errs.push('after the lock: arrow ' + A(c));
      if (!(G.tutDone & 1)) errs.push('build part not stored at the lock (tutDone ' + G.tutDone + ')');
      // returning player, cycle 1: nothing until nothing is left, then LOCK
      const r = mk(false, 1), rG = r.G; step(r);
      if (A(r) !== 0) errs.push('returning cycle 1 start arrow ' + A(r));
      place(r, 0); rG.budget = rG.cruelty; r.setShape(0, 0); step(r);
      if (rG.lockNudge && A(r) !== K.ARR_LOCK) errs.push('returning, nothing left: arrow ' + A(r) + ' want LOCK');
      if (!rG.lockNudge) errs.push('returning: could not spend the budget (lockNudge false)');
      // cycle 2 (5 rooms): the new room 5 tab until opened, then none until nothing is left
      const d = mk(false, 2), dG = d.G; step(d);
      if (dG.nRooms !== 5) errs.push('cycle 2 rooms ' + dG.nRooms);
      if (A(d) !== K.ARR_TAB || dG.arrowRoom !== 4) errs.push('cycle 2 start arrow ' + A(d) + '/' + dG.arrowRoom + ' want Room 5 tab');
      tap(d, d.ui.tabs[4]); step(d);
      if (A(d) !== 0) errs.push('cycle 2 after opening room 5: arrow ' + A(d) + ' want none');
      dG.budget = 0; place(d, 4); step(d);
      // cycle 4 (6 rooms, none new): no tab arrow
      const e = mk(false, 4); step(e);
      if (A(e) === K.ARR_TAB) errs.push('cycle 4 points at a tab ' + e.G.arrowRoom);
      // switch off
      const o = mk(true, 1, 7, (cfg) => { cfg.FEATURES.nextArrow = false; }); step(o);
      if (A(o) !== 0) errs.push('switch off: arrow ' + A(o));
      check(NAME + ' (' + seq.join(' ') + ')', errs.length === 0, errs.join('; '));
    } catch (err) { check(NAME, false, 'threw: ' + err.message); }
  }
  // ---- 2. barks ----
  {
    const NAME = 'T1 barks: fired by events and shown once each (tut1 build open, tut3 / tut2 traps, tut7 / tut8 arrow, tut9 chamber 1, tut12 fire), never hold game time, Enter still asks LOCK & ARM, none in cycle 2, parts stored';
    const errs = [];
    try {
      const c = mk(true, 1), G = c.G, cfg = c.cfg, shown = [];
      if (c.bark === undefined) throw new Error('no barks in this build');
      const watch = (n) => { for (let i = 0; i < n; i++) { step(c); if (G.tut >= 0 && shown[shown.length - 1] !== G.tut) shown.push(G.tut); } };
      watch(2);
      if (G.tut !== 0) errs.push('first build opens with line ' + G.tut + ' want 0 (tut1)');
      // Enter while a bark is up: the lock question (or the empty-room line), never eaten
      c.input.confirm = true; step(c);
      if (G.buildMsg !== 'msgLockEmpty' && G.state !== 'card') errs.push('Enter with a bark up did nothing (msg ' + G.buildMsg + ', state ' + G.state + ')');
      if (G.state === 'card') { G.state = 'build'; G.choiceKind = ''; }
      place(c, 0); watch(Math.ceil((cfg.TUT.BARK_BUILD || cfg.TUT.BARK_SHOW) / STEP) * 2);
      place(c, 0); watch(Math.ceil((cfg.TUT.BARK_BUILD || cfg.TUT.BARK_SHOW) / STEP) * 2);
      testRun(c);
      // f1 arrowAll: the LOCK & ARM line waits for the arrow (every room trapped, half the Cruelty spent)
      tap(c, c.ui.stepR); for (let ri = 1; ri < G.nRooms; ri++) place(c, ri);
      G.budget = G.cruelty * 2; watch(Math.ceil((cfg.TUT.BARK_BUILD || cfg.TUT.BARK_SHOW) / STEP) * 3);
      for (const want of [0, 2, 1, 6, 7]) if (shown.indexOf(want) < 0) errs.push('build line ' + want + ' never shown');
      const dup = shown.filter((v, i) => shown.indexOf(v) !== i);
      if (dup.length) errs.push('lines shown twice: ' + dup.join(','));
      c.lockBuild(); G.scene = -1; c.goNext('climb');
      if (G.state !== 'room') errs.push('not in chamber 1 (state ' + G.state + ')');
      step(c);
      // twist1 B (owner 2026-12-13 14:13): with twistHold chamber 1 opens with the held "moved your traps" banner alone, tut9 follows
      if (cfg.FEATURES.twistHold) { if (G.tut !== -1 || !c.room.hold || G.banner !== 'moved') errs.push('chamber 1 opens with line ' + G.tut + ', hold ' + c.room.hold + ', banner ' + G.banner + ': want the held banner alone'); }
      else if (G.tut !== 8) errs.push('chamber 1 opens with line ' + G.tut + ' want 8 (tut9)');
      // game time runs while chamber barks are up (keep her alive and in place: this checks the clock, not the fight)
      let held = 0, up = 0, t0 = c.room.t;
      const roomShown = [];
      for (let i = 0; i < Math.ceil((cfg.FIRE_DELAY + 2) / STEP) && G.state === 'room'; i++) {
        c.player.inv = 9; G.hearts = 3;
        const before = c.room.t; step(c);
        if (G.hitStop > 1e-6) { t0 = c.room.t; continue; }
        if (G.tut >= 0) { up++; if (Math.abs(c.room.t - before - STEP) > 1e-9) held++; if (roomShown[roomShown.length - 1] !== G.tut) roomShown.push(G.tut); }
      }
      if (up === 0) errs.push('no chamber bark up in chamber 1');
      if (held > 0) errs.push(held + ' of ' + up + ' steps with a chamber bark up held the room time');
      if (roomShown.indexOf(8) < 0) errs.push('tut9 never shown in chamber 1 (shown ' + roomShown.join(',') + ')');
      if (roomShown.indexOf(11) < 0) errs.push('fire line never shown by room.t ' + c.room.t.toFixed(1) + ' (shown ' + roomShown.join(',') + ')');
      // cycle 2: no barks
      const d = mk(true, 2), dG = d.G; dG.tutDone = 0; d.startBuild(); step(d, 2); place(d, 0); step(d, 200);
      if (dG.tut >= 0 || dG.barkSeen) errs.push('cycle 2 build barked (line ' + dG.tut + ', seen ' + dG.barkSeen + ')');
      // parts: build bit at the lock, climb bit when cycle 1 ends
      const e = mk(true, 1), eG = e.G; place(e, 0); e.lockBuild();
      if (!(eG.tutDone & 1)) errs.push('lock did not store the build part');
      eG.scene = -1; e.goNext('cycle');
      if (!(eG.tutDone & 2)) errs.push('cycle 2 did not store the climb part (tutDone ' + eG.tutDone + ')');
      check(NAME + ' (build ' + shown.join(',') + '; chamber ' + roomShown.join(',') + ')', errs.length === 0, errs.join('; '));
    } catch (err) { check(NAME, false, 'threw: ' + err.message); }
  }
};

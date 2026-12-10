// f1 (owner 2026-12-10 07:19: the fresh-player list, "characters often stack on top of each other", "a click did nothing even with free
// space"): headless core, from tests/run.js. Each check runs on the shipped switches and again with its switch off, where it must FAIL.
module.exports = function f1Checks(html, check) {
  const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
  const STEP = 1 / 60;
  const mk = (seed, mut) => { const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (mut) mut(cfg); const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = false; c.startBuild(); return c; };
  const both = (name, key, f) => {
    try {
      const on = f(() => {}), off = f((cf) => { cf.FEATURES[key] = false; });
      check(name + ' (' + on.say + '; switch off: ' + (off.errs.length ? 'fails, as it must' : 'NOT caught') + ')', on.errs.length === 0 && off.errs.length > 0, on.errs.slice(0, 4).join('; '));
    } catch (err) { check(name, false, 'threw: ' + err.message); }
  };
  // a run in chamber ci: the first room has pieces, the lock's cards are passed
  const climb = (c, ci) => {
    for (let i = 0; i < c.G.nRooms; i++) for (const t of ['skeleton', 'spike', 'turret']) for (let k = 0; k < 312; k++) if (c.layouts[i].route[k] && c.fits(c.layouts[i], t, k % 26, (k / 26) | 0) && c.placeAt(i, t, k % 26, (k / 26) | 0) === '') break;
    for (let i = 0; i < c.G.nRooms; i++) { const L = c.layouts[i]; for (let j = L.np - 1; j >= 0 && !c.layoutOk(L); j--) c.placeAt(i, 'erase', L.pieces[j].c, L.pieces[j].r); }
    c.lockBuild();
    for (let k = 0; k < 60 && c.G.state === 'card'; k++) { c.G.cardT = 9; if (c.G.scene >= 0) c.G.sceneT = 1e3; c.input.confirm = true; c.update(STEP); }
    for (let k = 0; k < ci; k++) c.goNext('next');
  };
  const die = (c) => { c.G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0; c.room.t = 9; c.hurt('yours', 'spike', 1); };
  const pcs = (c) => { const o = []; for (let i = 0; i < c.G.nRooms; i++) { const L = c.layouts[i]; for (let j = 0; j < L.np; j++) if (!L.pieces[j].hero) o.push(i + L.pieces[j].type + L.pieces[j].c + ',' + L.pieces[j].r); } return o.join(' '); };

  // ---- 1. a tap on free floor near a wall still places a 3x3 trap, under the tapped tile
  both('f1 tapFit: a Spike or Tar tap on free floor places (>= 95% of 7 shapes\' free tiles; the 3x3 covers the tapped tile; the ghost stands where the tap places); a refusal marks the tile', 'tapFit', (mut) => {
    const errs = []; let ok = 0, n = 0;
    for (let sh = 0; sh < 7; sh++) for (const t of ['spike', 'tar']) for (let r = 1; r < 11; r++) for (let q = 3; q < 23; q++) {
      const c = mk(5, mut); c.setShape(0, sh);
      const L = c.layouts[0];
      if (!c.inBuild(q, r) || c.shapeMask[sh][r * 26 + q]) continue;
      n++;
      c.G.tool = c.TOOLS.indexOf(t);
      const g = c.ui.grid, BT = c.cfg.BUILD_TILE, x = g.ox + (q + 0.5) * BT, y = g.oy + (r + 0.5) * BT;
      if (x < g.x || x >= g.x + g.w || y < g.y || y >= g.y + g.h) { n--; continue; }
      c.hover(x, y); const hc = c.G.hc, hr = c.G.hr, on = c.G.ghostOn && c.G.ghostOk;
      c.queueTap(x, y); c.update(STEP);
      if (L.np === 1) { ok++; const p = L.pieces[0]; if (Math.abs(p.c - q) > 1 || Math.abs(p.r - r) > 1) errs.push(t + ' tapped ' + q + ',' + r + ' placed ' + p.c + ',' + p.r); if (on && (p.c !== hc || p.r !== hr)) errs.push('ghost ' + hc + ',' + hr + ' placed ' + p.c + ',' + p.r); }
      else if (mut.length === 0 && (c.G.refT <= 0 || c.G.refC !== q || c.G.refR !== r)) errs.push(t + ' refused at ' + q + ',' + r + ' without a mark');
    }
    const pc = 100 * ok / n;
    if (pc < 95) errs.push('only ' + pc.toFixed(1) + '% of taps placed');
    return { errs, say: pc.toFixed(1) + '% of ' + n + ' taps placed' };
  });

  // ---- 2. monsters piled on one spot come apart and stay out of walls and off trap tiles they were not on
  both('f1 crowd: six monsters piled on one floor spot are at least 10 px apart after 2 s, none in a wall', 'crowd', (mut) => {
    const errs = []; let min = 99;
    for (let seed = 1; seed <= 8; seed++) {
      const c = mk(seed, mut); climb(c, 0);
      const F = c.F, COLS = c.cfg.COLS;
      let k0 = -1;
      for (let k = COLS * 3; k < COLS * 9 && k0 < 0; k++) { let ok = k % COLS > 9 && k % COLS < 20; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (c.map[k + a * COLS + b] !== 0) ok = false; if (ok) k0 = k; }
      if (k0 < 0) continue;
      const X = (k0 % COLS + 0.5) * 16, Y = (((k0 / COLS) | 0) + 0.5) * 16;
      for (const e of c.enemies) e.on = false;
      for (let i = 0; i < 6; i++) c.spawnEnemy('skeleton', X, Y, true);
      c.player.x = c.player.px = 1.5 * 16; c.player.y = c.player.py = 6 * 16;
      for (const e of c.enemies) if (e.on) { e.x = e.px = X; e.y = e.py = Y; }
      for (let s = 0; s < 120 && c.G.state === 'room'; s++) { c.player.inv = 9; c.room.fire = false; c.update(STEP); for (const e of c.enemies) if (e.on) { const f = c.flagsAt(Math.floor(e.x / 16), Math.floor(e.y / 16)); if (f & F.WALL) errs.push('seed ' + seed + ' a monster in a wall'); } }
      const m = c.enemies.filter((e) => e.on && e.type === 'skeleton' && e.kbT <= 0);
      if (m.length < 4) continue;
      for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) { const d = Math.hypot(m[i].x - m[j].x, m[i].y - m[j].y); min = Math.min(min, d); if (d < 10) errs.push('seed ' + seed + ' two monsters ' + d.toFixed(1) + ' px apart'); }
    }
    if (min > 98) errs.push('no pair measured');
    return { errs, say: 'closest pair ' + min.toFixed(1) + ' px' };
  });

  // ---- 3. the remix chamber is its room upside down, and still a fair room
  both('f1 remixFlip: chamber 2 is Room 1 upside down (walls mirrored, a way through, every trap on open floor)', 'remixFlip', (mut) => {
    const errs = []; let n = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const c = mk(seed, mut); climb(c, 1);
      if (c.room.kind !== 'remix') { errs.push('seed ' + seed + ' chamber 2 is ' + c.room.kind); continue; }
      const L = c.layouts[c.chambers[c.G.ci].room], D = c.climbL, a = c.shapeMask[L.shape], b = c.shapeMask[D.shape];
      let diff = 0;
      for (let r = 0; r < 12; r++) for (let q = 0; q < 26; q++) if (b[r * 26 + q] !== a[(11 - r) * 26 + q]) diff++;
      if (diff) errs.push('seed ' + seed + ': ' + diff + ' tiles not mirrored');
      if (c.distField[6 * 26 + 1] < 0) errs.push('seed ' + seed + ': no way through');
      for (let j = 0; j < D.np; j++) { n++; if (b[D.pieces[j].r * 26 + D.pieces[j].c]) errs.push('seed ' + seed + ': ' + D.pieces[j].type + ' in a wall'); }
      if (D.np !== L.np) errs.push('seed ' + seed + ': ' + D.np + ' of ' + L.np + ' traps');
    }
    return { errs, say: n + ' traps in 12 chambers' };
  });

  // ---- 4. rise again: straight back into chamber 1 with the same dungeon; rebuild: the build screen, no scene at its lock
  both('f1 riseAgain: RISE AGAIN goes from the death card into chamber 1 of the same dungeon in one step, hearts full; REBUILD opens the build screen with the traps, and its lock plays no throne scene', 'riseAgain', (mut0) => {
    // fp2 noRebuild (owner 2026-12-10 10:29, game changed on purpose: the second button is GIVE UP now, tests/fp2_checks.js): REBUILD is its off state
    const errs = [], mut = (cf) => { cf.FEATURES.noRebuild = false; mut0(cf); };
    for (let seed = 1; seed <= 6; seed++) for (const pick of [0, 1]) {
      const c = mk(seed, mut), G = c.G;
      c.setScenes({ n: 1, end: [5], cap: [4], cyc: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], rot: [0, 0, 0], ending: 0, ret: 0 });
      climb(c, 2); const before = pcs(c); die(c);
      if (G.state !== 'over' || G.choiceKind !== 'rise') { errs.push('death card ' + G.state + ' ' + G.choiceKind); continue; }
      G.cardT = 9; c.input.sel = pick; c.update(STEP); c.input.confirm = true; c.update(STEP);
      if (pcs(c) !== before) errs.push('seed ' + seed + ' the traps changed: ' + pcs(c) + ' vs ' + before);
      if (pick === 0 && !(G.state === 'room' && G.ci === 0 && G.hearts === c.cfg.HEARTS && G.cycle === 1 && G.climbHits.join() === '0,0,0')) errs.push('rise: ' + G.state + ' ci ' + G.ci + ' hearts ' + G.hearts);
      if (pick === 1) { if (G.state !== 'build') errs.push('rebuild: ' + G.state); c.lockBuild(); if (G.scene >= 0) errs.push('rebuild lock played a scene'); }
    }
    return { errs, say: '6 seeds, both buttons' };
  });

  // ---- 5. a death's score grows with the chambers climbed, and the card says where she fell
  both('f1 deathScore: the same run scores more the further she falls, and the card names the chamber', 'deathScore', (mut) => {
    const errs = [], got = [];
    for (const ci of [0, 1, 2, 3]) { const c = mk(3, mut); climb(c, ci); die(c); got.push(c.G.lastScore); if (c.G.cardLines.indexOf(c.text.fellIn.replace('{n}', String(ci + 1)).replace('{m}', '8')) < 0) errs.push('chamber ' + (ci + 1) + ' not named: ' + c.G.cardLines.join(' | ')); }
    for (let i = 1; i < got.length; i++) if (got[i] < got[0] * (i + 0.8)) errs.push('scores ' + got.join(', '));
    return { errs, say: got.join(' < ') };
  });
};

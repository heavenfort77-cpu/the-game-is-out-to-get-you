// gh1 (owner 2026-12-11 13:22 "do all fix", tester Ghost522's feedback): the arrow says why, aim by drag, her monsters slow her,
// a ranger's body hurts, the floor falls slower. Headless core, from tests/run.js. Each check runs on the shipped switches and again with
// its switch off, where it must FAIL. The red orb and the drag gesture itself are drawing / pointer work: tests/gh1_browser.js.
module.exports = function gh1Checks(html, check) {
  const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
  const S = 1 / 60;
  const mk = (seed, mut, tut) => {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = S; for (const k of ['scenes', 'taunts']) cfg.FEATURES[k] = false; if (mut) mut(cfg);
    const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = !!tut; c.startBuild(); return c;
  };
  const both = (name, key, f) => {
    try {
      const on = f(() => {}), off = f((cf) => { cf.FEATURES[key] = false; });
      check(name + ' (' + on.say + '; switch off: ' + (off.errs.length ? 'fails, as it must' : 'NOT caught') + ')', on.errs.length === 0 && off.errs.length > 0, on.errs.slice(0, 5).join('; '));
    } catch (err) { check(name, false, 'threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }
  };
  // one trap of type t on room ri's route (the first that fits and keeps the route)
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
  const at = (c, kind) => { let j = 0; while (c.chambers[j].kind !== kind) j++; return j; };
  const go = (c, j) => { c.G.ci = j; c.G.state = 'room'; c.setupRoom(j); };

  // ---- 1. the arrow says how much more Cruelty it waits for; "Traps cost Cruelty" comes with the first trap
  both('gh1 arrowWhy: every room trapped under half the budget, the arrow on > says how much more (one spike per room: 12 of 60 -> 18 more; 0 once it moves to LOCK); "Traps cost Cruelty" queues with the first trap', 'arrowWhy', (mut) => {
    // arrow1 (2026-12-13, game changed on purpose): arrowSpend moves the arrow off > in this state; this check is arrowWhy alone on >
    const errs = [], c = mk(7, (cf) => { cf.FEATURES.arrowSpend = false; mut(cf); }, true), G = c.G;
    one(c, 0, 'spike');
    for (let k = 0; k < 3; k++) c.update(S);
    if (!(G.barkSeen & 16) && G.tut !== 4) errs.push('first trap: "Traps cost Cruelty" not queued (seen ' + G.barkSeen + ')');
    for (let i = 1; i < G.nRooms; i++) one(c, i, 'spike');
    G.roomSeen = (1 << G.nRooms) - 1; G.testRan = true; c.update(S);
    const want = Math.ceil(G.budget * c.cfg.LOCK_SEND_AT - G.cruelty);
    if (G.arrow !== c.ARR_STEP) errs.push('arrow ' + G.arrow + ', not on >');
    if (G.arrowMore !== want) errs.push('arrow label ' + G.arrowMore + ', want ' + want);
    let guard = 0; while (G.cruelty < G.budget * c.cfg.LOCK_SEND_AT && guard++ < 40) { if (!one(c, guard % G.nRooms, 'spike')) continue; }
    c.update(S);
    if (G.arrow !== c.ARR_LOCK || G.arrowMore !== 0) errs.push('at ' + G.cruelty + '/' + G.budget + ': arrow ' + G.arrow + ', label ' + G.arrowMore);
    return { errs, say: G.cruelty + '/' + G.budget + ' at LOCK, label was ' + want };
  });

  // ---- 2. aim by drag (the core half: aimAt); right click = one step back
  both('gh1 dragAim: a drag from a turret, laser or saw aims it toward the drag (4 directions each); a right click turns it one step anticlockwise; nothing happens on an empty or unaimable tile', 'dragAim', (mut) => {
    const errs = [], c = mk(3, mut, false), G = c.G, L = c.layouts[0];
    let n = 0;
    for (const t of ['turret', 'laser', 'saw']) {
      const p0 = one(c, 0, t); if (!p0) { errs.push('no spot for ' + t); continue; }
      const pc = L.pieces[c.occupiedBy(L, p0[0], p0[1])];
      for (const [dx, dy, want] of [[30, 4, 0], [-3, 25, 1], [-40, 0, 2], [5, -20, 3]]) {
        const ok = c.aimAt(p0[0], p0[1], dx, dy); n++;
        if (!ok || pc.dir !== want) errs.push(t + ' drag ' + dx + ',' + dy + ': dir ' + pc.dir + ' want ' + want);
      }
      const d0 = pc.dir; c.aimAt(p0[0], p0[1], 0, 0);
      if (pc.dir !== (d0 + 3) % 4) errs.push(t + ' right click: ' + d0 + ' -> ' + pc.dir);
    }
    const sp = one(c, 0, 'spike');
    if (sp && c.aimAt(sp[0], sp[1], 10, 0)) errs.push('a spike was aimed');
    if (c.aimAt(0, 0, 10, 0)) errs.push('an empty tile was aimed');
    return { errs, say: n + ' drags' };
  });

  // ---- 3. her own monsters' hits slow her
  both('gh1 monCC: a hit by her own Skeleton, Wraith or Imp slows her walk to MON_CC.SLOW for MON_CC.T s, then full speed; a trap hit does not slow her', 'monCC', (mut) => {
    const errs = [], out = [];
    for (const who of ['skeleton', 'wraith', 'imp', 'spike']) {
      const c = mk(5, mut, false), G = c.G, p = c.player;
      c.lockBuild(true); for (let k = 0; k < 80 && G.state === 'card'; k++) { G.cardT = 9; c.input.confirm = true; c.update(S); }
      go(c, 0); for (const e of c.enemies) e.on = false; c.room.guards = 0; c.room.t = 9; c.room.fire = false; G.hearts = 9;
      // a floor row with 6 clear tiles to her right, away from traps' tiles (a tar tile would slow her too)
      let spot = null; for (let r = 1; r < 11 && !spot; r++) for (let q = 1; q < 18 && !spot; q++) { let ok = true; for (let d = 0; d < 6; d++) if (c.solid(q + d, r) || c.flagsAt(q + d, r) & (c.F.TAR | c.F.VINE)) ok = false; if (ok) spot = [q, r]; }
      p.x = spot[0] * 16 + 8; p.y = spot[1] * 16 + 8; p.inv = 0; p.dashInv = 0;
      const ok = c.hurt('yours', who, 1); p.inv = 99;
      const walk = (s) => { const x0 = p.x; for (let k = 0; k < s * 60; k++) { c.input.mx = 1; c.input.my = 0; c.update(S); } c.input.mx = 0; return (p.x - x0) / s; };
      const x0 = p.x; for (let k = 0; k < 30; k++) c.update(S); const v1 = walk(0.2); for (let k = 0; k < 60; k++) c.update(S); p.x = x0; const v2 = walk(0.2);
      const r = v1 / v2; out.push(who + ' ' + r.toFixed(2));
      const slowed = Math.abs(r - c.cfg.MON_CC.SLOW) < 0.08;
      if (!ok) errs.push(who + ': no hit');
      else if (who === 'spike' ? Math.abs(r - 1) > 0.05 : !slowed) errs.push(who + ' speed ratio ' + r.toFixed(2));
    }
    return { errs, say: out.join(', ') };
  });

  // ---- 4. a ranger's body hurts, not while he lies resting
  // switched off until the owner decides: the check turns it on itself, then off
  both('gh1 bossTouch (shipped OFF): with the switch on, in each ranger fight her standing on him costs a heart; not while he lies resting (st 3)', 'bossTouch', (mut0) => {
    const mut = (cf) => { cf.FEATURES.bossTouch = true; mut0(cf); };
    const errs = [], out = [];
    for (let cy = 1; cy <= 5; cy++) {
      const c = mk(11 + cy, mut, false), G = c.G, p = c.player, h = c.hero;
      G.cycle = cy; c.setRangerTo(cy - 1); c.lockBuild(true); for (let k = 0; k < 80 && G.state === 'card'; k++) { G.cardT = 9; c.input.confirm = true; c.update(S); }
      go(c, at(c, 'boss1')); for (let k = 0; k < 30; k++) c.update(S);
      if (!h.on) { errs.push('cycle ' + cy + ': no ranger'); continue; }
      c.room.t = 9; h.late = 0; h.safe = 0; h.st = 0; h.tm = 9; G.hearts = 9; p.inv = 0; p.dashInv = 0; p.x = h.x; p.y = h.y; h.gap = 9;
      const h0 = G.hearts; c.update(S); const lost = h0 - G.hearts;
      h.st = 3; h.tm = 9; p.inv = 0; p.x = h.x; p.y = h.y; const h1 = G.hearts; c.update(S); const lostRest = h1 - G.hearts;
      out.push('r' + h.kind + ' ' + lost + '/' + lostRest);
      if (lost < 1) errs.push('cycle ' + cy + ' ranger ' + h.kind + ': standing on him cost nothing');
      if (lostRest > 0) errs.push('cycle ' + cy + ': hurt while he rests');
    }
    return { errs, say: out.join(', ') };
  });

  // ---- 5. the floor falls slower (a value: checked by the gap between two crack waves in phase 3)
  try {
    const c = mk(9, null, false), G = c.G, cfg = c.cfg, p = c.player;
    c.lockBuild(true); for (let k = 0; k < 80 && G.state === 'card'; k++) { G.cardT = 9; c.input.confirm = true; c.update(S); }
    go(c, at(c, 'boss2')); for (let k = 0; k < 30; k++) c.update(S);
    c.startPhase3(); const waves = []; let last = 0;
    for (let k = 0; k < 6 * 60; k++) {
      p.inv = 99; c.update(S);
      let n = 0; for (let i = 0; i < c.crumble.length; i++) if (c.crumble[i]) n++;
      if (n > last) { waves.push(+(c.hero.p3T).toFixed(2)); last = n; }
    }
    const gaps = []; for (let i = 1; i < waves.length; i++) gaps.push(+(waves[i] - waves[i - 1]).toFixed(2));
    const ok = cfg.CRUMBLE_EVERY === 1.2 && gaps.length >= 2 && gaps.every((g) => Math.abs(g - 1.2) < 0.05 || g < 0.02);
    check('gh1 crumble: in phase 3 a wave of cracks every 1.2 s (was 0.8; gaps ' + gaps.slice(0, 6).join(', ') + ')', ok, 'gaps ' + gaps.join(','));
  } catch (err) { check('gh1 crumble', false, 'threw: ' + err.message); }
};

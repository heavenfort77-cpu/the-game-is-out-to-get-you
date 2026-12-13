// T1 batch 4 (owner 2026-12-09 "Betrayal: scene only; fill / greed / learned / imp lines move to Hero taunt barks in the climb.
// Chamber 1: pulse ring on the first glowing tile + bark"): headless core, from tests/run.js.
//   card: with the ambush scene the climb starts as the scene ends (no card); without it the card keeps only the story lines.
//   taunts: made at the lock (no quote marks); learned and no-fill in chamber 1, a room's fill (its own pieces only) in its plain chamber,
//   greed in the first remix chamber, corruption in the takeover chamber, imps when one is near; each shows once per climb; never holds
//   game time and gives no damage shield; cycle 1 tutorial lines come first.
//   ring: cycle 1 chamber 1, on the trap tile that fired tut11; gone outside chamber 1. Switch off = the card lines as before.
// FAILs (does not throw) on builds without taunts (game_before_t1d.html) and on the mutants in run.js.
module.exports = function t1dChecks(html, check, mutate) {
  const raw = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
  const src = mutate ? mutate(raw) : raw;
  const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
  // rg: the taunts are checked without the take-one-back card between chambers (tests/rg_checks.js checks the card)
  B.CONFIG.FEATURES.reclaim = false;
  const STEP = 1 / 60, TX = B.TEXT;
  const mk = (cycle, seed, mut) => {
    // gate1 (2026-12-13): chamber 1 tested directly; the gate before it is tested in gate1_checks.js
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (cfg.FEATURES) cfg.FEATURES.gate = false; if (mut) mut(cfg);
    const core = B.createGame(cfg, B.TEXT, seed || 11), G = core.G;
    G.tutOn = false; G.tutDone = 7; G.cycle = cycle || 2; core.startBuild();
    for (let i = 0; i < 6; i++) core.setShape(i, 0);
    core.startBuild();
    return core;
  };
  const step = (c, n) => { for (let i = 0; i < (n || 1); i++) c.update(STEP); };
  // legal traps on route tiles of a room, n of them (skeleton: cheap, fits most route tiles)
  const fill = (c, room, n, type) => {
    const L = c.layouts[room], COLS = c.cfg.COLS;
    for (let k = 0; k < L.route.length && L.np < n; k++) if (L.route[k]) c.placeAt(room, type || 'skeleton', k % COLS, (k / COLS) | 0);
  };
  const scenes = (c) => c.setScenes({ n: 1, ending: -1, end: [1], cap: [0.5], cyc: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], rot: [0, 0, 0], seen: 0 });
  // through the card(s) to the first chamber
  const toClimb = (c) => { for (let i = 0; i < 600 && c.G.state !== 'room'; i++) { if (c.G.state === 'card') { c.G.cardT = 9; c.input.confirm = true; } step(c); } };
  const has = (lines, s) => lines.some((l) => l && s && l.indexOf(s.replace(/"/g, '').slice(0, 18)) >= 0);
  const T0 = 14, T_LEARN = 14, T_IMP = 15, T_GREED = 16, T_COR = 17, T_CORW = 18, T_NOFILL = 19, T_FILL = 20;
  // the bark that shows next in this chamber (steps up to 9 s of game time), and the room time that passed meanwhile
  const nextShown = (c, want) => {
    const G = c.G, t0 = c.room.t;
    for (let i = 0; i < 540; i++) { c.player.inv = 99; step(c); if (G.state !== 'room') break; if (G.tut === want) return c.room.t - t0; }
    return -1;
  };
  // to chamber ci: from chamber ci - 1 through its exit (as run.js does); true when there
  const goto = (c, ci) => {
    const G = c.G, p = c.player; G.ci = ci - 1;
    for (let i = 0; i < 240 && G.ci !== ci; i++) { p.inv = 99; p.x = 25.5 * c.cfg.TILE; p.y = 6 * c.cfg.TILE; c.room.exitOpen = true; c.room.guards = 0; for (const e of c.enemies) if (e.guard) e.on = false; step(c); }
    return G.ci === ci && G.state === 'room';
  };
  const bad = [];
  if (!Array.isArray(B.createGame(JSON.parse(JSON.stringify(B.CONFIG)), B.TEXT, 1).G.tauntTx)) { check('T1 batch 4 taunts: betrayal card lines move to the Hero taunt barks in the chamber each applies to; scene only; chamber 1 ring', false, 'no taunts in this build (G.tauntTx missing)'); return; }

  // 1. switch off: the card lines as before (fill or no-fill line on the card)
  { const c = mk(2, 11, (k) => { k.FEATURES.taunts = false; }); fill(c, 0, 2); c.lockBuild(); const all = [].concat(c.G.cardLines, ...(c.G.cardQ || []));
    if (!has(all, TX.fillLead) && !has(all, TX.noFill)) bad.push('off: no fill line on the card'); }

  // 2. without the scene: the card keeps the story only; taunts made, no quote marks
  { const c = mk(2, 11); c.learnBag.grabber = 2; fill(c, 0, 4, 'spike'); c.lockBuild();
    const G = c.G, all = [].concat(G.cardLines, ...(G.cardQ || []));
    for (const k of ['fillLead', 'noFill', 'learnLead', 'impReveal', 'greedLine']) if (has(all, TX[k])) bad.push('card still has ' + k);
    if (!has(all, TX.betrayal3)) bad.push('card lost the story (betrayal3)');
    if (!G.tauntTx || !G.tauntTx[T_LEARN - T0]) bad.push('no learned taunt');
    if ((G.tauntTx || []).some((t) => t.indexOf('"') >= 0)) bad.push('quote marks in a taunt');
    // rooms 1..n-1 were empty: each filled room names only its own pieces (MIN_PIECES of them)
    for (let r = 1; r < G.nRooms; r++) { const t = G.tauntTx[T_FILL - T0 + r]; if (!t || t.split(',').length !== c.cfg.MIN_PIECES) bad.push('room ' + r + ' fill taunt "' + t + '"'); }
    if (G.tauntTx[T_FILL - T0]) bad.push('room 0 (full) has a fill taunt');
    toClimb(c);
    if (G.state !== 'room' || G.ci !== 0) bad.push('no climb after the card');
    else {
      const dt = nextShown(c, T_LEARN);
      if (dt < 0) bad.push('learned taunt not shown in chamber 1'); else if (dt <= 0) bad.push('learned taunt held game time');
    }
  }

  // 3. with the scene: the climb starts as the scene ends (no card), and chamber 1 shows the no-fill taunt when nothing was filled
  { const c = mk(2, 12); scenes(c); for (let r = 0; r < c.G.nRooms; r++) fill(c, r, 2, 'spike'); c.lockBuild();
    const G = c.G; let saw = 0;
    for (let i = 0; i < 300 && G.state !== 'room'; i++) { if (G.state === 'card' && G.scene < 0) saw++; step(c); }
    if (G.state !== 'room') bad.push('scene: no climb after the scene (state ' + G.state + ')');
    if (saw) bad.push('scene: a card showed after the scene (' + saw + ' steps)');
    if (G.state === 'room' && nextShown(c, T_NOFILL) < 0) bad.push('scene: no-fill taunt not shown in chamber 1');
  }

  // 4. a room's fill shows in its plain chamber; greed in the first remix chamber; each once per climb
  { const c = mk(2, 13); c.G.budget = 999; fill(c, 0, 6, 'spike'); c.lockBuild(); toClimb(c);
    const G = c.G, plain1 = [], remix = [], fb = 1 << (T_FILL + 1);
    for (let i = 0; i < G.chamberCount; i++) { const ch = c.chambers[i]; if (ch.kind === 'plain' && ch.room === 1) plain1.push(i); if (ch.kind === 'remix') remix.push(i); }
    if (!G.tauntTx[T_GREED - T0]) bad.push('no greed taunt (cruelty ' + G.cruelty + ')');
    if (!goto(c, plain1[0])) bad.push('could not reach room 2 plain chamber');
    else {
      if (!(G.barkPend & fb) && G.tut !== T_FILL + 1) bad.push('room 2 fill taunt not fired at its plain chamber');
      else if (G.tut !== T_FILL + 1 && nextShown(c, T_FILL + 1) < 0) bad.push('room 2 fill taunt not shown');
      // shown now: no second time in this climb
      if (goto(c, plain1[0]) && ((G.barkPend & fb) || G.tut === T_FILL + 1)) bad.push('room 2 fill taunt fired a second time');
    }
    if (!goto(c, remix[0]) || (G.tut !== T_GREED && nextShown(c, T_GREED) < 0)) bad.push('greed taunt not shown in the first remix chamber');
  }

  // 5. corruption (cycle CORRUPT_FROM): both lines in the takeover chamber, in order
  { const c0 = B.CONFIG.CORRUPT_FROM, c = mk(c0, 14); for (let r = 0; r < c.G.nRooms; r++) fill(c, r, 3, 'spike'); c.lockBuild(); toClimb(c);
    const G = c.G;
    if (!G.corrupt) bad.push('no corruption at cycle ' + c0);
    else {
      let ok = false;
      for (let i = 0; i < G.chamberCount && !ok; i++) {
        if (i > 0 && !goto(c, i)) break;
        if (G.ctRoom === G.ci) ok = nextShown(c, T_COR) >= 0 && nextShown(c, T_CORW) >= 0;
      }
      if (!ok) bad.push('corruption taunts not shown in the takeover chamber');
    }
  }

  // 6. imps: the taunt when an Imp is near her; a taunt gives no damage shield
  { const c = mk(2, 15); fill(c, 0, 2); c.lockBuild(); toClimb(c);
    const G = c.G, p = c.player; G.tut = -1; G.barkPend = 0;
    const imp = c.enemies.find((e) => e.on && e.type === 'imp');
    if (!imp) bad.push('no imp in chamber 1');
    else {
      for (let i = 0; i < 120 && G.tut !== T_IMP; i++) { p.inv = 99; imp.x = p.x + 20; imp.y = p.y; step(c); }
      if (G.tut !== T_IMP) bad.push('imp taunt not shown with an Imp near');
      else { G.tutT = 0; p.inv = 0; p.dashInv = 0; c.room.t = 9; const h0 = G.hearts; c.hurt('trap', 'spike', 0); if (G.hearts === h0) bad.push('a taunt shielded her from damage'); }
    }
  }

  // 7. cycle 1 with the tutorial: her lines come first in chamber 1 (tut9 before any taunt); the ring sits on the tile that fired tut11
  { const c = mk(1, 16); c.G.tutOn = true; c.G.tutDone = 1; fill(c, 0, 3, 'spike'); c.lockBuild(); toClimb(c);
    const G = c.G, p = c.player;
    if (G.tut !== 8 && nextShown(c, 8) < 0) bad.push('tut9 not first in chamber 1');
    // walk her along her row toward the first trap ahead: tut11 fires and the ring lands on that trap
    const ringWalk = () => {
      for (let i = 0; i < 1200 && G.state === 'room'; i++) {
        p.inv = 99; c.input.right = true; c.held && (c.held.right = 1);
        const tgt = c.climbL.pieces.slice(0, c.climbL.np).sort((a, b) => a.c - b.c).find((q) => (q.c + 0.5) * c.cfg.TILE >= p.x);
        if (tgt) { p.x = Math.max(p.x, (tgt.c + 0.5) * c.cfg.TILE - 40); p.y = (tgt.r + 0.5) * c.cfg.TILE; }
        step(c);
        if (G.ringC >= 0) return [G.ringC, G.ringR];
      }
      return null;
    };
    // twist1 D (owner 2026-12-13 14:13): with lessLessons DASH and its ring are taught in chamber 2, never in chamber 1
    const less = c.cfg.FEATURES.lessLessons, at = less ? 2 : 1;
    if (less) { if (ringWalk()) bad.push('a ring in chamber 1 (DASH is taught from chamber 2)'); goto(c, 1); }
    const ring = ringWalk();
    if (!ring) bad.push('no ring in chamber ' + at);
    else if (!c.climbL.pieces.slice(0, c.climbL.np).some((q) => q.c === ring[0] && q.r === ring[1])) bad.push('ring not on a trap tile ' + ring);
    goto(c, at);
    if (G.ringC >= 0) bad.push('ring kept outside chamber ' + at);
  }

  check('T1 batch 4 taunts: betrayal card lines move to the Hero taunt barks in the chamber each applies to; scene only; chamber 1 ring', bad.length === 0, bad.join('; '));
};

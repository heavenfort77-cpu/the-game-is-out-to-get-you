// T1 batch 1 roomStep (owner 2026-12-09 grill: "just want next/prev", wrap: "they may not build full room"): headless core, from tests/run.js.
//   cycle 1 (4 rooms) and cycle 3 (6 rooms): a tap on > steps 1 -> 2 -> ... -> last -> 1 (wraps), < steps back the same way (wraps);
//   key R / Q (input.step +1 / -1) do the same; each step marks the room seen and leaves every room's pieces as they were;
//   layout: < left of tab 1, > right of the last tab, no overlap with the tabs or the category tabs (x 314), 24 px wide;
//   switch off: no stepper, tabs where they were (x 2 + i * 43), a tap at > 's place does not move rooms, input.step does nothing.
// FAILs (does not throw) on builds without the stepper.
module.exports = function rs1Checks(html, check) {
  const src = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
  const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
  const STEP = 1 / 60;
  const NAME = 'T1 roomStep: < > step through every room and wrap (tap and Q / R), layout clear of tabs, switch off = old tabs';
  const errs = [];
  try {
    const game = (on, cycle) => {
      const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (cfg.FEATURES) cfg.FEATURES.roomStep = on;
      const core = B.createGame(cfg, B.TEXT, 7), G = core.G;
      G.tutOn = false; G.tut = -1; G.cycle = cycle; core.startBuild(); G.tut = -1;
      return core;
    };
    const tap = (core, b) => { core.queueTap(b.x + (b.w >> 1), b.y + (b.h >> 1)); core.update(STEP); };
    const key = (core, d) => { core.input.step = d; core.update(STEP); };
    for (const cyc of [1, 3]) {
      const c = game(true, cyc), G = c.G, n = G.nRooms, u = c.ui;
      if (!u.stepL || !u.stepR || !u.stepL.w) { errs.push('cycle ' + cyc + ': no stepper in ui'); continue; }
      if (n !== Math.min(cyc + 3, 6)) errs.push('cycle ' + cyc + ' rooms ' + n);
      // a piece in room 1 must survive the stepping
      c.placeAt(0, 'skeleton', 12, 5); const np0 = c.layouts[0].np;
      const seq = [], back = [], keys = [];
      for (let k = 0; k < n; k++) { tap(c, u.stepR); seq.push(G.buildRoom); }
      for (let k = 0; k < n; k++) { tap(c, u.stepL); back.push(G.buildRoom); }
      for (let k = 0; k < n + 1; k++) { key(c, k === n ? -1 : 1); keys.push(G.buildRoom); }
      const want = []; for (let k = 1; k <= n; k++) want.push(k % n);
      const wantB = []; for (let k = 1; k <= n; k++) wantB.push((n - k) % n);
      const wantK = want.concat([0]); wantK[n] = n - 1;
      if (seq.join() !== want.join()) errs.push('cycle ' + cyc + ' > taps ' + seq.join() + ' want ' + want.join());
      if (back.join() !== wantB.join()) errs.push('cycle ' + cyc + ' < taps ' + back.join() + ' want ' + wantB.join());
      if (keys.join() !== wantK.join()) errs.push('cycle ' + cyc + ' R x' + n + ' then Q ' + keys.join() + ' want ' + wantK.join());
      if (G.roomSeen !== (1 << n) - 1) errs.push('cycle ' + cyc + ' roomSeen ' + G.roomSeen);
      if (c.layouts[0].np !== np0) errs.push('cycle ' + cyc + ' room 1 pieces ' + np0 + ' -> ' + c.layouts[0].np);
      for (let i = 1; i < n; i++) if (c.layouts[i].np !== 0) errs.push('cycle ' + cyc + ' room ' + (i + 1) + ' got pieces');
      const t0 = u.tabs[0], tl = u.tabs[n - 1], L = u.stepL, R = u.stepR;
      if (L.x + L.w > t0.x) errs.push('cycle ' + cyc + ' < overlaps tab 1');
      if (R.x < tl.x + tl.w) errs.push('cycle ' + cyc + ' > overlaps the last tab');
      if (R.x + R.w > u.cats[0].x) errs.push('cycle ' + cyc + ' > reaches the category tabs (' + (R.x + R.w) + ' > ' + u.cats[0].x + ')');
      if (L.w < 24 || R.w < 24 || L.h < 24 || R.h < 24) errs.push('cycle ' + cyc + ' stepper under 24 px');
    }
    const o = game(false, 1), O = o.G;
    for (let i = 0; i < O.nRooms; i++) if (o.ui.tabs[i].x !== 2 + i * 43) errs.push('switch off: tab ' + (i + 1) + ' at x ' + o.ui.tabs[i].x);
    const on = game(true, 1);
    tap(o, on.ui.stepR); key(o, 1);
    if (O.buildRoom !== 0) errs.push('switch off: stepper moved to room ' + (O.buildRoom + 1));
  } catch (e) { errs.push('threw: ' + e.message); }
  check(NAME, errs.length === 0, errs.join('; '));
};

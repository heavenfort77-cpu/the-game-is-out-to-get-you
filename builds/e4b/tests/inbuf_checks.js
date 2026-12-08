// inbuf (owner 2026-12-08 "Yes, 0.12 s"): a slash or dash pressed up to INPUT_BUF before it is ready fires the step it is ready.
// Headless core, called from tests/run.js. One room (seed 3), monsters and fire off, her invulnerable, one press, then game steps of 1/60 s:
//   slash pressed 0.10 s before ready -> fires when ready (0.10-0.12 s); same with the switch off -> never fires (the case is real);
//   slash pressed 0.20 s before ready (past the buffer) -> never fires; pressed when ready -> fires on that step (unchanged);
//   dash pressed 0.10 s before ready -> fires when ready; switch off -> never.
// FAILs (does not throw) on builds without the buffer: the early presses are dropped.
module.exports = function inbufChecks(html, check) {
  const src = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
  const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
  const STEP = 1 / 60;
  function press(move, early, on) {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); if (cfg.FEATURES) cfg.FEATURES.inputBuf = on;
    const core = B.createGame(cfg, B.TEXT, 3), G = core.G;
    G.tutOn = false; G.tut = -1; core.startBuild(); core.lockBuild();
    while (G.state === 'card' || G.scene >= 0) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; core.input.confirm = true; core.update(STEP); }
    G.tut = -1;
    if (G.state !== 'room') return { room: false, at: -1 };
    core.room.fire = false; core.room.fire2 = false;
    for (const e of core.enemies) e.on = false;
    const p = core.player;
    for (let i = 0; i < 30; i++) { p.inv = 99; core.update(STEP); }
    if (move === 'slash') p.slashCd = early; else p.dashCd = early;
    const id0 = p.slashId;
    let t = 0, at = -1;
    for (let i = 0; i < 36 && at < 0; i++) {
      p.inv = 99;
      if (i === 0) { if (move === 'slash') core.input.slash = true; else core.input.dash = true; }
      core.update(STEP);
      const fired = move === 'slash' ? p.slashId !== id0 : p.dashT > 0;
      if (fired) at = t;
      t += STEP;
    }
    return { room: true, at: Math.round(at * 1000) / 1000 };
  }
  const BUF = B.CONFIG.INPUT_BUF, r = {
    s10: press('slash', 0.10, true), s10off: press('slash', 0.10, false), s20: press('slash', 0.20, true), s0: press('slash', 0, true),
    d10: press('dash', 0.10, true), d10off: press('dash', 0.10, false)
  };
  const rooms = Object.values(r).every((x) => x.room);
  const late = (x) => x.at >= 0.10 - 1e-6 && x.at <= 0.12 + 1e-6;
  check('inbuf: a slash or dash pressed up to INPUT_BUF (' + BUF + ' s) before it is ready fires the step it is ready; past the buffer or with the ' +
    'switch off it is dropped; a press when ready fires at once (fired at, s: slash 0.10 early ' + r.s10.at + ', off ' + r.s10off.at +
    ', 0.20 early ' + r.s20.at + ', ready ' + r.s0.at + '; dash 0.10 early ' + r.d10.at + ', off ' + r.d10off.at + '; -1 = never)',
    rooms && BUF === 0.12 && late(r.s10) && r.s10off.at < 0 && r.s20.at < 0 && r.s0.at === 0 && late(r.d10) && r.d10off.at < 0);
};

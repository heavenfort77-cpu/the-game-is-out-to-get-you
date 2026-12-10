// you1 (owner 2026-12-11 00:00 "A click slashes toward the mouse"): headless core, from tests/run.js. The check runs on the shipped switches
// and again with clickAim off, where it must FAIL. 24 directions, each: standing, walking each of 4 ways, pressed early (the input buffer),
// pressed in hit-stop, pressed early in hit-stop, charmed. A slash is right when the minion on the clicked side (16 px from her) is hit and
// the one behind it is not. In the same run, E / touch (a press without an aim) must slash the way she faces, right after a click too.
module.exports = function you1Checks(html, check) {
  const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
  const STEP = 1 / 60;
  const room = (off) => {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (off) cfg.FEATURES[off] = false;
    const c = B.createGame(cfg, B.TEXT, 3), G = c.G; G.tutOn = false; G.tut = -1; c.startBuild(); c.lockBuild();
    for (let k = 0; k < 80 && (G.state === 'card' || G.scene >= 0); k++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(STEP); }
    c.room.fire = false; c.room.fire2 = false; G.tut = -1; return c;
  };
  // the minions hit by one press: bit 0 the one on the clicked side, bit 1 the one behind her; -1 = no slash came
  const swing = (c, a, o) => {
    const p = c.player, G = c.G;
    for (const e of c.enemies) e.on = false;
    for (let k = 0; k < 40; k++) { p.inv = 99; p.x = p.px = 13 * 16; p.y = p.py = 6 * 16; c.input.mx = 0; c.input.my = 0; c.update(STEP); }
    const ux = Math.cos(a), uy = Math.sin(a);
    p.fx = o.face ? o.face[0] : -ux; p.fy = o.face ? o.face[1] : -uy; p.charmT = o.charm ? 9 : 0;
    const id0 = p.slashId, aimAt = [p.x + ux * 60, p.y + uy * 60];
    if (o.early) p.slashCd = o.early;
    if (o.stop) G.hitStop = o.stop;
    let hit = -1;
    for (let k = 0; k < 24; k++) {
      p.inv = 99; c.input.mx = o.walk ? o.walk[0] : 0; c.input.my = o.walk ? o.walk[1] : 0;
      if (k === 0) { c.input.slash = true; c.input.aim = !o.noAim; c.input.ax = aimAt[0]; c.input.ay = aimAt[1]; }
      // (two bits of bookkeeping instead of live minions: the same test the slash uses, on points that move with her)
      c.update(STEP);
      if (p.slashId !== id0 && p.slashT > 0) { const n = (c.inArc(p.x + ux * 16, p.y + uy * 16, c.cfg.SLASH_RANGE) ? 1 : 0) | (c.inArc(p.x - ux * 16, p.y - uy * 16, c.cfg.SLASH_RANGE) ? 2 : 0); hit = hit < 0 ? n : (hit === n ? n : 4); }
    }
    p.charmT = 0;
    return hit;
  };
  // a live minion, once per direction, standing: the wound is real
  const kill = (c, a) => {
    const p = c.player, e = c.enemies[0], f = c.enemies[1];
    for (const x of c.enemies) x.on = false;
    for (let k = 0; k < 40; k++) { p.inv = 99; p.x = p.px = 13 * 16; p.y = p.py = 6 * 16; c.update(STEP); }
    p.fx = -Math.cos(a); p.fy = -Math.sin(a);
    for (const [x, s] of [[e, 1], [f, -1]]) { x.on = true; x.type = 'skeleton'; x.st = 0; x.hp = 99; x.flash = 0; x.hitId = -1; x.x = x.px = p.x + s * Math.cos(a) * 16; x.y = x.py = p.y + s * Math.sin(a) * 16; }
    c.input.slash = true; c.input.aim = true; c.input.ax = e.x; c.input.ay = e.y; c.update(STEP);
    const r = (e.hp < 99 ? 1 : 0) | (f.hp < 99 ? 2 : 0); e.on = f.on = false; return r;
  };
  const run = (off) => {
    const errs = []; let n = 0;
    const c = room(off);
    if (c.G.state !== 'room') return { errs: ['no room'], n };
    if (!c.inArc) return { errs: ['core.inArc missing'], n };
    const want = (name, got, w) => { n++; if (got !== w) errs.push(name + ': ' + got); };
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12 + 0.01, d = Math.round(a * 180 / Math.PI) + ' deg ';
      want(d + 'standing', swing(c, a, {}), 1);
      for (const w of [[1, 0], [-1, 0], [0, 1], [0, -1]]) want(d + 'walking ' + w, swing(c, a, { walk: w }), 1);
      want(d + 'early', swing(c, a, { early: 0.1 }), 1);
      want(d + 'hit-stop', swing(c, a, { stop: 0.05 }), 1);
      want(d + 'hit-stop early walking', swing(c, a, { stop: 0.05, early: 0.1, walk: [-Math.sign(Math.cos(a)) || 1, 0] }), 1);
      want(d + 'charmed walking', swing(c, a, { charm: true, walk: [0, 1] }), 1);
      want(d + 'live minion', kill(c, a), 1);
    }
    return { errs, n };
  };
  // E and touch: a press without an aim, faced every way, after a mouse slash, early, in hit-stop: she slashes the way she faces, exactly
  // as the same presses do with the switch off (same hits, same final place and facing)
  const plain = (off) => {
    const c = room(off), out = [], p = c.player;
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12 + 0.01, face = [Math.cos(a), Math.sin(a)];
      if (!off) swing(c, a + 2, {});
      for (const o of [{ face, noAim: true }, { face, noAim: true, early: 0.1 }, { face, noAim: true, stop: 0.05 }, { noAim: true, walk: [1, 0] }, { noAim: true, walk: [0, -1], stop: 0.05 }]) {
        const h = swing(c, a, o); out.push([h, p.x, p.y, p.fx, p.fy].map((v) => +v.toFixed(6)).join(','));
      }
    }
    return out;
  };
  try {
    const on = run(''), off = run('clickAim');
    check('you1 clickAim: a click slashes toward the pointer (' + on.n + ' presses: 24 directions, standing, walking, early, in hit-stop, charmed, on a live minion; switch off: ' +
      (off.errs.length ? off.errs.length + ' fail, as they must' : 'NOT caught') + ')', on.errs.length === 0 && on.n === 240 && off.errs.length > 0, on.errs.slice(0, 5).join('; '));
    const a = plain(''), b = plain('clickAim'), diff = a.filter((x, i) => x !== b[i]), face = a.filter((x, i) => i % 5 < 3 && x[0] !== '1');
    check('you1: E and touch slash the way she faces, exactly as before (' + a.length + ' presses, the same with the switch on and off)', a.length === 120 && diff.length === 0 && face.length === 0,
      diff.slice(0, 3).join(' | ') + ' / not the way she faces: ' + face.length);
  } catch (err) { check('you1 clickAim', false, 'threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }
};
if (require.main === module) {
  let bad = 0;
  module.exports(require('fs').readFileSync(process.argv[2] || require('path').join(__dirname, '..', 'index.html'), 'utf8'), (n, ok, d) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)); });
  process.exit(bad ? 1 : 0);
}

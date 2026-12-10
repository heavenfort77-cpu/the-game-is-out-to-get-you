// fix1 (owner 2026-12-10 22:52 "do it": the turret off her head, a line on the Hero's off-beat spikes before they hit): headless core, from
// tests/run.js. Each check runs on the shipped switches and again with its switch off, where it must FAIL.
module.exports = function fix1Checks(html, check) {
  const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
  const STEP = 1 / 60;
  const mk = (seed, off) => { const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (off) cfg.FEATURES[off] = false; const c = B.createGame(cfg, B.TEXT, seed); c.startBuild(); c.G.tutOn = true; c.G.tut = -1; return c; };
  const fill = (c) => { for (let i = 0; i < c.G.nRooms; i++) for (const t of ['skeleton', 'spike', 'turret']) for (let k = 0; k < 312; k++) if (c.layouts[i].route[k] && c.fits(c.layouts[i], t, k % 26, (k / 26) | 0) && c.placeAt(i, t, k % 26, (k / 26) | 0) === '') break;
    for (let i = 0; i < c.G.nRooms; i++) { const L = c.layouts[i]; for (let j = L.np - 1; j >= 0 && !c.layoutOk(L); j--) c.placeAt(i, 'erase', L.pieces[j].c, L.pieces[j].r); } };
  const pass = (c) => { for (let k = 0; k < 80 && c.G.state === 'card'; k++) { c.G.cardT = 9; if (c.G.scene >= 0) c.G.sceneT = 1e3; c.input.confirm = true; c.update(STEP); } };
  const both = (name, key, f) => {
    try {
      const on = f(''), off = f(key);
      check(name + ' (' + on.say + '; switch off: ' + (off.errs.length ? 'fails, as it must' : 'NOT caught') + ')', on.errs.length === 0 && off.errs.length > 0, on.errs.slice(0, 4).join('; '));
    } catch (err) { check(name, false, 'threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }
  };
  both('fix1 spikeWarn: the first chamber with the Hero\'s off-beat spikes opens with her line, before they can stab; once; never in a chamber without them', 'spikeWarn', (off) => {
    const errs = []; let warned = 0, rooms = 0;
    for (let seed = 1; seed <= 30; seed++) {
      const c = mk(seed, off), G = c.G; let said = 0;
      fill(c); c.lockBuild(); pass(c);
      for (let j = 0; j < 12 && G.state === 'room'; j++) {
        const has = c.room.counter === 'ispike' && Array.from({ length: c.cfg.COLS * c.cfg.ROWS }, (_, k) => c.flagsAt(k % c.cfg.COLS, (k / c.cfg.COLS) | 0)).some((f) => f & c.F.SPB);
        if (c.room.counter === 'ispike' && !has) errs.push('seed ' + seed + ': no off-beat spikes in their own chamber');
        let at = -1, up = -1; rooms++;
        for (let k = 0; k < 8 * 60 && G.state === 'room'; k++) { c.player.inv = 9; G.hearts = 3; c.update(STEP); const b = c.spikeState(c.room.t, c.cfg.COUNTER_OFFSET); if (at < 0 && G.tut === c.T_SPIKE) at = c.room.t; if (up < 0 && b === 2) up = c.room.t; }
        if (has && !said && !(at >= 0 && at < 0.1 && at < up - 0.4)) errs.push('seed ' + seed + ' room ' + j + ': line at ' + at.toFixed(2) + ', stab at ' + up.toFixed(2));
        if (at >= 0 && (!has || said)) errs.push('seed ' + seed + ' room ' + j + ': line ' + (said ? 'twice' : 'without spikes'));
        if (at >= 0) { said = 1; warned++; }
        if (G.state !== 'room') break;
        c.goNext('next'); pass(c);
      }
    }
    if (!warned) errs.push('never said');
    return { errs, say: warned + ' of 30 climbs had them, ' + rooms + ' chambers' };
  });
  both('fix1 petSide: her turret stands beside her at any facing (12 to 32 px off once she stands still), behind her when she faces left or right', 'petSide', (off) => {
    const errs = [];
    for (const [fx, fy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, -0.7]]) {
      const c = mk(3, off); fill(c); c.lockBuild(); pass(c);
      c.rc.lv[1] = 1; c.rc.any = 1;
      for (let k = 0; k < 90; k++) { c.player.inv = 9; c.G.hearts = 3; c.player.fx = fx; c.player.fy = fy; c.update(STEP); }
      const dx = c.rc.px - c.player.x;
      if (Math.abs(dx) < 12 || Math.abs(dx) > 32) errs.push('facing ' + fx + ',' + fy + ': ' + dx.toFixed(1) + ' px');
      if (Math.abs(fx) > 0.3 && dx * fx > 0) errs.push('facing ' + fx + ',' + fy + ': in front of her');
    }
    return { errs, say: '6 facings' };
  });
};

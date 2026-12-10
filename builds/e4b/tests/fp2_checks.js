// fp2 (owner 2026-12-10 10:28 the panel's points 2, 3, 6, 7, 8; 10:29 "if fail, should not go back to building"): headless core, from
// tests/run.js. Each check runs on the shipped switches and again with its switch off, where it must FAIL.
module.exports = function fp2Checks(html, check) {
  const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
  const STEP = 1 / 60;
  const mk = (seed, mut) => { const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (mut) mut(cfg); const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = false; c.startBuild(); return c; };
  const both = (name, key, f) => {
    try {
      const on = f(() => {}), off = f((cf) => { cf.FEATURES[key] = false; });
      check(name + ' (' + on.say + '; switch off: ' + (off.errs.length ? 'fails, as it must' : 'NOT caught') + ')', on.errs.length === 0 && off.errs.length > 0, on.errs.slice(0, 4).join('; '));
    } catch (err) { check(name, false, 'threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }
  };
  const fill = (c) => { for (let i = 0; i < c.G.nRooms; i++) for (const t of ['skeleton', 'spike', 'turret']) for (let k = 0; k < 312; k++) if (c.layouts[i].route[k] && c.fits(c.layouts[i], t, k % 26, (k / 26) | 0) && c.placeAt(i, t, k % 26, (k / 26) | 0) === '') break;
    for (let i = 0; i < c.G.nRooms; i++) { const L = c.layouts[i]; for (let j = L.np - 1; j >= 0 && !c.layoutOk(L); j--) c.placeAt(i, 'erase', L.pieces[j].c, L.pieces[j].r); } };
  const pass = (c) => { for (let k = 0; k < 80 && c.G.state === 'card'; k++) { c.G.cardT = 9; if (c.G.scene >= 0) c.G.sceneT = 1e3; c.input.confirm = true; c.update(STEP); } };
  const climb = (c, ci) => { fill(c); c.lockBuild(); pass(c); for (let k = 0; k < ci; k++) { c.goNext('next'); pass(c); } };
  const die = (c) => { c.G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0; c.room.t = 9; c.hurt('yours', 'spike', 1); };
  const pcs = (c) => { const o = []; for (let i = 0; i < c.G.nRooms; i++) { const L = c.layouts[i]; for (let j = 0; j < L.np; j++) if (!L.pieces[j].hero) o.push(i + L.pieces[j].type + L.pieces[j].c + ',' + L.pieces[j].r + ',' + L.pieces[j].dir); } return o.join(' '); };
  const pick = (c, i) => { const seen = []; c.G.cardT = 9; c.input.sel = i; c.update(STEP); c.input.confirm = true; for (let k = 0; k < 30; k++) { c.update(STEP); seen.push(c.G.state); } return seen; };
  const boss = (c) => { let j = 0; while (c.chambers[j].kind !== 'boss1') j++; c.G.ci = j - 1; c.goNext('next'); pass(c); };

  // ---- 1. a death never leads to the build screen, in any cycle, chamber or boss; the second button leaves to the title
  both('fp2 noRebuild: after a death neither button opens the build screen: RISE AGAIN = chamber 1, same traps, same cycle, full hearts; GIVE UP = the title', 'noRebuild', (mut) => {
    const errs = []; let n = 0;
    for (const cycle of [1, 2, 3]) for (const where of [0, 3, 'boss']) for (let seed = 1; seed <= 3; seed++) for (const b of [0, 1]) {
      const c = mk(seed, mut), G = c.G;
      c.setScenes({ n: 1, end: [5], cap: [4], cyc: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], rot: [0, 0, 0], ending: -1, ret: -1 });
      for (let k = 1; k < cycle; k++) c.goNext('cycle');
      G.cruelPts = 800; c.cont.cruelPts = 800; c.cont.banked = 4000;
      climb(c, where === 'boss' ? 0 : where);
      if (where === 'boss') { boss(c); for (let k = 0; k < c.cfg.BOSS_TRIES && G.state !== 'over'; k++) { die(c); if (G.state === 'card') pass(c); } } else die(c);
      const before = pcs(c), tag = 'cycle ' + cycle + ' ' + where + ' seed ' + seed + ': ';
      if (G.state !== 'over' || G.cardNext !== 'choice') { errs.push(tag + 'death card ' + G.state + ' ' + G.cardNext); continue; }
      const seen = pick(c, b); n++;
      if (seen.indexOf('build') >= 0) errs.push(tag + (b ? 'GIVE UP' : 'RISE AGAIN') + ' opened the build screen');
      if (b === 0 && !(G.state === 'room' && G.ci === 0 && G.cycle === cycle && G.hearts === c.cfg.HEARTS && pcs(c) === before)) errs.push(tag + 'rise: ' + G.state + ' ci ' + G.ci + ' cycle ' + G.cycle + ' hearts ' + G.hearts + (pcs(c) === before ? '' : ' traps changed'));
      if (b === 0 && cycle > 1 && !(G.banked === 3800 && G.conts === 1 && c.cont.ok && c.cont.armed)) errs.push(tag + 'price: banked ' + G.banked + ' conts ' + G.conts);
      if (b === 1 && !(G.state === 'title' && G.cycle === 1 && !c.cont.ok)) errs.push(tag + 'give up: ' + G.state + ' cycle ' + G.cycle + ' cont ' + c.cont.ok);
    }
    // ten deaths running: still climbing the same dungeon
    { const c = mk(7, mut); climb(c, 0); const p0 = pcs(c); for (let k = 0; k < 10; k++) { die(c); pick(c, 0); } if (c.G.state !== 'room' || pcs(c) !== p0) errs.push('ten deaths: ' + c.G.state); }
    return { errs, say: n + ' deaths, cycles 1-3, chambers and the midway boss' };
  });

  // ---- 2. her slash line: only after the betrayal, on the first slash that lands, cycle 1, with the real number
  both('fp2 cruelBark: her Cruelty = slash line comes with the first slash that lands in cycle 1, names the real damage, and nothing holds it before LOCK & ARM', 'cruelBark', (mut) => {
    const errs = [], c = mk(4, mut), G = c.G;
    fill(c);
    if (G.tauntTx[c.T_CRUEL - c.TAUNT0] !== '') errs.push('the line exists on the build screen');
    c.lockBuild(); pass(c);
    const tx = G.tauntTx[c.T_CRUEL - c.TAUNT0], dmg = c.slashDamage().toFixed(1);
    if (tx.indexOf('x' + dmg) < 0 || !(c.slashDamage() > 1)) errs.push('line "' + tx + '" damage ' + dmg);
    if (G.barkPend & (1 << c.T_CRUEL)) errs.push('waits before any slash');
    const e = c.spawnEnemy('skeleton', c.player.x + 12, c.player.y, 'yours', 99); c.player.fx = 1; c.player.fy = 0; c.player.slashId++;
    c.applySlash();
    if (!((G.barkPend | G.barkSeen) & (1 << c.T_CRUEL)) || !e) errs.push('no line after a slash that landed');
    let shown = false; for (let k = 0; k < 60 * 25 && !shown; k++) { c.player.inv = 9; G.hearts = 3; c.update(STEP); if (G.tut === c.T_CRUEL) shown = true; }
    if (!shown) errs.push('the line never showed');
    return { errs, say: 'x' + dmg };
  });

  // ---- 3. stains where she died
  both('fp2 ages: the chamber keeps a stain on floor within 3 tiles of where she died, for that chamber only, through RISE AGAIN, with her line when she passes; GIVE UP clears all', 'ages', (mut) => {
    const errs = []; let n = 0;
    for (let seed = 1; seed <= 6; seed++) for (const ci of [0, 1, 2]) {
      const c = mk(seed, mut), G = c.G; climb(c, ci);
      let k0 = -1; for (let k = 140; k < 312 && k0 < 0; k++) if (!(c.flagsAt(k % 26, (k / 26) | 0) & c.F.WALL) && k % 26 > 5 && k % 26 < 20) k0 = k;
      c.player.x = (k0 % 26 + 0.5) * 16; c.player.y = (Math.floor(k0 / 26) + 0.5) * 16; die(c); pick(c, 0);
      for (let k = 0; k < 4; k++) {
        const here = G.ci === ci;
        if (here) {
          if (c.room.stN !== 1) errs.push('seed ' + seed + ' chamber ' + (ci + 1) + ': ' + c.room.stN + ' stains');
          else { const s = c.room.stK[0], d = Math.hypot(s % 26 - k0 % 26, Math.floor(s / 26) - Math.floor(k0 / 26)); if (d > 4.3 || (c.flagsAt(s % 26, Math.floor(s / 26)) & c.F.WALL)) errs.push('stain ' + d.toFixed(1) + ' tiles off or in a wall');
            c.player.x = (s % 26 + 0.5) * 16; c.player.y = (Math.floor(s / 26) + 0.5) * 16; c.player.inv = 9; c.update(STEP); if (!((G.barkPend | G.barkSeen) & (1 << c.T_AGE)) || G.tauntTx[c.T_AGE - c.TAUNT0] !== c.text.ages.once[0]) errs.push('no line at the stain: ' + G.tauntTx[c.T_AGE - c.TAUNT0]); n++; }
        } else if (c.room.stN) errs.push('a stain in chamber ' + (G.ci + 1) + ' from a death in ' + (ci + 1));
        if (G.ci === 3) break;
        c.goNext('next'); pass(c);
      }
      die(c); pick(c, 1); for (const a of c.ages) if (a.room >= 0) errs.push('GIVE UP left a stain');
    }
    // fp3: 20 deaths in one place are one stain with a tally of the ones kept; 12 remarks in a row, none twice while unsaid ones are left
    { const c = mk(9, mut), G = c.G, said = []; climb(c, 0);
      for (let k = 0; k < 20; k++) { c.player.x = 100; c.player.y = 100; die(c); pick(c, 0); said.push(G.tauntTx[c.T_AGE - c.TAUNT0].replace(/[0-9]+/g, '#')); }
      if (c.room.stN !== 1 || c.room.stD[0] !== c.cfg.AGES.N) errs.push('20 deaths: ' + c.room.stN + ' stains, tally ' + c.room.stD[0]);
      const first = said.slice(0, 1 + c.text.ages.many.length + c.text.ages.by.spike.length); if (new Set(first).size !== first.length) errs.push('a remark came twice: ' + first.join(' | ')); }
    // fp3: each killer leaves its own mark and has its own remark; an earlier cycle is named
    for (const by of Object.keys(B.TEXT.ages.by)) { const c = mk(3, mut), G = c.G; climb(c, 0); G.ageSaid = 1; c.player.x = 100; c.player.y = 100; G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0; c.room.t = 9; c.hurt('yours', by, 1); pick(c, 0);
      const ln = G.tauntTx[c.T_AGE - c.TAUNT0]; if (c.room.stN !== 1 || c.room.stC[0] !== (c.cfg.AGES.KIND[by] | 0) || B.TEXT.ages.by[by].indexOf(ln) < 0) errs.push(by + ': mark ' + c.room.stC[0] + ' "' + ln + '"'); }
    { const c = mk(3, mut), G = c.G; climb(c, 0); c.player.x = 100; c.player.y = 100; die(c); pick(c, 0); c.goNext('cycle'); climb(c, 0); const ln = G.tauntTx[c.T_AGE - c.TAUNT0]; if (c.room.stN && ln.indexOf('1') < 0) errs.push('earlier cycle: "' + ln + '"'); }
    return { errs, say: n + ' stains' };
  });

  // ---- 3b. fp3 remarks: every killer is a real one, no "it" (owner rule it1), short enough for the strip's two pages, none written twice
  {
    const A = B.TEXT.ages, errs = [], all = A.once.concat(A.many, A.old, ...Object.keys(A.by).map((k) => A.by[k]));
    for (const k of Object.keys(A.by).concat(Object.keys(B.CONFIG.AGES.KIND))) if (!(k in B.TEXT.names)) errs.push('no such killer: ' + k);
    for (const l of all) { if (/\bit('s)?\b/i.test(l)) errs.push('"it": ' + l); if (l.length > 62) errs.push(l.length + ' letters: ' + l); }
    for (const l of A.many) if (l.indexOf('{n}') < 0) errs.push('no {n}: ' + l);
    for (const l of A.old) if (l.indexOf('{c}') < 0) errs.push('no {c}: ' + l);
    if (new Set(all).size !== all.length) errs.push('a line twice');
    check('fp3 remarks where she died: ' + all.length + ' lines, ' + Object.keys(A.by).length + ' killers; real names, no "it", none twice', errs.length === 0 && all.length >= 40, errs.join('; '));
  }

  // ---- 4. the revenge scene's script: the steps the player knows, her old two lines kept last
  {
    const fs = require('fs'), path = require('path'), errs = [];
    const s = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assets/scene/ambush_scripts.json'), 'utf8')).scripts.retake;
    const says = s ? s.steps.filter((q) => q.do === 'say').map((q) => q.text[0]) : [];
    if (!s) errs.push('no retake script');
    else { const at = (k) => s.steps.find((q) => q.do === k || q.name === k); if (!(at('cutslash').t <= at('throw').t && at('throw').t + at('throw').dur <= at('window').t + 0.01 && at('window').t < at('kaysit').t)) errs.push('slash, throw, window, seat out of order');
      if (says.slice(-2).join('|') !== 'Pesky Rangers.|Never again, I said. I always say that.') errs.push('lines ' + says.join(' | ')); if (s.steps.length > 24) errs.push('too many steps'); }
    check('fp2 revenge script: slash, throw, window, seat in order; her two old lines last (' + says.length + ' lines)', errs.length === 0, errs.join('; '));
  }
};

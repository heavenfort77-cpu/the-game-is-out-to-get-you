#!/usr/bin/env node
// cards1 checks (owner 2026-12-13 20:55 "follow what panel say", plan claude/CARDS_TO_SCENES_PLAN_2026-12-13.md). The card logic stays
// (state, cardNext, choiceKind, goNext); these check how each card is played and that its keys, buttons and taps still work.
// Batch A (inPlace): Lock and Test confirms and the test result over the build screen; the no-fill card never shows under the ambush.
// Batch B (cardScenes, fleeBanner): death / retry / rise / continue = pit, victory / pact result / score = throne, GO ON / END HERE = end
// (walked), the mid boss's flee line = a banner in his chamber. Switches off = the old cards.
// Usage: node tests/cards1_checks.js index.html (exits 1 on any FAIL)
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html');
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
let pass = 0, total = 0;
function check(name, ok, detail) { total++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + detail)); }
const S = 1 / 60;
function game(mut, seed) { const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = S; if (mut) mut(cfg); const c = B.createGame(cfg, B.TEXT, seed || 61); c.G.tutOn = false; return c; }
function fill(c) {
  const G = c.G;
  for (let room = 0; room < G.nRooms; room++) for (const t of ['spike', 'turret', 'skeleton']) for (let k = 30; k < 280; k++) { const L = c.layouts[room], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(room, t, x, y) !== '' || L.np <= n) continue; if (c.layoutOk(L)) break; c.placeAt(room, 'erase', x, y); }
}
function step(c, n, set) { for (let i = 0; i < n; i++) { if (set) set(c.input); c.update(S); } }
function key(c, f) { f(c.input); c.update(S); }
// to the climb with a locked dungeon (the ambush passed), standing in chamber index ci
function climbTo(mut, ci) {
  const c = game(mut), G = c.G; c.startBuild(); fill(c); c.lockBuild(true);
  for (let k = 0; k < 600 && G.state !== 'room'; k++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(S); }
  if (ci !== undefined) { G.ci = ci - 1; c.goNext('next'); }
  return c;
}
function kill(c) { const G = c.G; G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0; c.room.t = 99; c.hurt('hero', 'skeleton'); }
const at = (b) => [b.x + b.w / 2, b.y + b.h / 2];

// ---------- batch A ----------
{
  const c = game(), G = c.G; c.startBuild(); fill(c);
  key(c, (i) => { i.confirm = true; });
  const k1 = c.stageOf(), st1 = G.state + '/' + G.choiceKind;
  G.cardT = 9; key(c, (i) => { i.pause = true; });
  const back = G.state;
  key(c, (i) => { i.confirm = true; }); G.cardT = 9; key(c, (i) => { i.sel = 0; i.confirm = true; });
  check('A1 Lock confirm: drawn in place over the build (stage place, ' + st1 + '); Esc goes back (' + back + '), 1 + Enter sends him in (' + G.state + ')',
    k1 === 'place' && st1 === 'card/lock' && back === 'build' && (G.state === 'card' || G.state === 'room'), [k1, st1, back, G.state].join(' '));
}
{
  const c = game(), G = c.G; c.startBuild(); fill(c);
  const tb = c.ui.test; key(c, (i) => { i.tap = true; [i.tx, i.ty] = at(tb); });
  const k1 = c.stageOf(), st1 = G.state + '/' + G.choiceKind;
  G.cardT = 9; key(c, (i) => { i.tap = true; [i.tx, i.ty] = at(c.ui.choice[0]); });
  const inTest = G.state;
  step(c, 60 * (c.cfg.TEST_TIME + 2));
  const k2 = c.stageOf(), st2 = G.state + '/' + G.cardNext;
  G.cardT = 9; key(c, (i) => { i.tap = true; i.tx = 200; i.ty = 100; });
  check('A2 Test confirm in place (' + k1 + ', ' + st1 + '), START TEST tap (' + inTest + '); A3 the result in place (' + k2 + ', ' + st2 + '), a tap back to the build (' + G.state + ')',
    k1 === 'place' && st1 === 'card/test' && inTest === 'test' && k2 === 'place' && st2 === 'card/backToBuild' && G.state === 'build', [k1, st1, inTest, k2, st2, G.state].join(' '));
}
{
  // A4: with the ambush scenes loaded the no-fill card is under the scene from its first step, and with the taunts on the scene's end
  // goes straight to the climb (the line is the Hero's taunt in chamber 1, T_NOFILL)
  const c = game(), G = c.G;
  c.setScenes({ n: 3, end: [2, 2, 2], cap: [1, 1, 1], cyc: [-1, 0, 1, 2, 0, 1, 2, 0, 1, 2], rot: [0, 1, 2], ending: 2, ret: -1, seen: 0 });
  c.startBuild(); for (let i = 0; i < G.nRooms; i++) { const L = c.layouts[i]; for (let k = 30; k < 280 && L.np < c.cfg.MIN_PIECES; k++) { const x = k % 26, y = (k / 26) | 0, n = L.np; if (c.fits(L, 'spike', x, y) && c.placeAt(i, 'spike', x, y) === '' && L.np > n && !c.layoutOk(L)) c.placeAt(i, 'erase', x, y); } }
  c.lockBuild();
  const under = G.scene >= 0, nofill = G.tauntTx[c.T_NOFILL - c.TAUNT0];
  for (let k = 0; k < 600 && G.state === 'card'; k++) { G.sceneT = 1e3; c.input.confirm = true; c.update(S); }
  check('A4 no-fill: never a card of its own (under the ambush scene: ' + under + '; after it: ' + G.state + '); its line is the chamber taunt (' + JSON.stringify(nofill || '') + ')',
    under && G.state === 'room' && c.cfg.FEATURES.taunts, [under, G.state, nofill].join(' '));
}
// ---------- batch B: pit ----------
{
  const c = climbTo(), G = c.G; kill(c);
  const k1 = c.stageOf(), st = G.state + '/' + G.cardNext + '/' + G.choiceKind, x0 = G.stX;
  // left held: no step before she is out of the grate
  step(c, Math.round(60 * (c.cfg.STAGE.CLIMB + c.cfg.STAGE.STEP_T)) - 2, (i) => { i.mx = -1; });
  const still = G.stX === x0 && G.state === 'over';
  let n = 0; for (; n < 600 && G.state === 'over'; n++) { c.input.mx = -1; c.update(S); } c.input.mx = 0;
  check('B1 death: the pit (' + k1 + ', ' + st + '), she waits out the climb (' + still + '), walking left onto the grate = RISE AGAIN (' + G.state + ' after ' + (n / 60).toFixed(2) + ' s)',
    k1 === 'pit' && G.cardNext === '' && still && G.state === 'room' || (k1 === 'pit' && st === 'over/choice/rise' && still && G.state === 'room'), [k1, st, still, G.state].join(' '));
}
{
  const c = climbTo(), G = c.G; kill(c);
  let n = 0; for (; n < 900 && G.state === 'over'; n++) { c.input.mx = 1; c.update(S); } c.input.mx = 0;
  const walked = G.state;
  const c2 = climbTo(), G2 = c2.G; kill(c2); G2.cardT = 9; key(c2, (i) => { i.sel = 1; }); key(c2, (i) => { i.confirm = true; });
  const keys = G2.state;
  const c3 = climbTo(), G3 = c3.G; kill(c3); G3.cardT = 9; key(c3, (i) => { i.tap = true; [i.tx, i.ty] = at(c3.ui.choice[0]); });
  const tapped = G3.state;
  const c4 = climbTo(), G4 = c4.G; kill(c4); step(c4, 2, (i) => { i.tap = true; i.tx = 30; i.ty = 60; }); let m = 0; for (; m < 600 && G4.state === 'over'; m++) c4.update(S);
  check('B2 death choices: out right = ' + c.choiceOff('rise') + ' (' + walked + '); keys 2 + Enter (' + keys + '); a tap on RISE AGAIN (' + tapped + '); a tap left of her walks her onto the grate (' + G4.state + ')',
    walked === (c.choiceOff('rise') === 'title' ? 'title' : 'build') && keys === walked && tapped === 'room' && G4.state === 'room', [walked, keys, tapped, G4.state].join(' '));
}
{
  // boss retry card: the pit too, no walk; Enter retries
  const c = climbTo(), G = c.G; let i = 0; while (c.chambers[i].kind !== 'boss1') i++; G.ci = i - 1; c.goNext('next');
  kill(c);
  const k1 = c.stageOf(), nx = G.cardNext; G.cardT = 9; key(c, (q) => { q.confirm = true; });
  check('B3 boss retry: the pit (' + k1 + ', ' + nx + '), Enter fights again (' + G.state + ' ' + c.room.kind + ')', k1 === 'pit' && nx === 'retry' && G.state === 'room' && c.room.kind === 'boss1', [k1, nx, G.state, c.room.kind].join(' '));
}
// ---------- batch B: mid boss flees ----------
{
  const c = climbTo(), G = c.G; let i = 0; while (c.chambers[i].kind !== 'boss1') i++; G.ci = i - 1; c.goNext('next');
  const ci = G.ci; c.hero.safe = 0; c.hero.late = 0; c.woundHero(999);
  const st = G.state, ban = G.banner, hearts = G.hearts; c.player.inv = 0; c.player.dashInv = 0; c.room.t = 99; const hit = c.hurt('hero', 'skeleton');
  let n = 0; for (; n < 900 && G.ci === ci; n++) c.update(S);
  check('B4 mid boss fled: no card (' + st + '), his line as a banner (' + ban + '), nothing hurts her (' + hit + ', hearts ' + hearts + ' -> ' + G.hearts + '), the next chamber after ' + (n / 60).toFixed(2) + ' s',
    st === 'room' && ban === 'flee' && !hit && G.hearts === hearts && G.ci === ci + 1 && Math.abs(n / 60 - c.cfg.FLEE.T) < 0.1, [st, ban, hit, G.hearts, G.ci, n].join(' '));
  const o = climbTo((f) => { f.FEATURES.fleeBanner = false; }), H = o.G; let j = 0; while (o.chambers[j].kind !== 'boss1') j++; H.ci = j - 1; o.goNext('next'); o.hero.safe = 0; o.hero.late = 0; o.woundHero(999);
  check('B4 off: the old flee card (' + H.state + '/' + H.cardNext + ')', H.state === 'card' && H.cardNext === 'next', H.state + ' ' + H.cardNext);
}
// ---------- batch B: victory, GO ON / END HERE, score ----------
function boss2Win(mut, rng) {
  const c = climbTo(mut), G = c.G; let i = 0; while (c.chambers[i].kind !== 'boss2') i++; G.ci = i - 1; c.goNext('next');
  if (rng !== undefined) c.ranger.i = rng;
  c.hero.safe = 0; c.hero.late = 0; c.hero.phase = 2; c.woundHero(999);
  for (let k = 0; k < 10 && G.state === 'room'; k++) { c.hero.safe = 0; c.hero.late = 0; c.woundHero(999); c.update(S); }
  return c;
}
{
  const c = boss2Win(), G = c.G;
  const k1 = c.stageOf(), nx = G.cardNext; G.cardT = 9; key(c, (q) => { q.confirm = true; });
  check('B5 victory: the throne (' + k1 + ', ' + nx + '), Enter goes on (' + G.state + '/' + G.cardNext + ')', k1 === 'throne' && nx === 'cycle' && (G.state === 'build' || G.state === 'keep' || (G.state === 'card' && G.cardNext === 'pact')), [k1, nx, G.state, G.cardNext].join(' '));
}
{
  // Red (ENDING_RANGER): GO ON / END HERE walked beside the throne
  const red = (f) => { f.FEATURES.multiverse = false; };
  const go = (d) => { const c = boss2Win(red, B.CONFIG.ENDING_RANGER), G = c.G;
    const k1 = c.stageOf(), ck = G.cardNext + '/' + G.choiceKind; let n = 0; for (; n < 900 && G.cardNext === 'choice' && G.state === 'card'; n++) { c.input.mx = d; c.update(S); } c.input.mx = 0; return { k1, ck, st: G.state + '/' + G.cardNext, k2: c.stageOf(), c }; };
  const L = go(-1), R = go(1);
  check('B6 Red: GO ON / END HERE beside the throne (' + L.k1 + ', ' + L.ck + '); out left = GO ON (' + L.st + '); back to the throne = END HERE (' + R.st + ', the score on the throne: ' + R.k2 + ')',
    L.k1 === 'end' && L.ck === 'choice/' && (L.st === 'card/pact' || L.st === 'build/' || L.st.startsWith('keep') || L.st.startsWith('build')) && R.st === 'card/title' && (R.k2 === 'throne' || R.c.G.scene >= 0), [L.k1, L.ck, L.st, R.st, R.k2].join(' '));
}
// ---------- batch C (art approved 2026-12-13 22:35): take at the map table, the pact on four floor tiles ----------
{
  const c = climbTo(), G = c.G; let i = 0; while (c.chambers[i].kind !== 'remix') i++; G.ci = i;
  const ok = c.rcOffer(), k1 = c.stageOf(), n = c.rc.optN, b = c.ui.take.slice(0, n).map((r) => [r.x, r.y, r.w, r.h]);
  const apart = b.every((r, j) => r[0] >= 0 && r[0] + r[2] <= 416 && r[1] + r[3] <= 208 && r[3] >= 24 && (!j || r[0] >= b[j - 1][0] + b[j - 1][2]));
  G.cardT = 9; key(c, (q) => { q.mx = 1; }); key(c, (q) => { q.mx = 0; });
  const pick = G.choice, want = c.rc.opt[pick]; key(c, (q) => { q.tap = true; [q.tx, q.ty] = at(c.ui.take[pick]); });
  check('C1 take: at the map table (' + k1 + ', ' + n + ' offered), plaques apart on screen (' + JSON.stringify(b) + '), right moves the pick (' + pick + '), a tap on its plaque takes it (lv ' + c.rc.lv[want] + ', ' + G.state + ')',
    ok && k1 === 'take' && n >= 1 && apart && (n < 2 || pick === 1) && c.rc.lv[want] > 0 && G.state !== 'card', [ok, k1, n, apart, pick, c.rc.lv[want], G.state].join(' '));
  const d = climbTo(), H = d.G; let j = 0; while (d.chambers[j].kind !== 'remix') j++; H.ci = j; d.rcOffer(); H.cardT = 9; const w2 = d.rc.opt[0];
  key(d, (q) => { q.sel = 0; });
  check('C1 take: key 1 still takes the first (lv ' + d.rc.lv[w2] + ')', d.rc.lv[w2] > 0, String(d.rc.lv[w2]));
}
{
  // the pact, from Red's GO ON. pact2 (owner 2026-12-14): the named plaques are what you press; stopping on a tile signs nothing
  const run = () => { const c = boss2Win((f) => { f.FEATURES.multiverse = false; }, B.CONFIG.ENDING_RANGER), G = c.G;
    for (let n = 0; n < 900 && G.cardNext === 'choice'; n++) { c.input.mx = -1; c.update(S); } c.input.mx = 0; return c; };
  const c = run(), G = c.G, k1 = c.stageOf(), S0 = c.cfg.STAGE, x0 = G.stX;
  // walk right over tile 3 and stop on tile 4: nothing signed
  let n = 0; for (; n < 600 && G.stX < S0.PACT_X[3] - 2; n++) { c.input.mx = 1; c.update(S); } c.input.mx = 0; step(c, 2);
  const walked = G.pactSel;
  // a tap on plaque 3 signs it and she walks to tile 3 (arriving there changes nothing)
  key(c, (q) => { q.tap = true; [q.tx, q.ty] = at(c.ui.pact[2]); }); const sel1 = G.pactSel, cap1 = G.pactLast; step(c, 120);
  const atTile = Math.abs(G.stX - S0.PACT_X[2]) <= S0.PACT_HALF, sel1b = G.pactSel;
  // key 1, a tap on floor tile 2, plaque 3 again (unsigns)
  key(c, (q) => { q.sel = 0; }); key(c, (q) => { q.tap = true; [q.tx, q.ty] = at(c.ui.pactT[1]); }); key(c, (q) => { q.tap = true; [q.tx, q.ty] = at(c.ui.pact[2]); });
  const sel2 = G.pactSel;
  for (n = 0; n < 900 && G.cardNext === 'pact'; n++) { c.input.mx = 1; c.update(S); } c.input.mx = 0;
  check('C2 pact: plaques (' + k1 + ', from x ' + x0 + '); walking onto tile 4 signs nothing (' + walked + '); plaque 3 signs (' + sel1 + ', caption names pact ' + (cap1 + 1) + '), she walks to tile 3 (' + atTile + ', still ' + sel1b + '); key 1, tile 2, plaque 3 again (' + sel2 + '); out right seals (' + G.cardNext + ', pact ' + G.pact + ')',
    k1 === 'pact' && x0 === S0.PACT_X0 && walked === 0 && sel1 === 4 && cap1 === 2 && atTile && sel1b === 4 && sel2 === 3 && G.cardNext === 'cycle' && G.pact === 3, [k1, x0, walked, sel1, cap1, atTile, sel1b, sel2, G.cardNext, G.pact].join(' '));
  const d = run(); step(d, 60); key(d, (q) => { q.tap = true; [q.tx, q.ty] = at(d.ui.pact[3]); }); key(d, (q) => { q.tap = true; [q.tx, q.ty] = at(d.ui.pactGo); });
  check('C2 pact: SEAL plaque seals (' + d.G.cardNext + ', pact ' + d.G.pact + ')', d.G.cardNext === 'cycle' && d.G.pact === 8, [d.G.cardNext, d.G.pact].join(' '));
  const rs = c.ui.pact.concat(c.ui.pactT, [c.ui.pactGo]).map((r) => [r.x, r.y, r.w, r.h]);
  const hit = (p, q) => p[0] < q[0] + q[2] && q[0] < p[0] + p[2] && p[1] < q[1] + q[3] && q[1] < p[1] + p[3];
  const ok = rs.every((r, j) => r[2] >= 24 && r[3] >= 24 && r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= 416 && r[1] + r[3] <= 208 && rs.every((q, k) => k === j || !hit(r, q)));
  check('C2 pact tap targets: 4 plaques, 4 tiles, SEAL on screen, none overlapping, each >= 24 px (44 CSS px on a 390 px tall phone)', ok, JSON.stringify(rs));
}

// ---------- switches off, strings ----------
{
  const c = game((f) => { f.FEATURES.inPlace = false; f.FEATURES.cardScenes = false; }), G = c.G; c.startBuild(); fill(c);
  key(c, (i) => { i.confirm = true; }); const a = c.stageOf();
  const d = climbTo((f) => { f.FEATURES.inPlace = false; f.FEATURES.cardScenes = false; }); kill(d); const b = d.stageOf();
  check('switches off: the old cards (lock "' + a + '", death "' + b + '")', a === '' && b === '' && G.state === 'card' && d.G.state === 'over', a + '|' + b);
}
{
  const T = B.TEXT, bad = ['stageL', 'stageR', 'heroFlee2'].filter((k) => typeof T[k] !== 'string' || !T[k].length);
  if (!Array.isArray(T.flee) || T.flee.length < 4) bad.push('flee');
  const src = html.slice(html.indexOf('function wantDraw'), html.indexOf('function wantDraw') + 2000);
  check('strings: the stage and flee keys exist (' + (bad.length ? bad.join(', ') : 'all') + '); wantDraw keeps a pit / end stage live (source)', !bad.length && /stK === 'pit' \|\| stK === 'end'/.test(src), bad.join(', '));
}
console.log(pass + ' of ' + total + ' checks pass');
process.exit(pass === total ? 0 : 1);

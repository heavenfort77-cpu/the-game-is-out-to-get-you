#!/usr/bin/env node
// keep1 checks (owner 2026-12-13 19:41 "option 1"): from cycle 2 the build screen opens with the dungeon locked last cycle (her traps,
// pillars, room shapes), only the new room empty and open, old traps counted against the budget, her hint shown; switch off = empty rooms.
// Usage: node tests/keep1_checks.js index.html (exits 1 on any FAIL)
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html');
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
let pass = 0, total = 0;
function check(name, ok, detail) { total++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + detail)); }
const sig = (c, n) => { const out = []; for (let i = 0; i < n; i++) { const L = c.layouts[i]; out.push(L.shape + ':' + L.pieces.slice(0, L.np).filter((p) => !p.hero).map((p) => p.type + p.c + ',' + p.r).sort().join(' ') + '|' + L.pillars.slice(0, L.npl).map((p) => p.c + ',' + p.r).sort().join(' ')); } return out; };
function cycle2(mut) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = 1 / 60; if (mut) mut(cfg);
  const c = B.createGame(cfg, B.TEXT, 61), G = c.G; G.tutOn = false; c.startBuild();
  for (let room = 0; room < G.nRooms; room++) for (const t of ['spike', 'turret', 'skeleton']) for (let k = 30; k < 280; k++) { const L = c.layouts[room], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(room, t, x, y) !== '' || L.np <= n) continue; if (c.layoutOk(L)) break; c.placeAt(room, 'erase', x, y); }
  const n1 = G.nRooms, before = sig(c, n1), spent1 = G.cruelty;
  c.lockBuild();
  G.cycle = 2; c.startBuild();
  return { c, G, n1, before, spent1 };
}
// keep2: answer the kept dungeon's choice card (0 SEND AS IS, 1 BUILD)
function choose(c, i) { const G = c.G; for (let k = 0; k < 600 && G.state === 'card' && G.choiceKind === 'keep'; k++) { G.cardT = 9; c.input.sel = i; c.input.confirm = true; c.update(1 / 60); c.input.confirm = false; } }
{
  const { c, G, n1, before, spent1 } = cycle2();
  const card = G.state + ' ' + G.choiceKind;
  choose(c, 1);
  const after = sig(c, n1), Ln = c.layouts[n1];
  check('keep2 a kept dungeon opens with the choice card (' + card + '); BUILD goes to the build screen (' + G.state + ')', card === 'card keep' && G.state === 'build', JSON.stringify({ card, state: G.state }));
  check('keep1 cycle 2 opens with cycle 1\'s dungeon (' + n1 + ' rooms the same: ' + (after.join() === before.join()) + '), the new room ' + (n1 + 1) + ' empty and open, Cruelty ' + G.cruelty + ' of ' + G.budget + ' spent (cycle 1: ' + spent1 + '), her hint',
    G.state === 'build' && G.kept && after.join() === before.join() && G.nRooms === n1 + 1 && Ln.np === 0 && G.buildRoom === n1 && G.cruelty === spent1 && G.buildMsg === 'keepMsg' && G.budget - G.cruelty >= c.cfg.BUDGET_PER_ROOM,
    JSON.stringify({ kept: G.kept, nRooms: G.nRooms, newNp: Ln.np, room: G.buildRoom, cr: G.cruelty, spent1, msg: G.buildMsg, before, after }));
}
{
  const { c, G, n1 } = cycle2((cf) => { cf.FEATURES.keepDungeon = false; });
  let np = 0; for (let i = 0; i < G.nRooms; i++) np += c.layouts[i].pieces.slice(0, c.layouts[i].np).filter((p) => !p.hero).length;
  check('keep1 switch off: cycle 2 opens empty (' + np + ' of her traps), no hint, no choice card', !G.kept && np === 0 && G.buildMsg !== 'keepMsg' && G.state === 'build', JSON.stringify({ kept: G.kept, np, msg: G.buildMsg, state: G.state }));
}
{
  // keep2: SEND AS IS locks at once; the new room gets the Hero's fill; her traps are the ones from cycle 1
  const { c, G, n1, before } = cycle2();
  choose(c, 0);
  const after = sig(c, n1), Ln = c.layouts[n1], fill = Ln.pieces.slice(0, Ln.np).filter((p) => p.hero).length;
  check('keep2 SEND AS IS locks without the build screen (state ' + G.state + '), cycle 1\'s rooms unchanged, the new room Hero-filled (' + fill + ' pieces)',
    G.state !== 'build' && after.join() === before.join() && fill >= c.cfg.MIN_PIECES, JSON.stringify({ state: G.state, fill, same: after.join() === before.join() }));
}
{
  // a new run (cycle 1) never gets a kept dungeon from the run before
  const { c, G } = cycle2();
  G.cycle = 1; c.startBuild();
  check('keep1 cycle 1 never opens with a kept dungeon', !G.kept && G.buildMsg !== 'keepMsg', JSON.stringify({ kept: G.kept, msg: G.buildMsg }));
}
console.log(pass + ' of ' + total + ' keep1 checks pass');
process.exit(pass === total ? 0 : 1);

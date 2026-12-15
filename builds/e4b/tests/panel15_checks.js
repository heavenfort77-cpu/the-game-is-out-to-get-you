// panel15 checks (owner 2026-12-15 "do all"): guardDrop, readAll, tauntOne, c1NoWall, BRUTAL speed cap.
// Usage: node tests/panel15_checks.js [index.html]. Prints PASS/FAIL lines, exit 1 on any FAIL.
// MUT='{"FEATURES":{"readAll":false}}' changes config values for a mutation check.
'use strict';
const fs = require('fs');
const path = require('path');
const { makeBot } = require('./bot.js');
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const html = fs.readFileSync(file, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const MUT = JSON.parse(process.env.MUT || '{}');
const res = [];
function check(name, ok, info) { res.push((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); }

// a slow reader's time for line i: 0.4 s + words / 3 (the instruction audit's reader)
function need(c, i) {
  const t = i >= c.TAUNT0 ? c.G.tauntTx[i - c.TAUNT0] : B.TEXT['tut' + (i + 1)];
  return t ? 0.4 + t.split(' ').length / 3 : 0;
}

const v = { lateGuard: 0, cutEarly: 0, cuts: 0, pureLate: 0, pureShown: 0, c1Walls: 0, c1Seen: 0, guardShown: 0 };
for (const seed of [11, 12, 13, 21, 22, 23]) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG));
  for (const k in MUT) typeof MUT[k] === 'object' ? Object.assign(cfg[k], MUT[k]) : (cfg[k] = MUT[k]);
  const c = B.createGame(cfg, B.TEXT, seed), G = c.G;
  G.tutOn = true; c.startBuild();
  const bot = makeBot(c, { skill: 'good', seed, build: ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  let lastKey = '';
  for (let t = 0; t < 900; t += cfg.STEP) {
    bot(cfg.STEP);
    const u = G.tut, uT = G.tutT, ci = G.ci, ver = c.room.version, st = G.state, tn = c.room.tauntN;
    c.update(cfg.STEP); c.input.tap = false;
    if (G.state !== 'room') continue;
    // guardDrop: the locked-door line is never up while no guard holds the door (one step of grace)
    if (G.tut === c.TUT_GUARD) { v.guardShown++; if (c.room.guards === 0 && u === c.TUT_GUARD) v.lateGuard++; }
    // readAll: inside one chamber visit, a line replaced by another (not the fire line) was up its reading time
    if (st === 'room' && u >= 0 && G.tut >= 0 && G.tut !== u && G.ci === ci && c.room.version === ver && G.tut !== 11) {
      v.cuts++; if (uT + cfg.STEP + 1e-6 < need(c, u)) v.cutEarly++;
    }
    // tauntOne (exact1, game changed on purpose): the pure taunt (no information) never shows in a chamber that already had its line
    if (G.tut === c.TAUNT0 + 5 && u !== G.tut && G.ci === ci) { v.pureShown++; if (tn >= cfg.TWIST.TAUNTS_PER_ROOM) v.pureLate++; }
    // c1NoWall: chamber 1 of the first climb at entry
    const key = G.cycle + '/' + c.room.entryIndex + '/' + G.ci;
    if (key !== lastKey && c.room.t < 0.1) {
      lastKey = key;
      if (G.cycle === 1 && c.room.entryIndex === c.c1i() && c.room.kind !== 'gate') { v.c1Seen++; if (c.room.walls > 0) v.c1Walls++; }
    }
  }
}
check('guardDrop: locked-door line never up with 0 guards', v.lateGuard === 0, 'frames ' + v.lateGuard + ' of ' + v.guardShown);
check('readAll: no line replaced before a slow reader finished', v.cutEarly === 0 && v.cuts > 0, v.cutEarly + ' of ' + v.cuts + ' replacements');
// direct case: a later climb's chamber that had its line, with the pure taunt and an information line (learned) both waiting
{
  const cfg = JSON.parse(JSON.stringify(B.CONFIG));
  for (const k in MUT) typeof MUT[k] === 'object' ? Object.assign(cfg[k], MUT[k]) : (cfg[k] = MUT[k]);
  const c = B.createGame(cfg, B.TEXT, 31), G = c.G;
  G.tutOn = false; c.startBuild();
  const bot = makeBot(c, { skill: 'good', seed: 31, build: ['spike'], spots: [[5, 5]] });
  for (let t = 0; t < 120 && G.state !== 'room'; t += cfg.STEP) { bot(cfg.STEP); c.update(cfg.STEP); c.input.tap = false; }
  const P = 1 << c.T_NOFILL, I = 1 << c.T_LEARN;
  G.tauntTx[c.T_NOFILL - c.TAUNT0] = 'pure'; G.tauntTx[c.T_LEARN - c.TAUNT0] = 'info';
  G.barkSeen &= ~(P | I); G.barkPend |= P | I; G.tut = -1; c.room.tauntN = cfg.TWIST.TAUNTS_PER_ROOM;
  c.update(cfg.STEP);
  check('tauntOne direct: pure taunt dropped, information line kept (' + G.state + ')', G.state === 'room' && !(G.barkPend & P) && G.tut !== c.T_NOFILL && ((G.barkPend & I) || G.tut === c.T_LEARN), 'pend ' + G.barkPend.toString(2) + ' tut ' + G.tut);
}
// information lines never dropped: run.js T1 batch 4, fp2 cruelBark and fp2 ages cover those
check('tauntOne: the pure taunt never shows after a chamber had its line', v.pureLate === 0, v.pureLate + ' late of ' + v.pureShown + ' shown');
check('c1NoWall: no Shield Wall in chamber 1 of a first climb', v.c1Walls === 0 && v.c1Seen > 0, v.c1Walls + ' of ' + v.c1Seen + ' entries');
const x = B.CONFIG.BRUTAL.x, fast = Object.keys(x).filter((k) => /_SPEED$/.test(k) && x[k] > 1.4);
check('BRUTAL speed multipliers <= 1.4x', fast.length === 0, fast.join(' '));
for (const r of res) console.log(r);
console.log('panel15 ' + res.filter((r) => r.startsWith('PASS')).length + ' of ' + res.filter((r) => !r.startsWith('SKIP')).length + ' (skipped ' + res.filter((r) => r.startsWith('SKIP')).length + ')');
process.exit(res.some((r) => r.startsWith('FAIL')) ? 1 : 0);

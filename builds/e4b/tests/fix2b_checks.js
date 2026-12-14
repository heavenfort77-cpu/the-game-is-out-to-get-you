#!/usr/bin/env node
// fix2b checks (owner 2026-12-14 F1 "Both", words approved 12:53): the trade said out loud.
//   1 the gate WHY line names both halves (slash now, every trap on the way up)
//   2 jab shown: the first chamber death with CRUEL_JAB of the budget spent puts TEXT.cruelJab on the death card (G.cruelJab set)
//   3 jab not shown under CRUEL_JAB of the budget
//   4 once per page: the next chamber death has no jab
//   5 boss deaths never show the jab
//   6 switch off (FEATURES.cruelJab false): no jab
//   7 the Hero's lines: hero_h4 in the voice list, its mp3 and duration exist; hero_lines.json says the approved words
// Usage: node tests/fix2b_checks.js index.html (exits 1 on any FAIL)
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html'), DIR = path.dirname(FILE);
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(path.join(DIR, 'tests/bot.js'));
const STEP = 1 / 60;
let pass = 0, total = 0;
function check(name, ok, detail) { total++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + detail)); }
// a game played by the bot until she stands in the first plain or remix chamber past its grace time
function inChamber(seed, mut) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (mut) mut(cfg);
  const c = B.createGame(cfg, B.TEXT, seed); c.startBuild();
  const bot = makeBot(c, { skill: 'good', seed, build: ['spike', 'turret', 'skeleton', 'tar'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  for (let t = 0; t < 600; t += STEP) {
    if (c.G.state === 'room' && (c.room.kind === 'plain' || c.room.kind === 'remix') && c.room.t > 3) break;
    c.player.inv = 99; bot(STEP); c.update(STEP); c.input.tap = false; c.input.slash = false;
  }
  return c;
}
// one death right now with spent Cruelty = share of the budget; returns the card
function dieWith(c, share) {
  const G = c.G; G.state = 'room'; G.cruelty = Math.round(share * G.budget); G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0;
  c.hurt('yours', 'spike', true);
  return { state: G.state, lines: G.cardLines.slice(), jab: G.cruelJab };
}
const T = B.TEXT, CF = B.CONFIG;
const has = (r) => r.lines.indexOf(T.cruelJab) >= 0;

check('fix2b 1 gate WHY line names both halves: "' + T.gWhy + '"', /slash now\./.test(T.gWhy) && /every trap on the way up\./.test(T.gWhy), T.gWhy);

const c = inChamber(5);
const kind = c.room.kind, bud = c.G.budget;
const a = dieWith(c, CF.CRUEL_JAB);
check('fix2b 2 jab shown: first ' + kind + ' death with ' + Math.round(CF.CRUEL_JAB * bud) + ' of ' + bud + ' spent (state ' + a.state + ')',
  (kind === 'plain' || kind === 'remix') && a.jab && has(a) && a.lines.indexOf(T.cruelJab) > 2, JSON.stringify(a.lines));
const b = dieWith(c, 1);
check('fix2b 4 once per page: the next chamber death has no jab', !b.jab && !has(b), JSON.stringify(b.lines));

const c2 = inChamber(5);
const u = dieWith(c2, CF.CRUEL_JAB - 0.1);
check('fix2b 3 jab not shown under ' + CF.CRUEL_JAB + ' of the budget (' + Math.round((CF.CRUEL_JAB - 0.1) * c2.G.budget) + ' of ' + c2.G.budget + ')', !u.jab && !has(u), JSON.stringify(u.lines));
// the jab still comes later in the same page once the share is reached
const u2 = dieWith(c2, 1);
check('fix2b 3b under-budget death does not use up the jab: a later death at the full budget shows the jab', u2.jab && has(u2), JSON.stringify(u2.lines));

// boss fight: the room kind is set to boss1 for this death only (logic check of the guard; a bot climb to the boss is in climbs.js)
const c3 = inChamber(5); c3.room.kind = 'boss1';
// every try of the fight, the last (out of tries, the run's death card) included
const bos = []; for (let i = 0; i < CF.BOSS_TRIES; i++) bos.push(dieWith(c3, 1));
const bo = bos[bos.length - 1];
check('fix2b 5 boss deaths: no jab on any of ' + bos.length + ' tries (last card: ' + bo.state + ')', bo.state === 'over' && bos.every((r) => !r.jab && !has(r)), JSON.stringify(bos.map((r) => r.state + ' ' + has(r))));

const c4 = inChamber(5, (f) => { f.FEATURES.cruelJab = false; });
const of = dieWith(c4, 1);
check('fix2b 6 switch off: no jab at the full budget', !of.jab && !has(of), JSON.stringify(of.lines));

const list = /'hero_h1', 'hero_h2', 'hero_h3', 'kay_again', 'hero_h4'\]/.test(html) && /VO_H4 = 24/.test(html) && /voOnce\(VO_H4\)/.test(html);
const dur = JSON.parse(fs.readFileSync(path.join(DIR, 'voice/durations.json'), 'utf8'));
const hl = JSON.parse(fs.readFileSync(path.join(DIR, '../../tools/voice2/hero_lines.json'), 'utf8'));
const ok7 = list && fs.existsSync(path.join(DIR, 'voice/hero_h4.mp3')) && dur.hero_h4 > 0 && dur.hero_h2 > 0 &&
  hl.hero_h2 === 'Every point of cruelty you spent is in your slash now. And in every trap on the way up.' &&
  hl.hero_h4 === 'All that cruelty, Your Darkness. Every point stood between you and the throne.';
check('fix2b 7 the Hero\'s h2 and h4: listed, file and duration present (h2 ' + dur.hero_h2 + ' s, h4 ' + dur.hero_h4 + ' s), approved words', ok7, JSON.stringify({ list, hl }));

console.log('fix2b ' + pass + '/' + total);
process.exit(pass === total ? 0 : 1);

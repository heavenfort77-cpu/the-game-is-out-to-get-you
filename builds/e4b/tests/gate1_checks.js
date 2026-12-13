#!/usr/bin/env node
// gate1 checks (owner 2026-12-13 17:15 "drop outside the dungeon before going in"): a new player's first climb lands outside the door; three
// plain banners in order, one at a time, no strip line there; the door stays sealed until a slash made after the SLASH banner; out of the
// door is chamber 1 with its own lessons; no gate for a returning player, in cycle 2, after a death, or with the switch off.
// Usage: node tests/gate1_checks.js index.html (exits 1 on any FAIL)
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html');
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(path.join(path.dirname(FILE), 'tests/bot.js'));
const STEP = 1 / 60;
let pass = 0, total = 0;
function check(name, ok, detail) { total++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + detail)); }
function mk(seed, mut, tutOn) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (mut) mut(cfg);
  const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = tutOn !== false; c.G.tutDone = 0; c.startBuild();
  const bot = makeBot(c, { skill: 'mid', seed, build: ['spike', 'turret', 'skeleton', 'tar'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  for (let t = 0; t < 300 && c.G.state !== 'room'; t += STEP) { bot(STEP); c.update(STEP); c.input.tap = false; }
  return { c, cfg, bot };
}
if (!B.CONFIG.GATE) { check('gate1 the build has a gate', false, 'no CONFIG.GATE'); console.log(pass + ' of ' + total + ' gate1 checks pass'); process.exit(1); }
// 1-3: a new player
{
  const { c, cfg, bot } = mk(41), G = c.G, AT = cfg.GATE.AT;
  const first = c.room.kind, seen = [], strip = [];
  let early = false, sealed = true, outT = -1, c1 = null;
  for (let t = 0; t < 60 && G.state === 'room' && c.room.kind === 'gate'; t += STEP) {
    if (c.room.t > 1 && c.room.t < AT[2] - 0.5 && !early) { c.input.slash = true; early = true; }
    c.player.inv = 99; c.update(STEP); c.input.slash = false; c.input.tap = false;
    if (c.room.kind === 'gate' && G.bannerT > 0 && seen[seen.length - 1] !== G.banner) seen.push(G.banner);
    // less1: on the step the door is walked through, chamber 1 starts and its strip line may come at once: that line is not at the gate
    if (G.tut >= 0 && c.room.kind === 'gate') strip.push(G.tut);
    if (c.room.t > AT[2] && c.room.t < AT[2] + 0.5 && c.room.exitOpen) sealed = false;
    if (c.room.t > AT[2] + 1 && !c.room.exitOpen) { c.input.slash = true; }
    if (c.room.exitOpen && outT < 0) outT = c.room.t;
    if (c.room.exitOpen) { bot(STEP); }
  }
  c1 = { kind: c.room.kind, i: c.room.entryIndex, banner: G.banner, done: G.gateDone };
  check('gate1 a new player\'s first climb lands outside the door (' + first + '), banners in order: ' + seen.join(' > ') + ', no strip line there',
    first === 'gate' && seen.join() === 'gLand,gWhy,gSlash' && strip.length === 0, JSON.stringify({ first, seen, strip: strip.slice(0, 5) }));
  check('gate1 the door stays sealed through an early slash and until a slash after the SLASH banner; it opens at ' + outT.toFixed(1) + ' s',
    early && sealed && outT > AT[2], JSON.stringify({ early, sealed, outT }));
  // in chamber 1: the held moved banner, then her lessons (a SLASH or walk line within 25 s)
  let lesson = -1;
  for (let t = 0; t < 25 && G.state === 'room' && lesson < 0; t += STEP) { c.player.inv = 99; G.hearts = cfg.HEARTS; c.update(STEP); c.input.tap = false; if (G.tut === 8 || G.tut === 9) lesson = G.tut; }
  check('gate1 out of the door is chamber 1 (less1: no moved banner after the gate) (' + c1.kind + ', climb index ' + c1.i + ', banner ' + c1.banner + '), its lessons follow (strip line ' + lesson + ')',
    c1.kind === 'plain' && c1.i === 1 && c1.banner === (cfg.FEATURES.less1 ? '' : 'moved') && c1.done && lesson >= 8, JSON.stringify({ c1, lesson }));
  // 4: a death later does not bring the gate back
  const ci0 = G.ci; c.goNext('restart'); for (let t = 0; t < 300 && G.state !== 'room'; t += STEP) { bot(STEP); c.update(STEP); c.input.tap = false; }
  check('gate1 once only: a new start of the climb after the gate goes straight to chamber 1 (' + c.room.kind + ')', c.room.kind === 'plain' && !G.gateOn, JSON.stringify({ ci0, kind: c.room.kind, gateOn: G.gateOn, state: G.state }));
}
// 5: no gate for a returning player, with the tutorial off, or with the switch off
{
  const r = mk(42, (cf) => {}, true); 
  const a = mk(43, (cf) => {}, false), b = mk(44, (cf) => { cf.FEATURES.gate = false; });
  const ret = (() => { const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; const c = B.createGame(cfg, B.TEXT, 45); c.G.tutOn = true; c.G.tutDone = 7; c.startBuild();
    const bot = makeBot(c, { skill: 'mid', seed: 45, build: ['spike', 'turret'], spots: [[5, 5], [10, 3]] }); for (let t = 0; t < 300 && c.G.state !== 'room'; t += STEP) { bot(STEP); c.update(STEP); c.input.tap = false; } return c.room.kind; })();
  check('gate1 no gate for a returning player (' + ret + '), tutorial off (' + a.c.room.kind + '), switch off (' + b.c.room.kind + ')', r.c.room.kind === 'gate' && ret === 'plain' && a.c.room.kind === 'plain' && b.c.room.kind === 'plain', JSON.stringify({ ret }));
}
// 6: the game's bot (which slashes only once the SLASH banner asks) gets through the gate into chamber 1 in every seed
{
  const res = []; let ok = 0;
  for (const seed of [21, 22, 23, 24, 25, 26]) {
    const { c, bot } = mk(seed), G = c.G;
    let t = 0;
    for (; t < 60 && G.state === 'room' && c.room.kind === 'gate'; t += STEP) { bot(STEP); c.update(STEP); c.input.tap = false; }
    res.push(c.room.kind + ' ' + t.toFixed(1) + ' s'); if (c.room.kind === 'plain' && c.room.entryIndex === 1) ok++;
  }
  check('gate1 the bot goes through the gate into chamber 1 in 6 of 6 seeds (' + res.join(', ') + ')', ok === 6, res.join(', '));
}
// 7 (gate3): she rolls out of the tower door down to X0, then only walks the bridge deck: right goes up the slope, sealed she stops short
{
  const { c, cfg } = mk(47), G = c.G, GT = cfg.GATE, F = GT.FEET;
  const deckY = (x) => F[0][1] + (F[1][1] - F[0][1]) * (x - F[0][0]) / (F[1][0] - F[0][0]) - cfg.HUD - cfg.ART.FEET_YOU;
  const x0 = c.player.x; let off = 0, maxX = 0, yUp = true, lastY = 1e9;
  for (let t = 0; t < GT.ROLL + 0.1; t += STEP) { c.player.inv = 99; c.update(STEP); off = Math.max(off, Math.abs(c.player.y - deckY(c.player.x))); }
  const landed = c.player.x;
  for (let t = 0; t < 8; t += STEP) { c.input.mx = 1; c.input.my = -1; c.player.inv = 99; c.update(STEP); off = Math.max(off, Math.abs(c.player.y - deckY(c.player.x))); maxX = Math.max(maxX, c.player.x); if (c.player.y > lastY + 1e-6) yUp = false; lastY = c.player.y; }
  c.input.mx = 0; c.input.my = 0;
  check('gate3 she rolls out of the door (' + x0.toFixed(0) + ' -> ' + landed.toFixed(0) + '), walks up the deck (feet off the deck at most ' + off.toFixed(2) + ' px), sealed she stops at ' + maxX.toFixed(0),
    G.state === 'room' && c.room.kind === 'gate' && Math.abs(x0 - GT.XDOOR) < 1 && Math.abs(landed - GT.X0) < 2 && off < 0.01 && yUp && maxX <= GT.XSEAL + 1e-6, JSON.stringify({ x0, landed, off, maxX, yUp }));
}
console.log(pass + ' of ' + total + ' gate1 checks pass');
process.exit(pass === total ? 0 : 1);

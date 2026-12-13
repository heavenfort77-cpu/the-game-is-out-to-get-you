#!/usr/bin/env node
// pace1 checks (owner 2026-12-14 00:57 "from falling to enter first room, the pace of words and audio is too much too fast"):
// outside the door each banner stays its reading time (PACE.READ_MIN + words / READ_WPS) and until the next one; the next waits while
// the voice is busy (G.voBusy, set by the front end), GATE_MAX at most; the door still opens on a slash after the last banner;
// switch off = the old fixed GATE.AT clock. The voice gap itself is checked in the browser (tools/pace1/timeline.js).
// Usage: node tests/pace1_checks.js index.html (exits 1 on any FAIL)
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html');
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(path.join(path.dirname(FILE), 'tests/bot.js'));
const STEP = 1 / 60;
let pass = 0, total = 0;
function check(name, ok, detail) { total++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + detail)); }
function mk(seed, mut) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP; if (mut) mut(cfg);
  const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = true; c.G.tutDone = 0; c.startBuild();
  const bot = makeBot(c, { skill: 'mid', seed, build: ['spike', 'turret', 'skeleton', 'tar'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  for (let t = 0; t < 300 && c.G.state !== 'room'; t += STEP) { bot(STEP); c.update(STEP); c.input.tap = false; }
  return { c, cfg };
}
// busy(t): what the front end would say about the voice at gate time t. Returns banner show times, whether a banner was ever missing
// between the first and the door, the door's open time
function gate(seed, mut, busy) {
  const { c, cfg } = mk(seed, mut), G = c.G, at = {}; let gap = false, door = -1;
  if (c.room.kind !== 'gate') return { kind: c.room.kind };
  for (let n = 0; n < 60 * 60 && G.state === 'room' && c.room.kind === 'gate'; n++) {
    G.voBusy = busy ? busy(c.room.t) : false;
    const last = c.room.gateK >= cfg.GATE.AT.length;
    if (last && !c.room.exitOpen && c.room.t - at.gSlash > 0.5) c.input.slash = true;
    c.player.inv = 99; c.update(STEP); c.input.slash = false; c.input.tap = false;
    if (G.bannerT > 0 && at[G.banner] === undefined) at[G.banner] = +c.room.t.toFixed(2);
    if (at.gLand !== undefined && !c.room.exitOpen && !(G.bannerT > 0)) gap = true;
    if (c.room.exitOpen && door < 0) door = c.room.t;
  }
  return { kind: 'gate', at, gap, door, cfg };
}
const P = B.CONFIG.PACE, AT = B.CONFIG.GATE.AT, words = (k) => B.TEXT[k].split(' ').length;
const r1 = AT[0] + P.READ_MIN + words('gLand') / P.READ_WPS, r2 = r1 + P.READ_MIN + words('gWhy') / P.READ_WPS;
const near = (a, b) => Math.abs(a - b) <= 0.05;
// 1: sound off (voice never busy): reading time only, each banner up until the next, the last until the door opens
{
  const g = gate(41);
  check('pace1 voice quiet: gLand ' + g.at.gLand + ' s, gWhy ' + g.at.gWhy + ' s (want ' + r1.toFixed(2) + '), gSlash ' + g.at.gSlash + ' s (want ' + r2.toFixed(2) + '), no gap between banners (' + !g.gap + '), door opens after a slash (' + g.door.toFixed(1) + ' s)',
    g.kind === 'gate' && near(g.at.gLand, AT[0]) && near(g.at.gWhy, r1) && near(g.at.gSlash, r2) && !g.gap && g.door > g.at.gSlash, JSON.stringify(g.at) + ' gap ' + g.gap + ' door ' + g.door);
}
// 2: the voice busy until 12 s: gWhy waits for it, gSlash its reading time after gWhy
{
  const g = gate(41, null, (t) => t < 12);
  const want2 = 12 + P.READ_MIN + words('gWhy') / P.READ_WPS;
  check('pace1 voice busy until 12 s: gWhy waits for the quiet (' + g.at.gWhy + ' s), gSlash after its reading time (' + g.at.gSlash + ', want ' + want2.toFixed(2) + ')',
    g.at.gWhy >= 12 && g.at.gWhy <= 12.05 && near(g.at.gSlash, want2), JSON.stringify(g.at));
}
// 3: a voice that never frees: GATE_MAX per banner, the door still opens
{
  const g = gate(41, null, () => true);
  check('pace1 voice never quiet: GATE_MAX ' + P.GATE_MAX + ' s per banner (gWhy ' + g.at.gWhy + ', gSlash ' + g.at.gSlash + '), door opens (' + g.door.toFixed(1) + ')',
    near(g.at.gWhy, AT[0] + P.GATE_MAX) && near(g.at.gSlash, AT[0] + 2 * P.GATE_MAX) && g.door > g.at.gSlash, JSON.stringify(g.at) + ' door ' + g.door);
}
// 4: switch off: the old clock (GATE.AT), voice ignored
{
  const g = gate(41, (f) => { f.FEATURES.pace1 = false; }, () => true);
  check('pace1 off: the old clock (' + [g.at.gLand, g.at.gWhy, g.at.gSlash].join(' / ') + ' s, want ' + AT.join(' / ') + ')',
    near(g.at.gLand, AT[0]) && near(g.at.gWhy, AT[1]) && near(g.at.gSlash, AT[2]), JSON.stringify(g.at));
}
console.log(pass + ' of ' + total + ' pace1 checks pass');
process.exit(pass === total ? 0 : 1);

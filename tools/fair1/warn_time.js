// fair1 (game-fairness-testing section 1, owner 2026-12-15 "do all"): warning time per hit.
// Plays cycle-1 climbs with the game's bot and records every input. For each hit it replays the same inputs up to k steps before the
// hit, then lets her stand still: if the same cause still hits her, the hit was foreseeable k steps early. Warning = the largest k
// (0.6 s horizon) where waiting still gets hit. "moved" = standing still one step before avoids the hit (she walked into it).
// Usage: node tools/fair1/warn_time.js <index.html> [seeds per skill, default 4] [out.json]
// Report: per cause, hits, moved, median warning, % under 0.25 s and 0.4 s (fast and comfortable human reaction, assumptions).
'use strict';
const fs = require('fs');
const path = require('path');
const FILE = process.argv[2], SEEDS = +process.argv[3] || 4, OUT = process.argv[4] || '';
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(path.join(path.dirname(FILE), 'tests/bot.js'));
const KEYS = ['mx', 'my', 'slash', 'aim', 'ax', 'ay', 'dash', 'confirm', 'tap', 'tx', 'ty', 'sel', 'step', 'hush'];
const HORIZON = 0.6, STRIDE = 2, CAP = 600;
const FULL = { plan: ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone'], spots: [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]] };

function newGame(seed) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG));
  const c = B.createGame(cfg, B.TEXT, seed);
  c.G.cycle = 1;
  return { c, cfg };
}
// record one climb: inputs per step and hits (step, cause)
function record(skill, seed) {
  const { c, cfg } = newGame(seed), G = c.G, ins = [], hits = [];
  const bot = makeBot(c, { skill, seed, build: FULL.plan, spots: FULL.spots });
  let n = 0;
  G.onDamage = (owner, name, tell) => { hits.push({ step: n, name, owner, tell, room: c.room.kind }); };
  for (let t = 0; t < CAP && G.state !== 'over'; t += cfg.STEP, n++) {
    bot(cfg.STEP);
    const r = {}; for (const k of KEYS) r[k] = c.input[k]; ins.push(r);
    c.update(cfg.STEP); c.input.tap = false;
    if (G.state === 'card' && G.cardNext === 'build') break;
  }
  return { ins, hits, step: cfg.STEP };
}
// replay inputs to step s, then stand still until step `until`; true if `name` hits her in [from, until]
function hitWhenWaiting(seed, ins, s, from, until, name) {
  const { c } = newGame(seed), G = c.G;
  let n = 0, hit = false;
  G.onDamage = (o, nm) => { if (n >= from && nm === name) hit = true; };
  for (; n <= until && !hit; n++) {
    if (n < s) Object.assign(c.input, ins[n]);
    else { for (const k of KEYS) c.input[k] = typeof c.input[k] === 'number' ? (k === 'sel' ? -1 : 0) : false; }
    c.update(c.cfg.STEP); c.input.tap = false;
  }
  return hit;
}
const rows = [];
let sanity = 0, sanityN = 0;
for (const skill of ['good', 'mid', 'weak']) {
  for (let i = 0; i < SEEDS; i++) {
    const seed = 3000 + i, rec = record(skill, seed), maxK = Math.round(HORIZON / rec.step);
    for (const h of rec.hits) {
      // sanity: replaying the recorded inputs reproduces the hit at its step
      if (sanityN < 6) { sanityN++; if (hitWhenWaiting(seed, rec.ins, h.step + 1, h.step, h.step, h.name)) sanity++; }
      let warn = 0, moved = false;
      for (let k = 1; k <= maxK; k += k === 1 ? STRIDE - 1 : STRIDE) {
        const ok = hitWhenWaiting(seed, rec.ins, h.step - k, h.step - k, h.step + 6, h.name);
        if (!ok) { if (k === 1) moved = true; break; }
        warn = k * rec.step;
      }
      rows.push({ skill, seed, name: h.name, owner: h.owner, room: h.room, tell: h.tell, moved, warn: +warn.toFixed(3) });
    }
  }
}
console.log('replay sanity ' + sanity + ' of ' + sanityN + ' (must equal)');
const by = {};
for (const r of rows) (by[r.name] = by[r.name] || []).push(r);
console.log('cause hits moved median_warn_s under0.25 under0.4 (of hits not moved)');
for (const k of Object.keys(by).sort((a, b) => by[b].length - by[a].length)) {
  const a = by[k], w = a.filter((r) => !r.moved).map((r) => r.warn).sort((x, y) => x - y), m = w.length ? w[w.length >> 1] : 0;
  const u25 = w.filter((x) => x < 0.25).length, u40 = w.filter((x) => x < 0.4).length;
  console.log(k + ' ' + a.length + ' ' + (a.length - w.length) + ' ' + m.toFixed(2) + ' ' + (w.length ? Math.round(u25 / w.length * 100) : 0) + '% ' + (w.length ? Math.round(u40 / w.length * 100) : 0) + '%');
}
if (OUT) fs.writeFileSync(OUT, JSON.stringify(rows));

// probe: E4d safety setup headless: new player build, lock, climb, past the gate to chamber 1, 0.3 s of play, then arm (guard line,
// 1 heart, fire over her) and step MIN_SHOW: report line, hearts, barkSeen bit 11, per seed
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const out = [];
for (let seed = 1; seed <= 12; seed++) for (const safeOn of [true, false]) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)), c = B.createGame(cfg, B.TEXT, seed), G = c.G;
  G.tutOn = true; c.goNext('build'); G.tut = -1; G.tutDone |= 1; for (let i = 0; i < 6; i++) c.setShape(i, 0);
  c.lockBuild(); c.goNext('climb'); if (c.room.kind === 'gate') { G.ci = c.c1i() - 1; c.goNext('next'); } for (let n = 0; n < 8 && !((c.room.kind === 'plain' || c.room.kind === 'remix') && c.room.guards > 0 && !c.room.exitOpen && c.room.fire); n++) { let i = G.ci + 1; while (i < c.chambers.length - 1 && c.chambers[i].kind !== 'plain' && c.chambers[i].kind !== 'remix') i++; G.ci = i - 1; c.goNext('next'); }
  for (let k = 0; k < 18; k++) c.update(cfg.STEP);
  const p = c.player; cfg.TUT.SAFE = safeOn; G.barkSeen |= 1 << 11; G.tut = c.TUT_GUARD; G.tutT = 0; G.barkPend = 0; G.hearts = 1; p.inv = 0; p.dashInv = 0; p.x = p.px = 1.5 * cfg.TILE;
  c.room.t = cfg.FIRE_DELAY + 2 * cfg.FIRE_COL_TIME; const t0 = c.room.t, seen11 = (G.barkSeen >> 11) & 1;
  for (let k = 0; k < 400; k++) { if (G.state !== 'room' || c.room.t - t0 >= cfg.TUT.MIN_SHOW - cfg.STEP / 2) break; c.update(cfg.STEP); }
  out.push((safeOn ? 'on ' : 'off') + ' s' + seed + ' guards ' + (c.room.guards > 0 ? 'yes' : 'no') + ' ' + G.state + ' line ' + G.tut + ' hearts ' + G.hearts + ' seen11 ' + seen11);
}
const tally = {}; for (const o of out) { const k = o.replace(/ s\d+ /, ' '); tally[k] = (tally[k] || 0) + 1; } console.log(JSON.stringify(tally, null, 0));

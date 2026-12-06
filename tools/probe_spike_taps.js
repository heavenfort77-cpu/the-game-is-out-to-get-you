// Player report probe: on a fresh cycle-1 build (each of the 7 shapes in room 0, no pieces), tap a Spike Grid on every empty build
// tile: placed, or which message. Read only (pieces placed are erased again).
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.argv[2], 'utf8');
const MUT = process.env.MUT ? JSON.parse(process.env.MUT) : {};
const core0 = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const tally = {}, perShape = [];
for (let sh = 0; sh < 7; sh++) {
  const cfg = JSON.parse(JSON.stringify(core0.CONFIG)); cfg.STEP = 1 / 60; Object.assign(cfg.FEATURES, MUT.FEATURES || {}); for (const k in MUT) if (k !== "FEATURES") cfg[k] = MUT[k];
  const c = core0.createGame(cfg, core0.TEXT, 3); c.startBuild();
  try { c.setShape(0, sh); } catch (e) { continue; }
  const L = c.layouts[0], t = {}; let n = 0;
  for (let r = 0; r < 13; r++) for (let x = 0; x < 26; x++) {
    if (!c.buildable(L, x, r) || c.occupiedBy(L, x, r) !== -1) continue;
    n++;
    const m = c.placeAt(0, 'spike', x, r);
    const k = m ? m : (L.pieces[L.np - 1].ok ? 'placed' : 'placed red');
    t[k] = (t[k] || 0) + 1; tally[k] = (tally[k] || 0) + 1;
    if (!m) c.placeAt(0, 'erase', x, r);
  }
  perShape.push('shape ' + sh + ' (' + n + ' empty tiles): ' + Object.entries(t).map(([k, v]) => k + ' ' + v).join(', '));
}
console.log(perShape.join('\n'));
console.log('ALL: ' + Object.entries(tally).map(([k, v]) => k + ' ' + v).join(', '));

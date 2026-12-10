// f1: on touch the trap lands one tile above the finger. How often does a tap whose own tile would take the trap get refused because the
// tile above does not? (the shell's liftUp rule, copied). Usage: node tools/f1/lift_probe.js
const fs = require('fs'), path = require('path'), { make } = require('./core.js');
const html = fs.readFileSync(path.join(__dirname, '../../builds/e4b/index.html'), 'utf8');
let fit = 0, lost = 0, moved = 0;
for (let s = 1; s <= 60; s++) { const c = make(html, s); c.startBuild(); c.setShape(0, s % 7); const L = c.layouts[0], TL = c.TOOLS; let x = s; const R = (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor(x / 4294967296 * n); };
  for (let k = 0, w = R(5); k < 60 && L.np < w; k++) c.placeAt(0, TL[R(12)], 3 + R(20), 1 + R(10));
  for (let t = 0; t < 12; t++) for (let r = 1; r < 11; r++) for (let q = 3; q < 23; q++) {
    const own = c.ghostEval(L, TL[t], q, r) === 1 && c.occupiedBy(L, q, r) === -1; if (!own) continue; fit++;
    if (r > 1 && c.buildable(L, q, r - 1)) { moved++; if (c.ghostEval(L, TL[t], q, r - 1) !== 1) lost++; }
  } }
console.log('touch: taps on a tile that fits ' + fit + ', moved one tile up ' + (100 * moved / fit).toFixed(0) + '%, refused there although the tapped tile fits ' + (100 * lost / fit).toFixed(1) + '%');

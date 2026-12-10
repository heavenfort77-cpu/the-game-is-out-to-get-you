// f1 (owner 2026-12-10 "sometimes a click did nothing even with free space"): what a tap on a FREE floor tile (nothing on it) does, over
// random half-built rooms: every shape, every tool, 200 seeds. Counts the refusals by message. Usage: node tools/f1/tap_probe.js [game.html]
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html')), 'utf8');
const { make } = require('./core.js');
const tot = {}, by = {};
for (let s = 1; s <= 200; s++) {
  const c = make(html, s); c.startBuild(); const G = c.G; let x = s * 7919 >>> 0; const R = (n) => { x = (Math.imul(x, 1664525) + 1013904223) >>> 0; return Math.floor(x / 4294967296 * n); };
  c.setShape(0, s % 7); const L = c.layouts[0], C = c.cfg.COLS, TL = c.TOOLS;
  for (let k = 0, want = R(5); k < 60 && L.np < want; k++) c.placeAt(0, TL[R(12)], 3 + R(20), 1 + R(10));
  for (let t = 0; t < 12; t++) for (let r = 1; r < 11; r++) for (let q = 3; q < 23; q++) {
    if (!c.buildable(L, q, r) || c.occupiedBy(L, q, r) !== -1) continue;
    const tool = TL[t], np = L.np;
    const m = c.tapAt && !process.argv[3] ? c.tapAt(0, tool, q, r) : c.placeAt(0, tool, q, r);
    const key = m === '' ? 'ok' : m; tot[tool] = tot[tool] || {}; tot[tool][key] = (tot[tool][key] || 0) + 1; by[key] = (by[key] || 0) + 1;
    if (m === '' && L.np > np) c.placeAt(0, 'erase', L.pieces[L.np - 1].c, L.pieces[L.np - 1].r);
  }
}
const n = Object.values(by).reduce((a, b) => a + b, 0);
console.log('all tools:', Object.entries(by).map(([k, v]) => k + ' ' + (100 * v / n).toFixed(1) + '%').join(', '), '(' + n + ' taps)');
for (const t in tot) { const m = Object.values(tot[t]).reduce((a, b) => a + b, 0); console.log('  ' + t.padEnd(9), Object.entries(tot[t]).map(([k, v]) => k + ' ' + (100 * v / m).toFixed(1) + '%').join(', ')); }

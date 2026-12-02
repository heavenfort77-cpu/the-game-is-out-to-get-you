// E4b: measures card lines with the real Ark Pixel 10 px widths (index block "ui".font) to decide the card font.
// Bots play (good, mid, weak; seeds 1..4; deaths allowed; 4 cycles max) and every card line shown is measured.
// Usage: node tests/card_font_measure.js [thronefall.html]. Prints the widest lines and how many are over 410 px. Informational.
const fs = require('fs');
const path = require('path');
const { makeBot } = require('./bot.js');
const file = process.argv[2] || path.join(__dirname, '..', 'thronefall.html');
const html = fs.readFileSync(file, 'utf8');
const BASE = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const i0 = html.indexOf('"ui": {');
const W = JSON.parse(html.slice(i0 + 6, html.indexOf('\n', i0)).replace(/,\s*$/, '')).font.w;
const tw = (s) => { let t = 0; for (const ch of s) { const c = ch.charCodeAt(0); t += W[c >= 32 && c <= 126 ? c - 32 : 31]; } return t; };
const seen = new Map();
for (const skill of ['good', 'mid', 'weak']) for (let seed = 1; seed <= 4; seed++) {
  const cfg = JSON.parse(JSON.stringify(BASE.CONFIG));
  const core = BASE.createGame(cfg, BASE.TEXT, seed);
  const bot = makeBot(core, { skill, seed });
  let lastKey = '';
  for (let t = 0; t < 1500; t += cfg.STEP) {
    bot(cfg.STEP); core.update(cfg.STEP);
    const G = core.G;
    if ((G.state === 'card' || G.state === 'over') && G.cardLines) {
      const key = G.cardLines.join('|');
      if (key !== lastKey) { lastKey = key; for (const l of G.cardLines) if (l && !seen.has(l)) seen.set(l, tw(l)); }
    }
    if (G.state === 'build' && G.cycle > 4) break;
  }
}
const rows = [...seen.entries()].sort((a, b) => b[1] - a[1]);
console.log('card lines seen ' + rows.length + ', widest ' + rows[0][1] + ' px, over 410 px: ' + rows.filter(r => r[1] >= 410).length);
for (const [l, w] of rows.slice(0, 6)) console.log(w + '  ' + l);

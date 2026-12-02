// dumps a real build layout (room 1, cycle 1) with a few legal pieces for the build-screen art sample
const fs = require('fs');
const src = fs.readFileSync('thronefall.html', 'utf8');
const core = src.slice(src.indexOf('/*CORE-START*/'), src.indexOf('/*CORE-END*/'));
const f = new Function(core + '\nreturn { CONFIG, TEXT, createGame };');
const { CONFIG, TEXT, createGame } = f();
const g = createGame(CONFIG, TEXT, 12345);
g.startBuild();
const L = g.layouts[0], COLS = CONFIG.COLS, ROWS = CONFIG.ROWS;
const tries = [['spike', 0], ['turret', 1], ['skeleton', 2], ['lantern', 4], ['laser', 8], ['tesla', 9], ['saw', 10], ['wraith', 6], ['tar', 3]];
const placed = [];
for (const [t] of tries) {
  let done = false;
  for (let r = 2; r < ROWS - 2 && !done; r++) for (let c = 3; c < COLS - 3 && !done; c++) {
    if (placed.some(p => Math.abs(p.c - c) < 4 && Math.abs(p.r - r) < 3)) continue;
    const res = g.placeAt(0, t, c, r);
    if (res === '' && L.np > placed.length) { const p = L.pieces[L.np - 1]; if (!p.ok) { g.placeAt(0, 'erase', c, r); continue; } placed.push({ c, r, t }); done = true; }
  }
}
const out = { COLS, ROWS, shape: L.shape, mask: Array.from(g.shapeMask[L.shape]), gate: Array.from(L.gate), route: Array.from(L.route),
  pieces: Array.from({ length: L.np }, (_, i) => ({ type: L.pieces[i].type, c: L.pieces[i].c, r: L.pieces[i].r, dir: L.pieces[i].dir, ok: L.pieces[i].ok })),
  pillars: Array.from({ length: L.npl }, (_, i) => ({ c: L.pillars[i].c, r: L.pillars[i].r })),
  inBuild: Array.from({ length: COLS * ROWS }, (_, i) => g.inBuild(i % COLS, Math.floor(i / COLS)) ? 1 : 0),
  cruelty: g.G.cruelty, budget: g.G.budget, nRooms: g.G.nRooms, tools: g.TOOLS, DX: g.DX, DY: g.DY, SAW_LEN: CONFIG.SAW_LEN, LANTERN_R: CONFIG.LANTERN_R,
  TESLA_R: CONFIG.TESLA_R, GUARD: CONFIG.GUARD_ROUTE_DIST, BEAT: CONFIG.BEAT, text: { tools: TEXT.tools, cats: TEXT.cats, lock: TEXT.lock, testBtn: TEXT.testBtn, taunt: TEXT.taunt, help: TEXT.help, room: TEXT.room, budget: TEXT.budget } };
fs.writeFileSync('layout.json', JSON.stringify(out));
console.log('shape', L.shape, 'pieces', out.pieces.map(p => p.type + '@' + p.c + ',' + p.r + (p.ok ? '' : ' RED')).join(' '), 'cruelty', out.cruelty, '/', out.budget);

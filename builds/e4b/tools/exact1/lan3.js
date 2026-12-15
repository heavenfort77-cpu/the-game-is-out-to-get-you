// probe: the guess. A cycle-1 dungeon of mixed pieces is kept (keep1); browser.js's heaviest-scene setup then runs startBuild at cycle 2
// and fills lanterns where they fit. Count arena lanterns and the kept non-lantern pieces, with and without erasing first
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const MIX = [['spike', 6, 5], ['turret', 14, 2], ['tar', 10, 8], ['skeleton', 12, 6], ['glyph', 20, 8], ['saw', 8, 9]];
for (const wipe of [false, true]) {
  const hist = {}; let other = 0;
  for (let seed = 1; seed <= 60; seed++) {
    const core = B.createGame(JSON.parse(JSON.stringify(B.CONFIG)), B.TEXT, seed), G = core.G;
    G.state = 'build'; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
    for (let room = 0; room < G.nRooms; room++) for (const [t, c, r] of MIX) if (core.placeAt(room, t, c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
    core.lockBuild();
    G.cycle = 2; G.state = 'build'; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
    if (wipe) for (let room = 0; room < G.nRooms; room++) { const L = core.layouts[room]; while (L.np) { const p = L.pieces[L.np - 1]; core.placeAt(room, 'erase', p.c, p.r); if (L.np && L.pieces[L.np - 1] === p) break; } }
    for (let room = 0; room < G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
    for (let room = 0; room < G.nRooms; room++) { const L = core.layouts[room]; for (let j = 0; j < L.np; j++) if (L.pieces[j].type !== 'lantern') other++; }
    core.lockBuild();
    let i = 0; while (core.chambers[i].kind !== 'boss2') i++;
    core.setRangerTo(4); core.setupRoom(i);
    const n = core.lanterns.filter(o => o.on).length; hist[n] = (hist[n] || 0) + 1;
  }
  console.log((wipe ? 'erased first' : 'as browser.js') + ': arena lanterns ' + JSON.stringify(hist) + ', kept non-lantern pieces ' + other);
}

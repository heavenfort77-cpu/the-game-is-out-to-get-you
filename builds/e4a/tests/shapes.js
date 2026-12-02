// Chokepoint analysis for room shapes (batch 7a). A chokepoint is a straight run of 1-3 floor tiles,
// walled at both ends, inside the buildable area, whose removal cuts the entry off from the exit.
// Cuts that touch (Chebyshev distance 1) belong to the same chokepoint.
function chokeReport(core, k) {
  const COLS = core.cfg.COLS, ROWS = core.cfg.ROWS, N = COLS * ROWS, mask = core.shapeMask[k];
  const wall = new Uint8Array(N);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const i = r * COLS + c;
    wall[i] = (c === 0 || r === 0 || c === COLS - 1 || r === ROWS - 1 || mask[i]) ? 1 : 0;
  }
  const isWall = (c, r) => c < 0 || r < 0 || c >= COLS || r >= ROWS || wall[r * COLS + c] === 1;
  function connected(block) {
    const seen = new Uint8Array(N), q = [];
    for (const r of [5, 6]) { const i = r * COLS + 1; if (!wall[i] && !block.has(i)) { seen[i] = 1; q.push(i); } }
    while (q.length) {
      const i = q.shift(), c = i % COLS, r = (i / COLS) | 0;
      if (c === COLS - 2 && (r === 5 || r === 6)) return true;
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nc = c + dc, nr = r + dr;
        if (isWall(nc, nr)) continue;
        const ni = nr * COLS + nc;
        if (seen[ni] || block.has(ni)) continue;
        seen[ni] = 1; q.push(ni);
      }
    }
    return false;
  }
  const cuts = [];
  for (const [dc, dr] of [[1, 0], [0, 1]]) {
    for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) {
      if (isWall(c, r) || !isWall(c - dc, r - dr)) continue;
      const run = [];
      let cc = c, rr = r;
      while (!isWall(cc, rr)) { run.push([cc, rr]); cc += dc; rr += dr; }
      if (run.length > 3) continue;
      if (!run.every(([x, y]) => core.inBuild(x, y))) continue;
      if (!connected(new Set(run.map(([x, y]) => y * COLS + x)))) cuts.push(run);
    }
  }
  const parent = cuts.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (let a = 0; a < cuts.length; a++) for (let b = a + 1; b < cuts.length; b++) {
    if (cuts[a].some(([x1, y1]) => cuts[b].some(([x2, y2]) => Math.max(Math.abs(x1 - x2), Math.abs(y1 - y2)) <= 1))) parent[find(a)] = find(b);
  }
  const groups = new Set(cuts.map((_, i) => find(i)));
  const widths = [...groups].map(g => Math.min(...cuts.filter((_, i) => find(i) === g).map(x => x.length)));
  // route tiles more than 3 tiles (Chebyshev) from every buildable tile
  let far = 0;
  core.setShape(0, k);
  const L = core.layouts[0];
  for (let i = 0; i < N; i++) {
    if (!L.route[i]) continue;
    const c = i % COLS, r = (i / COLS) | 0;
    let near = false;
    for (let y = r - 3; y <= r + 3 && !near; y++) for (let x = c - 3; x <= c + 3 && !near; x++) if (core.inBuild(x, y) && !mask[y * COLS + x]) near = true;
    if (!near) far++;
  }
  return { chokes: groups.size, widths, far, pathOk: L.pathOk };
}
module.exports = { chokeReport };

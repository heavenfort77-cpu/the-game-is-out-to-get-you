// T1 batch 3 hit tint (owner 2026-12-09): headless core, from tests/run.js. For every trap tool on all 7 shapes (bare, and with a
// lantern and a turret in), core.hitMap marks exactly the tiles where a real tap places the trap and it counts as hitting him
// (placeAt, then the piece's ok and an open route); Pillar keeps fitMap; Remove and a spent budget mark none. Cost per call is
// reported (median, p95, worst) and its p95 gated at HIT_MS on warm calls (event time: grid, tool, room or budget change; warmed under the title). FAILs on builds without hitMap and on a mutant.
const HIT_MS = 2;
module.exports = function t1cChecks(html, check, mutate) {
  const raw = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
  const B = new Function((mutate ? mutate(raw) : raw) + '\nreturn { CONFIG, TEXT, createGame };')();
  const NAME = 'T1 hit tint: hitMap = the tiles where a real tap places the picked trap and it hits him (all trap tools, 7 shapes, bare and with solids); Pillar = fitMap; Remove / spent budget none';
  const errs = [];
  try {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = 1 / 60;
    const c = B.createGame(cfg, B.TEXT, 7), G = c.G;
    if (typeof c.hitMap !== 'function') throw new Error('no hitMap in this build');
    G.tutOn = false; c.startBuild();
    const N = cfg.COLS * cfg.ROWS, a = new Uint8Array(N), b = new Uint8Array(N);
    let worst = 0, cases = 0, lit = 0;
    const times = [];
    for (let sh = 0; sh < c.SHAPES.length; sh++) for (const solids of [false, true]) {
      c.setShape(0, sh); const L = c.layouts[0];
      while (L.np) c.placeAt(0, 'erase', L.pieces[0].c, L.pieces[0].r);
      if (solids) { c.placeAt(0, 'lantern', 8, 3); c.placeAt(0, 'turret', 14, 8); }
      for (const t of c.TOOLS) {
        // timed warm (the game runs the hit map in its title JIT warm-up); the first, cold call is not timed
        c.hitMap(L, t, a);
        const t0 = process.hrtime.bigint(); const n = c.hitMap(L, t, a); const ms = Number(process.hrtime.bigint() - t0) / 1e6;
        times.push(ms); if (ms > worst) worst = ms;
        if (t === 'erase') { if (n !== 0) errs.push('Remove lit ' + n); continue; }
        if (t === 'pillar') { c.fitMap(L, t, b); for (let k = 0; k < N; k++) if (a[k] !== b[k]) { errs.push('shape ' + sh + ' pillar differs from fitMap at ' + k); break; } continue; }
        cases++; lit += n;
        const hit = Array.from(a);
        for (let k = 0; k < N; k++) {
          const col = k % cfg.COLS, row = (k / cfg.COLS) | 0, np = L.np;
          c.placeAt(0, t, col, row);
          let truth = 0;
          if (L.np > np) { const p = L.pieces[L.np - 1]; truth = p.ok && L.pathOk ? 1 : 0; c.placeAt(0, 'erase', col, row); }
          if (truth !== hit[k]) { errs.push('shape ' + sh + (solids ? '+solids' : '') + ' ' + t + ' @' + col + ',' + row + ' map ' + hit[k] + ' tap ' + truth); break; }
        }
      }
    }
    const sp = B.createGame(cfg, B.TEXT, 7); sp.G.tutOn = false; sp.startBuild(); sp.G.budget = sp.G.cruelty;
    if (sp.hitMap(sp.layouts[0], 'spike', a) !== 0) errs.push('spent budget still lit');
    times.sort((x, y) => x - y);
    const med = times[times.length >> 1], p95 = times[Math.floor(times.length * 0.95)];
    if (p95 > HIT_MS) errs.push('hitMap p95 ' + p95.toFixed(2) + ' ms over ' + HIT_MS);
    check(NAME + ' (' + cases + ' tool x shape cases, ' + lit + ' tiles lit; warm call median ' + med.toFixed(2) + ' p95 ' + p95.toFixed(2) + ' worst ' + worst.toFixed(2) + ' ms, gate p95 ' + HIT_MS + ')', errs.length === 0, errs.slice(0, 4).join('; '));
  } catch (err) { check(NAME, false, 'threw: ' + err.message); }
};

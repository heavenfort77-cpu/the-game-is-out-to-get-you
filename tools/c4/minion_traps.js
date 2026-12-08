// c4 (owner 2026-12-08 10:08 "current minion still walk into trap too much"): measurement only. Plays cycle CYCLE with the bot (full build,
// hearts kept full so rooms run their whole length) on SEEDS seeds, monAvoid on and off, and counts every hazard hit on a monster by cause,
// whether the monster was being knocked back, its state, and the monster-time spent on covered tiles.
// The core is copied and text-patched here (a cause tag before each hurtEnemy call); the game file is not changed.
// Usage: node tools/c4/minion_traps.js [index.html] [seeds]   env CYCLE (default 1), SKILL (default good), MUT='{"KEY":v}'
const fs = require('fs'), path = require('path');
const { makeBot } = require(path.join(__dirname, '../../builds/e4b/tests/bot.js'));
const file = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html'));
const SEEDS = +(process.argv[3] || 24), CYCLE = +(process.env.CYCLE || 1), SKILL = process.env.SKILL || 'good';
const MUT = process.env.MUT ? JSON.parse(process.env.MUT) : {};
let src = fs.readFileSync(file, 'utf8'); src = src.slice(src.indexOf('/*CORE-START*/'), src.indexOf('/*CORE-END*/'));
function rep(a, b) { if (src.split(a).length !== 2) throw new Error('patch site not unique: ' + a.slice(0, 60)); src = src.replace(a, b); }
rep('if (hit) hurtEnemy(e);', "if (hit) { globalThis.__HZW = c <= fc ? 'fire' : (sb && c >= f2c) ? 'pincer' : (sa && (f & F_SPA)) ? 'spikeA' : (sb && (f & (F_SPB | F_JET | F_ROD))) ? 'spikeB/jet/rod' : ((sa && laserMask[k]) || (sb && laserMask[k] === 2)) ? 'laser' : crumble[k] === 2 ? 'crumble' : (Math.abs(e.x - (saws[0] ? saws[0].x : 1e9)) < 8 ? 'saw' : 'lantern/saw'); hurtEnemy(e); }");
rep('if (ex * ex + ey * ey < Rt * Rt) hurtEnemy(e);', "if (ex * ex + ey * ey < Rt * Rt) { globalThis.__HZW = 'tesla'; hurtEnemy(e); }");
rep('if (hurtEnemy(e)) { s.on = false; break; }', "globalThis.__HZW = 'shot:' + s.owner + ':' + s.name; if (hurtEnemy(e)) { s.on = false; break; }");
rep('e.hinv = cfg.MON_IFRAMES; e.hp -= cfg.HAZARD_DMG;', "globalThis.__HZN(e, globalThis.__HZW || 'other'); globalThis.__HZW = ''; e.hinv = cfg.MON_IFRAMES; e.hp -= cfg.HAZARD_DMG;");
const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
const PLAN = { plan: ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone'], spots: [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]] };
function run(avoid) {
  const R = { hits: {}, kb: 0, st: {}, types: {}, monT: 0, covT: 0, nearT: 0, chamberT: 0, seeds: 0, entry: {}, detour: [] };
  for (let seed = 1; seed <= SEEDS; seed++) {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); Object.assign(cfg, MUT); cfg.FEATURES.monAvoid = avoid;
    const core = B.createGame(cfg, B.TEXT, seed), G = core.G; G.cycle = CYCLE;
    const bot = makeBot(core, { skill: SKILL, seed, build: PLAN.plan, spots: PLAN.spots });
    globalThis.__HZN = (e, why) => { if (core.room.kind === 'boss1' || core.room.kind === 'boss2') return; R.hits[why] = (R.hits[why] || 0) + 1; if (e.kbT > 0) R.kb++; R.st[e.type + '/st' + e.st] = (R.st[e.type + '/st' + e.st] || 0) + 1; };
    const S = cfg.STEP, T = cfg.TILE, COLS = cfg.COLS;
    const prevK = new Int32Array(core.enemies.length).fill(-1), prevCov = new Uint8Array(core.enemies.length);
    for (let t = 0; t < 900; t += S) {
      G.hearts = cfg.HEARTS; bot(S); core.update(S);
      if (G.state === 'room' && core.room.kind !== 'boss1' && core.room.kind !== 'boss2') {
        R.chamberT += S;
        const pk = Math.floor(core.player.y / T) * COLS + Math.floor(core.player.x / T);
        const ROWS = cfg.ROWS;
        for (let ei = 0; ei < core.enemies.length; ei++) {
          const e = core.enemies[ei];
          if (!e.on || e.type === 'wall') { prevK[ei] = -1; continue; }
          // entries onto covered tiles: why (previous tile uncovered)
          const kNow = Math.floor(e.y / T) * COLS + Math.floor(e.x / T), kp = prevK[ei];
          if (kp >= 0 && kNow !== kp && core.covered(kNow) && !core.covered(kp)) {
            const ch = core.chase; let best = ch[kp], bk = kp; const pc = kp % COLS, pr = (kp / COLS) | 0;
            for (let d = 0; d < 4; d++) { const nc = pc + core.DX[d], nr = pr + core.DY[d], v = ch[nr * COLS + nc]; if (v >= 0 && v < best) { best = v; bk = nr * COLS + nc; } }
            let why = e.kbT > 0 ? 'knockback' : (e.type === 'wraith' ? 'wraith-straight' : (ch[kp] <= 1 && ch[kp] >= 0 ? 'straight(close)' : (bk === kNow ? 'planned' : 'off-plan')));
            const tag = e.type + '/st' + e.st;
            if (why === 'planned') {
              // a route of uncovered tiles from kp to her tile? its length vs the direct one
              const tgt = Math.floor(core.player.y / T) * COLS + Math.floor(core.player.x / T);
              const dist = new Int32Array(COLS * ROWS).fill(-1), q = [kp]; dist[kp] = 0;
              for (let h = 0; h < q.length; h++) { const k = q[h], c = k % COLS, r = (k / COLS) | 0; for (let d = 0; d < 4; d++) { const nc = c + core.DX[d], nr = r + core.DY[d]; if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue; const nk = nr * COLS + nc; if (dist[nk] >= 0 || core.solid(nc, nr) || (nk !== tgt && core.covered(nk))) continue; dist[nk] = dist[k] + 1; q.push(nk); } }
              const direct = Math.abs(tgt % COLS - pc) + Math.abs(((tgt / COLS) | 0) - pr);
              if (core.covered(tgt)) why = 'planned:her tile covered'; else if (dist[tgt] < 0) why = 'planned:no clean route'; else { why = 'planned:clean route exists'; R.detour.push(dist[tgt] - direct); }
            }
            R.entry[why] = (R.entry[why] || 0) + 1; R.entry[why + ' ' + tag] = (R.entry[why + ' ' + tag] || 0) + 1;
          } else if (kp >= 0 && kNow === kp && core.covered(kNow) && !prevCov[ei]) R.entry['tile became covered'] = (R.entry['tile became covered'] || 0) + 1;
          prevK[ei] = kNow; prevCov[ei] = core.covered(kNow) ? 1 : 0;
          R.monT += S; R.types[e.type] = (R.types[e.type] || 0) + S;
          const k = Math.floor(e.y / T) * COLS + Math.floor(e.x / T);
          if (core.covered(k)) { R.covT += S; if (core.covered(pk)) R.nearT += S; }
        }
      }
      if (G.state === 'build' && G.cycle === CYCLE + 1) break;
      if (G.state === 'over') break;
    }
    R.seeds++;
  }
  return R;
}
for (const avoid of [true, false]) {
  const R = run(avoid), tot = Object.values(R.hits).reduce((a, b) => a + b, 0), perMin = (x) => (x / (R.monT / 60)).toFixed(2);
  console.log(JSON.stringify({ build: path.basename(file), cycle: CYCLE, skill: SKILL, monAvoid: avoid, seeds: R.seeds, chamberMin: +(R.chamberT / 60).toFixed(1), monsterMin: +(R.monT / 60).toFixed(1),
    hazHits: tot, hitsPerMonsterMin: +perMin(tot), coveredShare: +(R.covT / Math.max(1e-9, R.monT)).toFixed(3), coveredWhileHerCoveredShare: +(R.nearT / Math.max(1e-9, R.covT)).toFixed(3),
    duringKnockback: R.kb, byCause: Object.entries(R.hits).sort((a, b) => b[1] - a[1]), byTypeState: Object.entries(R.st).sort((a, b) => b[1] - a[1]).slice(0, 8),
    entries: Object.entries(R.entry).filter((e) => e[0].indexOf(' ') < 0 || e[0].startsWith('tile') || e[0].startsWith('planned:')).sort((a, b) => b[1] - a[1]).slice(0, 14),
    cleanDetourExtra: R.detour.length ? [Math.min(...R.detour), R.detour.sort((a, b) => a - b)[R.detour.length >> 1], Math.max(...R.detour)] : [] }));
}

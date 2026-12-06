// tune1 panel: balance.js (216 seeds, full build, good/mid/weak) per candidate; FEATURES merged onto the file's own
const fs = require('fs'), path = require('path'), cp = require('child_process');
const GAME = path.resolve(process.argv[2]), TESTS = path.join(path.dirname(GAME), 'tests');
const html = fs.readFileSync(GAME, 'utf8');
const C = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn CONFIG;')();
const F = (o) => Object.assign({}, C.FEATURES, o);
const CON = { phase3: true, manaCorruption: true, heroNewMoves: true };
const RUNS = [
  ['S0 patchWalls on (all patches)', { FEATURES: F({ patchWalls: true }) }, 1],
  ['S1 + spike Cruelty 4', { FEATURES: F({ patchWalls: true }), CRUELTY: Object.assign({}, C.CRUELTY, { spike: 4 }) }, 1],
  ['S2 + wall patch needs 6 floor tiles', { FEATURES: F({ patchWalls: true }), PATCH_MIN_FLOOR: 6 }, 1],
  ['S4 + wall patch needs 7 floor tiles', { FEATURES: F({ patchWalls: true }), PATCH_MIN_FLOOR: 7 }, 1],
  ['S5 your taps only (Hero strict)', { FEATURES: F({ patchWalls: true }), PATCH_WALL_HERO: false }, 1],
  ['S6 your taps only, 7 floor tiles', { FEATURES: F({ patchWalls: true }), PATCH_WALL_HERO: false, PATCH_MIN_FLOOR: 7 }, 1],
  ['S3 tar / glyph only (spike strict)', { FEATURES: F({ patchWalls: true }), PATCH_WALL_TYPES: ['tar', 'glyph'] }, 1],
  ['K0 content on', { FEATURES: F(CON) }, 1],
  ['K1 content on, phase-3 HP 12', { FEATURES: F(CON), HERO_HP_P3: 12 }, 1],
  ['K2 content on, survive 15 s', { FEATURES: F(CON), CRUMBLE_SURVIVE: 15 }, 1],
  ['K3 content on, phase 3 from cycle 2 (cycle 1)', { FEATURES: F(CON), P3_FROM: 2 }, 1],
  ['K3b content on, phase 3 from cycle 2 (cycle 2)', { FEATURES: F(CON), P3_FROM: 2 }, 2],
  ['K0b content on (cycle 2)', { FEATURES: F(CON) }, 2],
  ['K4 cycle 2, Smite only (phase 3 off)', { FEATURES: F({ heroNewMoves: true, manaCorruption: true }) }, 2],
  ['K5 cycle 2, phase 3 only (moves off)', { FEATURES: F({ phase3: true }) }, 2],
  ['K6 cycle 2, content on, phase-3 HP 12', { FEATURES: F(CON), HERO_HP_P3: 12 }, 2],
  ['K7 cycle 2, content on, HP 12, Smite every 7 s', { FEATURES: F(CON), HERO_HP_P3: 12, SMITE_GAP: 7 }, 2],
  ['K8 cycle 2, content on, HP 12, Smite from cycle 3', { FEATURES: F(CON), HERO_HP_P3: 12, SMITE_FROM: 3 }, 2],
  ['K9 cycle 3, content on, HP 12, Smite from cycle 3', { FEATURES: F(CON), HERO_HP_P3: 12, SMITE_FROM: 3 }, 3],
  ['B1 shipped (cycle 3 reference)', {}, 3],
  ['K10 cycle 3, one new thing per cycle (HP 12, Smite 4, Fan 5)', { FEATURES: F(CON), HERO_HP_P3: 12, SMITE_FROM: 4, FAN_FROM: 5 }, 3],
  ['K11 cycle 4, one new thing per cycle (HP 12, Smite 4, Fan 5)', { FEATURES: F(CON), HERO_HP_P3: 12, SMITE_FROM: 4, FAN_FROM: 5 }, 4],
  ['B2 shipped (cycle 4 reference)', {}, 4],
  ['T2 soft content on (cycle 2)', { FEATURES: F(CON) }, 2],
  ['T3 soft content on (cycle 3)', { FEATURES: F(CON) }, 3],
  ['T4 soft content on (cycle 4)', { FEATURES: F(CON) }, 4],
  ['U2 shipped now (cycle 2)', {}, 2],
  ['U3 shipped now (cycle 3)', {}, 3],
  ['U4 shipped now (cycle 4)', {}, 4],
  ['B0 shipped (cycle 2 reference)', {}, 2]
];
const only = process.argv[3] ? process.argv[3].split(',') : null;
for (const [name, mut, cyc] of RUNS) {
  if (only && !only.some((k) => name.startsWith(k + ' '))) continue;
  const t0 = Date.now();
  const out = cp.execFileSync(process.execPath, [path.join(TESTS, 'balance.js'), GAME, '216'], { env: Object.assign({}, process.env, { ONLY: 'full', SKILLS: '', SEED0: '0', CYCLE: String(cyc), MUT: JSON.stringify(mut), NOTEST: '1' }), encoding: 'utf8', maxBuffer: 1 << 26 });
  const rows = out.split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l));
  console.log(name + ' | ' + rows.map((r) => r.skill + ' ' + r.clearedPer12 + ' clears, ' + r.bossRestartsPerRun + ' restarts, yours ' + r.yoursShare).join(' | ') + ' | ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s');
}

// Balance measurement (batch 7c). Usage: node tests/balance.js [index.html] [seeds]
// Plays cycle 1 with bots at 3 skills on two builds and prints the numbers the owner's targets use.
// Measurement only: no PASS/FAIL here; run.js holds the checks.
const fs = require('fs');
const path = require('path');
const { makeBot } = require('./bot.js');
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
const SEEDS = +(process.argv[3] || 12);
// MUT='{"KEY":value}' tries CONFIG values without editing the game; ONLY=full skips the light build
const SEED0 = +(process.env.SEED0 || 0);
const MUT = process.env.MUT ? JSON.parse(process.env.MUT) : {};
// CYCLE=n measures cycle n's climb (ranger (n-1) % 5) instead of cycle 1
const CYCLE = +(process.env.CYCLE || 1);
const html = fs.readFileSync(file, 'utf8');
const coreSrc = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
const BASE = new Function(coreSrc + '\nreturn { CONFIG, TEXT, createGame };')();
// 7d3: the signature traps are Hero counters too
const COUNTERS = { ispike: 1, prism: 1, prismball: 1, crusader: 1, gust: 1, riptide: 1, rod: 1, vine: 1, charm: 1, flamejet: 1 };
// who dealt a hit: your pieces, Hero counters, fire, or the Hero himself (boss)
function bucket(owner, name) {
  if (name === 'fire') return 'fire';
  if (name === 'holy' || name === 'ring') return 'boss';
  if (owner === 'hero' || COUNTERS[name]) return 'counter';
  return 'yours';
}
const BUILDS = {
  light: { plan: ['spike', 'turret', 'skeleton', 'tar'] },
  full: { plan: ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone'], spots: [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]] }
};
function play(skill, seed, build) {
  const cfg = JSON.parse(JSON.stringify(BASE.CONFIG)); Object.assign(cfg, MUT);
  const core = BASE.createGame(cfg, BASE.TEXT, seed), G = core.G;
  G.cycle = CYCLE;
  // exact3: NOSD=1 plays the bot without the planned spike dash (the bot before 2026-12-15 22:52), for comparison
  const bot = makeBot(core, { skill, seed, build: BUILDS[build].plan, spots: BUILDS[build].spots, noSpikeDash: !!process.env.NOSD });
  const out = { cleared: false, died: '', hits: { yours: 0, counter: 0, fire: 0, boss: 0 }, bossRestarts: 0, cruelty: 0, chamberHits: 0, time: 0, bossHitsIn: 0 };
  G.onDamage = (owner, name) => { const b = bucket(owner, name); const inBoss = core.room.kind === 'boss1' || core.room.kind === 'boss2'; if (inBoss) out.bossHitsIn++; else out.hits[b]++; if (inBoss && b === 'boss') out.hits.boss++; };
  G.onEvent = (ev) => { if (ev === 'lock') out.cruelty = G.cruelty; if (ev === 'over') out.died = G.lastSrc + ':' + G.lastName + '@' + G.ci + (core.room.counter ? '/' + core.room.counter : ''); };
  const S = cfg.STEP;
  for (let t = 0; t < 900; t += S) {
    bot(S); core.update(S);
    if (G.state === 'build' && G.cycle === CYCLE + 1) { out.cleared = true; out.time = t; break; }
    if (G.state === 'over') break;
  }
  out.bossRestarts = G.stats.bossDeaths; out.reachedBoss = G.stats.bossDeaths > 0 || G.ci >= 4;
  out.hazKills = G.stats.hazKills; out.kills = G.stats.kills;
  return out;
}
// Test on Hero: average dummy hits per room of the same builds
function testOnHero(build) {
  let sum = 0, n = 0;
  for (let seed = 1; seed <= 4; seed++) {
    const core = BASE.createGame(JSON.parse(JSON.stringify(BASE.CONFIG)), BASE.TEXT, seed), G = core.G;
    const bot = makeBot(core, { skill: 'good', seed, build: BUILDS[build].plan, spots: BUILDS[build].spots, noLock: true });
    core.update(1 / 60);
    for (let i = 0; i < 2000 && !(G.state === 'build' && core._botDone); i++) { bot(1 / 60); core.update(1 / 60); core._botDone = bot.done; }
    for (let room = 0; room < G.nRooms; room++) {
      G.buildRoom = room; core.startTest();
      if (G.state !== 'test') continue;
      let k = 0; while (G.state === 'test' && k++ < 60 * 12) core.update(1 / 60);
      sum += G.testHits; n++;
      G.cardT = 1; core.input.confirm = true; core.update(1 / 60);
    }
  }
  return n ? sum / n : 0;
}
const rows = [];
for (const build of Object.keys(BUILDS)) {
  if (process.env.ONLY && build !== process.env.ONLY) continue;
  for (const skill of (process.env.SKILLS ? process.env.SKILLS.split(',') : ['good', 'mid', 'weak'])) {
    const rs = [];
    for (let seed = 1 + SEED0; seed <= SEEDS + SEED0; seed++) rs.push(play(skill, seed, build));
    const h = { yours: 0, counter: 0, fire: 0, boss: 0 };
    for (const r of rs) for (const k in h) h[k] += r.hits[k];
    const chamber = h.yours + h.counter + h.fire;
    const per12 = (x) => +(x * 12 / SEEDS).toFixed(1);
    rows.push({ build, skill, clearedPer12: per12(rs.filter(r => r.cleared).length), bossRestartsPerRun: +(rs.reduce((a, r) => a + r.bossRestarts, 0) / SEEDS).toFixed(2), reachedBoss1: rs.filter(r => r.reachedBoss).length,
      yoursShare: chamber ? Math.round(h.yours / chamber * 100) + '%' : '-', counterShare: chamber ? Math.round(h.counter / chamber * 100) + '%' : '-',
      fireShare: chamber ? Math.round(h.fire / chamber * 100) + '%' : '-', bossHitsPerRun: +(rs.reduce((a, r) => a + r.bossHitsIn, 0) / SEEDS).toFixed(1), cruelty: Math.round(rs.reduce((a, r) => a + r.cruelty, 0) / SEEDS),
      timeouts: rs.filter(r => !r.cleared && !r.died).length, avgTime: Math.round(rs.filter(r => r.cleared).reduce((a, r) => a + r.time, 0) / Math.max(1, rs.filter(r => r.cleared).length)),
      deathsTop: Object.entries(rs.filter(r => r.died).reduce((m, r) => { const k = r.died.split('@')[0]; m[k] = (m[k] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0] + ' ' + e[1]).join(', ') });
  }
}
for (const r of rows) console.log(JSON.stringify(r));
if (!process.env.NOTEST) for (const build of Object.keys(BUILDS)) console.log('TEST-ON-HERO ' + build + ': ' + testOnHero(build).toFixed(1) + ' hits per room (10 s)');

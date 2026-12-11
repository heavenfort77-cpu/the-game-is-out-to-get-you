// Minions vs traps: gh1 as built against gh1 with minions immune to every trap (hurtEnemy refused), same bots and seeds.
// Per variant and skill: clears of cycle 1, deaths, her hits by cause with the game's tell for each hit, minion fates.
// Usage: node minion_fair.js <index.html> [seeds]
const fs = require('fs'), path = require('path');
const FILE = process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html'), N = +process.argv[3] || 24, S0 = 500;
const { makeBot } = require(path.join(path.dirname(FILE), 'tests/bot.js'));
const src0 = fs.readFileSync(FILE, 'utf8');
const core = (html) => new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const HOOK = '  function hurtEnemy(e) {\n';
if (src0.split(HOOK).length !== 2) throw new Error('hurtEnemy not found once');
const VARIANTS = { asBuilt: core(src0), immune: core(src0.replace(HOOK, HOOK + '    return false;\n')), tough: core(src0) };
const MUTS = { tough: (cfg) => { cfg.SKEL_HP = 6; cfg.WRAITH_HP = 4; } };
const ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
const MON = { skeleton: 1, wraith: 1, imp: 1, bone: 1, crusader: 1, summoner: 1, drone: 1, charm: 1, grabber: 1, herder: 1, wall: 1 };
const spots = [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]];
const build = ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone', 'wraith', 'summoner'];
const med = (a) => { if (!a.length) return '-'; const b = a.slice().sort((x, y) => x - y); return b[b.length >> 1].toFixed(2); };
for (const [vn, B] of Object.entries(VARIANTS)) for (const skill of ['good', 'mid', 'weak']) {
  if (ONLY.length && !ONLY.includes(vn)) continue;
  let clears = 0, deaths = 0, kills = 0, hazKills = 0, monHits = 0, allHits = 0, t1 = 0;
  const cause = {}, deathBy = {}, fate = {};
  for (let s = 1; s <= N; s++) {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = 1 / 60; for (const k of ['scenes', 'tutorial', 'taunts']) cfg.FEATURES[k] = false; if (MUTS[vn]) MUTS[vn](cfg);
    const c = B.createGame(cfg, B.TEXT, s + S0), G = c.G; G.tutOn = false; c.startBuild();
    const bot = makeBot(c, { skill, seed: s + S0, build, spots });
    G.onDamage = (owner, name, tell) => { allHits++; const k = (MON[name] ? 'MON ' : '') + name; (cause[k] = cause[k] || []).push(+tell || 0); if (MON[name]) monHits++; };
    let dead = ''; const was = c.enemies.map((e) => e.on), typ = c.enemies.map((e) => e.type); let hk = 0, kk = 0, rv = c.room.version;
    G.onEvent = (e) => { if (e === 'over') dead = G.lastName + ''; };
    let t = 0;
    for (; t < 900; t += cfg.STEP) {
      bot(cfg.STEP); c.update(cfg.STEP);
      const hkNow = G.stats.hazKills, trap = hkNow > hk; hk = hkNow; const kNow = G.stats.kills, killed = kNow > kk; kk = kNow; const moved = c.room.version !== rv; rv = c.room.version;
      for (let i = 0; i < c.enemies.length; i++) { const e = c.enemies[i]; if (was[i] && !e.on && G.state === 'room') { const k = typ[i] + (moved || !killed ? ':left' : trap ? ':trap' : ':her'); fate[k] = (fate[k] || 0) + 1; } was[i] = e.on; typ[i] = e.type; }
      if (G.cycle >= 2) { clears++; break; }
      if (G.state === 'over' || dead) { deaths++; deathBy[dead] = (deathBy[dead] || 0) + 1; break; }
    }
    t1 += t; kills += G.stats.kills; hazKills += G.stats.hazKills;
  }
  const rows = Object.entries(cause).sort((a, b) => b[1].length - a[1].length).slice(0, 7).map(([k, v]) => k + ' ' + v.length + ' (tell ' + med(v) + ' s, <0.4 s ' + Math.round(100 * v.filter((x) => x < 0.4).length / v.length) + '%)');
  console.log([vn, skill, 'clears ' + clears + '/' + N, 'deaths ' + deaths, 'her hits/climb ' + (allHits / N).toFixed(1), 'minion hits/climb ' + (monHits / N).toFixed(1),
    'minions killed/climb ' + (kills / N).toFixed(1) + ' (by traps ' + Math.round(100 * hazKills / Math.max(1, kills)) + '%)', 'died to ' + JSON.stringify(deathBy)].join(' | '));
  console.log('   hits: ' + rows.join('; '));
  console.log('   gone (per climb): ' + Object.entries(fate).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => k + ' ' + (v / N).toFixed(1)).join(', '));
}

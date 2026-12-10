// f1 crowd: how often characters overlap in real play (the suite's bot, full build), crowd on and off: share of room time with at least
// one pair of moving characters (monsters, her, the Hero) nearer than 10 px, mean such pairs; plus climbs cleared and monsters that died
// to traps. Usage: node tools/f1/crowd_probe.js [seeds]
const fs = require('fs'), path = require('path'), { makeBot } = require('../../builds/e4b/tests/bot.js');
const html = fs.readFileSync(process.argv[3] || path.join(__dirname, '../../builds/e4b/index.html'), 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const N = +(process.argv[2] || 24);
for (const on of [false, true]) {
  let tot = 0, bad = 0, pairs = 0, clr = 0, haz = 0, you = 0, kills = 0;
  for (let seed = 1; seed <= N; seed++) for (const skill of ['good', 'mid']) {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.FEATURES.crowd = on;
    const c = B.createGame(cfg, B.TEXT, seed), G = c.G, bot = makeBot(c, { skill, seed });
    for (let t = 0; t < 400; t += cfg.STEP) {
      bot(cfg.STEP); c.update(cfg.STEP);
      if (G.state === 'over' || (G.state === 'build' && G.cycle === 2)) { if (G.cycle === 2) clr++; break; }
      if (G.state !== 'room') continue;
      const m = c.enemies.filter((e) => e.on && e.type !== 'wall' && !(e.type === 'grabber' && e.st === 3));
      let n = 0, y = 0;
      for (let i = 0; i < m.length; i++) { if (Math.hypot(m[i].x - c.player.x, m[i].y - c.player.y) < 10) { n++; y = 1; } for (let j = i + 1; j < m.length; j++) if (Math.hypot(m[i].x - m[j].x, m[i].y - m[j].y) < 10) n++; }
      tot++; pairs += n; if (n) bad++; you += y;
    }
    haz += c.G.stats.hazKills || 0; kills += c.G.stats.kills;
  }
  console.log('crowd ' + (on ? 'on ' : 'off') + ': overlap ' + (100 * bad / tot).toFixed(1) + '% of room time, ' + (pairs / tot).toFixed(3) + ' pairs mean; on her ' + (100 * you / tot).toFixed(1) + '%; cleared ' + clr + ' of ' + 2 * N + '; kills ' + kills + ', by traps ' + haz);
}

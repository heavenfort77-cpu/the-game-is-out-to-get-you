// bots on the prototype: node proto/reclaim/test.js [seeds]. For each dungeon: no power taken against the powers taken after rooms 2 and 4
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../../builds/e4b/'), patch = require('./core_patch.js'), { makeBot } = require(R + 'tests/bot.js');
const src = patch(fs.readFileSync(R + 'index.html', 'utf8')), B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')(), rcStart = new Function('return ' + patch.start)();
const N = +process.argv[2] || 24, SETS = [{ spike: 1, lantern: 1, turret: 1 }, { spike: 3, lantern: 0, turret: 0 }, { spike: 0, lantern: 3, turret: 0 }, { spike: 0, lantern: 0, turret: 3 }, { spike: 2, lantern: 2, turret: 2 }, { spike: 3, lantern: 3, turret: 0 }, { spike: 0, lantern: 0, turret: 0 }];
for (const n of SETS) for (const skill of ['good', 'mid']) for (const mode of ['none', 'take']) {
  let deaths = 0, win = 0, boss = 0, bossN = 0, hitsA = 0, hitsB = 0, secs = 0, stuck = 0, traps = 0;
  for (let seed = 1; seed <= N; seed++) {
    const c = rcStart(B.createGame, B.CONFIG, B.TEXT, seed, n), G = c.G, bot = makeBot(c, { skill, seed }), S = c.cfg.STEP, keys = Object.keys(n).filter((k) => n[k]).sort((a, b) => n[b] - n[a]);
    if (G.state !== 'room' || G.ci !== 0) throw new Error('start ' + G.state);
    for (let r = 0; r < 2; r++) traps += c.layouts[r].np - 2;
    let took = 0, done = false, d = 0;
    G.onDamage = () => { if (G.ci < 2) hitsA++; else if (G.ci < 4) hitsB++; };
    for (let t = 0; t < 900 && !done; t += S) {
      bot(S); c.update(S); secs += S; if (G.ci === 4 && G.state === 'room') boss += S;
      if (mode === 'take' && took < keys.length && G.ci >= (took + 1) * 2) { c.rc[keys[took]] = n[keys[took]]; took++; }
      if (G.state === 'over' || (G.state === 'card' && G.cardNext === 'retry')) { d++; c.goNext('retry'); if (G.state !== 'room') throw new Error('retry ' + G.state); if (d > 30) break; }
      else if (G.state === 'card') { done = true; win++; bossN++; }
    }
    deaths += d; if (!done && d <= 30) stuck++;
  }
  console.log(JSON.stringify(n).replace(/"/g, ''), skill, mode, 'deaths/run', (deaths / N).toFixed(2), 'won', win + '/' + N, 'stuck', stuck, 'traps placed', (traps / N / 2).toFixed(1), 'hits rooms 1-2', (hitsA / N).toFixed(1), 'rooms 3-4', (hitsB / N).toFixed(1), 'boss s', bossN ? (boss / N).toFixed(0) : '-', 'total s', (secs / N).toFixed(0));
}

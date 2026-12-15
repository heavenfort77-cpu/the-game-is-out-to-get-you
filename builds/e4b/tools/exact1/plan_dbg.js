// probe: good bot with the planner; at each spike hit: where she is, the planner's last move and when, her tile and the game's spike phase
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require('/home/claude/the-game-is-out-to-get-you/builds/e4b/tests/bot.js');
const plan = ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone'], spots = [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]];
let shown = 0;
for (let seed = 0; seed < 12 && shown < 6; seed++) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)), c = B.createGame(cfg, B.TEXT, seed), G = c.G, p = c.player, T = cfg.TILE;
  const pu = { n: 0 }; const bot = makeBot(c, { skill: 'good', seed, build: plan, spots, planUsed: pu });
  const trail = [];
  G.onDamage = (o, name) => { if ((name === 'spike' || name === 'ispike') && shown < 6) { shown++;
    const tc = Math.floor(p.x / T), tr = Math.floor(p.y / T);
    console.log(JSON.stringify({ seed, name, t: +c.room.t.toFixed(2), tile: [tc, tr], px: [+p.x.toFixed(1), +p.y.toFixed(1)], dashCd: +p.dashCd.toFixed(2), planN: pu.n, trail: trail.slice(-8) })); } };
  const S = cfg.STEP; let lastN = 0;
  for (let t = 0; t < 900; t += S) {
    bot(S);
    if (pu.n !== lastN) { lastN = pu.n; const nc = Math.floor(p.x / T) + Math.sign(c.input.mx), nr = Math.floor(p.y / T) + Math.sign(c.input.my), nf = c.flagsAt(nc, nr), F = c.F;
      const st = []; for (let k = 1; k <= 4; k++) { const tt = c.room.t + k * 0.05; st.push(((nf & F.SPA) ? c.spikeState(tt, 0) : '-') + '/' + ((nf & F.SPB) ? c.spikeState(tt, cfg.COUNTER_OFFSET) : '-')); }
      trail.push([+c.room.t.toFixed(2), Math.floor(p.x / T), Math.floor(p.y / T), c.input.mx, c.input.my, c.input.dash ? 'D' : '', st.join(' '), cfg.BEAT, cfg.SPIKE_WARN]); if (trail.length > 40) trail.shift(); }
    c.update(S);
    if (G.state === 'over' || (G.state === 'build' && G.cycle === 2)) break;
  }
}

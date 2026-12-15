// probe: good bot, full build, cycle 1, 72 seeds; on every hit by hero:ispike log: phase in the beat (his), dashCd, on her/his tile,
// the bot's last spikeDash verdict, how long she had been standing still, and where she came from (0.5 s ago tile)
const fs = require('fs'), path = require('path');
const html = fs.readFileSync(process.argv[2], 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require('/home/claude/the-game-is-out-to-get-you/builds/e4b/tests/bot.js');
const skill = process.argv[3] || 'good', N = +(process.argv[4] || 72);
const plan = ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone'], spots = [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]];
const tally = {}; const ex = [];
for (let seed = 0; seed < N; seed++) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)), c = B.createGame(cfg, B.TEXT, seed), G = c.G, p = c.player;
  const dbg = [];
  const bot = makeBot(c, { skill, seed, build: plan, spots, debug: dbg });
  const hist = []; let still = 0;
  G.onDamage = (owner, name) => {
    if (name !== 'ispike') return;
    const T = cfg.TILE, f = c.flagsAt(Math.floor(p.x / T), Math.floor(p.y / T)), ph = c.beatPh(c.room.t, cfg.COUNTER_OFFSET);
    let sd = null; for (let i = dbg.length - 1; i >= 0 && i > dbg.length - 400; i--) if (dbg[i][0] === 'spikeDash') { sd = dbg[i]; break; }
    const h = hist[Math.max(0, hist.length - 30)] || [p.x, p.y];
    const cameFromSpike = !!(c.flagsAt(Math.floor(h[0] / T), Math.floor(h[1] / T)) & (c.F.SPA | c.F.SPB));
    const k = (p.dashCd > 0 ? 'dashCD' : 'dashReady') + ' still' + (still > 0.3 ? '>0.3' : '<0.3') + ' cameFrom' + (cameFromSpike ? 'Spike' : 'Clear') + ' lastSD ' + (sd ? (sd[1] ? 'spk' : 'nospk') + (sd[2] >= 1 ? '+walkHit' : '') + (sd[3] >= 1 ? '+badLand' : '') : 'none');
    tally[k] = (tally[k] || 0) + 1;
    if (ex.length < 6) ex.push({ seed, t: +c.room.t.toFixed(2), ph: +ph.toFixed(2), dashCd: +p.dashCd.toFixed(2), still: +still.toFixed(2), sd });
  };
  const S = cfg.STEP;
  for (let t = 0; t < 900; t += S) {
    bot(S); const x0 = p.x, y0 = p.y; c.update(S);
    if (Math.abs(p.x - x0) + Math.abs(p.y - y0) < 0.2) still += S; else still = 0;
    hist.push([p.x, p.y]); if (hist.length > 60) hist.shift(); if (dbg.length > 2000) dbg.splice(0, 1000);
    if (G.state === 'build' && G.cycle === 2) break; if (G.state === 'over') break;
  }
}
console.log(skill + ' ispike hits by context: ' + JSON.stringify(tally, null, 1)); for (const e of ex) console.log(JSON.stringify(e));

// exact3 referee: for every Inverted Spike room a bot meets (cycle 1, full build, as balance.js), at the moment she enters: is there a
// route from the entry to the tile before the exit that is never on a raised spike (hers or his) or in the fire? Time-expanded search,
// 0.05 s steps: wait, walk one tile (4-way, 0.20 s, slower than her 0.188 s), dash 3 tiles in a line (0.20 s, no harm, 1.5 s cooldown).
// Enemies, turrets and lasers are left out: this judges the spikes only. Compared with what the bot did in that room.
// Usage: node referee.js game.html [skill] [seeds] [NOSD]
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require('/home/claude/the-game-is-out-to-get-you/builds/e4b/tests/bot.js');
const VAR = JSON.parse(process.env.VAR || '{}'), skill = process.argv[3] || 'good', N = +(process.argv[4] || 72), NOSD = !!process.argv[5];
const plan = ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone'], spots = [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]];
function referee(c, cfg, X) {
  X = X || {};
  const T = cfg.TILE, COLS = cfg.COLS, ROWS = cfg.ROWS, NT = COLS * ROWS, F = c.F, BB = F.SPB | (F.JET || 0) | (F.ROD || 0);
  const DT = 0.05, STEPS = 600, CD = 30, W = 4, t0 = c.room.t, off = cfg.COUNTER_OFFSET;
  const flags = new Int32Array(NT), sol = new Uint8Array(NT);
  for (let k = 0; k < NT; k++) { const cc = k % COLS, r = (k / COLS) | 0; flags[k] = c.flagsAt(cc, r); sol[k] = c.solid(cc, r) && !(flags[k] & F.EXIT) && !(X.side && (flags[k] & F.SIDE)) ? 1 : 0; }
  const safe = (k, n) => { if (sol[k]) return false; const t = t0 + n * DT, f = flags[k], cc = k % COLS;
    if (!X.noA && (f & F.SPA) && c.spikeState(t, 0) === 2) return false; if (!X.noB && (f & BB) && c.spikeState(t, off) === 2) return false; if (!X.noFire && cc <= c.fireCol(t)) return false; return true; };
  const S = NT * (CD + 1), reach = [];
  for (let n = 0; n <= STEPS; n++) reach.push(new Uint8Array(S));
  const start = 6 * COLS + 1; reach[0][start * (CD + 1)] = 1;
  const goal = (k) => (k % COLS) >= COLS - 2 && (((k / COLS) | 0) === 5 || ((k / COLS) | 0) === 6);
  const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let n = 0; n < STEPS; n++) {
    const R = reach[n];
    for (let s = 0; s < S; s++) {
      if (!R[s]) continue;
      const k = (s / (CD + 1)) | 0, cd = s % (CD + 1), cc = k % COLS, r = (k / COLS) | 0;
      if (goal(k)) return { ok: true, t: +(n * DT).toFixed(2) };
      const cdn = (m) => Math.max(0, cd - m);
      if (safe(k, n + 1)) reach[n + 1][k * (CD + 1) + cdn(1)] = 1;
      for (const [dx, dy] of D4) {
        const c2 = cc + dx, r2 = r + dy; if (c2 < 0 || r2 < 0 || c2 >= COLS || r2 >= ROWS) continue;
        const k2 = r2 * COLS + c2; if (sol[k2] || n + W > STEPS) continue;
        if (safe(k, n + 1) && safe(k, n + 2) && safe(k2, n + 3) && safe(k2, n + 4)) reach[n + W][k2 * (CD + 1) + cdn(W)] = 1;
        if (cd === 0) {
          let ok = true, kk = k; for (let j = 1; j <= 3; j++) { const c3 = cc + dx * j, r3 = r + dy * j; if (c3 < 0 || r3 < 0 || c3 >= COLS || r3 >= ROWS || sol[r3 * COLS + c3]) { ok = false; break; } kk = r3 * COLS + c3; }
          if (ok && safe(kk, n + W + 1)) reach[n + W][kk * (CD + 1) + (CD - W)] = 1;
        }
      }
    }
  }
  return { ok: false };
}
const res = { rooms: 0, route: 0, noRoute: 0, botHitRoute: 0, botHitNoRoute: 0, botDiedRoute: 0, botDiedNoRoute: 0 }, ex = [];
for (let seed = 0; seed < N; seed++) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)), c = B.createGame(cfg, B.TEXT, seed), G = c.G;
  const bot = makeBot(c, { skill, seed, build: plan, spots, noSpikeDash: NOSD });
  let cur = null;
  G.onDamage = (o, name) => { if (cur && name === 'ispike') cur.hits++; };
  const close = () => { if (!cur) return; if (cur.ok) { res.route++; if (cur.hits) res.botHitRoute++; if (cur.died) res.botDiedRoute++; } else { res.noRoute++; if (cur.hits) res.botHitNoRoute++; if (cur.died) res.botDiedNoRoute++; } if (ex.length < 8 && !cur.ok) ex.push({ seed, ci: cur.ci }); cur = null; };
  let lastVer = -1; const S = cfg.STEP;
  for (let t = 0; t < 900; t += S) {
    bot(S); c.update(S);
    if (G.state === 'room' && c.room.version !== lastVer && c.room.t < 0.1) {
      lastVer = c.room.version; close();
      if (c.room.counter === 'ispike') { res.rooms++; const r = referee(c, cfg, VAR); cur = { ok: r.ok, hits: 0, died: false, ci: G.ci }; }
    }
    if (G.state === 'over') { if (cur) cur.died = true; close(); break; }
    if (G.state === 'build' && G.cycle === 2) break;
  }
  close();
}
console.log(skill + (NOSD ? ' (old bot)' : ' (new bot)') + ' ' + JSON.stringify(res)); if (ex.length) console.log('no route: ' + JSON.stringify(ex));

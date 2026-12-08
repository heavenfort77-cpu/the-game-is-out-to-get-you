// P3 probe (2026-12-08, tools only): perf1 phase 3 "bot slashing 0 times". Plays the perf gate's phase 3 fight (lantern-only dungeon,
// boss2, good bot seed 1, hearts and his HP held, p3T held, startPhase3, 6 s settle + 20 s window) in node at STEP, over game seeds.
// Per run: slashes in the window, holes, and when slashes stay 0: her tile, his tile, the bot's last move, whether a 4-way path from her
// to him exists over floor that is not a hole (holes are not walls in the game: solid() ignores crumble; a hole hurts on contact).
// Usage: node tools/p3/phase3_probe.js [game.html] [runs] [botFile]
const fs = require('fs'), path = require('path');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html'));
const RUNS = +(process.argv[3] || 12);
const { makeBot } = require(path.resolve(process.argv[4] || path.join(__dirname, '../../builds/e4b/tests/bot.js')));
const html = fs.readFileSync(file, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
console.log('testing ' + file + ' sha256 ' + require('crypto').createHash('sha256').update(html).digest('hex').slice(0, 12));
const S = 1 / 60;
function passCard(core) { while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(S); } }
function holeFreePath(core) {
  const C = core.cfg.COLS, R = core.cfg.ROWS, T = 16, p = core.player, h = core.hero;
  const s = Math.floor(p.y / T) * C + Math.floor(p.x / T), g = Math.floor(h.y / T) * C + Math.floor(h.x / T);
  const seen = new Uint8Array(C * R), q = [s]; seen[s] = 1;
  for (let i = 0; i < q.length; i++) {
    const k = q[i]; if (k === g) return true;
    const c = k % C, r = (k / C) | 0;
    for (let d = 0; d < 4; d++) {
      const nc = c + core.DX[d], nr = r + core.DY[d], nk = nr * C + nc;
      if (nc < 0 || nr < 0 || nc >= C || nr >= R || seen[nk] || core.solid(nc, nr) || core.crumble[nk] === 2) continue;
      seen[nk] = 1; q.push(nk);
    }
  }
  return false;
}
let zero = 0;
for (let seed = 1; seed <= RUNS; seed++) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = S;
  const core = B.createGame(cfg, B.TEXT, seed), G = core.G;
  core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
  for (let room = 0; room < G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
  core.lockBuild(); passCard(core);
  let j = 0; while (core.chambers[j].kind !== 'boss2') j++;
  for (let k = 0; k < 3000 && core.room.kind !== 'boss2'; k++) {
    G.ci = j - 1; G.tut = -1; G.tutOn = false; core.player.x = 25.5 * 16; core.player.y = 6 * 16;
    core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false;
    core.update(S); passCard(core);
  }
  const bot = makeBot(core, { skill: 'good', seed: 1 });
  const step = () => { bot(S); core.update(S); if (G.state === 'room') { G.hearts = cfg.HEARTS; core.hero.hp = 1e9; if (core.hero.phase === 3) core.hero.p3T = 0; } };
  core.hero.ringT = 0; core.startPhase3();
  // the page settles a variable number of frames before the window (frame timing); spread that here by seed
  const settle = 360 + (seed * 37) % 60;
  for (let i = 0; i < settle; i++) step();
  const sl0 = core.player.slashId, track = [];
  for (let i = 0; i < 1200; i++) { step(); if (i % 120 === 0) track.push(Math.floor(core.player.x / 16) + ',' + Math.floor(core.player.y / 16)); }
  const sl = core.player.slashId - sl0, holes = core.crumble.reduce((a, v) => a + (v === 2 ? 1 : 0), 0);
  const free = holeFreePath(core), p = core.player, h = core.hero;
  if (sl === 0) zero++;
  console.log('seed ' + seed + ' settle ' + settle + ' state ' + G.state + ' phase ' + h.phase + ' holes ' + holes + ' slashes ' + sl +
    (sl === 0 ? ' | her ' + Math.floor(p.x / 16) + ',' + Math.floor(p.y / 16) + ' him ' + Math.floor(h.x / 16) + ',' + Math.floor(h.y / 16) + ' hole-free path ' + free + ' her tiles every 2 s ' + track.join(' ') : ''));
}
console.log('slashes 0 in ' + zero + ' of ' + RUNS + ' runs');

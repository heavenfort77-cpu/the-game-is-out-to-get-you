// P5 probe (2026-12-08, tools only): game-code allocation per game second in the cycle 3 throne fight, in node (same V8 sampling heap
// profiler as the perf gate, fixed STEP, no browser). Setup as tools/probe_a1/perf_cycle3_probe.js: cycle 3, lantern-only dungeon, boss2,
// good bot seed 1, hearts / HP / p3T held. 6 s settle, then 20 s sampled. Prints bytes per game second by function (core code only: the
// core runs from new Function, so its frames have no url; the bot's frames are left out).
// Usage: node tools/p5/alloc_node.js [game.html] [phase 2|3] [interval bytes]
const fs = require('fs'), path = require('path'), inspector = require('inspector');
const file = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html')), PH = +(process.argv[3] || 2), IV = +(process.argv[4] || 64);
const { makeBot } = require(path.join(__dirname, '../../builds/e4b/tests/bot.js'));
const html = fs.readFileSync(file, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const S = 1 / 60;
function passCard(core) { while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(S); } }
const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = S;
const core = B.createGame(cfg, B.TEXT, 414964830), G = core.G;
G.cycle = 3; G.state = 'build'; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
for (let room = 0; room < G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
core.lockBuild(); passCard(core);
let j = 0; while (core.chambers[j].kind !== 'boss2') j++;
for (let k = 0; k < 3000 && core.room.kind !== 'boss2'; k++) {
  G.ci = j - 1; G.tut = -1; G.tutOn = false; core.player.x = 25.5 * 16; core.player.y = 6 * 16;
  core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false;
  core.update(S); passCard(core);
}
const bot = makeBot(core, { skill: 'good', seed: 1 });
let sm = 0;
const step = () => { bot(S); core.update(S); if (core.hero.smOn === 2) sm++; if (G.state === 'room') { G.hearts = cfg.HEARTS; core.hero.hp = 1e9; if (core.hero.phase === 3) core.hero.p3T = 0; } };
core.hero.ringT = 0; if (PH === 3) core.startPhase3();
for (let i = 0; i < 360; i++) step();
const ses = new inspector.Session(); ses.connect();
const post = (m, p) => new Promise((res, rej) => ses.post(m, p || {}, (e, r) => e ? rej(e) : res(r)));
(async () => {
  await post('HeapProfiler.enable');
  await post('HeapProfiler.startSampling', { samplingInterval: IV });
  if (process.env.MARK) console.log('=== WINDOW START');
  for (let i = 0; i < 1200; i++) step();
  if (process.env.MARK) console.log('=== WINDOW END');
  const prof = (await post('HeapProfiler.stopSampling')).profile;
  // a builtin (scriptId 0: Math.hypot, floor ...) is charged to its first JS caller; then only core frames (no url) count
  const nodes = {}, up = {}; (function idx(n, par) { nodes[n.id] = n; up[n.id] = par; (n.children || []).forEach((c) => idx(c, n)); })(prof.head, null);
  const by = {}; let tot = 0;
  for (const s of prof.samples) { let n = nodes[s.nodeId], via = ''; while (n && n.callFrame.scriptId === '0' && up[n.id]) { via = n.callFrame.functionName; n = up[n.id]; } const f = n.callFrame; if (f.url || !f.functionName) continue; const k = f.functionName + (via ? '>' + via : ''); by[k] = (by[k] || 0) + s.size; tot += s.size; }
  console.log('testing ' + file + ' sha256 ' + require('crypto').createHash('sha256').update(html).digest('hex').slice(0, 12) + ' phase ' + PH + ' cycle ' + G.cycle + ' corrupt ' + G.corrupt + ' smite steps ' + sm + ' state ' + G.state + ' room ' + core.room.kind);
  console.log('core allocation ' + (tot / 1024 / 20).toFixed(2) + ' KB per game s; by function: ' + Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => k + ' ' + (v / 1024 / 20).toFixed(2)).join(', '));
})();

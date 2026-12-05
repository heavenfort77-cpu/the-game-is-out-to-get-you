// perf1 crash probe: does the bot's shot dodge write NaN input when a shot sits exactly on the player,
// and does NaN input reach a shot velocity (dir8 -> A_BUL[NaN] -> drawImage(undefined))?
// usage: node nan_chain.js <index.html> <bot.js>
const fs = require('fs');
const file = process.argv[2], botFile = process.argv[3];
const html = fs.readFileSync(file, 'utf8');
const src = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(botFile);
const S = 1 / 60;
function fresh() { const c = JSON.parse(JSON.stringify(B.CONFIG)); c.STEP = S; return c; }
function passCard(core) { for (let i = 0; i < 8; i++) { const was = core.G.cardNext; core.G.cardT = 1; core.input.confirm = true; core.update(S); if (core.G.state !== 'card' || core.G.cardNext !== was) {} if (core.G.state === 'room') return; } }

// A: bot input with a shot exactly on the player
{
  const core = B.createGame(fresh(), B.TEXT, 1);
  core.startBuild(); core.lockBuild(); passCard(core);
  console.log('A state', core.G.state);
  const bot = makeBot(core, { skill: 'good', seed: 1 }), p = core.player;
  for (const e of core.enemies) e.on = false;
  const s = core.shots[0]; s.on = true; s.x = p.x; s.y = p.y; s.vx = 60; s.vy = 0; s.owner = 'yours'; s.name = 'fireball';
  bot(S);
  console.log('A bot input with shot at d=0: mx', core.input.mx, 'my', core.input.my);
  s.x = p.x + 0.5;
  bot(S);
  console.log('A control d=0.5: mx', core.input.mx, 'my', core.input.my);
}
// B: NaN input -> player -> aimed turret shot velocity -> dir8
{
  const core = B.createGame(fresh(), B.TEXT, 1);
  core.startBuild(); core.lockBuild(); passCard(core);
  const p = core.player;
  for (const e of core.enemies) e.on = false;
  p.inv = 99; core.input.mx = NaN; core.input.my = NaN; core.update(S);
  console.log('B player after one NaN input step:', p.x, p.y);
  core.input.mx = 0; core.input.my = 0;
  const t = core.turrets.find((q) => !q.on); t.on = true; t.x = 100; t.y = 100; t.phase = 0; t.dir = -1; t.spread = false; t.owner = 'yours'; t.mini = true; t.shot = 'fireball'; t.src = -1;
  let shot = null;
  for (let n = 0; n < 600 && !shot; n++) { p.inv = 99; core.update(S); shot = core.shots.find((q) => q.on); }
  const QP = Math.PI / 4, dir8 = (x, y) => { const d = Math.round(Math.atan2(y, x) / QP) % 8; return d < 0 ? d + 8 : d; };
  console.log('B aimed shot:', shot ? ('vx ' + shot.vx + ' vy ' + shot.vy + ' dir8 ' + dir8(shot.vx, shot.vy) + ' A_BUL index ' + (0 * 16 + 0 + dir8(shot.vx, shot.vy))) : 'none fired');
}

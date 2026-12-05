const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const src = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
const S = 1 / 60;
const c = JSON.parse(JSON.stringify(B.CONFIG)); c.STEP = S;
const core = B.createGame(c, B.TEXT, 1);
core.startBuild(); core.lockBuild();
for (let i = 0; i < 8 && core.G.state !== 'room'; i++) { core.G.cardT = 1; core.input.confirm = true; core.update(S); }
const p = core.player;
for (const e of core.enemies) e.on = false;
for (const q of core.turrets) q.on = false;
for (const q of core.shots) q.on = false;
p.inv = 99; core.input.mx = NaN; core.input.my = NaN; core.update(S);
core.input.mx = 0; core.input.my = 0;
const t = core.turrets[0]; t.on = true; t.x = 100; t.y = 100; t.phase = 0; t.dir = -1; t.spread = false; t.owner = 'yours'; t.mini = true; t.shot = 'fireball'; t.src = -1;
let shot = null, n = 0;
for (; n < 600 && !shot; n++) { p.inv = 99; core.update(S); shot = core.shots.find((q) => q.on); }
console.log('state', core.G.state, 'steps', n, 'player', p.x, p.y, 'shot', shot && shot.vx, shot && shot.vy);
const QP = Math.PI / 4, dir8 = (x, y) => { const d = Math.round(Math.atan2(y, x) / QP) % 8; return d < 0 ? d + 8 : d; };
if (shot) console.log('dir8', dir8(shot.vx, shot.vy), 'Int16Array[that]', new Int16Array(48).fill(5)[dir8(shot.vx, shot.vy)]);

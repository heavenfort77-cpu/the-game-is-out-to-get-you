// probe: new player (tutorial on), full build, lock, climb with the good bot: per room entry and line change, log kind, entry, tut, banner, hold, t
const fs = require('fs');
const html = fs.readFileSync(process.argv[2], 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require('/home/claude/the-game-is-out-to-get-you/builds/e4b/tests/bot.js');
const cfg = JSON.parse(JSON.stringify(B.CONFIG)), c = B.createGame(cfg, B.TEXT, 11), G = c.G;
G.tutOn = true; c.startBuild();
const bot = makeBot(c, { skill: 'good', seed: 11, build: ['spike', 'turret', 'skeleton', 'tar'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
let last = '';
for (let t = 0; t < 200; t += cfg.STEP) {
  bot(cfg.STEP); c.update(cfg.STEP); c.input.tap = false;
  if (G.state !== 'room') { const k = 'state ' + G.state; if (k !== last) { console.log(k); last = k; } continue; }
  const k = "pend8 " + ((G.barkPend >> 8) & 1) + " seen8 " + ((G.barkSeen >> 8) & 1) + " " + c.room.kind + ' e' + c.room.entryIndex + ' tut ' + G.tut + ' banner ' + G.banner + ' hold ' + !!c.room.hold + ' fire ' + !!c.room.fire;
  if (k !== last) { console.log('t ' + c.room.t.toFixed(2) + '  ' + k + '  c1i ' + c.c1i() + ' gateOn ' + G.gateOn); last = k; }
  if (c.room.entryIndex > 2) break;
}

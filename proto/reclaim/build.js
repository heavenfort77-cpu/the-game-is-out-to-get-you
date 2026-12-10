// node proto/reclaim/build.js <out.html>: the prototype page from the game's own core and sounds
const fs = require('fs'), path = require('path'), html = fs.readFileSync(path.join(__dirname, '../../builds/e4b/index.html'), 'utf8'), patch = require('./core_patch.js');
const i = html.indexOf('var SFX = (function () {'), j = html.indexOf('\n})();', i) + 6;
let t = fs.readFileSync(path.join(__dirname, 'shell.html'), 'utf8');
t = t.replace('/*CORE*/', () => patch(html)).replace('/*SFX*/', () => html.slice(i, j)).replace('/*START*/', () => patch.start);
fs.writeFileSync(process.argv[2], t); console.log(t.length);

// E4c0 journey table: main-thread ms/s per window for the before build (two runs = noise band) and the after build (one or more runs),
// plus the worst callback on the first two frames of each scene entry (build, rooms). usage: node tests/journey_sum.js b1.json b2.json a1.json [a2.json]
const [b1, b2, ...as] = process.argv.slice(2).map((f) => require(require('path').resolve(f)));
const win = (o, n) => { const w = o.windows.find((x) => x.name === n); return w ? w.taskMsPerS : NaN; };
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
console.log('window          before1 before2  noise  after' + (as.length > 1 ? '(mean)' : '') + '  saved  proven');
for (const w of b1.windows) {
  const x1 = win(b1, w.name), x2 = win(b2, w.name), af = mean(as.map((o) => win(o, w.name))), noise = Math.abs(x1 - x2), saved = (x1 + x2) / 2 - af;
  console.log(w.name.padEnd(16), String(x1).padStart(6), String(x2).padStart(7), noise.toFixed(0).padStart(6), af.toFixed(0).padStart(6), saved.toFixed(0).padStart(6), saved > noise ? '  yes' : '  no');
}
// first frames after a scene change (index 4 = scene, 1 = callback ms)
function entries(o) {
  const F = o.frames, names = o.sceneNames, out = { build: 0, rooms: 0, roomN: 0, worst: [] };
  for (let i = 1; i < F.length - 1; i++) {
    if (F[i][4] === F[i - 1][4]) continue;
    const s = names[F[i][4]], d = Math.max(F[i][1], F[i + 1][1]);
    if (s === 'build') out.build = Math.max(out.build, d);
    if (/^room:/.test(s) && !/paused/.test(s)) { out.rooms = Math.max(out.rooms, d); out.roomN++; }
    out.worst.push([d, s]);
  }
  out.worst.sort((a, b) => b[0] - a[0]);
  return out;
}
for (const [tag, o] of [['before1', b1], ['before2', b2]].concat(as.map((o, i) => ['after' + (i + 1), o]))) {
  const e = entries(o);
  console.log(tag + ': worst first-frame callback on build entry ' + e.build.toFixed(1) + ' ms, on ' + e.roomN + ' room entries ' + e.rooms.toFixed(1) + ' ms; worst entries ' + e.worst.slice(0, 3).map((x) => x[1] + ' ' + x[0].toFixed(1)).join(', ') + '; errors ' + o.errors.length + '; k ' + o.k);
}

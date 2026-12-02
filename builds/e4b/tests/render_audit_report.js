// prints the audit: per canvas with any wasted class (over / never / late), its creation site (html line:col, resolved to the variable
// name on that source line), paints and canvas-API ms per class; then totals
const fs = require('fs');
const [jf, html] = process.argv.slice(2);
const J = JSON.parse(fs.readFileSync(jf)); const src = fs.readFileSync(html || require('path').join(__dirname, '..', 'thronefall.html'), 'utf8').split('\n');
function nameOf(st) {
  // first stack line inside the game that is not the uiCanvas helper; the variable assigned at that column
  for (const s of st) { const m = /^(\d+):(\d+)$/.exec(s); if (!m) continue; const ln = +m[1], col = +m[2], line = src[ln - 1] || '';
    if (/function uiCanvas/.test(line)) continue;
    const left = line.slice(0, col - 1); const mm = left.match(/([A-Za-z_$][\w$.\[\]]*)\s*=\s*(document\.createElement\(|uiCanvas\()?\s*$/);
    return (mm ? mm[1] : left.trim().slice(-40)) + ' @' + ln; }
  return st.join(' ');
}
let tot = { over: [0, 0], never: [0, 0], late: [0, 0], ok: [0, 0], read: [0, 0] };
const rows = [];
for (const c of J.aud.canvases) { for (const k in tot) { tot[k][0] += c.cls[k][0]; tot[k][1] += c.cls[k][1]; }
  if (c.cls.over[0] || c.cls.never[0] || c.cls.late[0]) rows.push(c); }
rows.sort((a, b) => (b.cls.over[1] + b.cls.never[1] + b.cls.late[1]) - (a.cls.over[1] + a.cls.never[1] + a.cls.late[1]));
console.log('frames ' + J.aud.frames + ', canvases ' + J.aud.canvases.length + ', main blits of canvases ' + J.aud.mainBlits);
for (const c of rows) console.log(' #' + c.id + ' ' + nameOf(c.st) + ' ' + c.size + ' paints ' + c.paints + ' (' + c.cost + ' ms) | ok ' + c.cls.ok.join('/') + ' read ' + c.cls.read.join('/') + ' | OVER ' + c.cls.over.join('/') + ' NEVER ' + c.cls.never.join('/') + ' LATE ' + c.cls.late.join('/') +
  ' | ex ' + JSON.stringify({ o: c.ex.over.slice(0, 2), n: c.ex.never.slice(0, 2), l: c.ex.late.slice(0, 2) }));
console.log('totals [versions, ms]: ' + JSON.stringify(Object.fromEntries(Object.entries(tot).map(([k, a]) => [k, [a[0], +a[1].toFixed(2)]]))));

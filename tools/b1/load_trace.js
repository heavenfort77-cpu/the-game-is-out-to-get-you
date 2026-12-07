// b1 probe (owner 2026-12-07 22:01 "do point 4"): the loading screen's first frame (26-41 ms, docs/f1/NOTES.md). Serves the game over
// http (as itch / OpenGame do), with the front end, phone viewport, Chrome tracing from before navigation: for each of the first frame
// callbacks over 4 ms wall prints the trace events (> 0.2 ms) and the top self-time functions (CPU samples) inside it, plus what ran on
// the main thread between navigation and that frame. Usage: node tools/b1/load_trace.js [game dir] [runs] [desktop]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b')), RUNS = +(process.argv[3] || 3), DESK = process.argv[4] === 'desktop';
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };
const CATS = ['devtools.timeline', 'v8', 'v8.execute', 'blink', 'gpu', 'disabled-by-default-devtools.timeline', 'disabled-by-default-v8.cpu_profiler', 'disabled-by-default-v8.compile'];
function analyse(ev, maxFrames) {
  const thr = {};
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') thr[e.pid + ':' + e.tid] = e.args.name;
  const main = (e) => thr[e.pid + ':' + e.tid] === 'CrRendererMain';
  const raf = ev.filter((e) => e.ph === 'X' && e.name === 'FireAnimationFrame' && main(e)).sort((a, b) => a.ts - b.ts);
  const prof = {};
  for (const e of ev) {
    if (e.name === 'Profile') prof[e.id] = { t: e.args.data.startTime, nodes: {}, s: [], pid: e.pid, tid: e.tid };
    if (e.name === 'ProfileChunk' && prof[e.id]) { const p = prof[e.id], d = e.args.data, c = d.cpuProfile || {};
      for (const n of c.nodes || []) p.nodes[n.id] = (n.callFrame.functionName || '(anon)') + ':' + (n.callFrame.lineNumber + 1) + (n.callFrame.url ? '@' + n.callFrame.url.split('/').pop() : '');
      const sm = c.samples || [], td = d.timeDeltas || [];
      for (let i = 0; i < sm.length; i++) { p.t += td[i] || 0; p.s.push([p.t, sm[i]]); } }
  }
  const samples = []; for (const k in prof) if (main(prof[k])) for (const s of prof[k].s) samples.push([s[0], prof[k].nodes[s[1]]]);
  const top = (o, k) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, k);
  const out = []; let shown = 0;
  raf.forEach((a, i) => {
    const wall = a.dur / 1000, cpu = (a.tdur || 0) / 1000;
    if (shown >= maxFrames || wall < +(process.env.MINMS || 4)) return; shown++;
    const kids = {};
    for (const e of ev) if (e.ph === 'X' && e.pid === a.pid && e.tid === a.tid && e !== a && e.ts >= a.ts && e.ts < a.ts + a.dur && e.dur > 200) kids[e.name] = (kids[e.name] || 0) + e.dur / 1000;
    const fn = {}; let ns = 0;
    for (const s of samples) if (s[0] >= a.ts && s[0] < a.ts + a.dur) { fn[s[1]] = (fn[s[1]] || 0) + 1; ns++; }
    out.push('frame #' + i + ' at ' + ((a.ts - raf[0].ts) / 1000).toFixed(0) + ' ms: wall ' + wall.toFixed(1) + ' cpu ' + cpu.toFixed(1) + '\n    events ' +
      top(kids, 12).map((x) => x[0] + ' ' + x[1].toFixed(1)).join(', ') + '\n    samples ' + ns + ': ' + top(fn, 12).map((x) => x[0] + ' ' + x[1]).join(', '));
  });
  // long main-thread tasks that are not frame callbacks (timers, promise jobs) in the same window: where moved work would show
  const rafT = raf.map((a) => [a.ts, a.ts + a.dur]);
  for (const e of ev) if (e.ph === 'X' && e.name === 'RunTask' && main(e) && e.dur > 3000 && raf.length && e.ts < raf[0].ts + 1e6 && !rafT.some((r) => r[0] >= e.ts && r[1] <= e.ts + e.dur)) {
    const kids = {}; for (const k of ev) if (k.ph === 'X' && k.pid === e.pid && k.tid === e.tid && k !== e && k.ts >= e.ts && k.ts < e.ts + e.dur && k.dur > 300) kids[k.name] = (kids[k.name] || 0) + k.dur / 1000;
    out.push('task at ' + ((e.ts - raf[0].ts) / 1000).toFixed(0) + ' ms: ' + (e.dur / 1000).toFixed(1) + ' ms | ' + top(kids, 6).map((x) => x[0] + ' ' + x[1].toFixed(1)).join(', '));
  }
  return out;
}
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  for (let r = 0; r < RUNS; r++) {
    const ctx = await browser.newContext(DESK ? { viewport: { width: 1248, height: 624 } } : { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const pg = await ctx.newPage();
    await browser.startTracing(pg, { categories: CATS });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
    await pg.waitForFunction(() => window.__game && window.__game.fe && window.__game.fe().mode === 2, null, { timeout: 40000 });
    await pg.waitForTimeout(300);
    const buf = await browser.stopTracing();
    const ev = JSON.parse(buf.toString()); const E = ev.traceEvents || ev;
    console.log('run ' + r + (DESK ? ' desktop' : ' phone') + ':');
    for (const l of analyse(E, +(process.env.MAXF || 4))) console.log('  ' + l);
    await ctx.close();
  }
  await browser.close(); srv.close();
})();

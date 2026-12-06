// a1 probe: runs the E4c0b gate (tests/e4c0b_checks.js) N times with GC / compile / CPU-sample tracing and prints, for every main-thread
// frame callback over 3.5 ms CPU (entries) or 4 ms wall (title warm-up), the trace events and self-time functions inside it.
// Usage: node tools/probe_a1/c0b_trace.js [index.html] [runs]
process.env.PW = require('path').join(__dirname, 'pw_shim.js');
const path = require('path');
// a copy of the check that also returns the recorder's mark (mk), so entry frames can be found in the trace
const fs = require('fs');
const CHK = path.join(__dirname, '../../builds/e4b/tests/e4c0b_checks.js');
fs.writeFileSync('/tmp/a1/e4c0b_mk.js', fs.readFileSync(CHK, 'utf8').replace("require('./gl_harness.js')", "require(" + JSON.stringify(path.join(path.dirname(CHK), 'gl_harness.js')) + ")").replace('return { warm, entries, others, gl };', 'return { warm, entries, others, gl, mk };'));
const run = require('/tmp/a1/e4c0b_mk.js');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html'));
const RUNS = +(process.argv[3] || 3);
function analyse(T, res) {
  const ev = T.traceEvents || T, thr = {};
  for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') thr[e.pid + ':' + e.tid] = e.args.name;
  const main = (e) => thr[e.pid + ':' + e.tid] === 'CrRendererMain';
  const raf = ev.filter((e) => e.ph === 'X' && e.name === 'FireAnimationFrame' && main(e));
  // CPU samples: Profile (startTime) + ProfileChunk (nodes, samples, timeDeltas) per profile id
  const prof = {};
  for (const e of ev) {
    if (e.name === 'Profile') prof[e.id] = { t: e.args.data.startTime, nodes: {}, s: [], pid: e.pid, tid: e.tid };
    if (e.name === 'ProfileChunk' && prof[e.id]) { const p = prof[e.id], d = e.args.data, c = d.cpuProfile || {};
      for (const n of c.nodes || []) p.nodes[n.id] = n.callFrame.functionName + ':' + (n.callFrame.lineNumber + 1);
      const sm = c.samples || [], td = d.timeDeltas || [];
      for (let i = 0; i < sm.length; i++) { p.t += td[i] || 0; p.s.push([p.t, sm[i]]); } }
  }
  const samples = []; for (const k in prof) if (main(prof[k])) for (const s of prof[k].s) samples.push([s[0], prof[k].nodes[s[1]]]);
  const m0 = ev.find((e) => e.name === 'e4c0b-rec0'), tag = new Map();
  if (m0 && res && res.entries) for (const en of res.entries) (en.t0 || []).forEach((t, k) => tag.set(Math.round(m0.ts + (t - res.mk) * 1000), en.name + '#' + k));
  const tagOf = (a) => { for (const [ts, nm] of tag) if (Math.abs(ts - a.ts) < 2000) return nm; return ''; };
  const out = [];
  for (const a of raf) {
    const cpu = (a.tdur || 0) / 1000, wall = a.dur / 1000;
    if (cpu < 3.5 && wall < 4) continue;
    const kids = {};
    for (const e of ev) if (e.ph === 'X' && e.pid === a.pid && e.tid === a.tid && e !== a && e.ts >= a.ts && e.ts < a.ts + a.dur && e.dur > 200) kids[e.name] = (kids[e.name] || 0) + e.dur / 1000;
    const fn = {}; let ns = 0;
    for (const s of samples) if (s[0] >= a.ts && s[0] < a.ts + a.dur) { fn[s[1]] = (fn[s[1]] || 0) + 1; ns++; }
    const top = (o, k) => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, k);
    out.push((tagOf(a) ? '[' + tagOf(a) + '] ' : '') + 'frame at ' + ((a.ts - raf[0].ts) / 1000).toFixed(0) + ' ms: cpu ' + cpu.toFixed(1) + ' wall ' + wall.toFixed(1) + ' | events ' + top(kids, 8).map((x) => x[0] + ' ' + x[1].toFixed(1)).join(', ') + ' | samples ' + ns + ': ' + top(fn, 10).map((x) => x[0] + ' ' + x[1]).join(', '));
  }
  return out;
}
(async () => {
  for (let r = 0; r < RUNS; r++) {
    const errors = []; const lines = [];
    const res = await run({ errors, GAME, check: (n, ok, d) => lines.push((ok ? 'PASS ' : 'FAIL ') + n.slice(0, 160)) });
    console.log('run ' + r + ': ' + lines.join(' / '));
    if (res && res.warm) console.log('  warm top ' + JSON.stringify(res.warm.top));
    if (res && res.entries) console.log('  entries ' + res.entries.map((e) => e.name + ' ' + e.worst.toFixed(1)).join(', '));
    for (const l of analyse(JSON.parse(global.__TRACE.toString()), res)) console.log('  ' + l);
  }
})();

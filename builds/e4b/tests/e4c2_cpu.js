require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// gate4 (owner 2026-12-05 20:5x "keep it, add CPU line"): REPORTED, NOT GATED. The E4c2 entry gate stays as it is (wall ms). This pass
// runs the same journey once more under Chrome tracing and reports, for each screen entry, its worst early frame: frame JS wall ms
// (page clock) beside the main-thread task's wall and thread-CPU ms (trace tdur). A big wall / CPU gap = the thread was off a core
// (docs/E4_LOG.md "gate3"). Called from tests/browser.js after the gate; standalone: node tests/e4c2_cpu.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require(process.env.PW || 'playwright');
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
// the first 6 game frames after each screen change: a console.timeStamp at its start, its key, number and JS ms (page clock)
const EF = '(function () { var o = window.requestAnimationFrame.bind(window), E = window.__EF = [], last = "", n = 0, id = 0;' +
  ' function key() { var g = window.__game; if (!g || !g.fe) return "load"; var f = g.fe(); return f.mode + "/" + g.core.G.state; }' +
  ' window.requestAnimationFrame = function (cb) { if (cb.name !== "frame") return o(cb); return o(function (ts) { var k = key(); if (k !== last) { last = k; n = 0; } n++;' +
  ' if (n > 6) { cb(ts); return; } var i = id++; console.timeStamp("EF" + i); var t0 = performance.now(); cb(ts); E.push([i, k, n, performance.now() - t0]); }); }; })();';

module.exports = async function e4c2Cpu(GAME) {
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(dir)) { r.writeHead(403); r.end(); return; }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let out = '';
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    for (const s of [CAP60, EF]) await ctx.addInitScript({ content: s });
    const pg = await ctx.newPage();
    await browser.startTracing(pg, { categories: ['toplevel', 'devtools.timeline', 'blink.console'] });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
    await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(800);
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }).catch(() => {}); await pg.waitForTimeout(800);
    const E = await pg.evaluate(() => window.__EF);
    const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
    const stamp = new Map(); let tid = -1;
    for (const e of ev) if (e.name === 'TimeStamp' && e.args && e.args.data && /^EF\d+$/.test(e.args.data.message)) { stamp.set(+e.args.data.message.slice(2), e.ts); tid = e.tid; }
    const tasks = ev.filter((e) => e.tid === tid && e.ph === 'X' && /^(ThreadControllerImpl::RunTask|RunTask)$/.test(e.name));
    const worst = new Map();
    for (const [i, k, n, ms] of E) { const w = worst.get(k); if (!w || ms > w[1]) worst.set(k, [i, ms, n]); }
    const parts = [];
    for (const [k, [i, ms, n]] of worst) {
      if (k === 'load') continue;
      const ts = stamp.get(i), t = ts === undefined ? null : tasks.find((e) => e.ts <= ts && e.ts + e.dur >= ts);
      parts.push(k + ' f' + n + ' JS ' + ms.toFixed(2) + (t ? ' (task wall ' + (t.dur / 1000).toFixed(2) + ' cpu ' + (t.tdur === undefined ? '?' : (t.tdur / 1000).toFixed(2)) + ')' : ' (no task)'));
    }
    out = 'worst early frame per screen (fe mode/state): ' + parts.join('; ');
    await ctx.close();
  } catch (e) { out = 'not measured: ' + String(e && e.message || e).slice(0, 160); }
  await browser.close(); srv.close();
  return out;
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  module.exports(GAME).then((s) => console.log('E4C2 CPU (reported, not gated): ' + s));
}

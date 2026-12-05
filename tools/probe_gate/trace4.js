// probe: E4c2 flow with Chrome tracing; for every entry frame (first 6 per screen) over LIM ms, the trace events inside it (GC, compile, tasks).
// usage: node trace.js <inst build> <runs> [LIM]
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW);
const DIR = '/home/claude/the-game-is-out-to-get-you/builds/e4b', B = process.argv[2], N = +process.argv[3], LIM = +(process.argv[4] || 3);
const CAP60 = '(function () { window.__TS = 1; var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const CATS = ['devtools.timeline', 'v8', 'v8.execute', 'disabled-by-default-v8.gc', 'disabled-by-default-v8.compile', 'blink.console', 'toplevel', 'cc', 'gpu'];
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : 'application/octet-stream', 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'same-origin' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: process.env.JSFLAGS ? ['--js-flags=' + process.env.JSFLAGS] : [] });
  for (let n = 0; n < N; n++) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 });
    const pg = await ctx.newPage();
    await browser.startTracing(pg, { categories: CATS });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + B);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    const mode = (m) => pg.waitForFunction((mm) => window.__game.fe().mode === mm, m, { timeout: 15000 }).catch(() => {});
    await mode(2); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await mode(3); await pg.keyboard.press('Enter'); await mode(6);
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 15000 }).catch(() => {});
    await pg.keyboard.press('Enter'); await pg.waitForFunction(() => window.__game.core.G.state === 'build', null, { timeout: 8000 }); await pg.waitForTimeout(800);
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 8000 }); await pg.waitForTimeout(1000);
    const R = await pg.evaluate(() => { const o = [], F = window.__FB; for (let i = 0; i < window.__FN; i++) o.push([(F[i * 3 + 2] >> 1) + '/' + (F[i * 3 + 2] & 1), F[i * 3 + 1] - F[i * 3], 0, '', F[i * 3]]); return o; });
    const buf = await browser.stopTracing(); const ev = JSON.parse(buf.toString()).traceEvents;
    const stamp = new Map(); let tid = -1;
    let off = null; for (const e of ev) if (e.name === 'TimeStamp' && e.args && e.args.data && /^K\d+$/.test(e.args.data.message)) { const i = +e.args.data.message.slice(1); const o = e.ts - (R[i][4] + R[i][1]) * 1000; if (off === null || o > off) off = o; tid = e.tid; }
    for (let i = 0; i < R.length; i++) stamp.set(i, R[i][4] * 1000 + off);
    const main = ev.filter((e) => e.tid === tid && e.ph === 'X' && e.dur > 150);
    const jit = main.filter((e) => /FlushInstructionCache|BytecodeBudgetInterrupt|V8.GC|MinorGC|MajorGC|V8.Compile/.test(e.name) && e.dur > 1000 && !/GCScavenger|GC_SCAVENGER|GC_MC|GCFinalize|V8.GC_/.test(e.name));
    const fs0 = [...stamp.entries()]; const where = (ts) => { let j = -1; for (const [i, t] of fs0) if (t <= ts) j = i; return j < 0 ? 'before frames' : R[j][0] + '#' + j; };
    if (process.env.ALL) { console.log('run ' + (n + 1)); for (const e of jit) console.log('   ' + e.name + ' ' + (e.dur / 1000).toFixed(2) + ' in ' + where(e.ts)); } else console.log('run ' + (n + 1));
    let last = '', k = 0;
    for (let i = 0; i < R.length; i++) { const x = R[i]; if (x[0] !== last) { last = x[0]; k = 0; } k++; if (k > 6 || x[1] < LIM || x[0] === '1/0') continue;
      const a = stamp.get(i); if (a === undefined) { console.log('  ' + x[0] + ' f' + k + ' ' + x[1].toFixed(2) + ' ms (no stamp)'); continue; }
      const b = a + x[1] * 1000 + 200;
      const ins = main.filter((e) => e.ts + e.dur > a - 200 && e.ts < b && !/^(RunTask|ThreadControllerImpl::RunTask|FunctionCall|FireAnimationFrame|v8\.callFunction|V8\.Execute|TimerFire|EventDispatch|v8\.run|AnimationFrame|PageAnimator::serviceScriptedAnimations|ProxyMain::BeginMainFrame|LocalFrameView::RunPostLifecycleSteps|WidgetBase::BeginMainFrame|BeginMainFrame)$/.test(e.name))
        .map((e) => e.name + ' ' + (e.dur / 1000).toFixed(2) + '@' + ((e.ts - a) / 1000).toFixed(1));
      const oth = ev.filter((e) => e.tid !== tid && e.ph === 'X' && e.dur > 300 && e.ts + e.dur > a && e.ts < a + x[1] * 1000 && !/^(ThreadControllerImpl::RunTask|RunTask|ThreadPool_RunTask)$/.test(e.name)).map((e) => 'T' + e.tid % 1000 + ':' + e.name.replace('V8.', '') + ' ' + (e.dur / 1000).toFixed(1));
      // gate3 probe: the main-thread task(s) holding the frame, wall ms vs thread CPU ms (a big gap = the thread was not on a core)
      const tk = ev.filter((e) => e.tid === tid && e.ph === 'X' && /^(ThreadControllerImpl::RunTask|RunTask)$/.test(e.name) && e.ts < a + x[1] * 1000 && e.ts + e.dur > a && e.dur > x[1] * 500)
        .map((e) => 'task wall ' + (e.dur / 1000).toFixed(2) + ' cpu ' + (e.tdur === undefined ? '?' : (e.tdur / 1000).toFixed(2)));
      console.log('  ' + x[0] + ' f' + k + ' ' + x[1].toFixed(2) + ' ms | ' + tk.join('; ') + ' | main: ' + ins.join(', ') + ' | other threads: ' + [...new Set(oth)].slice(0, 12).join(', '));
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
})();

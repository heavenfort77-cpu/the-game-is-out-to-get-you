// P3 standalone: runs tests/perf_gate_checks.js N times (PERF_PH=3 for phase 3 only) and prints each run's slash lines + pass count.
// Usage: PERF_PH=3 node tools/p3/gate_x.js [game.html] [N]   (PERF_BOT=file for the frozen-bot mutation)
const path = require('path');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html')), N = +(process.argv[3] || 10);
const gate = require(path.join(__dirname, '../../builds/e4b/tests/perf_gate_checks.js'));
(async () => {
  console.log('testing ' + GAME + ' sha256 ' + require('crypto').createHash('sha256').update(require('fs').readFileSync(GAME)).digest('hex').slice(0, 12) + ' bot ' + (process.env.PERF_BOT || 'tests/bot.js'));
  let slashOk = 0, slashN = 0;
  for (let i = 1; i <= N; i++) {
    const res = [];
    await gate({ errors: [], check: (n, ok, d) => res.push({ n, ok, d }), GAME });
    for (const r of res) if (/bot slashing/.test(r.n)) { slashN++; const m = /bot slashing (\d+)/.exec(r.n); if (m && +m[1] > 0) slashOk++; console.log('run ' + i + ' ' + (r.ok ? 'PASS ' : 'FAIL ') + r.n.replace(/^.*?\(/, '(').slice(0, 110) + (r.ok ? '' : ' | ' + String(r.d).slice(0, 160))); }
    console.log('run ' + i + ' ' + res.filter((r) => r.ok).length + ' of ' + res.length);
  }
  console.log('slashes > 0 in ' + slashOk + ' of ' + slashN + ' fight checks');
  console.log('exit');
})();

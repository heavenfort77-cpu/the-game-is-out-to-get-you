require('../../builds/e4b/tests/gl_harness.js');
// P4 standalone: tests/ui_checks.js E4b3 checks N times on one build (page helper as tests/browser.js). Usage: node tools/p4/e4b3_x.js [game.html] [N]
const path = require('path');
const { chromium } = require(process.env.PW || 'playwright');
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '../../builds/e4b/index.html')), N = +(process.argv[3] || 5);
const ui = require(path.join(__dirname, '../../builds/e4b/tests/ui_checks.js'));
(async () => {
  console.log('testing ' + GAME + ' sha256 ' + require('crypto').createHash('sha256').update(require('fs').readFileSync(GAME)).digest('hex').slice(0, 12));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let ok = 0;
  for (let i = 1; i <= N; i++) {
    const errors = [], res = [];
    const page = async (opts) => { const ctx = await browser.newContext(opts), pg = await ctx.newPage(); pg.on('pageerror', (e) => errors.push(String(e))); await pg.goto('file://' + GAME); await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5); return pg; };
    await ui.e4b3({ browser, page, check: (n, o, d) => res.push({ n, o, d }), GAME, errors });
    const b = res.find((r) => /E4b3 banner \(M1\)/.test(r.n));
    if (b && b.o) ok++;
    console.log('run ' + i + ' banner ' + (b ? (b.o ? 'PASS' : 'FAIL ' + String(b.d).slice(0, 300)) : 'missing') + '; E4b3 ' + res.filter((r) => r.o).length + ' of ' + res.length + ', page errors ' + errors.length);
  }
  await browser.close();
  console.log('E4b3 banner PASS ' + ok + ' of ' + N); console.log('exit');
})();

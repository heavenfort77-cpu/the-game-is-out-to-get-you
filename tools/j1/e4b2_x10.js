// J1 (2026-12-08): run the E4b2 pixelfx check alone N times on one build, fresh browser per run (as a standalone run is).
// usage: node tools/j1/e4b2_x10.js <game.html> [N=10]
// prints one line per run (ok / FAIL + detail) and the total.
const path = require('path');
const tests = path.join(__dirname, '../../builds/e4b/tests');
require(path.join(tests, 'gl_harness.js'));
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const ui = require(path.join(tests, 'ui_checks.js'));

(async () => {
  const GAME = path.resolve(process.argv[2]);
  const N = +(process.argv[3] || 10);
  let pass = 0;
  for (let n = 1; n <= N; n++) {
    const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--enable-precise-memory-info', '--js-flags=--expose-gc'] });
    const res = [];
    const check = (name, ok, detail) => res.push({ name, ok, detail });
    const errors = [];
    // the suite's page() helper (tests/browser.js), same events counted
    const page = async (opts) => {
      const pg = await (await browser.newContext(opts)).newPage();
      pg.on('pageerror', e => errors.push(String(e)));
      pg.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
      await pg.goto('file://' + GAME);
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
      return pg;
    };
    try { await ui.e4b2({ browser, check, GAME, errors, page }); }
    catch (e) { res.push({ name: 'E4b2 threw', ok: false, detail: String(e).slice(0, 200) }); }
    if (errors.length) res.push({ name: 'page errors', ok: false, detail: errors.slice(0, 2).join(' | ') });
    await browser.close();
    const ok = res.length > 0 && res.every(r => r.ok);
    if (ok) pass++;
    console.log('run ' + n + ': ' + (ok ? 'ok' : 'FAIL ' + res.filter(r => !r.ok).map(r => r.name.slice(0, 50) + ' | ' + String(r.detail).slice(0, 160)).join(' ; ')));
  }
  console.log('E4b2 ' + pass + '/' + N + ' on ' + path.basename(GAME));
})();

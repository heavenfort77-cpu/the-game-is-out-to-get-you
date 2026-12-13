// voice1 checks (owner 2026-12-13 16:4x / 16:45): the sung track (0) plays on the title and build screens only; the test run, cards,
// scenes and the climb play the instrumental (1). With FEATURES.singBuildOnly off, the old mapping (room 1; build, title, test 0).
// The state is set and the game's own frame loop picks the track (musTick); the check waits on __game.music().want, never the clock.
// Standalone: node tests/voice1_checks.js [game.html]; exits 1 on any FAIL.
const path = require('path'), http = require('http'), fs = require('fs');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), dir = path.dirname(GAME), name = path.basename(GAME);
const TY = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
(async () => {
  const { chromium } = require(PW);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] }), errs = [], out = [];
  let fails = 0;
  const check = (n, ok, info) => { out.push((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' ' + info)); if (!ok) fails++; };
  try {
    const pg = await (await br.newContext({ viewport: { width: 832, height: 416 } })).newPage();
    pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1, null, { timeout: 120000 });
    // a real key press unlocks the audio context (the game's own gesture path)
    for (let i = 0; i < 40 && !(await pg.evaluate(() => window.__game.music().unlocked)); i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); }
    const want = (st, on) => pg.evaluate(async ([st, on]) => {
      const g = window.__game, G = g.core.G; g.core.cfg.FEATURES.singBuildOnly = on; g.setTimeScale(0); G.state = st;
      const f0 = g.stats.frames; while (g.stats.frames - f0 < 4) await new Promise((r) => requestAnimationFrame(r));
      return g.music().want; }, [st, on]);
    const ON = { title: 0, build: 0, test: 1, card: 1, room: 1 }, OFF = { title: 0, build: 0, test: 0, room: 1 };
    const got = {}, gotOff = {};
    for (const st of Object.keys(ON)) got[st] = await want(st, true);
    for (const st of Object.keys(OFF)) gotOff[st] = await want(st, false);
    check('voice1 singBuildOnly on: sung track on title and build only, instrumental on test, card, room', Object.keys(ON).every((k) => got[k] === ON[k]), JSON.stringify(got));
    check('voice1 singBuildOnly off: old mapping (title, build, test sung; room instrumental)', Object.keys(OFF).every((k) => gotOff[k] === OFF[k]), JSON.stringify(gotOff));
    check('voice1 no page error', errs.length === 0, errs.slice(0, 2).join(' | '));
  } catch (e) { check('voice1 ran', false, String(e)); }
  await br.close(); srv.close();
  console.log(out.join('\n')); console.log((out.length - fails) + ' of ' + out.length + ' voice1 checks pass'); process.exit(fails ? 1 : 0);
})();

require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// E4c2 checks: V logo splash, start menu, options, credits, intro, music. Pages are served over http (music needs fetch) from the game's
// folder by a small node server, with the frame cap locked at 60 and WITHOUT window.__noFrontEnd (the other suites set it).
// Each check fails cleanly on game_before_E4c2.html (no __game.fe hook). Called from tests/browser.js; standalone: node tests/e4c2_checks.js [game.html]
const path = require('path'), http = require('http'), fs = require('fs');
const PW = '/opt/npm-tools/node_modules/playwright';
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const PHONE = { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
// per game-loop callback: ms and front-end mode (the entry gate: first callbacks of each front-end screen and of the build screen)
// gate1 (owner 2026-12-04 01:54): an entry is timed until its first drawn frame (at least 3 frames, at most 12): slices that hold the screen
// cannot move work past the gate's window
const REC = `(function () { var R = window.__feR = { tr: [], last: -9, left: 0, w: 0 };
  var o = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = function (cb) { if (cb.name !== 'frame') return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts);
    var g = window.__game; if (!g || !g.fe) return; var f = g.fe(), key = f.mode * 2 + (f.game === 'build' ? 1 : 0), ms = performance.now() - t0;
    if (key !== R.last) { if (R.left) R.tr.push([R.lab, R.w, R.n]); R.last = key; R.lab = f.mode + '/' + (f.game === 'build' ? 1 : 0); R.w = 0; R.left = 3; R.n = 0; R.d0 = g.stats.draws; }
    if (R.left) { if (ms > R.w) R.w = ms; R.left--; R.n++; if (!R.left && g.stats.draws === R.d0 && R.n < 12) R.left = 1; if (!R.left) R.tr.push([R.lab, R.w, R.n]); } }); };
})();`;
const LIMIT = 4;
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript' };

function serve(dir, block) {
  return new Promise((ok) => {
    const s = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (block.some((b) => u.endsWith(b))) { r.writeHead(404); r.end(); return; }
      const f = path.join(dir, u === '/' ? name : u);
      if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    s.listen(0, '127.0.0.1', () => ok(s));
  });
}

module.exports = async function e4c2Checks({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const servers = [];
  async function open(opts, block, init) {
    const srv = await serve(dir, block || []); servers.push(srv);
    const ctx = await browser.newContext(opts || { viewport: { width: 1280, height: 720 } });
    await ctx.addInitScript({ content: CAP60 }); await ctx.addInitScript({ content: REC });
    if (init) await ctx.addInitScript({ content: init });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
    return { pg, ctx, errs, url };
  }
  const fe = (pg) => pg.evaluate(() => (window.__game.fe ? window.__game.fe() : { mode: -1, sel: -1, vol: -1, logo: false }));
  const mus = (pg) => pg.evaluate(() => (window.__game.music ? window.__game.music() : { state: 'none', g: [0, 0], db: [0, 0], master: -1, nodes: -1, cur: -2, ctx: 'none' }));
  const waitMode = (pg, m, ms) => pg.waitForFunction((mm) => window.__game.fe && window.__game.fe().mode === mm, m, { timeout: ms || 10000 }).then(() => true, () => false);
  const waitState = (pg, s, ms) => pg.waitForFunction((ss) => window.__game.core.G.state === ss, s, { timeout: ms || 10000 }).then(() => true, () => false);
  async function tapAt(pg, x, y) { const b = await pg.locator('canvas').boundingBox(); await pg.touchscreen.tap(b.x + x * b.width / 416, b.y + y * b.height / 208); }

  // 1. new player by keyboard: splash -> (key after 0.3 s) menu -> START -> intro (an early Enter does nothing) -> her full line -> build
  {
    const { pg, ctx, errs } = await open();
    const steps = [];
    const f0 = await fe(pg); steps.push('load ' + (f0 && f0.mode));
    const sawSplash = await waitMode(pg, 2, 5000); steps.push('splash ' + sawSplash);
    await pg.waitForTimeout(400); await pg.keyboard.press('Enter');
    const menu = await waitMode(pg, 3, 3000); steps.push('menu ' + menu);
    await pg.keyboard.press('Enter'); const intro = await waitMode(pg, 6, 3000); steps.push('intro ' + intro);
    await pg.waitForTimeout(500); await pg.keyboard.press('Enter'); await pg.waitForTimeout(200);
    const early = await fe(pg); steps.push('early-enter mode ' + (early && early.mode));
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {});
    await pg.keyboard.press('Enter'); const build = await waitState(pg, 'build', 3000); steps.push('build ' + build);
    const seen = await pg.evaluate(() => { try { return localStorage.getItem('tgiootgy.intro'); } catch (e) { return 'err'; } });
    const ok = !!f0 && sawSplash && menu && intro && early && early.mode === 6 && build && seen === '1' && errs.length === 0;
    check('E4c2 new player, keyboard: splash, menu, START, intro waits for her line, then the build screen (' + steps.join(', ') + ')', ok, steps.join(', ') + ' | seen ' + seen + ' | ' + errs.slice(0, 3).join(' | '));
    errors.push(...errs);
    // 2. returning player (same storage): splash skip, menu START, the intro skips at once (after 0.3 s)
    await pg.reload(); await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await waitMode(pg, 2, 5000); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await waitMode(pg, 3, 3000);
    await pg.keyboard.press('Enter'); await waitMode(pg, 6, 3000); await pg.waitForTimeout(400);
    const t0 = Date.now(); await pg.keyboard.press('Enter'); const b2 = await waitState(pg, 'build', 2000); const dt = Date.now() - t0;
    check('E4c2 returning player: one key skips the intro straight to the build screen (' + dt + ' ms)', b2 && dt < 1500, 'build ' + b2 + ' after ' + dt + ' ms');
    // 3. options: right / left change the volume and the music master gain; the value survives a reload
    await pg.reload(); await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5);
    await waitMode(pg, 2, 5000); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await waitMode(pg, 3, 3000);
    await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); const opt = await waitMode(pg, 4, 2000);
    for (let i = 0; i < 3; i++) await pg.keyboard.press('ArrowLeft');
    await pg.waitForTimeout(600);
    const m1 = await mus(pg), v1 = (await fe(pg)).vol;
    await pg.reload(); await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5); await waitMode(pg, 2, 5000);
    const v2 = (await fe(pg)).vol;
    const gOk = m1 && Math.abs(m1.master - v1 / 10) < 0.02;
    check('E4c2 options: the volume steps change the music master gain and survive a reload (vol ' + v1 + ' -> master ' + (m1 && m1.master.toFixed(3)) + ', after reload ' + v2 + ')',
      opt && v1 === 7 && gOk && v2 === 7, JSON.stringify({ opt, v1, v2, m1 }));
    // 4. music: unlocked by the first key, the menu track at its CONFIG gain (within 0.1 dB), no audio node made while 10 s pass on the menu
    await pg.keyboard.press('Enter'); await waitMode(pg, 3, 3000); await pg.waitForTimeout(1500);
    const a = await mus(pg); await pg.waitForTimeout(10000); const b = await mus(pg);
    const db = a && a.g[0] > 0 ? 20 * Math.log10(a.g[0]) : -999;
    check('E4c2 music: the menu track plays at ' + db.toFixed(2) + ' dB (CONFIG ' + (a && a.db[0]) + '), context ' + (a && a.ctx) + ', nodes ' + (a && a.nodes) + ' -> ' + (b && b.nodes) + ' over 10 s',
      !!a && a.state === 'loaded' && a.unlocked && a.ctx === 'running' && a.cur === 0 && Math.abs(db - a.db[0]) < 0.1 && b.nodes === a.nodes, JSON.stringify({ a, b }));
    // 5. redraw on change on the menu: draws only when the torch frame or the hover changes (8 torch frames per second)
    const d0 = await pg.evaluate(() => window.__game.stats.draws); await pg.waitForTimeout(3000); const d1 = await pg.evaluate(() => window.__game.stats.draws);
    const fr = await pg.evaluate(() => window.__game.stats.frames);
    check('E4c2 menu redraws only on a torch frame change: ' + (d1 - d0) + ' draws in 3 s (torch 8 fps = 24, + at most 3)', d1 - d0 >= 20 && d1 - d0 <= 27, 'draws ' + (d1 - d0) + ' frames ' + fr);
    // 6. credits: every line fits the panel (panel inner width 332 px)
    const fit = await pg.evaluate(() => { const g = window.__game; return g.textW ? g.textW() : null; });
    check('E4c2 credits and options texts fit their panel (' + (fit ? fit.max + ' px widest of ' + fit.n : 'no hook') + ', limit 320)', !!fit && fit.max <= 320, JSON.stringify(fit));
    // 7. pause and hidden: music master to 0 while paused (room), context suspended while the tab is hidden
    for (let i = 0; i < 3 && (await fe(pg)).sel !== 0; i++) await pg.keyboard.press('ArrowUp');
    await pg.keyboard.press('Enter'); const inIntro = await waitMode(pg, 6, 3000); await pg.waitForTimeout(400); await pg.keyboard.press('Enter');
    const inBuild = await waitState(pg, 'build', 3000);
    if (!inIntro || !inBuild) errs.push('menu START -> intro -> build failed: intro ' + inIntro + ' build ' + inBuild);
    await pg.evaluate(() => { const c = window.__game.core; for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); c.goNext('climb'); });
    await waitState(pg, 'room', 5000); await pg.waitForTimeout(1200);
    const r0 = await mus(pg);
    await pg.keyboard.press('KeyP'); await pg.waitForTimeout(800); const r1 = await mus(pg);
    await pg.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await pg.waitForTimeout(500); const r2 = await mus(pg);
    check('E4c2 music: the climb track in a room (' + (r0 && r0.cur) + '), silent while paused (master ' + (r1 && r1.master.toFixed(3)) + '), suspended while hidden (' + (r2 && r2.ctx) + ')',
      !!r0 && r0.cur === 1 && r1.master < 0.01 && r2.ctx === 'suspended', JSON.stringify({ r0, r1, r2 }));
    // 8. entry gate (item 7): the first frames of every front-end screen and of the build screen after the intro stay under 4 ms
    // page load (the dark loading screen, mode 1) is not a scene entry, as in the E4c0b gate; every later screen entry is
    const recAll = await pg.evaluate(() => window.__feR.tr);
    const rec = recAll.filter((r) => r[0] !== '1/0');
    const worst = rec.reduce((m, r) => Math.max(m, r[1]), 0);
    check('E4c2 entry gate: first 3 frames of each front-end screen and the build entry under ' + LIMIT + ' ms (worst ' + worst.toFixed(2) + ' ms over ' + rec.length + ' entries)', rec.length >= 4 && rec.some((r) => r[0] === '6/0') && rec.some((r) => r[0] === '0/1') && worst < LIMIT,
      rec.map((r) => r[0] + ':' + r[1].toFixed(2) + '/' + r[2] + 'f').join(' '));
    errors.push(...errs);
    await ctx.close();
  }
  // 9. phone 844x390, touch only: tap the splash, tap START, the intro waits for her line, a tap -> build
  {
    const { pg, ctx, errs } = await open(PHONE);
    await waitMode(pg, 2, 5000); await pg.waitForTimeout(400); await tapAt(pg, 208, 104); const menu = await waitMode(pg, 3, 3000);
    await tapAt(pg, 122, 100); const intro = await waitMode(pg, 6, 3000);
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {});
    await tapAt(pg, 208, 104); const build = await waitState(pg, 'build', 3000);
    check('E4c2 phone 844x390, touch: splash tap, START tap, intro line, tap -> build (menu ' + menu + ', intro ' + intro + ', build ' + build + ')', menu && intro && build && errs.length === 0, errs.slice(0, 3).join(' | '));
    errors.push(...errs);
    await ctx.close();
  }
  // 10. storage that throws: the game still reaches the build screen
  {
    const { pg, ctx, errs } = await open(null, null, 'Storage.prototype.getItem = function () { throw new Error("blocked"); }; Storage.prototype.setItem = function () { throw new Error("blocked"); };');
    await waitMode(pg, 2, 5000); await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await waitMode(pg, 3, 3000);
    await pg.keyboard.press('Enter'); await waitMode(pg, 6, 3000);
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {});
    await pg.keyboard.press('Enter'); const build = await waitState(pg, 'build', 3000);
    check('E4c2 storage blocked: the menu and intro still lead to the build screen', build && errs.length === 0, errs.slice(0, 3).join(' | '));
    errors.push(...errs);
    await ctx.close();
  }
  // 11. files missing: music -> silent and playable; tower background -> the old title; logo -> the menu without a splash
  {
    const r = [];
    for (const [block, want] of [[['.mp3'], 'music'], [['tower_bg.png'], 'tower'], [['v_logo_strip.png'], 'logo']]) {
      const { pg, ctx, errs } = await open(null, block);
      await pg.waitForTimeout(want === 'tower' ? 4600 : 1500);
      const f = await fe(pg);
      let ok;
      if (want === 'music') { await pg.waitForTimeout(400); await pg.keyboard.press('Enter'); await waitMode(pg, 3, 3000); await pg.keyboard.press('Enter'); await waitMode(pg, 6, 3000);
        await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {}); await pg.keyboard.press('Enter');
        const m = await mus(pg); ok = await waitState(pg, 'build', 3000) && (m.state === 'fallback' || m.cur === -1); r.push('music ' + ok + ' ' + m.state); }
      else if (want === 'tower') { await pg.keyboard.press('Enter'); ok = f.mode === 0 && await waitState(pg, 'build', 3000); r.push('tower ' + ok + ' mode ' + f.mode); }
      else { ok = f.mode === 3 && !f.logo; r.push('logo ' + ok + ' mode ' + f.mode); }
      if (!ok || errs.length) r.push('FAIL ' + errs.slice(0, 2).join(' | '));
      errors.push(...errs);
      await ctx.close();
    }
    check('E4c2 missing files: ' + r.join('; '), r.every((x) => !x.startsWith('FAIL') && / true /.test(x + ' ')), r.join('; '));
  }
  // shots from this build
  {
    const { pg, ctx } = await open();
    const shots = path.join(dir, 'shots');
    await waitMode(pg, 2, 5000); await pg.waitForTimeout(900); await pg.screenshot({ path: path.join(shots, 'e4c2_splash.png') });
    await pg.keyboard.press('Enter'); await waitMode(pg, 3, 3000); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(shots, 'e4c2_title_desktop.png') });
    await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(shots, 'e4c2_options.png') });
    await pg.keyboard.press('Escape'); await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(shots, 'e4c2_credits.png') });
    await pg.keyboard.press('Escape'); await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter');
    await pg.waitForFunction(() => window.__game.fe().idx >= 39, null, { timeout: 10000 }).catch(() => {}); await pg.screenshot({ path: path.join(shots, 'e4c2_intro_line.png') });
    await ctx.close();
    const p2 = await open(PHONE); await waitMode(p2.pg, 2, 5000); await p2.pg.waitForTimeout(400); await tapAt(p2.pg, 208, 104); await waitMode(p2.pg, 3, 3000); await p2.pg.waitForTimeout(300);
    await p2.pg.screenshot({ path: path.join(shots, 'e4c2_title_phone_844x390.png') }); await p2.ctx.close();
  }
  // 12. E4e1 fix 10 (owner 00:58: no music on the phone in the claude.ai artifact, a frame served from a sub-path of its own origin): the
  // page served from /some/dir/index.html fetches both tracks relative to the page (status of each fetch reported), and on a phone one tap
  // brings the context from 'suspended' to 'running' with the autoplay policy that needs a gesture (the other checks allow autoplay)
  {
    // Chrome's default policy (a context made at load starts 'suspended'; probe /tmp/e4e1/ac2.js: the 'user-gesture-required' value let it run)
    const gb = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=document-user-activation-required'] });
    const sub = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (!u.startsWith('/some/dir/')) { r.writeHead(404); r.end(); return; }
      const rel = u.slice('/some/dir/'.length), f = path.join(dir, rel === 'index.html' ? name : rel);
      if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
      r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
    });
    await new Promise((ok) => sub.listen(0, '127.0.0.1', ok));
    const ctx = await gb.newContext(PHONE);
    await ctx.addInitScript({ content: CAP60 });
    // the page logs its own context state every 100 ms, the time of the first touch, and each unlock call (resume(), or a buffer source
    // started while the context is suspended) with the input event being dispatched at that moment. iOS resumes only inside an activating
    // gesture (touchend, a touch pointerup, click; a touch pointerdown is not one, MDN User activation); Chrome's emulated touch activates
    // on pointerdown too and Chrome resumes a context later anyway, so the check asks for an unlock call inside an iOS-activating touch
    // event. A Playwright evaluate counts as a user gesture, so nothing is evaluated until the tap is done
    await ctx.addInitScript({ content: "(function () { var L = window.__mt = { s: [], tap: -1, un: [], cur: '' }; window.addEventListener('touchstart', function () { if (L.tap < 0) L.tap = performance.now(); }, true);" +
      " ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (n) { window.addEventListener(n, function (e) { L.cur = n + (e.pointerType ? ':' + e.pointerType : ''); window.addEventListener(n, function () { L.cur = ''; }, { once: true }); }, true); });" +
      " var r0 = AudioContext.prototype.resume; AudioContext.prototype.resume = function () { L.un.push('resume@' + (L.cur || 'none')); return r0.apply(this, arguments); };" +
      " var s0 = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function () { if (this.context.state !== 'running') L.un.push('start@' + (L.cur || 'none')); return s0.apply(this, arguments); };" +
      " setInterval(function () { var g = window.__game; if (g && g.music) { var m = g.music(); L.s.push([performance.now(), m.ctx, m.state]); } }, 100); })();" });
    const pg = await ctx.newPage(), errs = [], tracks = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    // voice1 (2026-12-13): voice lines are mp3 too; music tracks and voice files are listed apart, each must come from the sub-path
    const voiceT = [];
    pg.on('response', (r) => { if (/\.mp3$/.test(r.url())) (/\/voice\//.test(r.url()) ? voiceT : tracks).push(r.status() + ' ' + r.url().replace(/^https?:\/\/[^/]+/, '')); });
    let before = null, after = null;
    try {
      await pg.goto('http://127.0.0.1:' + sub.address().port + '/some/dir/index.html');
      await pg.waitForTimeout(4000);
      await tapAt(pg, 208, 104);
      await pg.waitForTimeout(1500);
      const L = await pg.evaluate(() => window.__mt);
      const pre = L.s.filter((x) => x[0] < L.tap), post = L.s.filter((x) => x[0] > L.tap && x[0] < L.tap + 1000);
      before = pre.length ? { ctx: pre[pre.length - 1][1], state: pre[pre.length - 1][2], n: pre.length } : null;
      after = post.length ? { ctx: post[post.length - 1][1], state: post[post.length - 1][2], n: post.length, un: L.un } : null;
    } catch (e) { errs.push('driver: ' + (e && e.message || e)); }
    check('E4c2 music from a sub-path page (E4e1 fix 10): both tracks fetched relative to /some/dir/ (' + tracks.join(', ') + '), music ' + (after && after.state) + ', context ' + (before && before.ctx) + ' before, ' + (after && after.ctx) + ' after one tap; unlock calls: ' + (after && after.un.join(' ')),
      tracks.length === 2 && tracks.every((t) => /^200 \/some\/dir\/music\//.test(t)) && voiceT.every((t) => /^200 \/some\/dir\/voice\//.test(t)) && !!before && before.ctx === 'suspended' && !!after && after.state === 'loaded' && after.ctx === 'running' && after.un.some((u) => /@(pointerup:touch|touchend|click)$/.test(u)) && errs.length === 0,
      JSON.stringify({ tracks, before: before && { state: before.state, ctx: before.ctx }, after: after && { state: after.state, ctx: after.ctx }, errs: errs.slice(0, 3) }));
    errors.push(...errs);
    await ctx.close(); await gb.close(); sub.close();
  }
  for (const s of servers) s.close();
  await browser.close();
};
if (require.main === module) {
  const results = [];
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html'));
  const errors = [];
  module.exports({ errors, GAME, check: (n, ok, d) => results.push({ n, ok, d }) }).then(() => {
    let pass = 0; for (const r of results) { if (r.ok) pass++; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.n); if (!r.ok && r.d) console.log('     ' + r.d); }
    console.log(pass + ' of ' + results.length + ' E4c2 checks pass'); process.exit(pass === results.length ? 0 : 1);
  }, (e) => { console.log('RUNNER ERROR ' + (e && e.stack || e)); process.exit(2); });
}

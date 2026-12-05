// Shorts2 capture (2026-12-05, owner 13:19 three Shorts): the trailer capture plus the twist (LOCK & ARM, betrayal cards, climb).
// Segments A/B are only navigated (not saved). Twist frames (E-H) go only into the twist-reveal Short. Based on: the real build on a virtual clock (rAF + performance.now driven here), 30 fps, real keys and clicks.
// Only pre-lock material (title, intro, build, Test on Hero): the twist stays hidden. usage: node capture.js <outDir>
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const DIR = '/home/claude/the-game-is-out-to-get-you/builds/e4b', OUT = process.argv[2], DT = 1000 / 30, K = 4;
const VC = '(function () { var q = [], now = 0; performance.now = function () { return now; }; window.requestAnimationFrame = function (cb) { q.push(cb); return q.length; }; window.cancelAnimationFrame = function () {};' +
  ' window.__vc = { tick: function (ms) { now += ms; var l = q.splice(0, q.length); for (var i = 0; i < l.length; i++) { try { l[i](now); } catch (e) { console.error("vc " + (e && e.message)); } } return l.length; } }; })();';
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.png') ? 'image/png' : f.endsWith('.mp3') ? 'audio/mpeg' : 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((o) => srv.listen(0, '127.0.0.1', o));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ viewport: { width: 416 * K, height: 208 * K } });
  await ctx.addInitScript({ content: VC });
  const pg = await ctx.newPage(), errs = [], log = [];
  pg.on('pageerror', (e) => errs.push(e.message)); pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  let seg = '', n = 0;
  const startSeg = (s) => { seg = s; n = 0; fs.mkdirSync(path.join(OUT, s), { recursive: true }); };
  const tick = () => pg.evaluate((d) => window.__vc.tick(d), DT);
  const cap = async (frames) => { for (let i = 0; i < frames; i++) { await tick(); n++; await pg.screenshot({ type: 'jpeg', quality: 92, path: path.join(OUT, seg, String(n).padStart(5, '0') + '.jpg') }); } };
  const until = async (fn, max, arg) => { for (let i = 0; i < max; i++) { if (await pg.evaluate(fn, arg)) return true; await tick(); await pg.waitForTimeout(4); } log.push('until timeout ' + fn.toString().slice(0, 60)); return false; };
  const scr = (gx, gy) => pg.evaluate(([x, y]) => { const r = document.querySelector('canvas').getBoundingClientRect(), k = r.width / 416; return [r.left + x * k, r.top + y * k]; }, [gx, gy]);
  const click = async (x, y, capture) => { await pg.mouse.move(x, y); await pg.mouse.down(); if (capture) await cap(2); else { await tick(); await tick(); } await pg.mouse.up(); };
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/index.html');
  for (let i = 0; i < 400; i++) { await pg.waitForTimeout(10); if (await pg.evaluate(() => !!window.__game)) break; }
  await until(() => window.__game.fe().mode === 2, 900);
  await until(() => false, 20);
  await pg.keyboard.press('Enter');
  await until(() => window.__game.fe().mode === 3, 300);
  // A: title / menu, 9.0 s
  await until(() => false, 30);
  await pg.keyboard.press('Enter');
  await until(() => window.__game.fe().mode === 6, 300);
  // B: intro, 12.0 s
  await until(() => false, 30);
  await until(() => window.__game.fe().idx >= 39, 1500);
  await until(() => false, 12);
  await pg.keyboard.press('Enter');
  await until(() => window.__game.core.G.state === 'build', 600);
  // plan: legal tiles on room 0 near the Hero's route, swept left to right; trial pieces erased again (time frozen, nothing drawn)
  const plan = await pg.evaluate(() => {
    const c = window.__game.core, G = c.G, L = c.layouts[0], COLS = c.cfg.COLS; G.tut = -1; G.tutDone = 7; G.buildRoom = 0;
    const kinds = ['spike', 'turret', 'spike', 'skeleton', 'turret', 'tar', 'spike', 'turret', 'skeleton', 'spike'], out = [];
    const near = (x, y) => { let d = 99; for (let k = 0; k < L.route.length; k++) if (L.route[k]) { const dx = Math.abs(k % COLS - x), dy = Math.abs(((k / COLS) | 0) - y); d = Math.min(d, Math.max(dx, dy)); } return d; };
    for (let i = 0; i < kinds.length; i++) {
      const t = kinds[i], xmin = 3 + Math.floor(i * 18 / kinds.length), cand = [];
      for (let y = 1; y < 12; y++) for (let x = xmin; x < Math.min(24, xmin + 6); x++) cand.push([near(x, y) + (t === 'turret' ? Math.abs(near(x, y) - 2) : 0), x, y]);
      cand.sort((a, b) => a[0] - b[0]);
      for (const [, x, y] of cand) { const np = L.np; if (c.placeAt(0, t, x, y) === '' && L.np > np) { if (L.pathOk) { out.push([t, x, y]); break; } c.placeAt(0, 'erase', x, y); } }
    }
    for (let i = out.length - 1; i >= 0; i--) c.placeAt(0, 'erase', out[i][1], out[i][2]);
    return { out, g: [c.ui.grid.ox, c.ui.grid.oy, c.cfg.BUILD_TILE], test: c.ui.test, np: L.np, cr: G.cruelty };
  });
  log.push('plan ' + JSON.stringify(plan.out) + ' left np ' + plan.np + ' cruelty ' + plan.cr);
  await until(() => false, 15);
  // C: build montage, 12.0 s (number keys pick the piece, hover shows the ghost, click places; one turret turned)
  startSeg('C');
  const keyOf = { spike: '1', turret: '2', skeleton: '3', tar: '4' };
  let turned = false;
  for (const [t, x, y] of plan.out) {
    if (n >= 330) break;
    await pg.keyboard.press(keyOf[t]);
    const [sx, sy] = await scr(plan.g[0] + (x + 0.5) * plan.g[2], plan.g[1] + (y + 0.5) * plan.g[2]);
    await pg.mouse.move(sx, sy); await cap(10);
    await click(sx, sy, true); await cap(12);
    if (t === 'turret' && !turned && n < 290) { turned = true; await cap(6); await click(sx, sy, true); await cap(10); }
  }
  await pg.mouse.move(5, 5);
  if (n < 360) await cap(360 - n);
  log.push('C frames ' + n + ' placed ' + await pg.evaluate(() => { const c = window.__game.core; return c.layouts[0].np + ' pathOk ' + c.layouts[0].pathOk + ' cruelty ' + c.G.cruelty; }));
  // D: Test on Hero, 9.67 s (290 frames): the real button, the confirm window, Enter
  startSeg('D');
  const tr = plan.test, [tx, ty] = await scr(tr.x + tr.w / 2, tr.y + tr.h / 2);
  await pg.mouse.move(tx, ty); await cap(6); await click(tx, ty, true); await cap(22);
  await pg.keyboard.press('Enter'); await cap(260);
  log.push('D state ' + await pg.evaluate(() => window.__game.core.G.state));

  // E: LOCK & ARM window (Enter opens it; '1' picks SEND HIM IN; Enter once the window takes input)
  // the test ends on its own (10 s) and shows the hit-count card: dismiss it once it takes input, back to the build screen
  for (let i = 0; i < 900; i++) {
    const s = await pg.evaluate(() => { const c = window.__game.core; return c.G.state + (c.G.state === 'card' && c.G.cardT >= c.cfg.CARD_MIN ? '+' : ''); });
    if (s === 'build') break; if (s === 'card+') await pg.keyboard.press('Enter'); await tick();
  }
  log.push('after test ' + await pg.evaluate(() => window.__game.core.G.state));
  await until(() => false, 20);
  startSeg('E');
  await pg.keyboard.press('Enter'); await cap(6);
  for (let i = 0; i < 90 && !(await pg.evaluate(() => { const c = window.__game.core; return c.G.state === 'card' && c.G.cardT >= c.cfg.CARD_MIN; })); i++) await cap(1);
  await cap(14); await pg.keyboard.press('1'); await cap(10); await pg.keyboard.press('Enter'); await cap(4);
  log.push('E frames ' + n + ' state ' + await pg.evaluate(() => window.__game.core.G.state));
  // F: betrayal cards, each held 1.6 s after it takes input
  startSeg('F');
  for (let k = 0; k < 8 && await pg.evaluate(() => window.__game.core.G.state === 'card'); k++) {
    for (let i = 0; i < 120 && !(await pg.evaluate(() => { const c = window.__game.core; return c.G.cardT >= c.cfg.CARD_MIN; })); i++) await cap(1);
    await cap(48); await pg.keyboard.press('Enter'); await cap(3);
  }
  log.push('F frames ' + n + ' state ' + await pg.evaluate(() => window.__game.core.G.state));
  // G/H: the climb with the mid bot, hearts held (no death card), climb tutorial off; the 3 s safe start is not saved
  await until(() => window.__game.core.G.state === 'room', 600);
  await pg.addScriptTag({ path: path.join(DIR, 'tests', 'bot.js') });
  await pg.evaluate(() => { const core = window.__game.core, bot = window.makeBot(core, { skill: 'mid', seed: 3 }), orig = core.update;
    core.G.tut = -1; core.G.tutOn = false;
    core.update = function (dt) { if (core.G.state === 'room') bot(dt); orig(dt); if (core.G.state === 'room') core.G.hearts = core.cfg.HEARTS; while (core.G.state === 'card') { core.G.cardT = 9; core.input.confirm = true; orig(1 / 60); } }; });
  await until(() => window.__game.core.room.t > 3.2, 300);
  startSeg('G'); await cap(420);
  log.push('G room ' + await pg.evaluate(() => { const c = window.__game.core; return c.G.ci + ' ' + c.room.kind + ' damage ' + c.G.stats.damage; }));
  await until(() => { const c = window.__game.core; return c.G.ci >= 1 && c.room.t > 1; }, 2400);
  startSeg('H'); await cap(420);
  log.push('H room ' + await pg.evaluate(() => { const c = window.__game.core; return c.G.ci + ' ' + c.room.kind + ' ' + c.G.state; }));
  log.push('errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  fs.writeFileSync(path.join(OUT, 'log.txt'), log.join('\n') + '\n');
  console.log(log.join('\n'));
  await browser.close(); srv.close();
})();

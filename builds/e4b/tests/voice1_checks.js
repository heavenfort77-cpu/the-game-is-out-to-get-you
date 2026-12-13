// voice1 checks (owner 2026-12-13 16:4x / 16:45): the sung track (0) plays on the title and build screens only; the test run, cards,
// scenes and the climb play the instrumental (1). With FEATURES.singBuildOnly off, the old mapping (room 1; build, title, test 0).
// The state is set and the game's own frame loop picks the track (musTick); the check waits on __game.music().want, never the clock.
// voice1 voice (16:50 / 16:55): files load, WHAT / WHY in the turn, the moved line, SLASH naming keys or touch, fire and guard lines,
// villain rules, the off switch. Standalone: node tests/voice1_checks.js [game.html]; exits 1 on any FAIL.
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
    const pg = await (await br.newContext({ viewport: { width: 832, height: 416 }, hasTouch: true })).newPage();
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
    // ---- the voice (owner 16:50 / 16:55). Lines are real audio: waits are on __game.voice() state, capped, never a fixed sleep ----
    const V = () => pg.evaluate(() => window.__game.voice());
    const until = async (fn, ms) => { const t0 = Date.now(); for (;;) { const v = await V(); if (fn(v)) return v; if (Date.now() - t0 > ms) return v; await pg.waitForTimeout(150); } };
    const said = (v, name) => v.plays.some((q) => q[1] === name);
    let v = await until((x) => x.state === 'ready', 60000);
    check('voice1 all ' + v.n + ' voice files load and decode', v.state === 'ready' && v.got === v.n, JSON.stringify({ state: v.state, got: v.got }));
    await pg.evaluate(() => { window.__game.core.cfg.FEATURES.singBuildOnly = true; });
    // new player's first turn: WHAT then WHY over the turn scene, the music ducked under a line
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; window.__game.setTimeScale(0); G.tutOn = true; G.tutDone = 0; c.cfg.FEATURES.voice = true; c.cfg.FEATURES.bladeFed = true;
      for (let room = 0; room < G.nRooms; room++) for (const t of ['spike', 'turret', 'skeleton']) for (let k = 30; k < 280; k++) { const L = c.layouts[room], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(room, t, x, y) !== '' || L.np <= n) continue; break; }
      G.uiVersion++; c.lockBuild(); });
    const at = (u) => pg.evaluate(async (u) => { const g = window.__game, G = g.core.G, cap = g.scene().capT; let n = 0;
      while (G.scene >= 0 && G.sceneT < cap + u && n++ < 4000) g.core.update(1 / 60);
      const f0 = g.stats.frames; while (g.stats.frames - f0 < 3) await new Promise((r) => requestAnimationFrame(r)); return G.state; }, u);
    let duckMin = 9;
    for (let u = 0.2; u <= 5.6; u += 0.2) { await at(u); const x = await V(); if (x.duck < duckMin) duckMin = x.duck; }
    // pace1 (owner 2026-12-14 "too much too fast"): with the gate coming, the turn scene is silent (the gate's first banner and the Hero
    // say WHAT next); without pace1, or with no gate, she says it over the turn scene with the music ducked
    const silentTurn = await pg.evaluate(() => { const c = window.__game.core; return !!(c.cfg.FEATURES.pace1 && c.G.gateOn); });
    v = silentTurn ? await V() : await until((x) => said(x, 'kay_what'), 8000);
    check('voice1 WHAT in a new player\'s turn scene: ' + (silentTurn ? 'none (pace1: the gate says it next)' : 'said, the music ducked under it (duck ' + duckMin.toFixed(2) + ')'),
      silentTurn ? !said(v, 'kay_what') : said(v, 'kay_what') && duckMin < 0.5, JSON.stringify(v.plays));
    // gate1: outside the door: the Hero's WHAT and WHY lines with the banners, hers naming the SLASH button, the Hero again as the seal breaks
    const play = (sec, right, slash) => pg.evaluate(async ([sec, right, slash]) => { const g = window.__game, c = g.core, G = c.G; let n = 0;
      for (let t = 0; t < sec && n++ < 6000; t += 1 / 60) { c.player.inv = 9; G.hearts = c.cfg.HEARTS; if (right) { c.input.mx = 1; c.input.my = c.room.kind === 'gate' ? -0.5 : 0; } if (slash && c.room.kind === 'gate' && c.room.gateK >= c.cfg.GATE.AT.length && !c.room.exitOpen) c.input.slash = true; c.update(1 / 60); if (G.state !== 'room') break; }
      c.input.mx = 0; c.input.my = 0; const f0 = g.stats.frames; while (g.stats.frames - f0 < 3) await new Promise((r) => requestAnimationFrame(r)); return c.room.kind + ' ' + G.banner; }, [sec, right, slash]);
    await pg.evaluate(async () => { const g = window.__game, G = g.core.G; let n = 0; while (G.state !== 'room' && n++ < 4000) g.core.update(1 / 60); });
    const kind0 = await play(0.5);
    for (let k = 0; k < 40; k++) { await play(0.5); v = await V(); if (said(v, 'hero_h2')) break; await pg.waitForTimeout(250); }
    v = await until((x) => said(x, 'hero_h2'), 9000);
    check('voice1 gate (' + kind0 + '): the Hero says "Your dungeon. Your traps." then the WHY line with the banners', said(v, 'hero_h1') && said(v, 'hero_h2') && v.plays.findIndex((q) => q[1] === 'hero_h1') < v.plays.findIndex((q) => q[1] === 'hero_h2'), JSON.stringify(v.plays));
    // pace1: the SLASH banner now comes when her reading time is up and the voice is quiet; the bot waits for its line before slashing
    // (slashing inside the same 0.5 s chunk opened the door before a frame showed the banner)
    for (let k = 0; k < 60; k++) { await play(0.5); v = await V(); if (said(v, 'kay_slash_key')) break; await pg.waitForTimeout(250); }
    for (let k = 0; k < 30; k++) { await play(0.5, false, true); v = await V(); if (said(v, 'hero_h3')) break; await pg.waitForTimeout(250); }
    v = await until((x) => said(x, 'hero_h3'), 9000);
    check('voice1 gate: the SLASH banner -> "Slash! E, or click."; the seal breaks -> the Hero\'s "Go on."', said(v, 'kay_slash_key') && said(v, 'hero_h3'), JSON.stringify(v.plays));
    // chamber 1: the moved banner's line
    let kind1 = '';
    for (let k = 0; k < 40 && !/^plain/.test(kind1); k++) kind1 = await play(0.5, true);
    // less1 (owner 2026-12-14 "remove those that are too much"): after the gate, chamber 1 has no moved banner and no "He moved them"
    const less = await pg.evaluate(() => !!window.__game.core.cfg.FEATURES.less1);
    v = less ? (await pg.waitForTimeout(6000), await V()) : await until((x) => said(x, 'kay_moved'), 15000);
    check('voice1 chamber 1 after the gate (' + kind1 + '): ' + (less ? 'no "He moved them" (less1)' : '"He moved them" with the moved banner'), less ? !said(v, 'kay_moved') : said(v, 'kay_moved'), JSON.stringify({ plays: v.plays }));
    // HOW: the strip's SLASH line -> the keyboard take; again -> the second take; fire and guard lines
    const strip = (i) => pg.evaluate(async (i) => { const g = window.__game, G = g.core.G; G.tut = -1; let f0 = g.stats.frames; while (g.stats.frames - f0 < 3) await new Promise((r) => requestAnimationFrame(r)); G.tut = i < 0 ? g.core.TUT_GUARD : i; f0 = g.stats.frames; while (g.stats.frames - f0 < 3) await new Promise((r) => requestAnimationFrame(r)); }, i);
    await strip(9); v = await until((x) => x.plays.filter((q) => q[1] === 'kay_slash2_key').length >= 1, 12000);
    await strip(11); v = await until((x) => said(x, 'kay_fire'), 12000);
    await strip(-1); v = await until((x) => said(x, 'kay_guards'), 12000);
    check('voice1 HOW: the strip SLASH line asked again -> the second key take; the fire and guard lines', ['kay_slash2_key', 'kay_fire', 'kay_guards'].every((k) => said(v, k)), JSON.stringify(v.plays));
    // villain: never in chamber 1 of a new player's first climb; calm in a later chamber -> one line, then none again in that chamber
    const calm = () => pg.evaluate(async () => { const g = window.__game, c = g.core, G = c.G; G.tut = -1; c.room.t = 30; G.climbTime += 100; c.player.inv = 0;
      for (const e of c.enemies) e.on = false; for (const q of c.shots) q.on = false; const f0 = g.stats.frames; while (g.stats.frames - f0 < 4) await new Promise((r) => requestAnimationFrame(r)); });
    await until((x) => x.cur < 0 || true, 10); await pg.waitForTimeout(6000);
    const nV = (x) => x.plays.filter((q) => q[0] >= 10).length;
    let v0 = await V(); await calm(); await pg.waitForTimeout(1500); let v1 = await V();
    const noC1 = nV(v1) === nV(v0);
    await pg.evaluate(() => { const G = window.__game.core.G; G.tutOn = false; });
    await calm(); v1 = await until((x) => nV(x) > nV(v0), 4000);
    const one = nV(v1) === nV(v0) + 1;
    await pg.waitForTimeout(6000); await calm(); await pg.waitForTimeout(1500); const v2 = await V();
    check('voice1 villain: none in chamber 1 of a new player\'s climb, one when calm later, not a second in the same chamber', noC1 && one && nV(v2) === nV(v1), JSON.stringify({ noC1, one, n: [nV(v0), nV(v1), nV(v2)], last: v2.plays.slice(-3) }));
    // touch: after a touch the SLASH line names the touch button
    await pg.evaluate(() => { const G = window.__game.core.G; G.tutOn = true; });
    await pg.touchscreen.tap(200, 200); await pg.waitForTimeout(6000);
    await strip(9); v = await until((x) => x.plays.some((q) => q[1] === 'slash2_touch' || q[1] === 'slash_touch'), 12000);
    check('voice1 touch: after a touch the SLASH line names the touch button', v.touch && v.plays.some((q) => q[1] === 'kay_slash2_touch'), JSON.stringify({ touch: v.touch, last: v.plays.slice(-2) }));
    // off: no line
    await pg.waitForTimeout(6000); const nOff = (await V()).plays.length;
    await pg.evaluate(() => { window.__game.core.cfg.FEATURES.voice = false; }); await strip(11); await strip(9); await pg.waitForTimeout(2000);
    check('voice1 FEATURES.voice off: no line', (await V()).plays.length === nOff, String(nOff));
    check('voice1 no page error', errs.length === 0, errs.slice(0, 2).join(' | '));
  } catch (e) { check('voice1 ran', false, String(e)); }
  await br.close(); srv.close();
  console.log(out.join('\n')); console.log((out.length - fails) + ' of ' + out.length + ' voice1 checks pass'); process.exit(fails ? 1 : 0);
})();

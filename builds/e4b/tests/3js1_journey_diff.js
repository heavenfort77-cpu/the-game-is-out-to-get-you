require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// 3js1 (owner 2026-12-06 "three.js"): same-frame look check over the whole player journey. Every GL draw call is also drawn on a hidden
// Canvas2D (window.__GLX_MIRROR, what the canvas build does with the same calls); at each screen the GL frame is read back and compared:
// pixels that differ at all / by more than 2 levels, largest difference, colour counts; a side-by-side PNG for any screen over 2 levels.
// Screens: splash, menu, options, credits, intro (3 moments), build screen, every card on the way into the climb, every chamber of the
// climb (good bot playing), pause, a cycle-2 ambush cutscene (3 moments) and the ending monologue (3 moments, push-in and cut); phone
// (touch strip, landscape) as a second pass. Served over http from the game's folder (cutscene files are fetched).
// Pass/fail per screen: > 2 levels on at most LIM.DIFF2 of the pixels (the ring-dot edge residue of 3js0 is 0.1-0.5%), no page errors.
// Usage: node tests/3js1_journey_diff.js [game.html] [out_dir]
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index_3js0.html')), OUT = process.argv[3] || '/tmp/3js1_journey';
const LIM = { DIFF2: 0.01 };
let pass = 0, fail = 0;
const lines = [];
function check(n, ok, d) { ok ? pass++ : fail++; const s = (ok ? 'PASS ' : 'FAIL ') + n + (d ? '  [' + d + ']' : ''); lines.push(s); console.log(s); }

async function capture(pg) {
  const ok = await pg.evaluate(() => { const g = window.__game.glx; if (!g || !g.isGL || !g.mirrorOn) return false; g.requestCapture(); return true; });
  if (!ok) return null;
  for (let i = 0; i < 40; i++) {
    const c = await pg.evaluate(() => window.__game.glx.takeCapture());
    if (c) return c;
    await pg.evaluate(() => window.dispatchEvent(new Event('resize')));
    await pg.waitForTimeout(80);
  }
  return null;
}
async function sideBySide(pg, c, file) {
  const url = await pg.evaluate(async (c) => {
    const load = (s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = s; });
    const a = await load(c.gl), b = await load(c.ref), w = c.w, h = c.h, can = document.createElement('canvas');
    can.width = w * 3 + 8; can.height = h; const g = can.getContext('2d'); g.fillStyle = '#ff00ff'; g.fillRect(0, 0, can.width, h);
    g.drawImage(b, 0, 0); g.drawImage(a, w + 4, 0);
    const t = document.createElement('canvas'); t.width = w; t.height = h; const tg = t.getContext('2d');
    tg.drawImage(a, 0, 0); const A = tg.getImageData(0, 0, w, h); tg.drawImage(b, 0, 0); const B = tg.getImageData(0, 0, w, h);
    for (let i = 0; i < A.data.length; i += 4) { const d = Math.max(Math.abs(A.data[i] - B.data[i]), Math.abs(A.data[i + 1] - B.data[i + 1]), Math.abs(A.data[i + 2] - B.data[i + 2]));
      if (d > 0) { B.data[i] = 255; B.data[i + 1] = d > 2 ? 0 : 200; B.data[i + 2] = 255; } else { B.data[i] >>= 2; B.data[i + 1] >>= 2; B.data[i + 2] >>= 2; } }
    tg.putImageData(B, 0, 0); g.drawImage(t, w * 2 + 8, 0);
    return can.toDataURL('image/png');
  }, c);
  fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
}
async function shot(pg, tag, errs) {
  const c = await capture(pg);
  const where = await pg.evaluate(() => { const G = window.__game.core.G, f = window.__game.fe(); return G.state + (G.scene >= 0 ? ' scene ' + G.scene : '') + (f.mode ? ' fe ' + f.mode : '') + (G.state === 'room' || G.state === 'test' ? ' ' + window.__game.core.room.kind : ''); });
  if (!c) { check(tag + ' (' + where + '): captured', false, 'no capture'); return; }
  const px = c.w * c.h, d2 = c.diff2 / px;
  if (c.diff2 > 0) await sideBySide(pg, c, path.join(OUT, tag.replace(/[^a-z0-9]+/gi, '_') + '.png'));
  check(tag + ' (' + where + '): > 2 levels on <= ' + (100 * LIM.DIFF2) + '% of pixels, no page errors', d2 <= LIM.DIFF2 && errs.length === 0,
    'differ ' + (100 * c.diff / px).toFixed(3) + '%, > 2 levels ' + (100 * d2).toFixed(3) + '%, max ' + c.maxD + ', colours GL ' + c.glColours + ' / Canvas2D ' + c.refColours + ', draw calls ' + c.calls + (errs.length ? ', errors ' + errs.slice(0, 2).join(' | ') : ''));
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const ROOT = path.dirname(GAME), MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');
  await new Promise((r) => srv.on('listening', r));
  const { chromium } = require(PW);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  console.log('testing ' + GAME + ' sha256 ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12));
  for (const view of ['desktop', 'phone']) {
    const ctx = await browser.newContext(view === 'desktop' ? { viewport: { width: 1920, height: 1080 } } : { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    await ctx.addInitScript({ content: 'window.__GLX_MIRROR = true; try { localStorage.clear(); } catch (e) {}' });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 200)); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + path.basename(GAME));
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
    const isGL = await pg.evaluate(() => !!(window.__game.glx && window.__game.glx.isGL));
    check(view + ': the build draws with three.js (WebGL2)', isGL);
    if (!isGL) { await ctx.close(); continue; }
    const fe = () => pg.evaluate(() => window.__game.fe().mode);
    const key = async (k, n) => { for (let i = 0; i < (n || 1); i++) { await pg.keyboard.press(k); await pg.waitForTimeout(150); } };
    const tap = async () => { if (view === 'phone') await pg.touchscreen.tap(422, 195); else await pg.mouse.click(960, 540); await pg.waitForTimeout(150); };
    await pg.waitForFunction(() => window.__game.fe().mode >= 2 && window.__game.scene().state !== 'loading', null, { timeout: 20000 });
    if (view === 'desktop') {
      await pg.waitForTimeout(1500); await shot(pg, view + ' splash', errs);
      for (let i = 0; i < 30 && await fe() !== 3; i++) { await key('Enter'); await pg.waitForTimeout(300); }
      await shot(pg, view + ' menu', errs);
      await key('ArrowDown'); await key('Enter'); await pg.waitForTimeout(300); await shot(pg, view + ' options', errs);
      await key('Enter'); await key('ArrowDown'); await key('Enter'); await pg.waitForTimeout(300); await shot(pg, view + ' credits', errs);
      await key('Enter'); await key('ArrowDown'); await pg.waitForTimeout(200);
      for (let i = 0; i < 5 && await fe() === 3; i++) { await key('Enter'); await pg.waitForTimeout(200); }
      for (const t of [600, 2500, 5000]) { await pg.waitForTimeout(t === 600 ? 600 : t - (t === 2500 ? 600 : 2500)); await shot(pg, view + ' intro ' + t + ' ms', errs); }
      for (let i = 0; i < 80 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await key('Enter'); await pg.waitForTimeout(400); }
    } else {
      for (let i = 0; i < 80 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await key('Enter'); await pg.waitForTimeout(350); }
    }
    await pg.waitForTimeout(800);
    await shot(pg, view + ' build screen', errs);
    // a few pieces, then the lock window (real key on desktop, core call on phone), then every card and scene moment into the climb
    await pg.addScriptTag({ path: path.join(__dirname, 'bot.js') });
    await pg.evaluate(() => { const core = window.__game.core; for (let r = 2; r < 10; r += 3) for (let c = 6; c < 20; c += 4) core.placeAt(0, 'lantern', c, r); core.placeAt(0, 'spike', 12, 6); window.__game.core.G.uiVersion++; });
    await pg.waitForTimeout(500); await shot(pg, view + ' build screen with pieces', errs);
    await pg.evaluate(() => { const core = window.__game.core; core.lockBuild(); });
    let n = 0;
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) === 'card'; i++) {
      const sc = await pg.evaluate(() => window.__game.core.G.scene);
      await pg.waitForTimeout(sc >= 0 ? 1500 : 700);
      await shot(pg, view + ' card / scene step ' + (n++), errs);
      await pg.evaluate(() => { const core = window.__game.core; core.G.cardT = Math.max(core.G.cardT, core.cfg.CARD_MIN + 0.01); if (core.G.scene >= 0) core.G.sceneT = 1e3; });
      await pg.waitForTimeout(100); await key('Enter'); await pg.waitForTimeout(400);
    }
    // every chamber of the climb: jump to its door the way run.js does, good bot plays 1.5 s, capture
    const kinds = await pg.evaluate(() => window.__game.core.chambers.slice(0, window.__game.core.G.chamberCount).map((c) => c.kind));
    await pg.evaluate(() => { const core = window.__game.core, bot = window.makeBot(core, { skill: 'good', seed: 1 }), orig = core.update;
      core.update = function (dt) { bot(dt); orig(dt); if (core.G.state === 'room') { core.G.hearts = core.cfg.HEARTS; } }; core.update.__orig = orig; window.__game.setTimeScale(1); });
    const seen = {};
    for (let i = 0; i < kinds.length; i++) {
      if (view === 'phone' && seen[kinds[i]]) continue;
      seen[kinds[i]] = 1;
      const got = await pg.evaluate((i) => { const core = window.__game.core;
        for (let k = 0; k < 3000 && !(core.G.ci === i && core.G.state === 'room'); k++) {
          if (core.G.state === 'card') { core.G.cardT = 1; core.G.scene = -1; core.input.confirm = true; core.update(core.cfg.STEP); continue; }
          core.G.ci = i - 1; core.G.tut = -1; core.G.tutOn = false; core.player.x = 25.5 * 16; core.player.y = 6 * 16;
          core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(core.cfg.STEP);
        }
        return core.G.ci === i && core.G.state === 'room'; }, i);
      if (!got) { check(view + ' chamber ' + i + ' ' + kinds[i] + ': reached', false, 'state ' + await pg.evaluate(() => window.__game.core.G.state)); continue; }
      if (view === 'phone' && i === 0) { await tap(); }
      await pg.waitForTimeout(1500);
      await shot(pg, view + ' chamber ' + i + ' ' + kinds[i], errs);
      if (i === 0) { await key('KeyP'); await pg.waitForTimeout(400); await shot(pg, view + ' paused', errs); await key('KeyP'); await pg.waitForTimeout(300); }
    }
    // a cycle-2 ambush cutscene (lock in cycle 2) and the ending (END HERE after Red): game time runs, shots at set scene times
    await pg.evaluate(() => { const core = window.__game.core; core.update = core.update.__orig || core.update; });
    const sceneShots = async (label, times) => {
      for (const t of times) {
        await pg.waitForFunction((t) => window.__game.core.G.scene < 0 || window.__game.core.G.sceneT >= t, t, { timeout: 40000 }).catch(() => {});
        if (await pg.evaluate(() => window.__game.core.G.scene) < 0) { check(view + ' ' + label + ' ' + t + ' s: scene on show', false, 'scene ended or never started'); return; }
        await shot(pg, view + ' ' + label + ' ' + t + ' s', errs);
      }
    };
    const amb = await pg.evaluate(() => { const c = window.__game.core; c.G.cycle = 2; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); return c.G.scene; });
    if (amb < 0) check(view + ' ambush scene starts in cycle 2', false, 'G.scene ' + amb); else await sceneShots('ambush scene', [1, 4, 8]);
    if (view === 'desktop') {
      await pg.evaluate(() => { const c = window.__game.core; c.G.cycle = 5; c.goNext('build'); c.G.state = 'card'; c.G.cardLines = ['x']; c.G.cardNext = 'choice'; c.G.cardT = 5; c.G.choice = 0; c.G.uiVersion++; });
      await pg.waitForTimeout(300); await key('Digit2'); await key('Enter'); await pg.waitForTimeout(300);
      const end = await pg.evaluate(() => window.__game.core.G.scene);
      if (end < 0) check(view + ' ending scene starts on END HERE', false, 'G.scene ' + end); else await sceneShots('ending scene', [2, 12, 22.5]);
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log('3js1 journey diff: ' + pass + '/' + (pass + fail) + ' passed');
  fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + '\n3js1 journey diff: ' + pass + '/' + (pass + fail) + ' passed\n');
  console.log('exit');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('THREW ' + (e && e.stack || e)); console.log('exit'); process.exit(2); });

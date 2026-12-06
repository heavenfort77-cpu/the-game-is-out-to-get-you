require('./gl_harness.js'); // 3js1: the GL harness first (tests/gl_harness.js)
// Full journey over http with the front end on (fresh storage: tutorial on), desktop 1248x624, frame cap 60, with the unused-render
// audit. usage: node audit_journey.js <game.html> <out.json> [extra init script]
const path = require('path'), http = require('http'), fs = require('fs');
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const [gameArg, outArg, extra] = process.argv.slice(2);
const GAME = path.resolve(gameArg), dir = path.dirname(GAME), name = path.basename(GAME);
const TYPES = { '.html': 'text/html', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.js': 'text/javascript', '.ogg': 'audio/ogg' };
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const srv = await new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(dir, u === '/' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(0, '127.0.0.1', () => ok(s)); });
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
  await ctx.addInitScript({ content: CAP60 });
  await ctx.addInitScript({ path: path.join(__dirname, 'render_audit_inst.js') });
  await ctx.addInitScript({ path: path.join(__dirname, 'bot.js') });
  if (extra) await ctx.addInitScript({ path: path.resolve(extra) });
  // bot hook (as tests/journey_inst.js): the bot plays inside the logic step while __botOn
  await ctx.addInitScript({ content: '(function () { var t = setInterval(function () { var g = window.__game; if (!g) return; clearInterval(t); var c = g.core, ou = c.update; c.update = function (dt) { if (window.__bot && window.__botOn && c.G.state === "room") window.__bot(dt); ou(dt); }; }, 0); })();' });
  const pg = await ctx.newPage(); const errs = [], log = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const ev = (f, a) => pg.evaluate(f, a);
  const st = () => ev(() => { const g = window.__game, c = g.core; return { s: c.G.state, k: c.room.kind, next: c.G.cardNext, tut: c.G.tut, scene: c.G.scene, fe: g.fe().mode, f: g.stats.frames }; });
  const L = async (what) => { const s = await st(); log.push([what, s.s, s.k, s.next, s.tut, s.scene, s.fe, s.f]); };
  async function waitFor(pred, ms, poke) { const t = Date.now(); let s; while (Date.now() - t < ms) { s = await st(); if (pred(s)) return s; if (poke) await poke(s); await sleep(150); } return st(); }
  async function key(k, ms) { await pg.keyboard.press(k); await sleep(ms || 150); }
  async function click(x, y) { const b = await pg.locator('canvas').boundingBox(); await pg.mouse.click(b.x + x * b.width / 416, b.y + y * b.height / 208); await sleep(150); }
  async function hoverTo(x, y) { const b = await pg.locator('canvas').boundingBox(); await pg.mouse.move(b.x + x * b.width / 416, b.y + y * b.height / 208, { steps: 6 }); await sleep(60); }
  const eraseRed = () => ev(() => { const c = window.__game.core, G = c.G; for (let r = 0; r < G.nRooms; r++) { const L = c.layouts[r]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) c.placeAt(r, 'erase', L.pieces[i].c, L.pieces[i].r); } });
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/' + name);
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 20000 });
  await ev(() => { window.__bot = window.makeBot(window.__game.core, { skill: 'good', seed: 1 }); });
  // splash -> menu
  await waitFor((s) => s.fe === 3, 20000, async (s) => { if (s.fe === 2) await key('Enter', 400); });
  await L('menu'); await sleep(1500);
  await key('ArrowDown', 400); await key('Enter', 1500); await L('options'); await key('ArrowRight', 300); await key('ArrowLeft', 300); await key('Escape', 800);
  await key('ArrowDown', 400); await key('Enter', 1500); await L('credits'); await key('Escape', 800);
  await key('ArrowUp', 300); await key('ArrowUp', 300); await L('menu sel'); await key('Enter', 500);
  // intro (first view: plays through; Enter skips only where allowed)
  await waitFor((s) => s.s === 'build', 150000, async () => { await key('Enter', 600); });
  await L('build (tutorial)'); await sleep(1500);
  const ui = await ev(() => { const u = window.__game.core.ui; return { tabs: u.tabs, cats: u.cats, test: u.test, lock: u.lock, grid: u.grid, tools: u.tools }; });
  // tutorial build lines as a new player: tab click, key 8, a piece, Enter on the rest, Test on Hero
  await click(ui.tabs[1].x + 20, ui.tabs[1].y + 12); await sleep(800);
  await key('Digit8', 800);
  const g = ui.grid, BT = 14;
  for (const [c, r] of [[6, 3], [10, 7], [14, 4]]) { await hoverTo(g.ox + c * BT + 7, g.oy + r * BT + 7); await click(g.ox + c * BT + 7, g.oy + r * BT + 7); await sleep(500); }
  for (let i = 0; i < 4; i++) { const s = await st(); if (s.tut < 0 || s.tut >= 6) break; await key('Enter', 700); }
  await eraseRed(); await sleep(300); await L('before test');
  await click(ui.test.x + 50, ui.test.y + 15);
  await waitFor((s) => s.s === 'test', 3000); await L('test'); await sleep(4000);
  await key('Enter', 300);
  await waitFor((s) => s.s === 'card', 8000); await sleep(1200); await L('test card'); await key('Enter', 600);
  await waitFor((s) => s.s === 'build', 3000); await sleep(800);
  for (let i = 0; i < 3; i++) { const s = await st(); if (s.tut < 0) break; await key('Enter', 700); }
  await L('build after tutorial');
  // more building on the second room tab: tools, hover, taps
  await click(ui.tools[1].x + ui.tools[1].w / 2, ui.tools[1].y + ui.tools[1].h / 2);
  for (const [c, r] of [[8, 5], [12, 2], [17, 8]]) { await hoverTo(g.ox + c * BT + 7, g.oy + r * BT + 7); await click(g.ox + c * BT + 7, g.oy + r * BT + 7); await sleep(400); }
  await click(ui.tabs[0].x + 20, ui.tabs[0].y + 12); await sleep(700);
  await eraseRed(); await sleep(300);
  // Lock & Arm -> ambush scene on the card
  await click(ui.lock.x + ui.lock.w / 2, ui.lock.y + ui.lock.h / 2);
  await waitFor((s) => s.s === 'card', 4000); await L('lock card');
  await sleep(2500); await L('ambush');
  await waitFor((s) => s.s === 'room', 60000, async (s) => { await key('Enter', 900); });
  await L('chamber 1 (tutorial)');
  await waitFor((s) => s.tut < 0, 30000, async () => { await key('Enter', 1400); });
  await ev(() => { window.__botOn = true; }); await sleep(8000); await L('plain played');
  const jump = (k) => ev((k) => { const c = window.__game.core; c.G.state = 'room'; let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== k) i++; c.G.ci = i - 1; c.goNext('next'); return c.room.kind; }, k);
  for (const k of ['remix', 'boss1', 'boss2']) {
    let s = await st(); if (s.s !== 'room' || s.k !== k) { if (s.s === 'card') { await key('Enter', 800); s = await st(); } if (s.k !== k || s.s !== 'room') await jump(k); }
    if (k !== 'remix') await ev(() => { window.__game.core.player.inv = 99; });
    await sleep(7000); await L(k);
  }
  // pause and resume
  await key('KeyP', 1500); await L('paused'); await key('KeyP', 500);
  // death card
  await ev(() => { window.__botOn = false; const c = window.__game.core; c.G.hearts = 1; c.player.inv = 0; });
  let dead = await waitFor((s) => s.s === 'over' || s.s === 'card', 4000);
  for (let n = 0; n < 100 && dead.s === 'room'; n++) {
    await ev(() => { const c = window.__game.core, p = c.player; c.G.hearts = 1; p.inv = 0; p.dashInv = 0; const F = c.F, T = c.cfg.TILE, C = c.cfg.COLS; let hit = -1; for (let i = 0; i < c.room.hazCount; i++) { const idx = c.hazList[i]; if (c.map[idx] & (F.SPA | F.SPB)) { hit = idx; break; } } if (hit >= 0) { p.x = (hit % C + 0.5) * T; p.y = (((hit / C) | 0) + 0.5) * T; } else { const e = c.enemies.find((x) => x.on); if (e) { p.x = e.x; p.y = e.y; } else if (c.hero.on) { p.x = c.hero.x; p.y = c.hero.y; } } });
    await sleep(100); dead = await st();
  }
  await L('death (boss retry card)'); await sleep(3000);
  // retry the boss, then the over card: die in a plain chamber (the death card of a run), then a new run
  await key('Enter', 1500);
  await jump('plain'); await sleep(1500);
  await ev(() => { window.__botOn = false; const c = window.__game.core; c.G.hearts = 1; c.player.inv = 0; });
  dead = await waitFor((s) => s.s === 'over' || s.s === 'card', 3000);
  for (let n = 0; n < 100 && dead.s === 'room'; n++) {
    await ev(() => { const c = window.__game.core, p = c.player; c.G.hearts = 1; p.inv = 0; p.dashInv = 0; const F = c.F, T = c.cfg.TILE, C = c.cfg.COLS; let hit = -1; for (let i = 0; i < c.room.hazCount; i++) { const idx = c.hazList[i]; if (c.map[idx] & (F.SPA | F.SPB)) { hit = idx; break; } } if (hit >= 0) { p.x = (hit % C + 0.5) * T; p.y = (((hit / C) | 0) + 0.5) * T; } else { const e = c.enemies.find((x) => x.on); if (e) { p.x = e.x; p.y = e.y; } } });
    await sleep(100); dead = await st();
  }
  await L('death (over card)'); await sleep(3000);
  // new run: confirm cards until the build screen, lock, the first chamber again
  await waitFor((s) => s.s === 'build', 20000, async (s) => { if (s.s === 'card' || s.s === 'over') await key('Enter', 1200); });
  await L('new run build'); await sleep(2000);
  await eraseRed(); await click(ui.lock.x + ui.lock.w / 2, ui.lock.y + ui.lock.h / 2);
  await waitFor((s) => s.s === 'room', 60000, async () => { await key('Enter', 900); });
  await ev(() => { window.__botOn = true; }); await sleep(5000); await L('new run chamber');
  // 3 s more so every paint has had its 120 frames
  await ev(() => { window.__botOn = false; }); await sleep(3000);
  const aud = await ev(() => window.__audEnd());
  const extraOut = await ev(() => (window.__extraOut ? window.__extraOut() : null));
  const info = await ev(() => ({ sfx: window.__game.sfx(), music: window.__game.music(), err: window.__game.getError() }));
  fs.writeFileSync(outArg, JSON.stringify({ aud, log, errs, info, extraOut }));
  console.log('journey done: frames ' + aud.frames + ', canvases ' + aud.canvases.length + ', main blits ' + aud.mainBlits + ', errors ' + errs.length + ' ' + (info.err ? 'GAME ERROR ' + info.err.slice(0, 200) : ''));
  console.log(JSON.stringify(log));
  await browser.close(); srv.close();
})().catch((e) => { console.error('FAIL', e && e.stack || e); process.exit(1); });

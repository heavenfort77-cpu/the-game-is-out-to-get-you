// Adapter: lets github.com/quantumwhisker/playtesting-toolkit (contract 0.2, MIT) drive this game as a person would: keys, mouse, a picture.
// The toolkit starts it (playtest.json). It opens the real page in headless Chrome and owns the page's animation clock, so the game stands
// still between requests. Nothing of the toolkit is copied here.
const net = require('net'), http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require(process.env.PW || '/opt/npm-tools/node_modules/playwright');
const PORT = +process.env.PLAYTEST_PORT, LOG = process.env.PLAYTEST_LOG || null;
const DIR = path.resolve(__dirname, '..', 'builds', 'e4b');
const W = 832, H = 416;
// keys that stay down from step to step when both steps list them; any other key or mouse button is a tap inside its step
const MOVE = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, w: 1, a: 1, s: 1, d: 1, W: 1, A: 1, S: 1, D: 1 };
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
if (!PORT) { console.error('started without PLAYTEST_PORT: nothing to do'); process.exit(0); }

const hello = { msg: 'hello', contract: '0.2', game: 'the-game-is-out-to-get-you', version: require('crypto').createHash('sha256').update(fs.readFileSync(path.join(DIR, 'index.html'))).digest('hex').slice(0, 12), commit: 'unknown',
  tick_rate: 60, actions: [], stages: ['start'], pilots: [], facets: ['player', 'events', 'section', 'screen'], draws: true, teleport: false, log: LOG, devices: ['keyboard'] };

// in the page, before the game: the animation clock by hand, chance from the seed, a pointer a picture can show
function inject(seed) {
  let q = [], vnow = performance.now();
  window.requestAnimationFrame = (f) => { q.push(f); return q.length; };
  window.cancelAnimationFrame = () => {};
  // n frames of 1/60 s, up to three to one drawn frame (the game's own limit is 0.05 s)
  window.__ptRun = (n) => { let worst = 0; while (n > 0) { const k = Math.min(3, n); n -= k; vnow += 1000 * k / 60; const l = q; q = []; const t = performance.now(); for (const f of l) f(vnow); worst = Math.max(worst, performance.now() - t); window.__ptWatch(); } return worst; };
  let s = seed >>> 0;
  Math.random = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const ev = []; let was = '', bd = 0, cyc = 1, crit = '';
  window.__ptWatch = () => {
    const g = window.__game; if (!g) return;
    const c = g.core, G = c.G;
    if (G.state === 'over' && was !== 'over') ev.push({ type: 'death', cause: String(G.lastName || 'unknown'), at: [Math.round(c.player.x), Math.round(c.player.y)] });
    else if (G.stats.bossDeaths > bd) ev.push({ type: 'death', cause: 'boss: ' + String(G.lastName || 'unknown'), at: [Math.round(c.player.x), Math.round(c.player.y)] });
    if (was === 'over' && G.state === 'room') ev.push({ type: 'respawn', checkpoint: 'start' });
    if (G.cycle > cyc) ev.push({ type: 'finish' });
    const e = g.getError(); if (e && e !== crit) { crit = e; ev.push({ type: 'error', text: e.slice(0, 300) }); }
    was = G.state; bd = G.stats.bossDeaths; cyc = G.cycle;
  };
  window.__ptState = () => {
    const g = window.__game; if (!g) return { section: 'loading', at: [0, 0], ev: [] };
    const c = g.core, G = c.G, o = { ev: ev.splice(0), at: [Math.round(c.player.x * 10) / 10, Math.round(c.player.y * 10) / 10], hearts: G.hearts, cycle: G.cycle };
    o.section = G.state === 'room' ? 'c' + G.cycle + ' ' + c.room.kind + ' ' + (G.ci + 1) : G.scene >= 0 ? 'cutscene' : G.state;
    return o;
  };
  document.addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div'); d.id = '__ptr';
    d.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none;width:0;height:0;border-style:solid;border-width:0 10px 15px 0;border-color:transparent #fff transparent transparent;filter:drop-shadow(0 0 1px #000);transform-origin:0 0';
    d.style.clipPath = 'none'; d.style.borderWidth = '15px 10px 0 0'; d.style.borderColor = '#ffffff transparent transparent transparent';
    document.body.appendChild(d);
  });
}

(async () => {
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(DIR, u === '/' ? 'index.html' : u);
    if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let ctx = null, pg = null, tick = 0, mx = W / 2, my = H / 2, down = new Set(), segment = 0;
  const log = (o) => { if (LOG) fs.appendFileSync(LOG, JSON.stringify(o) + '\n'); };
  const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function reset(seed) {
    if (ctx) await ctx.close();
    ctx = await browser.newContext({ viewport: { width: W, height: H } }); pg = await ctx.newPage();
    tick = 0; mx = W / 2; my = H / 2; down = new Set();
    await pg.addInitScript(inject, seed);
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
    // loading takes real time: turn the clock until the title waits for the player
    const t0 = Date.now();
    for (;;) { const ok = await pg.evaluate(() => { window.__ptRun(1); const g = window.__game; return !!g && g.fe().mode === 2 && g.scene().state === 'ready' && g.coreWarm() === -1 && g.texWarm() === 0; }).catch(() => false); if (ok) break; if (Date.now() - t0 > 90000) throw new Error('the title never came up'); await sleep(30); }
    await pointer();
    log({ kind: 'header', contract: '0.2', game: hello.game, version: hello.version, commit: hello.commit, tick_rate: 60, stages: hello.stages, facets: hello.facets, draws: true, teleport: false, seed, stage: 'start', segment: segment++, started: new Date().toISOString() });
    return state(0);
  }
  async function pointer() { await pg.mouse.move(mx, my); await pg.evaluate(([x, y]) => { document.getElementById('__ptr').style.transform = 'translate(' + x + 'px,' + y + 'px)'; }, [mx, my]); }
  async function state(ms, input) {
    const s = await pg.evaluate(() => window.__ptState());
    const out = { tick, ms: Math.round(ms * 10) / 10, events: s.ev.map((e) => Object.assign({ tick }, e)), player: { at: s.at, on: null, grounded: true }, section: s.section, screen: ['(the mouse pointer is at ' + Math.round(mx) + ', ' + Math.round(my) + ' in a picture ' + W + ' wide and ' + H + ' high)'], extra: { hearts: s.hearts, cycle: s.cycle } };
    if (input) log({ kind: 'frame', tick, ms: out.ms, input, player: out.player, section: out.section, events: out.events, extra: out.extra });
    return out;
  }
  const run = async (n) => { let worst = 0; while (n > 0) { const k = Math.min(30, n); n -= k; worst = Math.max(worst, await pg.evaluate((k) => window.__ptRun(k), k)); } return worst; };
  async function step(frames, input) {
    const ph = (input && input.physical) || {}, keys = ph.keys || [], btn = ph.mouse_buttons || [];
    for (const k of [...down]) if (!keys.includes(k)) { await pg.keyboard.up(k); down.delete(k); }
    if (ph.mouse && (ph.mouse[0] || ph.mouse[1])) { mx = Math.max(0, Math.min(W - 1, mx + ph.mouse[0])); my = Math.max(0, Math.min(H - 1, my + ph.mouse[1])); await pointer(); await run(1); tick++; frames = Math.max(1, frames - 1); }
    const taps = [];
    for (const k of keys) { if (!down.has(k)) await pg.keyboard.down(k); if (MOVE[k]) down.add(k); else taps.push(k); }
    for (const b of btn) await pg.mouse.down({ button: b });
    const tail = (taps.length || btn.length) && frames > 3 ? Math.min(6, frames >> 1) : 0;
    let worst = await run(frames - tail);
    for (const k of taps) await pg.keyboard.up(k);
    for (const b of btn) await pg.mouse.up({ button: b });
    if (tail) worst = Math.max(worst, await run(tail));
    tick += frames;
    return state(worst, { physical: ph });
  }
  const sock = net.connect(PORT, '127.0.0.1', () => sock.write(JSON.stringify(hello) + '\n'));
  let buf = '', chain = Promise.resolve();
  const answer = (o) => sock.write(JSON.stringify(o) + '\n');
  async function handle(m) {
    try {
      if (m.msg === 'reset') { if (m.stage !== 'start') return answer({ id: m.id, ok: false, error: 'no stage called ' + m.stage + '; stages: start' }); return answer({ id: m.id, ok: true, state: await reset(m.seed || 1) }); }
      if (m.msg === 'quit') { log({ kind: 'end', tick, reason: 'quit' }); answer({ id: m.id, ok: true }); await browser.close(); process.exit(0); }
      if (!pg) return answer({ id: m.id, ok: false, error: 'reset first' });
      if (m.msg === 'step') return answer({ id: m.id, ok: true, state: await step(Math.max(1, m.frames | 0), m.input) });
      if (m.msg === 'state') return answer({ id: m.id, ok: true, state: await state(0) });
      if (m.msg === 'shot') { await pg.screenshot({ path: m.path }); return answer({ id: m.id, ok: true, path: m.path }); }
      answer({ id: m.id, ok: false, error: 'this game does not do ' + m.msg });
    } catch (e) { answer({ id: m.id, ok: false, error: String(e && e.message || e).slice(0, 300) }); }
  }
  sock.on('data', (d) => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); if (l.trim()) { const m = JSON.parse(l); chain = chain.then(() => handle(m)); } } });
  const bye = async () => { try { await browser.close(); } catch (e) { /* gone already */ } process.exit(0); };
  sock.on('close', bye); sock.on('error', bye);
})().catch((e) => { console.error(e); process.exit(1); });

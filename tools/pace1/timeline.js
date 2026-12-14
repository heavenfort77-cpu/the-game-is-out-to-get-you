#!/usr/bin/env node
// pace1: what a new player reads and hears from LOCK & ARM to TAIL s inside chamber 1, at real speed in a real browser with sound on.
// Logs every change of: state, cutscene say line, banner, tutorial strip line, card lines, room; and every voice line (start, length).
// A page-side bot walks right (up the bridge outside the door) and slashes once the door asks for it. Nothing else is pressed.
// Usage: node tools/pace1/timeline.js <abs index.html> [out.md] [tail s]
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const GAME = path.resolve(process.argv[2]), dir = path.dirname(GAME), name = path.basename(GAME);
const OUT = process.argv[3] || 'timeline.md', TAIL = +(process.argv[4] || 12);
const TY = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
const DUR = JSON.parse(fs.readFileSync(path.join(dir, 'voice/durations.json'), 'utf8'));
(async () => {
  const { chromium } = require(PW);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TY[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const pg = await (await br.newContext({ viewport: { width: 832, height: 416 } })).newPage();
    const errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1, null, { timeout: 120000 });
    for (let i = 0; i < 40 && !(await pg.evaluate(() => window.__game.music().unlocked)); i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); }
    await pg.waitForFunction(() => window.__game.voice().state === 'ready', null, { timeout: 60000 });
    // a new player's first LOCK & ARM (as voice1_checks), then real time with the page-side bot and recorder
    await pg.evaluate((TAIL) => {
      const g = window.__game, c = g.core, G = c.G, T = c.TEXT || {};
      g.setTimeScale(0); G.tutOn = true; G.tutDone = 0;
      for (let room = 0; room < G.nRooms; room++) for (const t of ['spike', 'turret', 'skeleton']) for (let k = 30; k < 280; k++) { const L = c.layouts[room], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(room, t, x, y) !== '' || L.np <= n) continue; break; }
      G.uiVersion++; c.lockBuild();
      const log = window.__pace = { ev: [], done: false, gate: 0, t0: performance.now(), vo0: g.voice().plays.length, c1At: -1 };
      let last = {}, vn = log.vo0;
      const put = (k, v) => { if (last[k] !== v) { last[k] = v; log.ev.push([(performance.now() - log.t0) / 1000, k, v]); } };
      const tick = () => {
        if (log.done) return;
        const s = g.scene(), room = c.room, vi = g.voice();
        put('state', G.state + (G.state === 'card' ? '/' + G.cardNext : ''));
        put('room', G.state === 'room' ? room.kind + ' ' + G.ci : '');
        put('say', s.cur >= 0 && s.say ? String(s.say) : '');
        put('banner', G.banner && G.bannerT > 0 ? G.banner : '');
        put('tut', G.tut >= 0 ? 'tut' + (G.tut + 1) : '');
        put('card', G.state === 'card' && G.cardLines ? G.cardLines.join(' / ') : '');
        for (; vn < vi.plays.length + (vi.plays.length >= 64 ? 0 : 0); vn++) log.ev.push([(performance.now() - log.t0) / 1000, 'voice', vi.plays[vn][1]]);
        log.gate = G.state === 'room' && room.kind === 'gate' ? (room.gateK >= c.cfg.GATE.AT.length && !room.exitOpen ? 2 : 1) : 0;
        if (G.state === 'room' && room.kind !== 'gate' && log.c1At < 0) log.c1At = performance.now();
        if (log.c1At >= 0 && performance.now() - log.c1At > TAIL * 1000) log.done = true;
        if (performance.now() - log.t0 > 180000) log.done = true;
        requestAnimationFrame(tick);
      };
      g.setTimeScale(1); requestAnimationFrame(tick);
    }, TAIL);
    // real keys (the front end reads the keyboard each frame): outside the door hold right + up the bridge, tap E (slash) once the door
    // asks; in chamber 1 let go and stand still
    let held = false, seen = 0; const SHOTS = process.env.SHOTS;
    if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
    for (let n = 0; n < 1400; n++) {
      const q = await pg.evaluate(() => ({ done: window.__pace.done, gate: window.__pace.gate, ev: window.__pace.ev.filter((e) => e[1] !== 'voice' && e[2]).length }));
      // judge1: SHOTS=<dir> saves what the screen shows at each new text, banner, scene line or room, 0.6 s after it appears
      if (SHOTS && q.ev > seen) { seen = q.ev; await pg.waitForTimeout(600); await pg.screenshot({ path: path.join(SHOTS, String(seen).padStart(2, '0') + '.png') }); }
      if (q.done) break;
      if (q.gate && !held) { await pg.keyboard.down('ArrowRight'); await pg.keyboard.down('ArrowUp'); held = true; }
      if (!q.gate && held) { await pg.keyboard.up('ArrowRight'); await pg.keyboard.up('ArrowUp'); held = false; }
      // fix2a: EAGER=1 = a player who slashes from landing (every ~0.6 s while outside the door), not only once the door asks
      if ((q.gate === 2 || (process.env.EAGER && q.gate)) && n % 4 === 0) await pg.keyboard.press('e');
      await pg.waitForTimeout(150);
    }
    await pg.waitForFunction(() => window.__pace.done, null, { timeout: 200000, polling: 500 });
    const log = await pg.evaluate(() => ({ ev: window.__pace.ev, c1: (window.__pace.c1At - window.__pace.t0) / 1000, texts: (() => { const T = {}; const c = window.__game.core; return T; })() }));
    const TEXT = await pg.evaluate(() => { const o = {}; const t = typeof TEXT !== 'undefined' ? TEXT : null; if (!t) return o; for (const k in t) if (typeof t[k] === 'string') o[k] = t[k]; return o; });
    const words = (s) => String(s).split(/\s+/).filter(Boolean).length;
    const rows = ['| s | what | text or line | words / length |', '|---|---|---|---|'];
    for (const [t, k, v] of log.ev) {
      if (k === 'voice') { rows.push('| ' + t.toFixed(1) + ' | VOICE | ' + v + ' | ' + (DUR[v] || '?') + ' s |'); continue; }
      if (!v) continue;
      const txt = k === 'banner' || k === 'tut' ? (TEXT[v] || v) : v;
      rows.push('| ' + t.toFixed(1) + ' | ' + k + ' | ' + String(txt).replace(/\|/g, '/') + ' | ' + (k === 'state' || k === 'room' ? '' : words(txt) + ' w') + ' |');
    }
    const md = '# pace1 timeline: ' + require('crypto').createHash('sha256').update(fs.readFileSync(GAME)).digest('hex').slice(0, 12) +
      '\nLOCK & ARM = 0 s; chamber 1 entered at ' + log.c1.toFixed(1) + ' s; ' + TAIL + ' s of chamber 1 after. Page errors: ' + errs.length + '\n\n' + rows.join('\n') + '\n';
    fs.writeFileSync(OUT, md); console.log(md);
  } finally { await br.close(); srv.close(); }
})().catch((e) => { console.error(e); process.exit(1); });

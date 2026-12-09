// Fresh-player test (T1 / art pass D): the game in one browser page, driven by a reviewer who only sees the screen. Game time runs only
// while an action runs (setTimeScale 1), so the reviewer can look and think between actions. Writes an event log with game time.
// Usage: node tools/d1/play_server.js <game dir> <out dir> [port] ; then GET
//   /shot              -> saves and names a screenshot          /click?x=&y=        -> mouse click (1248 x 624 screen px)
//   /key?k=KeyD&ms=300 -> hold a key (k may be KeyD+KeyS) ms    /wait?ms=500        -> let the game run
//   /move?x=&y=        -> move the mouse                        /log                -> the event log
require('../../builds/e4b/tests/gl_harness.js');
const path = require('path'), fs = require('fs'), http = require('http');
const DIR = path.resolve(process.argv[2]), OUT = path.resolve(process.argv[3]), PORT = +(process.argv[4] || 8137);
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const { chromium } = require('/opt/npm-tools/node_modules/playwright');
  const types = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(DIR, u === '/' ? 'index.html' : u); if (!f.startsWith(DIR) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const pg = await (await b.newContext({ viewport: { width: 1248, height: 624 } })).newPage(), log = []; let n = 0, gt = 0, acts = 0;
  pg.on('pageerror', (e) => log.push('PAGE ERROR ' + e));
  await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 30 && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 60000 });
  await pg.waitForTimeout(4000);
  let last = {};
  const look = async () => {
    const s = await pg.evaluate(() => { const c = window.__game.core, G = c.G; let np = 0; for (let i = 0; i < G.nRooms; i++) np += c.layouts[i].np; return { state: G.state, traps: np, hearts: G.hearts, ci: G.ci, cycle: G.cycle, score: G.score | 0, testRan: !!G.testRan, spent: G.cruelty, kill: G.killer || G.killedBy || '' , kind: c.room.kind }; });
    for (const k of Object.keys(s)) if (s[k] !== last[k]) log.push('game ' + (gt / 1000).toFixed(1) + ' s, action ' + acts + ': ' + k + ' ' + last[k] + ' -> ' + s[k]);
    last = s;
  };
  const run = async (ms) => { let left = ms; while (left > 0) { const d = Math.min(left, 250); await pg.evaluate(() => window.__game.setTimeScale(1)); await pg.waitForTimeout(d); left -= d; gt += d; await look(); } await pg.evaluate(() => window.__game.setTimeScale(0)); };
  await look(); await pg.evaluate(() => window.__game.setTimeScale(0));
  const ctl = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x'), a = u.searchParams; let out = 'ok';
    try {
      if (u.pathname === '/shot') { const f = path.join(OUT, 's' + String(++n).padStart(3, '0') + '.png'); await pg.screenshot({ path: f }); out = f; }
      else if (u.pathname === '/click') { acts++; await pg.mouse.move(+a.get('x'), +a.get('y')); await run(60); await pg.mouse.down(); await run(40); await pg.mouse.up(); await run(400); }
      else if (u.pathname === '/move') { await pg.mouse.move(+a.get('x'), +a.get('y')); await run(200); }
      else if (u.pathname === '/key') { acts++; const ks = a.get('k').split('+'); for (const k of ks) await pg.keyboard.down(k); await run(+(a.get('ms') || 120)); for (const k of ks) await pg.keyboard.up(k); await run(30); }
      else if (u.pathname === '/wait') { acts++; await run(Math.min(8000, +(a.get('ms') || 500))); }
      else if (u.pathname === '/log') out = log.join('\n');
      else if (u.pathname === '/quit') { r.end('bye'); await b.close(); process.exit(0); }
      if (u.pathname !== '/shot' && u.pathname !== '/log' && a.get('shot') !== '0') { const f = path.join(OUT, 's' + String(++n).padStart(3, '0') + '.png'); await pg.screenshot({ path: f }); out += ' ' + f; }
    } catch (e) { out = 'ERR ' + e; }
    fs.writeFileSync(path.join(OUT, 'events.txt'), log.join('\n') + '\n');
    r.end(out + '\n');
  });
  ctl.listen(PORT, '127.0.0.1', () => console.log('ready ' + PORT));
})();

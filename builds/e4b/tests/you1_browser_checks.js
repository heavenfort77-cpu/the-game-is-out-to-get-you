require('./gl_harness.js');
// you1 (owner 2026-12-11 00:00 "A click slashes toward the mouse"). Called from tests/browser.js; standalone: node tests/you1_browser_checks.js [game.html]
// A real mouse in the real page, in a window that fits the game and in one with bars: every slash goes toward the pointer, standing and while
// D is held; with the switch off it does not. The E key slashes the way she faces, and so does the touch button (also right after a mouse click).
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
module.exports = async function you1Browser({ errors, check, GAME }) {
  const { chromium } = require(PW);
  const dir = path.dirname(GAME), name = path.basename(GAME);
  const srv = http.createServer((q, r) => {
    const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u);
    if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  try {
    const bad = [], mine = []; let n = 0, offBad = 0, key = 0, touch = 0;
    for (const [vw, vh] of [[832, 416], [1280, 900]]) {
      const pg = await (await browser.newContext({ viewport: { width: vw, height: vh }, hasTouch: true })).newPage();
      pg.on('pageerror', (e) => { mine.push(String(e)); errors.push('you1: ' + String(e)); });
      await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
      await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 120000 });
      for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
      await pg.evaluate(() => {
        const g = window.__game, c = g.core, G = c.G; G.tutOn = false; G.tut = -1;
        c.lockBuild();
        for (let i = 0; i < 400 && G.state !== 'room'; i++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
        c.room.fire = false; c.room.fire2 = false;
      });
      // her ready to slash in the middle of an empty room, facing (fx, fy); what the game did with the next press
      const ready = async (fx, fy) => {
        await pg.evaluate(([fx, fy]) => { const g = window.__game, c = g.core, p = c.player; for (const e of c.enemies) e.on = false; for (const s of c.shots) s.on = false; p.x = p.px = 13 * 16; p.y = p.py = 6 * 16; p.fx = fx; p.fy = fy; p.inv = 99; p.charmT = 0; c.G.hearts = 3; c.G.paused = false; window.__id = p.slashId; }, [fx, fy]);
        await pg.waitForFunction(() => window.__game.core.player.slashCd <= 0 && window.__game.core.G.hitStop <= 0, null, { timeout: 20000 });
      };
      const went = async () => {
        await pg.waitForFunction(() => window.__game.core.player.slashId !== window.__id, null, { timeout: 20000 });
        return pg.evaluate(() => { const c = window.__game.core, p = c.player, b = document.querySelector('canvas').getBoundingClientRect(); return { x: c.slashX(), y: c.slashY(), px: p.x, py: p.y, l: b.left, t: b.top, k: b.width / c.cfg.W, st: c.G.state }; });
      };
      const box = await pg.evaluate(() => { const c = window.__game.core, b = [...document.querySelectorAll('canvas')].find((q) => q.style.left !== '').getBoundingClientRect(); return { l: b.left, t: b.top, k: b.width / c.cfg.W, oy: c.cfg.HUD }; });
      const toDeg = (x, y) => Math.atan2(y, x) * 180 / Math.PI, off = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
      const click = async (deg, walk) => {
        const a = deg * Math.PI / 180, X = 13 * 16 + Math.cos(a) * 70, Y = box.oy + 6 * 16 + Math.sin(a) * 70;
        const mx = box.l + X * box.k, my = box.t + Y * box.k;
        await ready(-Math.cos(a), -Math.sin(a));
        await pg.mouse.move(mx, my);
        if (walk) await pg.keyboard.down('KeyD');
        await pg.mouse.down(); await pg.mouse.up();
        const r = await went();
        if (walk) await pg.keyboard.up('KeyD');
        return off(toDeg(r.x, r.y), toDeg(X - r.px, Y - box.oy - r.py));
      };
      for (let d = 0; d < 360; d += 45) for (const w of [false, true]) { n++; const o = await click(d, w); if (o > (w ? 15 : 3)) bad.push(vw + ' ' + d + (w ? ' walking' : '') + ': ' + o.toFixed(0) + ' deg off'); }
      await pg.evaluate(() => { window.__game.core.cfg.FEATURES.clickAim = false; });
      for (let d = 0; d < 360; d += 90) { const o = await click(d, false); if (o > 3) offBad++; }
      await pg.evaluate(() => { window.__game.core.cfg.FEATURES.clickAim = true; });
      // E and touch, the mouse just used on the other side of her
      for (const [fx, fy] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        await click(toDeg(-fx, -fy), false); await ready(fx, fy); await pg.keyboard.press('KeyE');
        let r = await went(); if (off(toDeg(r.x, r.y), toDeg(fx, fy)) > 1) bad.push(vw + ' E key facing ' + fx + ',' + fy); else key++;
        await click(toDeg(-fx, -fy), false); await ready(fx, fy); await pg.touchscreen.tap(box.l + (416 - 34) * box.k, box.t + (208 - 34) * box.k);
        r = await went(); if (off(toDeg(r.x, r.y), toDeg(fx, fy)) > 1) bad.push(vw + ' touch facing ' + fx + ',' + fy); else touch++;
      }
      await pg.context().close();
    }
    check('you1 clickAim: a real mouse click slashes toward the pointer, standing and walking, in two window shapes (' + (n - bad.length) + ' of ' + n + '; switch off: ' + offBad + ' of 8 wrong); E ' + key + ' of 8 and touch ' + touch + ' of 8 the way she faces',
      n === 32 && bad.length === 0 && offBad === 8 && key === 8 && touch === 8 && mine.length === 0, bad.slice(0, 6).join('; ') + ' ' + mine.join('; '));
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) (async () => {
  const errors = []; let bad = 0;
  await module.exports({ errors, GAME: path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), check: (n, ok, d) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)); } });
  if (errors.length) console.log('errors ' + errors.join('; ')); process.exit(bad || errors.length ? 1 : 0);
})().catch((e) => { console.log('RUNNER ' + e.stack); process.exit(1); });

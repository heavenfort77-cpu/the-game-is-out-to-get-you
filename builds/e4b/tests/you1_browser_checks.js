require('./gl_harness.js');
// you1 (owner 2026-12-11 00:00 "A click slashes toward the mouse"). Called from tests/browser.js; standalone: node tests/you1_browser_checks.js [game.html] [folder for pictures]
// A real mouse in the real page, in a window that fits the game and in one with bars: every slash goes toward the pointer, standing and while
// D is held; with the switch off it does not. youLight (owner 2026-12-11 "light"): the floor round her is lit, and no trap painted into it changes. The E key slashes the way she faces, and so does the touch button (also right after a mouse click).
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
module.exports = async function you1Browser({ errors, check, GAME, OUT }) {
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
    // youLight: the floor beside her and her cloak, then every trap painted into the floor, on the tile she stands next to
    const pg = await (await browser.newContext({ viewport: { width: 832, height: 416 } })).newPage();
    pg.on('pageerror', (e) => { mine.push(String(e)); errors.push('you1: ' + String(e)); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 120000 });
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    // an empty room at rest: no time, no fire, nobody else, her in the middle facing right, the tile to her right in column 14, row 6
    await pg.evaluate(() => {
      const g = window.__game, c = g.core, G = c.G, p = c.player; G.tutOn = false; G.tut = -1; g.setTimeScale(0); c.cfg.FEATURES.embers = false;
      c.lockBuild();
      for (let i = 0; i < 400 && G.state !== 'room'; i++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); }
      for (const e of c.enemies) e.on = false; for (const s of c.shots) s.on = false; for (const o of c.orbs) o.on = false;
      for (const l of [c.turrets, c.lanterns, c.teslas, c.lasers, c.saws]) for (const o of l) o.on = false;
      c.room.fire = false; c.room.fire2 = false; c.room.hazCount = 0; c.map.fill(0); c.room.version++;
      G.tut = -1; G.barkPend = 0; G.bannerT = 0; p.x = p.px = 13 * 16 + 8; p.y = p.py = 6 * 16 + 8; p.inv = 0; p.fx = 1; p.fy = 0; c.room.t = 9;
    });
    const shot = async (on, flag) => {
      await pg.evaluate(([on, flag]) => { const c = window.__game.core; c.cfg.FEATURES.youLight = on; c.map[6 * 26 + 14] = flag; c.room.version++; }, [on, flag]);
      const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 4, f0, { timeout: 20000 });
      const png = (await pg.screenshot()); if (OUT) fs.writeFileSync(path.join(OUT, 'light_' + (on ? 'on' : 'off') + '_' + flag + '.png'), png);
      // the tile's outer 10 logical px (clear of her rim, inside the light), the bare floor on her left the same distance off, her cloak
      return pg.evaluate(async (b) => {
        const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const q = document.createElement('canvas'); q.width = i.width; q.height = i.height; const x = q.getContext('2d'); x.drawImage(i, 0, 0);
        const lum = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
        const med = (a) => { a.sort((m, n) => m - n); return a[a.length >> 1]; };
        const L = (X, Y, w, h) => { const d = x.getImageData(X * 2, Y * 2, w * 2, h * 2).data, o = []; for (let k = 0; k < d.length; k += 4) o.push(0.2126 * lum(d[k]) + 0.7152 * lum(d[k + 1]) + 0.0722 * lum(d[k + 2])); return med(o); };
        return { tile: Array.from(x.getImageData(230 * 2, 112 * 2, 20, 32).data).join(), bare: L(196, 112, 4, 16), cloak: L(211, 115, 8, 9) };
      }, png.toString('base64'));
    };
    const flags = await pg.evaluate(() => { const F = window.__game.core.F; return ['SPA', 'SPB', 'TAR', 'GLYPH', 'VINE', 'JET', 'ROD', 'PAD', 'RIP'].map((k) => [k, F[k]]); });
    const l0 = await shot(false, 0), l1 = await shot(true, 0), ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const hid = [], same = [];
    for (const [k, v] of flags) { const a = await shot(false, v), b = await shot(true, v); if (a.tile !== b.tile) hid.push(k); if (a.tile === l0.tile) same.push(k); }
    check('you1 youLight: the floor beside Kaymuse is lit (' + ratio(l1.bare, l0.bare).toFixed(2) + ' : 1 against the floor without it, at least 1.8) and her cloak stands out from it (' + ratio(l1.cloak, l1.bare).toFixed(2) + ' : 1; switch off ' + ratio(l0.cloak, l0.bare).toFixed(2) + ')',
      ratio(l1.bare, l0.bare) >= 1.8 && ratio(l1.cloak, l1.bare) >= 1.5 && ratio(l0.cloak, l0.bare) < 1.5, JSON.stringify([l0.bare, l0.cloak, l1.bare, l1.cloak]));
    check('you1 youLight: every trap painted into the floor looks the same in her light as without it (' + (flags.length - hid.length) + ' of ' + flags.length + '; the bare floor there changes)', flags.length === 9 && hid.length === 0 && same.length === 0 && l0.tile !== l1.tile,
      'changed by the light: ' + hid.join() + ' / no trap drawn: ' + same.join() + ' / bare tile lit: ' + (l0.tile !== l1.tile));
    check('you1 clickAim: a real mouse click slashes toward the pointer, standing and walking, in two window shapes (' + (n - bad.length) + ' of ' + n + '; switch off: ' + offBad + ' of 8 wrong); E ' + key + ' of 8 and touch ' + touch + ' of 8 the way she faces',
      n === 32 && bad.length === 0 && offBad === 8 && key === 8 && touch === 8 && mine.length === 0, bad.slice(0, 6).join('; ') + ' ' + mine.join('; '));
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) (async () => {
  const errors = []; let bad = 0;
  await module.exports({ errors, GAME: path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')), OUT: process.argv[3], check: (n, ok, d) => { if (!ok) bad++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)); } });
  if (errors.length) console.log('errors ' + errors.join('; ')); process.exit(bad || errors.length ? 1 : 0);
})().catch((e) => { console.log('RUNNER ' + e.stack); process.exit(1); });

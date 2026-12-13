require('./gl_harness.js');
// hook1 (owner 2026-12-10 20:53, the panel's five visual faults). Called from tests/browser.js; standalone:
// node tests/hook1_browser_checks.js [game.html]. 1 hersLook: each thing she took back is not drawn with the trap's sprite. 2 turnScene: the
// betrayal shows her build screen changing, ends in chamber 1 by itself, and a tap ends it. 3 moveArt: every move drawn, Red's wave red.
// 4 cardArt: every power's words fit its card, arrows pick, a death card shows its picture. 5 roomArt: six floors that differ, walls at
// least 1.4 to 1 against the floor in the laid room.
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
module.exports = async function hook1Browser({ errors, check, GAME }) {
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
    const pg = await (await browser.newContext({ viewport: { width: 832, height: 416 } })).newPage(), mine = [];
    pg.on('pageerror', (e) => { mine.push(String(e)); errors.push('hook1: ' + String(e)); });
    await pg.goto('http://127.0.0.1:' + srv.address().port + '/');
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.scene().state === 'ready' && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 120000 });
    for (let i = 0; i < 40 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
    const frames = async (n) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction(([f, n]) => window.__game.stats.frames - f > n, [f0, n], { timeout: 20000 }); };
    const shot = async () => { await frames(4); return await pg.screenshot(); };
    // mean r, g, b of a part of a picture
    const mean = async (png, x, y, w, h) => pg.evaluate(async ([b, x, y, w, h]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const d = g.getImageData(x, y, w, h).data, o = [0, 0, 0]; for (let k = 0; k < d.length; k += 4) for (let q = 0; q < 3; q++) o[q] += d[k + q]; return o.map((v) => v / (d.length / 4)); }, [png.toString('base64'), x, y, w, h]);
    await pg.evaluate(() => {
      window.__fill = () => { const c = window.__game.core, G = c.G;
      for (let room = 0; room < G.nRooms; room++) for (const t of ['spike', 'turret', 'skeleton']) for (let k = 30; k < 280; k++) { const L = c.layouts[room], x = k % 26, y = (k / 26) | 0, n = L.np; if (!c.fits(L, t, x, y) || c.placeAt(room, t, x, y) !== '' || L.np <= n) continue; if (c.layoutOk(L)) break; c.placeAt(room, 'erase', x, y); }
      G.uiVersion++; };
      const c = window.__game.core, G = c.G; G.tutOn = false; G.tut = -1; window.__game.setTimeScale(0); c.cfg.FEATURES.taunts = true;
      window.__fill();
    });
    await frames(20);
    // 2 the turn
    const at = (u) => pg.evaluate((u) => { const g = window.__game, G = g.core.G, cap = g.scene().capT; let n = 0; while (G.scene >= 0 && G.sceneT < cap + u && n++ < 4000) g.core.update(1 / 60); return G.state + ' ' + G.scene; }, u);
    await pg.evaluate(() => window.__game.core.lockBuild());
    await at(0.65); const A = await shot(); await at(1.4); const B = await shot(); await at(3.3); const C = await shot();
    const lum = (await mean(C, 0, 0, 832, 330)).reduce((p, q) => p + q, 0) / 3, stamp = !A.equals(B) && !B.equals(C);
    const end = await at(await pg.evaluate(() => window.__game.core.cfg.SCENE.TURN.T) + 0.1), st = await pg.evaluate(() => window.__game.core.G.state + ' ' + window.__game.core.G.ci);
    const tap = await pg.evaluate(() => { const g = window.__game, c = g.core, G = c.G; c.goNext('build'); window.__fill(); c.lockBuild(); const cap = g.scene().capT; let n = 0; while (G.scene >= 0 && G.sceneT < cap + 0.5 && n++ < 4000) c.update(1 / 60); c.input.tap = true; c.update(1 / 60); c.input.tap = false; c.update(1 / 60); return G.state; });
    check('hook1 the betrayal is shown: her build screen changes under the line (not black), then chamber 1; a tap ends it', stamp && lum > 12 && st === 'room 0' && tap !== 'build' && mine.length === 0, JSON.stringify([stamp, lum, end, st, tap, mine]));
    await pg.evaluate(() => { const c = window.__game.core, G = c.G; for (let i = 0; i < 300 && G.state !== 'room'; i++) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); } });
    // 1 hers: the same frozen frame with the switch on and off, one power at a time
    const same = [], SET = { spike: 'rc.lv[0]=1;rc.t=0.2;rc.n=1;rc.sx[0]=p.x+20;rc.sy[0]=p.y', turret: 'rc.lv[1]=1;rc.px=p.x+20;rc.py=p.y', skeleton: 'rc.lv[2]=1;rc.pal.x=rc.pal.px=p.x+22', tar: 'rc.lv[3]=1;rc.tl[0]=3;rc.tx[0]=p.x+24;rc.ty[0]=p.y', shield: 'rc.lv[4]=1;rc.cd=0', glyph: 'rc.lv[5]=1;rc.swing=3', beam: 'rc.lv[8]=1;rc.beamT=0.1;rc.beamN=60;rc.bx=p.x;rc.by=p.y;rc.bux=1;rc.buy=0', arc: 'rc.lv[9]=1;rc.arcT=0.1;rc.arcN=1;rc.ax[0]=p.x;rc.ax[1]=p.y;rc.ax[2]=p.x+40;rc.ax[3]=p.y', saw: 'rc.lv[10]=1;rc.sawX=p.x+20;rc.sawY=p.y', drone: 'rc.lv[11]=1', shot: 'rc.lv[1]=1;const o=rc.b[0];o.on=true;o.home=false;o.x=o.px=p.x+30;o.y=o.py=p.y;o.vx=1;o.vy=0', skull: 'rc.lv[7]=1;const o=rc.b[0];o.on=true;o.home=true;o.x=o.px=p.x+30;o.y=o.py=p.y' };
    for (const k in SET) {
      await pg.evaluate((js) => { const c = window.__game.core, G = c.G; G.state = 'room'; G.ci = 0; c.setupRoom(0); c.rc.lv.fill(0); c.rc.any = 1; G.bannerT = 0; new Function('rc', 'p', js)(c.rc, c.player); c.cfg.FEATURES.hersLook = true; }, SET[k]);
      const on = await shot(); await pg.evaluate(() => { window.__game.core.cfg.FEATURES.hersLook = false; }); const off = await shot();
      if (on.equals(off)) same.push(k);
      await pg.evaluate(() => { window.__game.core.cfg.FEATURES.hersLook = true; });
    }
    check('hook1 her powers have their own look: ' + Object.keys(SET).length + ' of ' + Object.keys(SET).length + ' drawn differently from the trap', same.length === 0 && mine.length === 0, 'the same: ' + same.join(', ') + ' ' + mine.join('; '));
    // 3 the moves
    const MV = [['Blue wave', 0, 'h.wOn === 2 && h.wx > 120 && h.wx < 300'], ['Blue wave tell', 0, 'h.wOn === 1'], ['Yellow marks', 1, 'h.st === 1'], ['Green thorns', 2, 'h.late <= 0 && h.st === 2'], ['Green tell', 2, 'h.late <= 0 && h.st === 1'], ['Green flower', 2, 'h.blOn'], ['Pink hearts', 3, 'c.shots.some((s) => s.on && s.name === "heart")'], ['Red wave', 4, 'h.wOn === 2 && h.wx > 120 && h.wx < 300']], bad = []; let red = null;
    for (const [tag, kind, stop] of MV) {
      const n = await pg.evaluate(([kind, stop]) => {
        const c = window.__game.core, G = c.G, f = new Function('h', 'c', 'return ' + stop); let j = 0; while (c.chambers[j].kind !== 'boss2') j++;
        G.state = 'room'; G.ci = j; c.setRangerTo(kind); c.setupRoom(j); G.uiVersion++;
        for (let i = 0; i < 60 * 40; i++) { c.input.mx = Math.sin(i / 50); c.input.my = Math.cos(i / 37); G.hearts = 3; c.player.inv = 1; c.hero.hp = c.hero.maxhp * 0.9; c.update(1 / 60); if (G.state !== 'room') return -2; if (i > 30 && f(c.hero, c)) { G.bannerT = 0; return i; } }
        return -1;
      }, [kind, stop]);
      if (n < 0) { bad.push(tag + ' never came (' + n + ')'); continue; }
      const on = await shot(); await pg.evaluate(() => { window.__game.core.cfg.FEATURES.moveArt = false; }); const off = await shot(); await pg.evaluate(() => { window.__game.core.cfg.FEATURES.moveArt = true; });
      if (on.equals(off)) bad.push(tag + ' draws the old boxes');
      if (tag === 'Red wave') { const w = await pg.evaluate(() => { const h = window.__game.core.hero, g = window.__game.core.cfg.RF.WAVE_GAP; return [h.wx, h.wy > 96 ? 24 : h.wy + g + 24]; }); red = await mean(on, Math.round(w[0] * 2 - 10), Math.round(w[1] * 2 + 32), 20, 60); }
    }
    check('hook1 the rangers\' moves drawn (' + MV.map((m) => m[0]).join(', ') + '); Red\'s wave is red', bad.length === 0 && red && red[0] > 1.6 * red[2] && mine.length === 0, bad.join('; ') + ' red wave ' + JSON.stringify(red) + ' ' + mine.join('; '));
    // 4 the cards
    const card = await pg.evaluate(() => {
      const g = window.__game, c = g.core, G = c.G, over = g.takeFit().map((q, k) => (q[0] > 112 || q[1] > 3 ? c.TYPES[k] + ' ' + q : '')).filter(Boolean);
      c.setRangerTo(0); c.rc.lv.fill(0); G.ci = 1; G.state = 'room'; c.setupRoom(1); c.rcOffer(); for (let i = 0; i < 60; i++) c.update(1 / 60);
      const t = c.ui.take.map((b) => [b.x, b.y, b.w, b.h]), a = G.choice; c.input.mx = 1; c.update(1 / 60); c.input.mx = 0; c.update(1 / 60); const r = G.choice;
      c.input.mx = -1; c.update(1 / 60); c.input.mx = 0; c.update(1 / 60);
      return { over, t, pick: [a, r, G.choice], n: c.rc.optN };
    });
    const apart = card.t.every((b, i) => b[0] >= 0 && b[0] + b[2] <= 416 && b[1] + b[3] <= 208 && (!i || b[0] >= card.t[i - 1][0] + card.t[i - 1][2]));
    await frames(4);
    const deadPic = await pg.evaluate(() => { const c = window.__game.core, G = c.G; G.state = 'room'; G.ci = 0; c.setupRoom(0); G.hearts = 1; c.room.t = 20; for (let i = 0; i < 3 && G.state === 'room'; i++) { c.player.inv = 0; c.hurt('yours', 'spike', 0); } return G.state; });
    // cards1 (owner 2026-12-13 20:55, game changed on purpose): with cardScenes on the death is played in the throne room (she climbs out
    // of the grate, stage 'pit') in place of the card with the picture of where she died; with it off the card keeps its picture
    await frames(6); const pic = await pg.evaluate(() => { const c = window.__game.core; return c.cfg.FEATURES.cardScenes ? (c.stageOf() === 'pit' ? 'pit' : 'no pit ' + c.stageOf()) : window.__game.cardPic(); });
    check('hook1 the cards: all 12 powers\' words fit, the three cards stand apart on screen, left and right pick; the death card has its picture (cards1: the pit stage)', card.over.length === 0 && apart && card.pick.join() === '0,1,0' && deadPic === 'over' && (pic === 1 || pic === 'pit') && mine.length === 0, JSON.stringify([card, apart, deadPic, pic, mine]));
    // 5 the rooms
    const rooms = [];
    for (let n = 0; n < 6; n++) {
      await pg.evaluate((n) => { const c = window.__game.core, G = c.G; G.state = 'room'; G.ci = 0; c.setupRoom(0); c.room.layout = n; c.room.version++; }, n); await frames(6);
      rooms.push(await pg.evaluate(async () => {
        const g = window.__game, c = g.core, T = 16, i = new Image(); i.src = g.layers().room; await i.decode();
        const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const x = k.getContext('2d'); x.drawImage(i, 0, 0);
        const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }, W = [], F = []; let sum = 0;
        const wall = (q, r) => q < 0 || r < 0 || q > 25 || r > 11 || (c.flagsAt(q, r) & c.F.WALL) !== 0;
        for (let r = 1; r < 11; r++) for (let q = 1; q < 25; q++) {
          const f = c.flagsAt(q, r), w = wall(q, r); let near = false;
          for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!wall(q + a, r + b)) near = true;
          if (w ? !near : f !== 0) continue;
          const d = x.getImageData(q * T, r * T, T, T).data, o = []; for (let p = 0; p < d.length; p += 4) { o.push(0.2126 * lin(d[p]) + 0.7152 * lin(d[p + 1]) + 0.0722 * lin(d[p + 2])); if (!w) sum = (sum * 31 + d[p] + d[p + 1] * 3 + d[p + 2] * 7) % 1000003; }
          o.sort((p, s) => p - s); (w ? W : F).push(o[128]);
        }
        const md = (l) => l.sort((p, s) => p - s)[l.length >> 1];
        return { cr: (md(W) + 0.05) / (md(F) + 0.05), sum };
      }));
    }
    const low = rooms.filter((q) => !(q.cr >= 1.4)).length, kinds = new Set(rooms.map((q) => q.sum)).size;
    check('hook1 six rooms: six floors that differ, walls at least 1.4 to 1 against the floor (' + rooms.map((q) => q.cr.toFixed(2)).join(' ') + ')', low === 0 && kinds === 6 && mine.length === 0, JSON.stringify([rooms, mine]));
  } catch (err) { check('hook1 browser checks', false, 'threw: ' + err.message.split('\n')[0]); }
  await browser.close(); srv.close();
};
if (require.main === module) {
  const GAME = path.resolve(process.argv[2] || path.join(__dirname, '..', 'index.html')); let fail = 0;
  module.exports({ errors: [], GAME, check: (n, ok, d) => { if (!ok) fail++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : ' :: ' + d)); } }).then(() => process.exit(fail ? 1 : 0));
}

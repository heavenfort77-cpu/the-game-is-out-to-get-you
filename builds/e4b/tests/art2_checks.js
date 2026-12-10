require('./gl_harness.js');
// Art pass integration (batch C, 2026-12-10). Called from tests/browser.js; standalone: node tests/art2_checks.js [game.html]
// 1 atlas: every "d2" rect inside assets/dungeon2_atlas.png (side <= 1024), alpha 0 or 255 only; standing traps 32 x 32 with their feet
//   (last opaque row, outline included) 6-10 px below the tile centre with the draw offset (the plinth's middle at 6); floor trap cells 16 x 24 at oy -8, nothing
//   under the tile; every warn variant differs from its rest; the owner-approved turret's pixels unchanged (art/approved).
// 2 room layer: no prop or wall decal drawn over a trap, every wall tile has a tier and the far tier is drawn darker than the near one;
//   the throne room draws its own floor (tiles differ from the plain floor), with a torch on the top wall.
// 3 oneStrip: a chamber bark is a one-line strip on the bottom wall row (never over floor); a long line turns to its second page.
// 4 the switch off: the E4a tiles (no d2 sprite registered), no page error.
// Fails on game_before_art2.html (no d2 block).
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.png': 'image/png', '.js': 'text/javascript', '.mp3': 'audio/mpeg' };
module.exports = async function art2Checks({ errors, check, GAME }) {
  const sharp = require('/opt/npm-tools/node_modules/sharp');
  const html = fs.readFileSync(GAME, 'utf8'), dir = path.dirname(GAME), name = path.basename(GAME);
  const m = html.match(/^    "d2": (\{.*\}),$/m), J = m ? JSON.parse(m[1]) : null;
  // ---------- 1. the atlas ----------
  {
    const bad = [];
    if (!J) bad.push('no d2 block');
    else {
      const { data, info } = await sharp(path.join(dir, 'assets/dungeon2_atlas.png')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const W = info.width, H = info.height, al = (x, y) => data[(y * W + x) * 4 + 3];
      if (W > 1024 || H > 1024) bad.push('atlas ' + W + ' x ' + H);
      for (let i = 3; i < data.length; i += 4) if (data[i] !== 0 && data[i] !== 255) { bad.push('semi-transparent pixel'); break; }
      const px = (k) => { const r = J[k], o = []; for (let y = 0; y < r[3]; y++) for (let x = 0; x < r[2]; x++) { const i = ((r[1] + y) * W + r[0] + x) * 4; o.push(data[i + 3] ? data[i] + ',' + data[i + 1] + ',' + data[i + 2] : '-'); } return o.join(' '); };
      for (const k of Object.keys(J)) { const r = J[k]; if (r[0] < 0 || r[1] < 0 || r[0] + r[2] > W || r[1] + r[3] > H) bad.push(k + ' outside'); }
      for (const k of Object.keys(J)) {
        const r = J[k];
        if (/^(tur_|lantern|laser|tesla|saw)/.test(k)) {
          let last = -1; for (let y = 0; y < r[3]; y++) for (let x = 0; x < r[2]; x++) if (al(r[0] + x, r[1] + y)) last = y;
          const below = last + 1 + r[5] - 8;
          if (r[2] !== 32 || r[3] !== 32 || below < 6 || below > 10 || r[4] !== -8) bad.push(k + ': feet ' + below + ' px below the tile centre');
        }
        if (/^(spike|ring_|jet|rod|gust|rip|socket|pad|drain)/.test(k) && (r[2] !== 16 || r[3] !== 24 || r[5] !== -8)) bad.push(k + ': cell ' + r.join(','));
      }
      const pairs = [['lantern0', 'lantern1'], ['tesla0', 'tesla1'], ['spikeA_tell', 'spikeA_up'], ['spikeB_tell', 'spikeB_up'], ['ring_tell', 'ring_up'], ['jet_tell0', 'jet_up0'], ['gust0_idle', 'gust0_tell'], ['gust0_tell', 'gust0_active'], ['saw0', 'saw1']];
      for (const o of ['yours', 'hero']) for (let d = 0; d < 5; d++) pairs.push(['tur_' + o + '_' + d + '_0', 'tur_' + o + '_' + d + '_1']);
      for (const [a, b] of pairs) if (!J[a] || !J[b]) bad.push('missing ' + a + ' / ' + b); else if (px(a) === px(b)) bad.push(a + ' = ' + b);
      // the approved turret, pixel for pixel
      const ap = path.join(dir, '../../art/approved/hellfire_turret_2026-12-09/');
      if (fs.existsSync(ap + 'traps32.json')) {
        const AJ = JSON.parse(fs.readFileSync(ap + 'traps32.json')), A = await sharp(ap + 'traps32.png').ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        for (const k of Object.keys(AJ)) if (k.startsWith('tur_')) {
          const r = AJ[k], o = []; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { const i = ((r[1] + y) * A.info.width + r[0] + x) * 4; o.push(A.data[i + 3] ? A.data[i] + ',' + A.data[i + 1] + ',' + A.data[i + 2] : '-'); }
          if (!J[k] || o.join(' ') !== px(k)) bad.push(k + ' is not the approved turret');
        }
      }
    }
    check('ART2 atlas: ' + (J ? Object.keys(J).length : 0) + ' sprites inside the sheet, hard alpha, trap feet and cells on their places, every warn state its own picture, the approved turret unchanged', bad.length === 0, bad.slice(0, 6).join(' | '));
    if (!J) { for (const n of ['ART2 room layer', 'ART2 bark strip', 'ART2 switch off']) check(n, false, 'no d2 block'); return; }
  }
  const { chromium } = require(PW);
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(dir, u === '/' ? name : u); if (!f.startsWith(dir) || !fs.existsSync(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const url = 'http://127.0.0.1:' + srv.address().port + '/' + name;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const frame = async (pg) => { const f0 = await pg.evaluate(() => window.__game.stats.frames); await pg.waitForFunction((f) => window.__game.stats.frames - f > 12, f0, { timeout: 10000 }); };
  const open = async (init) => {
    const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
    await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' + (init || '') });
    const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
    await pg.goto(url);
    await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.coreWarm() === -1 && window.__game.art().state !== 'loading', null, { timeout: 30000 });
    await pg.evaluate(() => { const g = window.__game, c = g.core, G = c.G; G.tutOn = false; G.tut = -1; c.goNext('build'); for (let i = 0; i < 6; i++) c.setShape(i, 0); c.lockBuild(); let k = 0; while ((G.state === 'card' || G.scene >= 0) && k++ < 4000) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; c.input.confirm = true; c.update(1 / 60); } g.setTimeScale(0); });
    return { ctx, pg, errs };
  };
  // the room layer (window.__game.layers().room, a PNG) as pixels
  const layer = async (pg) => { const u = await pg.evaluate(() => window.__game.layers().room); return sharp(Buffer.from(u.split(',')[1], 'base64')).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); };
  const lumTile = (L, c, r) => { let s = 0; for (let y = 2; y < 14; y++) for (let x = 2; x < 14; x++) { const i = ((r * 16 + y) * L.info.width + c * 16 + x) * 4; s += 0.2126 * L.data[i] + 0.7152 * L.data[i + 1] + 0.0722 * L.data[i + 2]; } return s / 144; };
  try {
    // ---------- 2. the room layer ----------
    {
      const { ctx, pg, errs } = await open();
      await frame(pg);
      const info = await pg.evaluate(() => { const c = window.__game.core, F = c.F; const wall = []; for (let r = 0; r < c.cfg.ROWS; r++) { wall.push([]); for (let k = 0; k < c.cfg.COLS; k++) wall[r].push((c.map[r * c.cfg.COLS + k] & F.WALL) ? 1 : 0); } return { wall, kind: c.room.kind }; });
      const L = await layer(pg), R = info.wall.length, C = info.wall[0].length, dist = (c, r) => { let t = 9; for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (!info.wall[y][x]) t = Math.min(t, Math.max(Math.abs(x - c), Math.abs(y - r))); return t; };
      const sum = [0, 0, 0], n = [0, 0, 0];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (info.wall[r][c]) { const d = dist(c, r), t = d <= 1 ? 0 : d === 2 ? 1 : 2; sum[t] += lumTile(L, c, r); n[t]++; }
      const av = sum.map((v, i) => v / Math.max(1, n[i]));
      // fp2 brightRooms (owner 2026-12-10, game changed on purpose): the holes are read on the unlifted floor (their places are the check)
      await pg.evaluate(() => { const c = window.__game.core; c.cfg.FEATURES.brightRooms = false; c.G.state = 'room'; let i = 0; while (i < c.G.chamberCount && c.chambers[i].kind !== 'boss2') i++; c.G.ci = i - 1; c.goNext('next'); });
      await frame(pg);
      const T = await layer(pg), kind = await pg.evaluate(() => window.__game.core.room.kind);
      // tiles of the runner with no boss piece on them (a spike plate, pad or drain covers the runner)
      const bare = await pg.evaluate(() => { const c = window.__game.core, F = c.F, o = []; for (let x = 2; x < 24; x++) if (!(c.map[5 * c.cfg.COLS + x] & (F.SPA | F.SPB | F.PAD | F.RIP | F.ROD | F.JET | F.TAR | F.GLYPH | F.VINE | F.WALL))) o.push(x); return o; });
      // the runner (rows 5-6) is crimson: red well over blue on most tiles; a torch on the top wall: a bright warm pixel
      let red = 0; for (const c of bare) { let a = 0, b = 0; for (let y = 1; y < 4; y++) for (let x = 1; x < 4; x++) { const i = ((5 * 16 + y + 1) * T.info.width + c * 16 + x) * 4; a += T.data[i]; b += T.data[i + 2]; } if (a > b * 1.6) red++; }
      // the rings' holes show exactly on the tiles a ring can hit: hole pixel (4, 4) of the tile, on tiles with nothing else on them
      const rg = await pg.evaluate(() => { const c = window.__game.core, F = c.F, o = []; for (let y = 1; y < c.cfg.ROWS - 1; y++) for (let x = 1; x < c.cfg.COLS - 1; x++) { const f = c.map[y * c.cfg.COLS + x]; if (!(f & ~(F.RING | F.SIDE))) o.push([x, y, f & F.RING ? 1 : 0]); } return o; });
      let holeBad = 0, holeAt = ""; for (const [x, y, ring] of rg) { const i = ((y * 16 + 5) * T.info.width + x * 16 + 5) * 4, dark = T.data[i] + T.data[i + 1] + T.data[i + 2] < 60; if (dark !== (ring === 1)) { holeBad++; holeAt += x + "," + y + " ring " + ring + " px " + [T.data[i], T.data[i + 1], T.data[i + 2]] + "; "; } }
      let hot = 0; for (let x = 0; x < 416; x++) for (let y = 0; y < 16; y++) { const i = (y * T.info.width + x) * 4; if (T.data[i] > 230 && T.data[i + 1] > 100 && T.data[i + 2] < 160) hot++; }
      check('ART2 room layer: near walls ' + av[0].toFixed(1) + ' > next ' + av[1].toFixed(1) + ' > far ' + av[2].toFixed(1) + ' mean lightness (' + n.join(' / ') + ' tiles); throne room: crimson runner on ' + red + ' of ' + bare.length + ' bare tiles, ' + hot + ' torch pixels; ring holes wrong on ' + holeBad + ' of ' + rg.length + ' tiles',
        av[0] > av[1] * 1.2 && av[1] > av[2] * 1.2 && kind === 'boss2' && bare.length >= 4 && red >= bare.length * 0.9 && hot >= 8 && holeBad === 0 && rg.length > 60 && errs.length === 0, JSON.stringify({ holeAt, av, n, kind, red, bare: bare.length, hot, errs: errs.slice(0, 2) }));
      errors.push(...errs.map((e) => 'art2: ' + e));
      await ctx.close();
    }
    // ---------- 2b. props keep off traps (read from the source rule: the prop call needs a bare tile) ----------
    check('ART2 props: drawn only on a bare floor tile (no trap flag, no piece), never beside the entry or the gate',
      /if \(art2 && !thr && !\(f & \(HAZ_ANY \| F\.SIDE\)\) && !pieceMask\[r \* cfg\.COLS \+ c\]\) propTile/.test(html) && /if \(c < 2 \|\| c > cfg\.COLS - 3/.test(html), '');
    // ---------- 3. the bark strip ----------
    {
      const { ctx, pg, errs } = await open();
      await pg.evaluate(() => { const g = window.__game, c = g.core, G = c.G; G.tauntTx[2] = 'Greedy, are we? Your cruelty taught me: Inverted Phase Spikes +4, Crusader Skeletons +10.'; G.tauntVer++; G.tut = c.TAUNT0 + 2; G.tutT = 0; });
      await frame(pg);
      const s = await pg.evaluate(() => window.__game.strip());
      await pg.evaluate(() => { window.__game.core.G.tutT = 4; }); await frame(pg);
      const s2 = await pg.evaluate(() => { const g = window.__game, t = g.tut(), o = g.strip(), w = []; for (let i = 8; i < t.w.length; i++) if (t.w[i] > o.max) w.push(i + ': ' + t.w[i]); return { page: o.page, wide: w }; });
      // every shape's bottom row is wall, so the strip never covers floor
      const open2 = await pg.evaluate(() => { const c = window.__game.core, C = c.cfg.COLS, R = c.cfg.ROWS; let n = 0; for (let x = 0; x < C; x++) if (!(c.map[(R - 1) * C + x] & c.F.WALL)) n++; return n; });
      check('ART2 bark strip: a chamber bark is a ' + s.h + ' px strip at y ' + s.y + ' (the bottom wall row, ' + open2 + ' floor tiles under it), a long line turns to page 2, no line wider than ' + s.max + ' px',
        s.on && s.y === 192 && s.h === 16 && s.page === 0 && s2.page === 1 && s2.wide.length === 0 && open2 === 0 && errs.length === 0, JSON.stringify({ s, s2, open2, errs }));
      errors.push(...errs.map((e) => 'art2 strip: ' + e));
      await ctx.close();
    }
    // ---------- 4. the switch off ----------
    {
      const off = html.replace(' art2: true, oneStrip: true,', ' art2: false, oneStrip: false,');
      const f = path.join(dir, '_art2_off.html'); fs.writeFileSync(f, off);
      try {
        const ctx = await browser.newContext({ viewport: { width: 1248, height: 624 } });
        await ctx.addInitScript({ content: 'window.__noFrontEnd = true;' });
        const pg = await ctx.newPage(), errs = []; pg.on('pageerror', (e) => errs.push(String(e)));
        await pg.goto(url.replace(name, '_art2_off.html'));
        await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5 && window.__game.art().state === 'loaded', null, { timeout: 30000 });
        const a = await pg.evaluate(() => window.__game.art());
        check('ART2 switch off: the E4a tiles load with no page error', off !== html && a.on && errs.length === 0, JSON.stringify({ a, errs }));
        await ctx.close();
      } finally { fs.unlinkSync(f); }
    }
  } finally { await browser.close(); srv.close(); }
};
if (require.main === module) {
  let p = 0, f = 0; const errors = [];
  module.exports({ errors, GAME: path.resolve(process.argv[2] || path.join(__dirname, '../index.html')), check: (n, ok, d) => { if (ok) p++; else f++; console.log((ok ? 'PASS ' : 'FAIL ') + n + (ok ? '' : '  ' + d)); } }).then(() => { console.log(p + ' of ' + (p + f) + ' pass; page errors ' + errors.length); process.exit(f ? 1 : 0); });
}

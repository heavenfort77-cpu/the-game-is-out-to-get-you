// 3js0 (owner 2026-12-06 "convert to Three.js"): the one-scene sample, measured. The throne fight (boss2, 8 lanterns, good bot, hearts and
// Hero HP held, frame cap 60) in phase 2 (3 rings) and phase 3 (floor falling), desktop 1920x1080 and phone 844x390 dpr 3 touch.
// Part A (mirror on, desktop): same-frame side by side: every GL draw call is also drawn on a hidden Canvas2D (what the canvas build
//   does with the same calls); 5 frames per phase plus the build screen: pixel diff (any channel / > 2 levels), colour count, PNGs.
// Part B (mirror off): the canvas build (game_before_3js2.html = 86b015cd) and the three.js build (index.html, 3js2) in the same run: frame JS (reported, software GPU here,
//   rule 25), draw calls / quads / runs / triangles per frame, allocation by file (game file gated <= 1 KB/s as perf1; three.min.js
//   reported), GL memory counts flat, heap growth after GC <= 32 KB / 30 s, no page errors, the bot acts.
// Served over http (WebGL refuses file: PNGs). Usage: [PART=A|B] node tests/3js0_sample.js [out_dir]   (default both parts, /tmp/3js0)
const path = require('path'), fs = require('fs'), http = require('http');
const PW = process.env.PW || '/opt/npm-tools/node_modules/playwright';
const PART = process.env.PART || 'AB', ROOT = path.resolve(__dirname, '..'), OUT = process.argv[2] || '/tmp/3js0', PORT = 8790;
const LIM = { CALLS: 500, TRIS: 500000, ALLOC_KBPS: 1, HEAP_KB: 32, SETTLE_MS: 6000, MEASURE_MS: 20000, HEAP_MS: 30000 };
const VIEWS = [
  { label: 'desktop', opts: { viewport: { width: 1920, height: 1080 } } },
  { label: 'phone', opts: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } }
];
const CAP60 = '(function () { var t = setInterval(function () { if (window.__game) { if (window.__game.setFrameCap) window.__game.setFrameCap(60); clearInterval(t); } }, 0); })();';
const FT = '(function () { var o = window.requestAnimationFrame.bind(window), B = window.__FT = new Float64Array(20000), n = 0; window.__FTn = function () { return n; };' +
  ' window.requestAnimationFrame = function (cb) { if (cb.name !== "frame") return o(cb); return o(function (ts) { var t0 = performance.now(); cb(ts); if (n < 20000) B[n++] = performance.now() - t0; }); }; })();';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json', '.mp3': 'audio/mpeg', '.txt': 'text/plain' };
let pass = 0, fail = 0;
const lines = [];
function check(n, ok, d) { ok ? pass++ : fail++; const s = (ok ? 'PASS ' : 'FAIL ') + n + (d ? '  [' + d + ']' : ''); lines.push(s); console.log(s); }
function note(s) { lines.push('     ' + s); console.log('     ' + s); }

async function toBoss(pg, ph) {
  await pg.waitForFunction(() => window.__game && window.__game.stats.frames > 5, null, { timeout: 30000 });
  await pg.waitForFunction(() => !window.__game.art || window.__game.art().state !== 'loading', null, { timeout: 20000 });
  for (let i = 0; i < 80 && await pg.evaluate(() => window.__game.core.G.state) !== 'build'; i++) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(400); }
  await pg.addScriptTag({ path: path.join(__dirname, 'bot.js') });
  await pg.evaluate(() => {
    const core = window.__game.core;
    core.G.state = 'build'; core.startBuild(); for (let i = 0; i < 6; i++) core.setShape(i, 0);
    for (let room = 0; room < core.G.nRooms; room++) for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) if (core.placeAt(room, 'lantern', c, r) === '') { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); }
  });
  await pg.waitForTimeout(500);
  const buildCap = await capture(pg);
  await pg.evaluate(() => { const core = window.__game.core; core.lockBuild(); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(1 / 60); } });
  await pg.waitForFunction(() => window.__game.core.G.state === 'room', null, { timeout: 20000 });
  await pg.evaluate(() => {
    const core = window.__game.core; let i = 0; while (core.chambers[i].kind !== 'boss2') i++;
    for (let k = 0; k < 3000 && core.room.kind !== 'boss2'; k++) {
      core.G.ci = i - 1; core.G.tut = -1; core.G.tutOn = false; core.player.x = 25.5 * 16; core.player.y = 6 * 16;
      core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false;
      core.update(core.cfg.STEP); while (core.G.state === 'card') { core.G.cardT = 1; core.input.confirm = true; core.update(core.cfg.STEP); }
    }
  });
  await pg.waitForFunction(() => window.__game.core.room.kind === 'boss2' && window.__game.core.G.state === 'room', null, { timeout: 10000 });
  await pg.evaluate(() => {
    const core = window.__game.core, bot = window.makeBot(core, { skill: 'good', seed: 1 }), orig = core.update;
    window.__finite = ''; const fin = Number.isFinite, inp = core.input, p = core.player;
    const watch = function () { if (window.__finite) return; let w = ''; if (!fin(inp.mx) || !fin(inp.my)) w = 'input'; else if (core.G.state === 'room' && (!fin(p.x) || !fin(p.y))) w = 'player'; if (w) window.__finite = w + ' t=' + core.room.t; };
    core.update = function (dt) { bot(dt); orig(dt); watch(); if (core.G.state === 'room') { core.G.hearts = core.cfg.HEARTS; core.hero.hp = 1e9; if (core.hero.phase === 3) core.hero.p3T = 0; } };
    core.hero.ringT = 0; window.__game.setTimeScale(1);
  });
  if (ph === 3) await pg.evaluate(() => { const core = window.__game.core; if (core.startPhase3) core.startPhase3(); });
  return buildCap;
}
// one same-frame capture (GL readback + mirror), null on the canvas build
async function capture(pg) {
  const ok = await pg.evaluate(() => { const g = window.__game.glx; if (!g || !g.isGL || !g.mirrorOn) return false; g.requestCapture(); return true; });
  if (!ok) return null;
  for (let i = 0; i < 50; i++) {
    const c = await pg.evaluate(() => window.__game.glx.takeCapture());
    if (c) return c;
    // a static screen draws only on change: nudge one redraw
    await pg.evaluate(() => { window.dispatchEvent(new Event('resize')); });
    await pg.waitForTimeout(100);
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
function capLine(tag, c) {
  const px = c.w * c.h;
  return tag + ' ' + c.w + 'x' + c.h + ': differ ' + c.diff + ' px (' + (100 * c.diff / px).toFixed(3) + '%), > 2 levels ' + c.diff2 + ' (' + (100 * c.diff2 / px).toFixed(3) + '%), max ' + c.maxD +
    ', colours GL ' + c.glColours + ' / Canvas2D ' + c.refColours + ', quads ' + c.quads + ', runs ' + c.runs + ', draw calls ' + c.calls + (c.box ? ', diff box ' + c.box.join(',') : '');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); }
    fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT, '127.0.0.1');
  const { chromium } = require(PW);
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc', '--enable-precise-memory-info'] });
  const sha = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'index.html'))).digest('hex').slice(0, 12);
  note('three.js build index.html sha ' + sha + ', canvas build game_before_3js2.html sha ' + require('crypto').createHash('sha256').update(fs.readFileSync(path.join(ROOT, 'game_before_3js2.html'))).digest('hex').slice(0, 12));
  // ---------- Part A: same-frame side by side (mirror on), desktop ----------
  if (PART.includes('A')) for (const ph of [2, 3]) {
    const ctx = await browser.newContext(VIEWS[0].opts);
    await ctx.addInitScript({ content: 'window.__GLX_MIRROR = true;' + CAP60 });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await pg.goto('http://127.0.0.1:' + PORT + '/index.html');
    const bc = await toBoss(pg, ph);
    const isGL = await pg.evaluate(() => !!window.__game.glx.isGL);
    check('A phase ' + ph + ': the sample draws with three.js (WebGL2), not the Canvas2D fallback', isGL);
    if (ph === 2 && bc) { note(capLine('A build screen', bc)); await sideBySide(pg, bc, path.join(OUT, 'side_build.png')); }
    await pg.waitForTimeout(3000);
    let worst = null, sum = 0, sum2 = 0, nC = 0;
    for (let i = 0; i < 5; i++) {
      const c = await capture(pg);
      if (!c) continue;
      nC++; sum += c.diff / (c.w * c.h); sum2 += c.diff2 / (c.w * c.h);
      if (!worst || c.diff > worst.diff) worst = c;
      if (i === 2) await sideBySide(pg, c, path.join(OUT, 'side_boss_phase' + ph + '.png'));
      await pg.waitForTimeout(1000);
    }
    check('A phase ' + ph + ': 5 same-frame captures taken, no page errors', nC === 5 && errs.length === 0, nC + ' captures, ' + errs.length + ' errors ' + errs.slice(0, 2).join(' | '));
    if (ph === 2) {
      // rule 44: context lost and restored mid-fight; the game keeps drawing through three.js and the frame still matches its mirror
      const f0 = await pg.evaluate(() => { const g = window.__game.glx, x = g.renderer.getContext().getExtension('WEBGL_lose_context'); window.__loseX = x; x.loseContext(); return g.stats.frames; });
      await pg.waitForTimeout(800);
      await pg.evaluate(() => window.__loseX.restoreContext());
      await pg.waitForTimeout(1500);
      const c = await capture(pg), st = await pg.evaluate(() => { const g = window.__game.glx; return { lost: g.stats.lost, frames: g.stats.frames, err: window.__game.getError() }; });
      check('A phase 2: context lost + restored: drawing resumes, frame matches its mirror (> 2 levels under 2%), no errors',
        c && st.lost === 1 && st.frames > f0 + 30 && c.diff2 / (c.w * c.h) < 0.02 && !st.err && errs.length === 0, c ? capLine('after restore', c) : 'no capture ' + JSON.stringify(st) + ' ' + errs.slice(0, 2).join(' | '));
    }
    if (worst) await sideBySide(pg, worst, path.join(OUT, 'side_boss_phase' + ph + '_worst.png'));
    if (worst) { note('A phase ' + ph + ' mean differ ' + (100 * sum / nC).toFixed(3) + '%, mean > 2 levels ' + (100 * sum2 / nC).toFixed(3) + '%'); note(capLine('A phase ' + ph + ' worst frame', worst)); }
    await ctx.close();
  }
  // ---------- Part B: canvas build vs three.js sample, mirror off ----------
  if (PART.includes('B')) for (const ph of [2, 3]) for (const v of VIEWS) for (const file of ['game_before_3js2.html', 'index.html']) {
    const gl = file === 'index.html', tag = 'B ' + (gl ? 'three.js' : 'canvas  ') + ' ' + v.label + ' phase ' + ph + ': ';
    const ctx = await browser.newContext(v.opts);
    for (const s of [CAP60, FT]) await ctx.addInitScript({ content: s });
    const pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', (e) => errs.push(String(e)));
    pg.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await pg.goto('http://127.0.0.1:' + PORT + '/' + file);
    await toBoss(pg, ph);
    await pg.waitForTimeout(LIM.SETTLE_MS);
    const cdp = await ctx.newCDPSession(pg);
    const a = await pg.evaluate(() => { const g = window.__game.glx; if (g && g.isGL) g.resetMax(); return { ft: window.__FTn(), d: window.__game.stats.draws, sl: window.__game.core.player.slashId, mem: g && g.isGL ? [g.stats.textures, g.stats.geometries, g.stats.programs] : null, rects: window.__game.stats.maxRects }; });
    await cdp.send('HeapProfiler.enable');
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 512 });
    await pg.waitForTimeout(LIM.MEASURE_MS);
    const prof = (await cdp.send('HeapProfiler.stopSampling')).profile;
    const b = await pg.evaluate((a0) => {
      const n = window.__FTn(), B = window.__FT, js = []; for (let i = a0.ft; i < n; i++) js.push(B[i]); js.sort((x, y) => x - y);
      const q = (p) => js.length ? js[Math.min(js.length - 1, Math.floor(p * js.length))] : -1, core = window.__game.core, g = window.__game.glx, s = g && g.isGL ? g.stats : null;
      return { d: window.__game.stats.draws, sl: core.player.slashId, kind: core.room.kind, state: core.G.state, rings: core.hero.rings, phase: core.hero.phase,
        holes: core.crumble ? core.crumble.reduce((x, y) => x + (y === 2 ? 1 : 0), 0) : 0, lant: core.lanterns.filter((o) => o.on).length, err: window.__game.getError(), fin: window.__finite,
        gl: s ? { calls: s.calls, maxCalls: s.maxCalls, quads: s.quads, maxQuads: s.maxQuads, maxRuns: s.maxRuns, maxTris: s.maxTris, mem: [s.textures, s.geometries, s.programs], lost: s.lost } : null,
        spr: window.__game.stats.spr, rects: window.__game.stats.rects,
        ft: { n: js.length, med: +q(0.5).toFixed(2), p95: +q(0.95).toFixed(2), p99: +q(0.99).toFixed(2), worst: js.length ? +js[js.length - 1].toFixed(2) : -1 } };
    }, a);
    const nodes = {}; (function idx(nd) { nodes[nd.id] = nd; (nd.children || []).forEach(idx); })(prof.head);
    const by = {}, sites = {};
    for (const s of prof.samples || []) { const f = nodes[s.nodeId].callFrame, u = path.basename(f.url.split('?')[0]) || '(native)'; by[u] = (by[u] || 0) + s.size;
      if (u === file || u === 'three.min.js') { const k = u.replace('.html', '').replace('.min.js', '') + ' ' + (f.functionName || '(anon)') + ':' + (f.lineNumber + 1); sites[k] = (sites[k] || 0) + s.size; } }
    const secs = LIM.MEASURE_MS / 1000, kb = (u) => (by[u] || 0) / 1024 / secs;
    const top = Object.entries(sites).sort((x, y) => y[1] - x[1]).slice(0, 4).map(([k, s]) => k + ' ' + (s / 1024 / secs).toFixed(2)).join(', ');
    const scene = b.kind === 'boss2' && b.state === 'room' && b.lant === 8 && (ph === 2 ? b.rings === 3 : b.phase === 3 && b.holes > 0);
    check(tag + 'real play in the throne fight (' + (ph === 2 ? '3 rings' : 'phase 3, ' + b.holes + ' holes') + ', 8 lanterns, bot slashing ' + (b.sl - a.sl) + 'x), no page errors, finite',
      scene && b.sl - a.sl > 0 && b.d - a.d > 0 && !b.err && !b.fin && errs.length === 0, errs.slice(0, 2).join(' | ') + (b.fin ? ' finite: ' + b.fin : ''));
    note(tag + 'frame JS (update + render + GL submit) med ' + b.ft.med + ' / p95 ' + b.ft.p95 + ' / p99 ' + b.ft.p99 + ' / worst ' + b.ft.worst + ' ms over ' + b.ft.n + ' loops; drawn ' + (b.d - a.d) + ' frames; shell draw calls last frame ' + b.rects + ' (sprites ' + b.spr + ')');
    check(tag + 'game-file allocation <= ' + LIM.ALLOC_KBPS + ' KB/s', kb(file) <= LIM.ALLOC_KBPS, kb(file).toFixed(2) + ' KB/s; three.min.js ' + kb('three.min.js').toFixed(2) + ' KB/s; top ' + (top || 'none'));
    if (gl) {
      check(tag + 'draw calls per frame < ' + LIM.CALLS + ', triangles < ' + LIM.TRIS, b.gl.maxCalls < LIM.CALLS && b.gl.maxTris < LIM.TRIS, 'max calls ' + b.gl.maxCalls + ' (last ' + b.gl.calls + '), max quads ' + b.gl.maxQuads + ', max runs ' + b.gl.maxRuns + ', max triangles ' + b.gl.maxTris);
      check(tag + 'GL memory counts flat over the 20 s (textures, geometries, programs)', a.mem.join() === b.gl.mem.join() && b.gl.lost === 0, a.mem.join('/') + ' -> ' + b.gl.mem.join('/'));
      const snap = async () => {
        await pg.evaluate(() => window.gc());
        const parts = [], on = (m) => parts.push(m.chunk);
        cdp.on('HeapProfiler.addHeapSnapshotChunk', on);
        await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
        cdp.off('HeapProfiler.addHeapSnapshotChunk', on);
        const S = JSON.parse(parts.join('')), m = S.snapshot.meta, F = m.node_fields.length, T = m.node_types[0];
        const ti = m.node_fields.indexOf('type'), ni = m.node_fields.indexOf('name'), si = m.node_fields.indexOf('self_size'), o = {};
        for (let i = 0; i < S.nodes.length; i += F) { const ty = T[S.nodes[i + ti]]; if (ty === 'code') continue; const k = ty + ' ' + String(S.strings[S.nodes[i + ni]]).slice(0, 50); o[k] = (o[k] || 0) + S.nodes[i + si]; }
        return o;
      };
      const s1 = await snap();
      await pg.waitForTimeout(LIM.HEAP_MS);
      const s2 = await snap();
      let grow = 0; for (const k of Object.keys(s2)) grow += s2[k] - (s1[k] || 0); for (const k of Object.keys(s1)) if (!(k in s2)) grow -= s1[k];
      grow /= 1024;
      const keys = Object.keys(s2).filter((k) => s2[k] !== (s1[k] || 0)).sort((x, y) => (s2[y] - (s1[y] || 0)) - (s2[x] - (s1[x] || 0)));
      check(tag + 'heap objects after GC grow <= ' + LIM.HEAP_KB + ' KB over 30 s', grow <= LIM.HEAP_KB, grow.toFixed(1) + ' KB; top ' + keys.slice(0, 3).map((k) => k + ' ' + ((s2[k] - (s1[k] || 0)) / 1024).toFixed(1)).join(', '));
    }
    await ctx.close();
  }
  await browser.close(); srv.close();
  console.log('3js0 sample: ' + pass + '/' + (pass + fail) + ' passed');
  fs.writeFileSync(path.join(OUT, 'report.txt'), lines.join('\n') + '\n3js0 sample: ' + pass + '/' + (pass + fail) + ' passed\n');
  console.log('exit');
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.log('THREW ' + (e && e.stack || e)); console.log('exit'); process.exit(2); });

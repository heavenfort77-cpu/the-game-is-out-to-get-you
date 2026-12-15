// Headless checks for Thronefall Reversal. Usage: node tests/run.js [path/to/game.html] (default ../index.html)
// Prints PASS/FAIL per check, failing lines only, and N of N coverage.
const fs = require('fs');
const path = require('path');
const { makeBot } = require('./bot.js');

// it1 (2026-12-04): default = the shipped build index.html (thronefall.html is a stale working copy)
const file = process.argv[2] || path.join(__dirname, '..', 'index.html');
console.log('testing ' + path.resolve(file) + ' sha256 ' + require('crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex').slice(0, 12));
const html = fs.readFileSync(file, 'utf8');
const coreSrc = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
function loadCore() { return new Function(coreSrc + '\nreturn { CONFIG, TEXT, createGame };')(); }
const BASE = loadCore();
const results = [];
function check(name, ok, detail) { results.push({ name, ok, detail: ok ? '' : detail }); }
// T1 batch 4 (owner 2026-12-09 "Betrayal: scene only", game changed on purpose): what the lock tells the player is the betrayal card(s)
// plus the Hero's taunt lines for the climb (G.tauntTx; his words without the card's quote marks, so unq() compares both the same way).
// Where each taunt shows (its chamber) is checked in tests/t1d_checks.js
function said(core) { const G = core.G; return (G.cardLines || []).concat(...(G.cardQ || []), (G.tauntTx || []).filter(Boolean)); }
const unq = (s) => s.replace(/"/g, '');
function pin(c, k) { for (let i = 0; i < 6; i++) c.setShape(i, k || 0); }
// E4e3 (owner 2026-12-03 01:22: the 7 single-route shapes replace the old ones; game changed on purpose): the mechanics checks below measure
// spikes, sidekicks, imps, counters and the like in a reference room at fixed tiles. They keep that room: the pre-E4e3 Zigzag, written
// into this test core's shape 0 (core.shapeMask, test-only). The new shapes are covered by the shape, pillar, fuzz, combo and balance checks
const FIXTURE0 = [[8, 1, 9, 7], [16, 4, 17, 10]];
function pinFix(c) { const m = c.shapeMask[0]; m.fill(0); for (const q of FIXTURE0) for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) m[r * 26 + x] = 1; pin(c, 0); }
// places a piece on the legal tile nearest (c0, r0) (scan order breaks ties); returns [c, r] or null
function near(core, room, type, c0, r0) {
  const L = core.layouts[room], cand = [];
  for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) cand.push([Math.abs(c - c0) + Math.abs(r - r0), c, r]);
  cand.sort((a, b) => a[0] - b[0] || a[2] - b[2] || a[1] - b[1]);
  for (const [, c, r] of cand) {
    if (!core.fits(L, type, c, r)) continue;
    if (core.placeAt(room, type, c, r) !== '') continue;
    if (L.pieces[L.np - 1].ok) return [c, r];
    core.placeAt(room, 'erase', c, r);
  }
  return null;
}
const { chokeReport } = require('./shapes.js');
function onPiece(core, type) { const L = core.climbL; for (let i = 0; i < L.np; i++) if (L.pieces[i].type === type) return [(L.pieces[i].c + 0.5) * 16, (L.pieces[i].r + 0.5) * 16]; return [24, 96]; }
// path1 (owner 2026-12-03 14:42): the game now holds the player only to an open route (LEGAL_ANY); the mechanics and legality checks below were
// written for the threat rule and keep testing it with the switch off (the climb is the same either way: the Hero's moves keep the threat rule).
// The new rule has its own check (path1) with the switch on
// a config compiled from any build's source with this file's old-behaviour switches (LEGAL_ANY and kid1 off where the build has them), as freshCfg
function legacyCfg(C0) { const c = JSON.parse(JSON.stringify(C0)); if ('LEGAL_ANY' in c) c.LEGAL_ANY = false; for (const k of ['safeStart', 'sideTag', 'seenBanner', 'splitCards', 'plainDeath', 'keepBuild']) if (k in c.FEATURES) c.FEATURES[k] = false; return c; }
// audit1 (owner 2026-12-03 23:27, audit Q16 "fix them"): every check runs the SHIPPED settings unless it says otherwise. A check that tests
// the rule the owner removed at 14:42 (threat rule, red pieces) or the pre-kid1 cards asks for it by name with oldRuleCfg
let OLDFIGHT = false;
function freshCfg(mut) { const c = JSON.parse(JSON.stringify(BASE.CONFIG)); c.STEP = 1 / 60; if (OLDFIGHT) c.FEATURES.reclaim = c.FEATURES.rangerFights = false; if (mut) mut(c); return c; }
// audit1: confirm the card up (CARD_MIN passed); with the shipped split betrayal cards (kid1), on through the whole chain to the climb
// b1: past the guard of the card on show (the death card's OVER_MIN is longer than the 1 s this used)
function passCard(core, dt) { for (let i = 0; i < 8; i++) { const was = core.G.cardNext; core.G.cardT = Math.max(1, core.G.state === 'over' ? core.cfg.OVER_MIN || 0 : 0); core.input.confirm = true; core.update(dt || 1 / 60); if (was !== 'cardq' || core.G.state !== 'card') break; }  passKeep(core, dt); }
// keep2/keep3 (owner 2026-12-13 19:58, 20:24): from cycle 2 the kept dungeon asks SEND AS IS / BUILD (throne room walk, or the card with
// keepScene off); the cycle drivers pick BUILD, the keep1 path these checks were written on
function passKeep(core, dt) { for (let k = 0; k < 1200 && core.G.state === 'keep'; k++) { core.input.mx = -1; core.update(dt || 1 / 60); } core.input.mx = 0;
  if (core.G.state === 'card' && core.G.choiceKind === 'keep') { core.G.cardT = 1; core.input.sel = 1; core.input.confirm = true; core.update(dt || 1 / 60); } }
// the betrayal and death lines as one card (kid1 splitCards / plainDeath off): for checks that read a card's lines; the kid1 check
// proves the split cards carry exactly these lines, and the shipped full death card is the one from cycle 2 on
function oneCardCfg(mut) { return freshCfg((c) => { c.FEATURES.splitCards = false; c.FEATURES.plainDeath = false; if (mut) mut(c); }); }
function oldRuleCfg(mut) { return freshCfg((c) => { c.LEGAL_ANY = false; for (const k of ['safeStart', 'sideTag', 'seenBanner', 'splitCards', 'plainDeath', 'keepBuild']) c.FEATURES[k] = false; if (mut) mut(c); }); }
// every learning key (7d3: 12), zero unless given
const KEYS = ['ispike', 'prism', 'crusader', 'gust', 'wall', 'grabber', 'herder', 'riptide', 'rod', 'vine', 'charm', 'flamejet'];
const J = (o) => { const z = {}; for (const k of KEYS) z[k] = (o && o[k]) || 0; return JSON.stringify(z); };

// ---------- 1. static per-frame scan ----------
(function staticScan() {
  const script = html.slice(html.indexOf('<script>'), html.lastIndexOf('</script>'));
  const lines = script.split('\n');
  const bad = [];
  const pats = [
    [/\bnew\s+[A-Za-z_]/, 'object creation (new)'], [/=\s*\[/, 'array literal'], [/[=(,:]\s*\{\s*[A-Za-z_'"]+\s*:/, 'object literal'],
    [/\.(map|filter|reduce|forEach|slice|concat|join|push|splice|sort)\(/, 'allocating array call'],
    [/querySelector|getElementById|createElement|getBoundingClientRect|getComputedStyle|offsetWidth|clientWidth/, 'DOM read/lookup'],
    [/\.(innerHTML|textContent|innerText)\s*=/, 'DOM write'],
    [/create(Oscillator|Gain|BufferSource|BiquadFilter|Panner|Analyser)/, 'audio node creation'],
    [/`/, 'template string'], [/['"]\s*\+|\+\s*['"]/, 'string building'], [/=>/, 'closure'], [/\bmatchMedia\b/, 'matchMedia'],
    [/getObjectByName|traverse\(/, 'name lookup / traversal']
  ];
  // perf1 (audit 2026-12-05, owner 10:18): patterns the scan missed. They apply to every FRAME line except inside the functions named in
  // PERF1_ALLOW, each with its reason; the older patterns above stay strict everywhere.
  const pats1 = [
    [/\bfunction\s*\(/, 'closure (function)'], [/=\s*\{\s*\}/, 'empty object'], [/[(,]\s*\[/, 'array literal as argument'],
    [/\.(split|replace|substring|substr|toFixed|padStart)\(|\bString\(|Array\.from|Object\.(keys|assign)|JSON\./, 'string/array builtin'],
    [/fillText|strokeText|measureText|shadowBlur|create(Linear|Radial|Conic)Gradient|\.save\(\)|\.restore\(\)/, 'costly canvas call']
  ];
  const PERF1_ALLOW = {
    showResume: 'event: runs once when the resume card opens',
    txt: 'art-fallback text path only; with the art loaded the main canvas draws no text (tests/perf_gate_checks.js counts fillText 0)'
  };
  function scanFrame(ls) {
    const out = [];
    let inFrame = false, fn = '';
    for (let i = 0; i < ls.length; i++) {
      const raw = ls[i];
      if (raw.includes('/*FRAME*/')) { inFrame = true; continue; }
      if (raw.includes('/*END-FRAME*/')) { inFrame = false; continue; }
      if (!inFrame) continue;
      const fm = /^ {2}function\s+([A-Za-z_$][\w$]*)\s*\(/.exec(raw);
      if (fm) fn = fm[1];
      const code = raw.replace(/\/\/.*$/, '').replace(/'(?:[^'\\]|\\.)*'/g, "''").replace(/"(?:[^"\\]|\\.)*"/g, '""');
      const codeKeepQuotes = raw.replace(/\/\/.*$/, '');
      for (const [re, what] of pats) {
        const target = what === 'string building' ? codeKeepQuotes : code;
        if (re.test(target)) out.push('L' + (i + 1) + ' ' + what + ': ' + raw.trim().slice(0, 90));
      }
      if (!PERF1_ALLOW[fn]) for (const [re, what] of pats1) if (re.test(code)) out.push('L' + (i + 1) + ' ' + what + ' (perf1): ' + raw.trim().slice(0, 90));
      // the allowance ends with its function: a closing brace at function depth, or a one-line function whose braces balance
      if (/^ {2}\}/.test(raw) || (fm && (code.match(/\{/g) || []).length === (code.match(/\}/g) || []).length)) fn = '';
    }
    return out;
  }
  bad.push(...scanFrame(lines));
  const regions = (script.match(/\/\*FRAME\*\//g) || []).length;
  check('static: no allocation/DOM/audio/lookup in per-frame or per-event code (' + regions + ' regions)', bad.length === 0 && regions >= 3, bad.join('\n'));
  // perf1 mutation: the scan must catch each new pattern inserted into the core's frame code (a copy in memory, the build is untouched)
  {
    const at = lines.findIndex((l) => /^ {2}function update\(dt\) \{/.test(l));
    const muts = ['    const cb = function () { return 1; };', '    const o = {};', '    showCard([1, 2], 0);', '    const s = String(G.ci).split(1);', '    ctx.save(); ctx.restore();'];
    const base = scanFrame(lines).length;
    const missed = muts.filter((m) => { const ls = lines.slice(); ls.splice(at + 1, 0, m); return scanFrame(ls).length <= base; });
    check('static perf1 mutation: the scan catches a closure, {}, an array argument, string builtins and ctx.save/restore inserted into update() (' + (muts.length - missed.length) + ' of ' + muts.length + ')',
      at > 0 && missed.length === 0, 'update() at ' + at + '; missed: ' + missed.join(' | '));
  }
  // lead 2026-12-02 22:40 (owner: "anything constantly rebuilt?"): a whole-picture rebuild or pixel upload in per-frame code must be keyed.
  // putImageData / getImageData / a typed-array .set( copy in a FRAME region fail unless one of the 3 lines above it has a comment
  // 'KEYED: <the key that must change>' (the call runs only when that key changes; tests/rebuild_checks.js counts the calls per second)
  const rb = [];
  inFrame = false;
  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    if (raw.includes('/*FRAME*/')) { inFrame = true; continue; }
    if (raw.includes('/*END-FRAME*/')) { inFrame = false; continue; }
    if (!inFrame) continue;
    const code = raw.replace(/\/\/.*$/, '');
    if (!/\b(putImageData|getImageData)\(|\.set\(/.test(code)) continue;
    const above = lines.slice(Math.max(0, i - 3), i).join('\n');
    if (!/KEYED:/.test(above)) rb.push('L' + (i + 1) + ': ' + raw.trim().slice(0, 90));
  }
  check('static: every pixel rebuild / upload in per-frame code is keyed (' + rb.length + ' unkeyed)', rb.length === 0, rb.join('\n'));
})();

// ---------- 2. every player-facing text key exists ----------
(function textKeys() {
  const missing = [];
  const keys = new Set();
  const re = /\b(?:TEXT|text)\.([a-zA-Z0-9_]+)/g; let m;
  while ((m = re.exec(html))) keys.add(m[1]);
  for (const k of keys) if (!(k in BASE.TEXT)) missing.push('TEXT.' + k);
  const nameRe = /hurt\(\s*'[a-z]+'\s*,\s*'([a-z]+)'/g;
  while ((m = nameRe.exec(html))) if (!(m[1] in BASE.TEXT.names)) missing.push('names.' + m[1]);
  for (const k of ['fireball', 'prismball', 'skeleton', 'spike', 'ispike', 'ring', 'holy']) if (!(k in BASE.TEXT.names)) missing.push('names.' + k);
  for (const k of ['ispike', 'prism', 'crusader', 'gust', 'spike', 'turret', 'skeleton', 'tar']) if (!(k in BASE.TEXT.names)) missing.push('names.' + k);
  // 7d3: every learning key (banner, betrayal card) and every signature trap has a name
  for (const k of KEYS.concat(BASE.CONFIG.SIG_OF)) if (!(k in BASE.TEXT.names)) missing.push('names.' + k);
  check('text: every shown string comes from an existing TEXT key', missing.length === 0, missing.join(', '));
})();

// ---------- harness ----------
// fx1 (owner 2026-12-05 hit-stop): a landed slash or her hurt holds the room still for HITSTOP_* s (room time stands; update() steps pass).
// Scripts that count steps of ROOM time (walks, knockback, scripted fights) let a hold run out before their next measured step.
function holdOut(core) { for (let n = 0; n < 60 && core.G.state === 'room' && core.G.hitStop > 1e-6; n++) core.update(1 / 60); }
function run(opts) {
  const cfg = freshCfg(opts.mut);
  const core = BASE.createGame(cfg, BASE.TEXT, opts.seed || 1);
  const G = core.G;
  const botOpts = { skill: opts.skill || 'good', seed: opts.seed || 1, build: opts.build, idle: opts.idle, pillars: opts.pillars };
  core._botOpts = botOpts;
  const bot = makeBot(core, botOpts);
  const out = { finished: false, over: false, tells: [], bad: [], dmg: {}, rooms: 0, safe: [], heartsAtEnd: 0, gameTime: 0, bossDeaths: 0, events: [] };
  const lens = [core.enemies.length, core.shots.length, core.turrets.length, core.sparks.length, core.orbs.length];
  G.onDamage = function (owner, name, tell) {
    out.tells.push(tell);
    out.dmg[owner + ':' + name] = (out.dmg[owner + ':' + name] || 0) + 1;
    if (tell < 0.4 - 1e-6) out.bad.push('tell ' + tell.toFixed(3) + 's < 0.4 from ' + owner + ':' + name);
  };
  G.onEvent = function (ev, a) {
    out.events.push(ev);
    if (ev === 'room') {
      out.rooms++;
      out.safe.push(core.room.safeWindow);
      const k = core.room.kind;
      if ((k === 'remix' || k === 'plain' || k === 'boss2') && core.room.safeWindow < cfg.SAFE_MIN - 1e-6) out.bad.push('safe window ' + core.room.safeWindow.toFixed(2) + 's in ' + k + ' room ' + core.room.layout + '+' + core.room.counter);
      if ((k === 'remix' || k === 'plain') && core.distField[6 * cfg.COLS + 1] < 0) out.bad.push('no path in ' + k + ' room ' + core.room.layout);
    }
    if (ev === 'lock') {
      let c = 0;
      for (let i = 0; i < G.nRooms; i++) { const L = core.layouts[i]; for (let j = 0; j < L.np; j++) if (!L.pieces[j].hero) c += cfg.CRUELTY[L.pieces[j].type]; }
      if (c !== G.cruelty) out.bad.push('cruelty ' + G.cruelty + ' != placed-only ' + c);
      if (c > G.budget) out.bad.push('cruelty ' + c + ' over budget ' + G.budget);
      for (let i = 0; i < G.nRooms; i++) { const L = core.layouts[i]; if (L.np < cfg.MIN_PIECES || L.np > cfg.MAX_PIECES || !core.layoutOk(L)) out.bad.push('room ' + i + ' has ' + L.np + ' pieces, ok=' + core.layoutOk(L)); }
    }
    if (ev === 'over') out.over = true;
  };
  if (opts.setup) opts.setup(core);
  const step = cfg.STEP, maxT = opts.maxT || 900;
  let t = 0;
  for (; t < maxT; t += step) {
    bot(step);
    core.update(step);
    // flow runs (7c, owner 2026-12-02 00:28: journey checks become flow checks): hearts kept full, so the run proves the path is solvable; difficulty is measured by balance.js
    if (opts.flow && G.state === 'room') G.hearts = cfg.HEARTS;
    if (opts.stop && opts.stop(core)) { out.finished = true; break; }
    if (out.over && !opts.allowOver) break;
    // fix1 invariant: bot input, player, live shots and enemies stay finite every step (a NaN player once reached the shot draw as a crash)
    if (!Number.isFinite(core.input.mx) || !Number.isFinite(core.input.my)) out.bad.push('non-finite input ' + core.input.mx + ',' + core.input.my + ' at ' + t.toFixed(2) + 's');
    if (G.state === 'room') {
      const p = core.player;
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) out.bad.push('non-finite player at ' + t.toFixed(2) + 's in ' + core.room.kind);
      for (let i = 0; i < core.shots.length; i++) { const s = core.shots[i]; if (s.on && !(Number.isFinite(s.x) && Number.isFinite(s.y) && Number.isFinite(s.vx) && Number.isFinite(s.vy))) { out.bad.push('non-finite shot ' + s.name + ' at ' + t.toFixed(2) + 's'); break; } }
      for (let i = 0; i < core.enemies.length; i++) { const e = core.enemies[i]; if (e.on && !(Number.isFinite(e.x) && Number.isFinite(e.y))) { out.bad.push('non-finite ' + e.type + ' at ' + t.toFixed(2) + 's'); break; } }
      if (G.hearts < 0 || G.hearts > cfg.HEARTS) out.bad.push('hearts out of range ' + G.hearts);
      if (core.solid(Math.floor(p.x / cfg.TILE), Math.floor(p.y / cfg.TILE)) && !(core.room.exitOpen)) out.bad.push('player inside wall at ' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ' in ' + core.room.kind);
      if ((core.room.kind === 'plain' || core.room.kind === 'remix') && core.room.exitOpen && core.room.guards > 0) out.bad.push('exit open with guards alive');
      if (core.room.guards < 0) out.bad.push('guard count negative');
    }
    const l2 = [core.enemies.length, core.shots.length, core.turrets.length, core.sparks.length, core.orbs.length];
    if (l2.join() !== lens.join()) { out.bad.push('pool size changed ' + lens.join() + ' -> ' + l2.join()); break; }
    if (out.bad.length > 20) break;
  }
  out.gameTime = t; out.heartsAtEnd = G.hearts; out.bossDeaths = G.stats.bossDeaths; out.core = core;
  return out;
}
const reachedCycle2Build = (core) => core.G.state === 'build' && core.G.cycle === 2;

// ---------- 3. full journey, bot sweep ----------
const sweep = { good: [], mid: [], weak: [] };
const allBad = [];
for (const skill of ['good', 'mid', 'weak']) {
  for (let seed = 1; seed <= 6; seed++) {
    const r = run({ skill, seed, flow: true, pillars: seed % 2 === 0, stop: reachedCycle2Build });
    sweep[skill].push(r);
    for (const b of r.bad) allBad.push(skill + '#' + seed + ' ' + b);
  }
}
check('invariants hold in every sweep run (tells >= 0.4 s, safe windows >= 0.5 s, hearts, walls, exits, pools, cruelty)', allBad.length === 0, allBad.slice(0, 12).join('\n'));
const goodFin = sweep.good.filter(r => r.finished).length;
check('journey (flow, hearts kept full): good bot reaches the cycle 2 build screen (build 4 > betrayal > 4 chambers > midway boss > 4 chambers > throne > cycle 2)', goodFin >= 5,
  'good bot finished ' + goodFin + '/6; ends: ' + sweep.good.map(r => r.finished ? 'OK' : (r.over ? 'died:' + r.core.G.lastName : 'stuck:' + r.core.room.kind + '@' + r.core.G.ci)).join(' '));
const journeyOrder = sweep.good.find(r => r.finished);
if (journeyOrder) {
  const kinds = []; const core = journeyOrder.core;
  for (let i = 0; i < core.G.chamberCount; i++) kinds.push(core.chambers[i].kind);
  check('journey: chamber order is plain,remix x2, boss1, plain,remix x2, boss2', kinds.join(',') === 'plain,remix,plain,remix,boss1,plain,remix,plain,remix,boss2', kinds.join(','));
}

// ---------- 4. every piece x counter remix chamber is clearable (2 pieces of the type in room 1) ----------
const comboFail = [];
const comboSafe = [];
const SPOTS = { spike: [[7, 5], [15, 6]], tar: [[7, 5], [15, 6]], glyph: [[7, 5], [15, 6]], turret: [[9, 2], [16, 9]], laser: [[9, 2], [16, 9]], saw: [[9, 3], [16, 8]],
  skeleton: [[8, 5], [16, 6]], wraith: [[8, 4], [16, 7]], summoner: [[10, 3], [17, 8]], drone: [[9, 4], [17, 7]], lantern: [[8, 3], [16, 8]], tesla: [[8, 3], [16, 8]] };
// 7d3: each ranger's 5th counter is his signature trap; cycle = ranger index + 1
const CTRS = [['ispike', 1], ['prism', 1], ['crusader', 1], ['gust', 1]].concat(BASE.CONFIG.SIG_OF.map((s, i) => [s, i + 1]));
for (const mod of Object.keys(SPOTS)) {
  for (const [ctr, cyc] of CTRS) {
    let cleared = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const r = run({
        skill: 'good', seed, maxT: 90, flow: true,
        setup(core) {
          core.G.cycle = cyc; core.startBuild(); pin(core, (seed + Object.keys(SPOTS).indexOf(mod)) % core.SHAPES.length);
          for (const [c, rr] of SPOTS[mod]) if (!near(core, 0, mod, c, rr)) comboFail.push(mod + ' does not fit shape ' + core.layouts[0].shape);
          core.lockBuild();
          core.chambers[1].counter = ctr;
        },
        stop(core) { return core.G.ci >= 2; }
      });
      if (r.finished) cleared++;
      if (seed === 1) comboSafe.push(mod + '+' + ctr + ' ' + (r.safe[1] || 0).toFixed(2) + 's');
      for (const b of r.bad) allBad.push(mod + '+' + ctr + ' ' + b);
    }
    if (cleared < 2) comboFail.push(mod + '+' + ctr + ' cleared ' + cleared + '/3');
  }
}
const comboBad = allBad.filter(b => /^[a-z]+\+[a-z]+ /.test(b));
check('combos (flow, hearts kept full): all ' + (12 * CTRS.length) + ' piece x counter remix chambers (12 pieces x 4 counters + 5 signature traps, shapes rotated) cleared by the good bot (2 of 3 seeds or better), monitors clean', comboFail.length === 0 && comboBad.length === 0, comboFail.join(', ') + ' ' + comboBad.slice(0, 6).join(' | '));

// ---------- 4b. fuzz: random legal layouts are always solvable and fair ----------
(function fuzz() {
  let rooms = 0, cleared = 0; const bad = [], fails = [];
  for (let f = 1; f <= 20; f++) {
    let rs = f * 7919;
    const rnd = () => { rs = (rs * 1103515245 + 12345) & 0x7fffffff; return rs / 0x7fffffff; };
    for (let target = 0; target < 2; target++) {
      const r = run({
        skill: 'good', seed: f, maxT: 120, flow: true,
        setup(core) {
          core.startBuild();
          for (let room = 0; room < core.G.nRooms; room++) for (let n = 0; n < 14; n++) {
            const tool = core.TOOLS[(rnd() * 13) | 0];
            core.placeAt(room, tool, 3 + ((rnd() * 20) | 0), 1 + ((rnd() * 10) | 0));
          }
          for (let room = 0; room < core.G.nRooms; room++) {
            const L = core.layouts[room];
            for (let guard = 0; guard < 10 && !core.layoutOk(L); guard++) for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) core.placeAt(room, 'erase', L.pieces[i].c, L.pieces[i].r);
          }
          core.lockBuild();
          if (core.G.state !== 'card') bad.push('fuzz ' + f + ' lock refused: ' + core.G.buildMsg);
          core.G.ci = 0;
          core._fuzzTarget = target * 2;
        },
        stop(core) { return core.G.ci >= (core._fuzzTarget || 0) + 2; }
      });
      rooms++;
      if (r.finished) cleared++;
      else fails.push('f' + f + '/' + target + ' ' + BASE.TEXT.shapes[r.core.climbL.shape] + ' ' + (r.over ? 'died:' + r.core.G.lastName : 'stuck:' + r.core.room.kind + '@' + r.core.G.ci + ' t' + r.core.room.t.toFixed(0) + ' guards' + r.core.room.guards));
      for (const b of r.bad) bad.push('fuzz ' + f + ' ' + b);
    }
  }
  check('fuzz: 20 random legal dungeons: every room has a path, every piece threatens the route, every remix has a safe window', bad.length === 0, bad.slice(0, 8).join('\n'));
  check('fuzz (flow, hearts kept full): good bot clears plain+remix in at least 90% of random rooms (' + cleared + '/' + rooms + ')', cleared >= rooms * 0.9, cleared + '/' + rooms + ': ' + fails.join(', '));
})();

// ---------- 5. other builds ----------
for (const [label, build] of [['spikes only (max cruelty)', ['spike']], ['skeletons only', ['skeleton']], ['turrets + pillars', ['turret']], ['skip build (Hero fill)', 'skip']]) {
  let fin = 0; const ends = [];
  for (let seed = 1; seed <= 3; seed++) { const r = run({ skill: 'good', seed, build, flow: true, pillars: label.includes('pillars'), stop: reachedCycle2Build }); if (r.finished) fin++; ends.push(r.finished ? 'OK' : (r.over ? 'died:' + r.core.G.lastName : 'stuck')); for (const b of r.bad) allBad.push(label + ' ' + b); }
  check('build "' + label + '" (flow, hearts kept full): good bot reaches cycle 2 build in 2 of 3 seeds or better', fin >= 2, ends.join(' '));
}

// ---------- 6. Hero fill (hidden top-up to 2 pieces per room) ----------
(function heroFill() {
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 7);
  core.startBuild(); pinFix(core); core.lockBuild();
  const G = core.G; let all = true; const desc = [];
  for (let i = 0; i < G.nRooms; i++) {
    const L = core.layouts[i];
    desc.push(L.np + (core.layoutOk(L) ? 'ok' : 'BAD'));
    if (L.np !== 2 || !core.layoutOk(L)) all = false;
    for (let j = 0; j < L.np; j++) if (!L.pieces[j].hero) all = false;
  }
  check('hero fill: Lock & Arm on an empty dungeon tops every room up to 2 legal Hero pieces, cruelty 0, betrayal card shown', all && G.cruelty === 0 && G.state === 'card', desc.join(' ') + ' cruelty ' + G.cruelty + ' ' + G.state);
  check('hero fill: the build screen never mentions it (no TEXT key shown before lock talks about filling)', !/fill/i.test([BASE.TEXT.help, BASE.TEXT.taunt, BASE.TEXT.title2, BASE.TEXT.title2b].join(' ')), 'a build/title string mentions filling');
  const core2 = BASE.createGame(freshCfg(), BASE.TEXT, 8);
  core2.startBuild(); pinFix(core2); near(core2, 0, 'spike', 7, 5); near(core2, 1, 'tar', 7, 5); near(core2, 1, 'tar', 15, 5); core2.lockBuild();
  const L0 = core2.layouts[0], L1 = core2.layouts[1];
  check('hero fill: a room with 1 piece gets exactly 1 more; a room with 2 gets none', L0.np === 2 && L0.pieces[1].hero && L1.np === 2 && !L1.pieces[1].hero, 'room1 ' + L0.np + ' room2 ' + L1.np);
})();

// ---------- 7. build rules ----------
(function buildRules() {
  // audit1 (owner 23:27): shipped settings except: red pieces and the threat rule: the owner removed them at 14:42 (LEGAL_ANY on); this keeps the switch-off path honest
  const freshCfg = oldRuleCfg;
  // the budget mechanism is checked at the old 10 per room (numbers below); the live budget is checked against the owner's 60 at the end
  const core = BASE.createGame(freshCfg((c) => { c.BUDGET_PER_ROOM = 10; }), BASE.TEXT, 9), G = core.G;
  core.startBuild(); pinFix(core);
  const fails = [];
  { const live = BASE.createGame(freshCfg(), BASE.TEXT, 9); live.startBuild(); // owner 2026-12-03 07:36: the cruelty budget stays 60 total (15 per room); the 02:30 retune to 28 is void
    if (live.G.nRooms !== 4 || live.G.budget !== 60) fails.push('owner budget 60 for the first dungeon, got ' + live.G.budget); }
  if (core.placeAt(0, 'tar', 2, 5) !== 'msgArea') fails.push('doorway not refused');
  // E4b3 (panel 2026-12-02, M3): a wall tap gets its own message (was msgArea)
  if (core.placeAt(0, 'tar', 8, 3) !== 'msgWall') fails.push('room-shape wall not refused with msgWall');
  const tp = near(core, 0, 'turret', 10, 2);
  if (!tp) fails.push('turret refused everywhere');
  const L = core.layouts[0], t = L.pieces[0];
  let sawBad = false;
  for (let i = 0; tp && i < 4; i++) { core.placeAt(0, 'turret', tp[0], tp[1]); if (!t.ok) { sawBad = true; if (G.lockOk) fails.push('lock enabled with a red turret'); core.lockBuild(); if (G.state !== 'build' || G.buildMsg !== 'msgFixRed') fails.push('lock not refused with a red turret'); break; } }
  if (!sawBad) fails.push('no turret facing was ever invalid');
  for (let i = 0; tp && i < 4 && !t.ok; i++) core.placeAt(0, 'turret', tp[0], tp[1]);
  let farOk = 0, nearOk = 0;
  for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) {
    if (!core.fits(L, 'skeleton', c, r) || core.placeAt(0, 'skeleton', c, r) !== '') continue;
    const p = L.pieces[L.np - 1];
    // legal near the route or a gate tile (owner 2026-12-02 00:20)
    let near3 = false; for (let i = 0; i < L.route.length; i++) if ((L.route[i] || L.gate[i]) && Math.max(Math.abs(i % 26 - p.c), Math.abs(((i / 26) | 0) - p.r)) <= 3) near3 = true;
    if (p.ok && !near3) farOk++;
    if (!p.ok && near3) nearOk++;
    core.placeAt(0, 'erase', c, r);
  }
  if (farOk) fails.push(farOk + ' skeleton tiles far from the route marked ok');
  if (nearOk) fails.push(nearOk + ' skeleton tiles near the route marked red');
  core.startBuild(); pinFix(core);
  for (let room = 0; room < 3; room++) for (const c of [5, 9, 13, 17]) if (!near(core, room, 'spike', c, 5)) fails.push('spike did not fit room ' + room);
  const tars = [];
  for (const c of [5, 9, 13, 17]) tars.push(near(core, 3, 'tar', c, 5));
  if (G.cruelty !== 40 || G.budget !== 40) fails.push('expected 40/40, got ' + G.cruelty + '/' + G.budget);
  let refused = '';
  for (let r = 1; r < 11 && !refused; r++) for (let c = 3; c < 23 && !refused; c++) if (core.fits(core.layouts[3], 'tar', c, r)) refused = core.placeAt(3, 'tar', c, r);
  // jam2 (owner 2026-12-03, game changed on purpose): with every point spent the refusal is msgSpent (points left, a too-dear piece: msgBudget, jam2 check)
  if (refused !== (core.cfg.FEATURES.roomNudge ? 'msgSpent' : 'msgBudget')) fails.push('over budget not refused (' + refused + ')');
  const sp0 = core.layouts[0].pieces[0];
  if (core.placeAt(0, 'erase', sp0.c, sp0.r) !== '' || G.cruelty !== 37) fails.push('erase did not refund (' + G.cruelty + ')');
  core.startBuild(); pinFix(core);
  let placed = 0, capMsg = '';
  for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) {
    if (!core.fits(core.layouts[0], 'tar', c, r)) continue;
    const m = core.placeAt(0, 'tar', c, r);
    if (m === '') placed++; else if (!capMsg) capMsg = m;
  }
  if (placed !== 8 || core.layouts[0].np !== 8 || capMsg !== 'msgFull') fails.push('room cap: placed ' + placed + ' then ' + capMsg);
  core.startBuild(); pinFix(core);
  let pl = 0, fifth = '';
  for (let r = 1; r < 11; r++) for (let c = 3; c < 23; c++) {
    if (core.placeAt(1, 'pillar', c, r) === '') pl++;
    else if (pl === 4 && !fifth && core.fits(core.layouts[1], 'tar', c, r)) fifth = core.placeAt(1, 'pillar', c, r);
  }
  if (pl !== 4 || fifth !== 'msgPillars') fails.push('pillars: placed ' + pl + ', 5th gave ' + fifth);
  if (!core.layouts[1].pathOk) fails.push('pillars broke the path');
  check('build rules: doorways and shape walls kept clear, turret aim validated (red blocks Lock & Arm), guards ok exactly when near the route or a gate, budget mechanism (at 10 per room), live budget 60 for the first dungeon (owner 03:33), 8-piece cap, erase refunds, 4 pillars', fails.length === 0, fails.join('; '));
})();

// ---------- 7a. owner screenshot 2026-12-02 00:20: a laser across a marked gate, off the shortest route, is legal ----------
(function gateLegal() {
  function laserAt(mut) {
    const core = BASE.createGame(freshCfg(mut), BASE.TEXT, 111), L = core.layouts[0];
    // E4e3: the reference room is the pre-E4e3 Hourglass (the owner's screenshot), written into this test core's shape 1
    core.startBuild(); const hm = core.shapeMask[1]; hm.fill(0); for (const q of [[7, 1, 8, 4], [7, 8, 8, 10], [17, 1, 18, 3], [17, 7, 18, 10]]) for (let r = q[1]; r <= q[3]; r++) for (let x = q[0]; x <= q[2]; x++) hm[r * 26 + x] = 1; pin(core, 1);
    if (core.placeAt(0, 'laser', 16, 7) !== '') return 'refused';
    const p = L.pieces[0];
    for (let i = 0; i < 4 && p.dir !== 2; i++) core.placeAt(0, 'laser', 16, 7);
    let onRoute = false, onGate = false;
    for (let c = 1; c < 16; c++) { if (L.route[7 * 26 + c]) onRoute = true; if (L.gate[7 * 26 + c]) onGate = true; }
    return 'dir ' + p.dir + ' beamOnRoute ' + onRoute + ' beamOnGate ' + onGate + ' ok ' + p.ok;
  }
  const on = laserAt(), off = laserAt((c) => { c.LEGAL_GATES = false; });
  check('legality: a laser firing across a gate but off the shortest route is legal (Hourglass, row 7: ' + on + '); red with LEGAL_GATES off', on === 'dir 2 beamOnRoute false beamOnGate true ok true' && /ok false$/.test(off), on + ' / off: ' + off);
})();

// ---------- 7b. weighted counter bag ----------
(function weighted() {
  // cycle 1 = Blue Ranger: 4 base counters + his signature (Riptide Floor, SIG_W 1); 4 spike grids add 4 Inverted Spikes marbles: 5/9 (7d3, was 5/8)
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 13);
  core.startBuild(); pinFix(core);
  for (const c of [5, 9, 13, 17]) near(core, 0, 'spike', c, 5);
  const n = 4000, count = { ispike: 0, prism: 0, crusader: 0, gust: 0, riptide: 0 };
  for (let i = 0; i < n; i++) count[core.drawCounter(core.layouts[0])]++;
  const share = count.ispike / n;
  check('weighted counters: a room of 4 spike grids draws Inverted Spikes about 5/9 of the time (Blue: 4 counters + Riptide), every counter still possible (' + (share * 100).toFixed(1) + '%)',
    share > 0.51 && share < 0.60 && count.prism > 0 && count.crusader > 0 && count.gust > 0 && count.riptide > 0 && Object.keys(count).length === 5, JSON.stringify(count));
})();

// ---------- 8. midway boss position for 4, 5, 6 rooms ----------
(function midway() {
  const got = [];
  for (const cyc of [1, 2, 3, 4]) {
    const core = BASE.createGame(freshCfg(), BASE.TEXT, 3);
    core.G.cycle = cyc; core.startBuild(); pinFix(core); core.lockBuild();
    let before = 0;
    for (let i = 0; i < core.G.chamberCount; i++) { if (core.chambers[i].kind === 'boss1') break; before++; }
    got.push(core.G.nRooms + ':' + before + '/' + (core.G.nRooms * 2) + (core.chambers[core.G.chamberCount - 1].kind === 'boss2' ? '+throne' : ''));
  }
  check('midway boss after a whole pair at the halfway point (4:4/8, 5:6/10, 6:6/12, cap 6)', got.join(' ') === '4:4/8+throne 5:6/10+throne 6:6/12+throne 6:6/12+throne', got.join(' '));
})();

// ---------- 9. death paths ----------
(function deaths() {
  const r = run({ skill: 'good', seed: 2, idle: true, maxT: 120, allowOver: true, build: ['spike'],
    // E4e3: the reference room (pre-E4e3 Zigzag) with a spike in room 1, as the old shapes always gave the bot one
    setup(core) { core.startBuild(); pinFix(core); near(core, 0, 'spike', 7, 5); },
    stop(core) {
      // E4e3 retune (HEARTS 3 -> 5, single-route shapes): one heart left on the spike, so your own spike is the fatal blow
      if (core.G.state === 'room' && core.room.kind === 'plain') { const q = onPiece(core, 'spike'); core.player.x = q[0]; core.player.y = q[1]; if (!core._oneHeart) { core._oneHeart = true; core.G.hearts = 1; } }
      return core.G.state === 'over';
    } });
  const G = r.core.G;
  check('death in a chamber ends the run with the "own creation" breakdown', r.finished && G.overYours === true && G.cardLines[0] === BASE.TEXT.overYours, 'state ' + G.state + ' src ' + G.lastSrc + ' line ' + G.cardLines[0]);
  // f1 riseAgain (owner 2026-12-10, "Dying replays build, lock card and throne scene"): the death card's first button rises again
  const core = r.core; passCard(core, 1 / 60);
  check('game over RISE AGAIN restarts in chamber 1 of cycle 1', core.G.state === 'room' && core.G.ci === 0 && core.G.cycle === 1, core.G.state + ' cycle ' + core.G.cycle);

  const r2 = run({
    skill: 'good', seed: 3, maxT: 200, allowOver: true,
    stop(core) {
      const G = core.G;
      if (G.state === 'room' && core.room.kind === 'boss1') core._botOpts.idle = true;
      return G.state === 'card' && G.cardNext === 'retry';
    }
  });
  let ok = false, detail = 'never reached boss retry';
  if (r2.finished) {
    const c = r2.core; passCard(c, 1 / 60);
    ok = c.G.state === 'room' && c.room.kind === c.chambers[c.G.ci].kind && c.G.hearts === BASE.CONFIG.HEARTS && c.G.bossDeaths === 1 && c.hero.hp === c.hero.maxhp;
    detail = c.G.state + ' ' + c.room.kind + ' hearts ' + c.G.hearts + ' bossDeaths ' + c.G.bossDeaths;
  }
  check('boss death restarts that boss fight at the door with full hearts and 1 boss death logged', ok, detail);
})();

// ---------- 9b. fire front burns whoever lingers, with a fair tell ----------
(function fire() {
  // E4e1 fix 9 (owner 00:42, game changed on purpose): Imps no longer spawn on your tar, so one reaches an idle player at the entry before
  // the fire; Imps off here so the first hit measured is the fire's (its timing and tell are unchanged)
  // E4e4 (owner 2026-12-03 option A: FIRE_DELAY 30, FIRE_COL_TIME 8): the run is bounded by the configured ignition time + 2 s, not a fixed 20 s
  // audit1 (shipped settings: the betrayal is up to 3 cards): + 5 s of game time for the build and the cards before the room clock starts
  const r = run({ skill: 'good', seed: 6, idle: true, maxT: BASE.CONFIG.FIRE_DELAY + BASE.CONFIG.FIRE_COL_TIME + 2 + 5, allowOver: true, build: ['tar'], mut: (c) => { c.FEATURES.imps = false; }, stop: (core) => core.G.stats.damage > 0 });
  const t = r.core.room.t, src = r.core.G.lastName;
  const expect = BASE.CONFIG.FIRE_DELAY + BASE.CONFIG.FIRE_COL_TIME;
  check('fire: a player standing at the entry burns when column 1 ignites (' + t.toFixed(2) + ' s), tell >= 0.4 s', r.finished && src === 'fire' && Math.abs(t - expect) < 0.05 && r.bad.length === 0, 'src ' + src + ' t ' + t.toFixed(2) + ' bad ' + r.bad.join(';'));
})();

// ---------- 9c. curse glyph: next hit costs 2 hearts, a slash lifts it ----------
(function curse() {
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 21), G = core.G, p = core.player;
  core.startBuild(); pinFix(core); near(core, 0, 'glyph', 7, 5); near(core, 0, 'spike', 14, 5); core.lockBuild();
  passCard(core, 1 / 60);
  let q = onPiece(core, 'glyph'); p.x = q[0]; p.y = q[1]; core.update(1 / 60);
  const cursed = p.cursed;
  q = onPiece(core, 'spike');
  let n = 0; while (G.stats.damage === 0 && n++ < 400) { p.x = q[0]; p.y = q[1]; core.update(1 / 60); }
  const hearts = G.hearts;
  const core2 = BASE.createGame(freshCfg(), BASE.TEXT, 22), p2 = core2.player;
  core2.startBuild(); pinFix(core2); near(core2, 0, 'glyph', 7, 5); near(core2, 0, 'turret', 14, 2); core2.lockBuild();
  passCard(core2, 1 / 60);
  q = onPiece(core2, 'glyph'); p2.x = q[0]; p2.y = q[1]; core2.update(1 / 60);
  const tu = core2.climbL.pieces.find(x => x.type === 'turret'), DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  let lifted = false;
  for (let i = 0; i < 400 && !lifted; i++) {
    p2.x = (tu.c + DX[tu.dir] * 2 + 0.5) * 16; p2.y = (tu.r + DY[tu.dir] * 2 + 0.5) * 16; p2.fx = -DX[tu.dir]; p2.fy = -DY[tu.dir]; p2.inv = 0;
    const sh = core2.shots.find(s2 => s2.on && Math.abs(s2.x - p2.x) < 20 && Math.abs(s2.y - p2.y) < 20);
    if (sh) core2.input.slash = true;
    core2.update(1 / 60); p2.fx = -DX[tu.dir]; p2.fy = -DY[tu.dir];
    if (!p2.cursed) lifted = true;
  }
  check('curse glyph: stepping on it curses you, the next hit costs 2 hearts, and slashing a fireball lifts it', cursed && hearts === BASE.CONFIG.HEARTS - 2 && lifted, 'cursed ' + cursed + ' hearts ' + hearts + ' lifted ' + lifted);
})();

// ---------- 9d. room shapes: no open rooms (owner 2026-12-01 22:23) ----------
(function shapes() {
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 31), bad = [], rep = [];
  for (const cyc of [1, 2, 3]) {
    core.G.cycle = cyc; core.startBuild();
    const sh = core.layouts.slice(0, core.G.nRooms).map(L => L.shape);
    if (new Set(sh).size !== core.G.nRooms) bad.push('cycle ' + cyc + ' shapes not all different: ' + sh.join(','));
  }
  if (core.SHAPES.length < 6) bad.push('only ' + core.SHAPES.length + ' shapes for 6-room cycles');
  if (BASE.TEXT.shapes.length !== core.SHAPES.length || BASE.TEXT.shapes.includes('Hall')) bad.push('shape names: ' + BASE.TEXT.shapes.join(','));
  for (let k = 0; k < core.SHAPES.length; k++) {
    if (!core.SHAPES[k].length) bad.push('shape ' + k + ' is an open room');
    const r = chokeReport(core, k);
    rep.push(BASE.TEXT.shapes[k] + ' ' + r.chokes + '[' + r.widths.join('/') + ']');
    if (!r.pathOk) bad.push(BASE.TEXT.shapes[k] + ' has no path');
    if (r.chokes < 2) bad.push(BASE.TEXT.shapes[k] + ' has ' + r.chokes + ' chokepoints');
    if (r.far) bad.push(BASE.TEXT.shapes[k] + ' route has ' + r.far + ' tiles more than 3 from buildable floor');
  }
  check('room shapes: every cycle gets different shapes, no open room, every shape forces the route through 2+ chokepoints at most 3 wide and never strays over 3 tiles from buildable floor (' + rep.join(', ') + ')', bad.length === 0, bad.join('; '));
  // mutation: the old open shapes (Hall, wide Island, wide Split) must fail the chokepoint rule
  const OLD = { Hall: [], Island: [[10, 4, 15, 7]], Split: [[4, 5, 20, 6]] }, missed = [];
  const m = core.shapeMask[0], keep = m.slice();
  for (const name in OLD) {
    m.fill(0);
    for (const q of OLD[name]) for (let r = q[1]; r <= q[3]; r++) for (let c = q[0]; c <= q[2]; c++) m[r * 26 + c] = 1;
    if (chokeReport(core, 0).chokes >= 2) missed.push(name);
  }
  m.set(keep);
  check('mutation: chokepoint rule rejects the old open Hall, Island and Split', missed.length === 0, 'passed: ' + missed.join(','));
  // build screen gate marks (owner 2026-12-02 00:12: show where you really are restricted) match the chokepoint analysis on every bare shape
  const gm = new Uint8Array(312), gbad = [];
  for (let k = 0; k < core.SHAPES.length; k++) {
    core.setShape(0, k); core.layouts[0].np = 0; core.layouts[0].npl = 0; core.evalLayout(core.layouts[0]);
    core.markGates(core.layouts[0], gm);
    const tiles = []; for (let i = 0; i < 312; i++) if (gm[i]) tiles.push(i);
    const par = tiles.map((_, i) => i), f = (i) => (par[i] === i ? i : (par[i] = f(par[i])));
    for (let a = 0; a < tiles.length; a++) for (let b = a + 1; b < tiles.length; b++) if (Math.max(Math.abs(tiles[a] % 26 - tiles[b] % 26), Math.abs(((tiles[a] / 26) | 0) - ((tiles[b] / 26) | 0))) <= 1) par[f(a)] = f(b);
    const groups = new Set(tiles.map((_, i) => f(i))).size, want = chokeReport(core, k).chokes;
    if (groups !== want) gbad.push(BASE.TEXT.shapes[k] + ' marks ' + groups + ' gates, analysis ' + want);
  }
  check('build screen: gate marks match the chokepoint analysis on every shape (' + core.SHAPES.length + ' shapes)', gbad.length === 0, gbad.join('; '));
  // E4e3 (owner 2026-12-03 01:12-01:22, designer rules from /home/claude/shapes/check.js): one route per room = 0 loops (E - V + C - 2x2 floor
  // blocks on the 4-connected floor graph), 0 islands (wall parts not joined to the outer wall), widest open floor square <= 3
  function routeRules(mask) {
    const W = new Uint8Array(312);
    for (let r = 0; r < 12; r++) for (let c = 0; c < 26; c++) { const i = r * 26 + c; W[i] = (c === 0 || r === 0 || c === 25 || r === 11 || mask[i]) ? 1 : 0; }
    for (const i of [5 * 26 + 25, 6 * 26 + 25]) W[i] = 0;
    const open = (i) => !W[i];
    const comps = (pick) => { const lab = new Int16Array(312).fill(-1); let n = 0; for (let s0 = 0; s0 < 312; s0++) { if (!pick(s0) || lab[s0] >= 0) continue; const q = [s0]; lab[s0] = n;
      for (let h = 0; h < q.length; h++) { const k = q[h], c = k % 26, r = (k / 26) | 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr, nk = nr * 26 + nc; if (nc < 0 || nr < 0 || nc > 25 || nr > 11 || !pick(nk) || lab[nk] >= 0) continue; lab[nk] = n; q.push(nk); } } n++; } return n; };
    let V = 0, E = 0, S = 0;
    for (let r = 0; r < 12; r++) for (let c = 0; c < 26; c++) { const i = r * 26 + c; if (!open(i)) continue; V++; if (c < 25 && open(i + 1)) E++; if (r < 11 && open(i + 26)) E++; if (c < 25 && r < 11 && open(i + 1) && open(i + 26) && open(i + 27)) S++; }
    const fl = comps(open), loops = E - V + fl - S, islands = comps((i) => W[i] === 1) - 1;
    const dp = new Int16Array(312); let sq = 0;
    for (let r = 1; r < 11; r++) for (let c = 1; c < 25; c++) { const i = r * 26 + c; if (!open(i)) continue; dp[i] = 1 + Math.min(dp[i - 1], dp[i - 26], dp[i - 27]); if (dp[i] > sq) sq = dp[i]; }
    return { loops, islands, sq, parts: fl, ok: loops === 0 && islands === 0 && sq <= 3 && fl === 1 };
  }
  const rr = [], rbad = [];
  for (let k = 0; k < core.SHAPES.length; k++) { const x = routeRules(core.shapeMask[k]); rr.push(BASE.TEXT.shapes[k] + ' ' + x.loops + '/' + x.islands + '/' + x.sq); if (!x.ok) rbad.push(BASE.TEXT.shapes[k] + ' ' + JSON.stringify(x)); }
  check('room shapes (E4e3, owner 01:12): one route per room: 0 loops, 0 islands, widest open square <= 3, entry and exit open (loops/islands/square: ' + rr.join(', ') + ')',
    rbad.length === 0 && core.SHAPES.length === 7 && [5, 6].every((r) => !core.shapeMask[0][r * 26 + 1]), rbad.join('; '));
  // mutation: the 4 shapes the owner removed (old SHAPES from game_before_E4e3.html) fail the new rules
  const befFile = path.join(path.dirname(file), 'game_before_E4e3.html'), rmiss = [];
  if (fs.existsSync(befFile)) {
    const bh = fs.readFileSync(befFile, 'utf8'), BB = new Function(bh.slice(bh.indexOf('/*CORE-START*/'), bh.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
    const oc = BB.createGame(JSON.parse(JSON.stringify(BB.CONFIG)), BB.TEXT, 1);
    for (const nm of ['Hourglass', 'Island', 'Split', 'Keyhole']) { const k = BB.TEXT.shapes.indexOf(nm); if (k < 0 || routeRules(oc.shapeMask[k]).ok) rmiss.push(nm); }
  } else rmiss.push('no game_before_E4e3.html');
  check('mutation (E4e3): the one-route rules reject the removed Hourglass, Island, Split and Keyhole', rmiss.length === 0, 'passed: ' + rmiss.join(','));
})();

// ---------- 9d2. E4e3 pillar rule (owner 2026-12-03 01:12, "cannot build wall to wall"): per shape, a pillar (or pair) that keeps the
// path but walls in a pocket or runs wall to wall across a corridor (this test's own oracle) is refused with TEXT.msgWallIn; a free
// pillar is still accepted ----------
(function pillarRule() {
  const out = [], bad = [];
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 5);
  core.startBuild();
  const befFile = path.join(path.dirname(file), 'game_before_E4e3.html');
  let OLDC = null;
  if (fs.existsSync(befFile)) { const bh = fs.readFileSync(befFile, 'utf8'), BB = new Function(bh.slice(bh.indexOf('/*CORE-START*/'), bh.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')(); OLDC = BB.createGame(JSON.parse(JSON.stringify(BB.CONFIG)), BB.TEXT, 5); OLDC.startBuild(); }
  for (let k = 0; k < core.SHAPES.length; k++) {
    core.setShape(0, k);
    const L = core.layouts[0], mask = core.shapeMask[k];
    const wall = (c, r) => c <= 0 || r <= 0 || c >= 25 || r >= 11 || mask[r * 26 + c] === 1;
    const clear = () => { for (let i = L.npl - 1; i >= 0; i--) core.placeAt(0, 'erase', L.pillars[i].c, L.pillars[i].r); for (let i = L.np - 1; i >= 0; i--) core.placeAt(0, 'erase', L.pieces[i].c, L.pieces[i].r); };
    clear();
    // oracle: with pillars P, is a floor tile cut off from the entry, or does a pillar group touch walls N+S or W+E
    const walls = (P) => {
      const isP = (c, r) => P.some((q) => q[0] === c && q[1] === r), seen = new Uint8Array(312), q = [];
      for (const r of [5, 6]) if (!wall(1, r) && !isP(1, r)) { seen[r * 26 + 1] = 1; q.push(r * 26 + 1); }
      for (let h = 0; h < q.length; h++) { const kk = q[h], c = kk % 26, r = (kk / 26) | 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (wall(nc, nr) || isP(nc, nr) || seen[nr * 26 + nc]) continue; seen[nr * 26 + nc] = 1; q.push(nr * 26 + nc); } }
      let pocket = false; for (let r = 1; r < 11; r++) for (let c = 1; c < 25; c++) if (!wall(c, r) && !isP(c, r) && !seen[r * 26 + c]) pocket = true;
      const exitOk = seen[5 * 26 + 24] || seen[6 * 26 + 24];
      let w2w = false;
      const grp = P.map((_, i) => i);
      for (let n = 0; n < P.length; n++) for (let i = 0; i < P.length; i++) for (let j = 0; j < P.length; j++) if (Math.abs(P[i][0] - P[j][0]) <= 1 && Math.abs(P[i][1] - P[j][1]) <= 1 && grp[j] > grp[i]) grp[j] = grp[i];
      for (let g = 0; g < P.length; g++) { let n = false, so = false, we = false, ea = false; P.forEach((p, i) => { if (grp[i] !== g) return; if (wall(p[0], p[1] - 1)) n = true; if (wall(p[0], p[1] + 1)) so = true; if (wall(p[0] - 1, p[1])) we = true; if (wall(p[0] + 1, p[1])) ea = true; }); if ((n && so) || (we && ea)) w2w = true; }
      return { pocket, w2w, exitOk };
    };
    let found = null, free = null;
    for (let r = 1; r < 11 && !found; r++) for (let c = 3; c < 23 && !found; c++) {
      if (wall(c, r)) continue;
      const o = walls([[c, r]]);
      if (o.exitOk && (o.pocket || o.w2w)) found = [[c, r]];
      else if (!free && o.exitOk && !o.pocket && !o.w2w) free = [c, r];
    }
    // then straight runs of 2 to 4 (cfg.PILLARS), across, down and diagonal (a corridor is 2-3 wide)
    for (let len = 2; len <= 4 && !found; len++) for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) for (let r = 1; r < 11 && !found; r++) for (let c = 3; c < 23 && !found; c++) {
      const P = []; for (let i = 0; i < len; i++) P.push([c + dc * i, r + dr * i]);
      if (P.some((q) => q[0] < 3 || q[0] > 22 || q[1] < 1 || q[1] > 10 || wall(q[0], q[1]))) continue;
      const o = walls(P);
      if (o.exitOk && (o.pocket || o.w2w)) found = P;
    }
    let got = 'none found';
    if (found) { clear(); for (let i = 0; i < found.length; i++) got = core.placeAt(0, 'pillar', found[i][0], found[i][1]) || 'accepted'; }
    // the build before E4e3 with this shape swapped in accepts the same placement
    let oldGot = '-';
    if (found && OLDC) { const oc = OLDC, om = oc.shapeMask[0]; om.set(mask); oc.setShape(0, 0); const OL = oc.layouts[0]; for (let i = OL.npl - 1; i >= 0; i--) oc.placeAt(0, 'erase', OL.pillars[i].c, OL.pillars[i].r); for (let i = OL.np - 1; i >= 0; i--) oc.placeAt(0, 'erase', OL.pieces[i].c, OL.pieces[i].r);
      for (let i = 0; i < found.length; i++) oldGot = oc.placeAt(0, 'pillar', found[i][0], found[i][1]) || 'accepted'; }
    clear();
    const freeGot = free ? (core.placeAt(0, 'pillar', free[0], free[1]) || 'accepted') : 'none';
    clear();
    out.push(BASE.TEXT.shapes[k] + ' ' + JSON.stringify(found) + ' -> ' + got + ' (before E4e3: ' + oldGot + '), free ' + JSON.stringify(free) + ' -> ' + freeGot);
    if (!found || got !== 'msgWallIn' || freeGot !== 'accepted') bad.push(out[out.length - 1]);
  }
  check('pillar rule (E4e3, owner 01:12): on every shape a pillar that walls in a pocket or runs wall to wall is refused with "' + BASE.TEXT.msgWallIn + '" (msgWallIn); a free pillar is accepted (' + out.join('; ') + ')',
    bad.length === 0 && typeof BASE.TEXT.msgWallIn === 'string', bad.join('; '));
})();

// ---------- 9e. pieces pop up elsewhere in the climb ----------
(function moved() {
  const bad = []; let onRouteN = 0, total = 0, dropped = 0;
  for (let seed = 1; seed <= 10; seed++) {
    const core = BASE.createGame(freshCfg(), BASE.TEXT, 40 + seed), G = core.G;
    core.startBuild();
    for (let room = 0; room < 4; room++) for (const t of ['spike', 'turret', 'skeleton', 'laser', 'glyph']) for (let k = 0; k < 40; k++) {
      const c = 3 + ((k * 7 + seed + room) % 20), r = 1 + ((k * 3 + room) % 10);
      if (core.placeAt(room, t, c, r) === '' ) { const L = core.layouts[room]; if (!L.pieces[L.np - 1].ok) core.placeAt(room, 'erase', c, r); else break; }
    }
    for (let room = 0; room < 4; room++) { const L = core.layouts[room]; for (let g = 0; g < 10 && !core.layoutOk(L); g++) for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) core.placeAt(room, 'erase', L.pieces[i].c, L.pieces[i].r); }
    core.lockBuild();
    if (G.state !== 'card') { bad.push('seed ' + seed + ' lock refused ' + G.buildMsg); continue; }
    passCard(core, 1 / 60);
    for (let ci = 0; ci < 2; ci++) {
      const src = core.layouts[core.chambers[G.ci].room], dst = core.climbL;
      if (!core.layoutOk(dst)) bad.push('seed ' + seed + ' relocated room not legal');
      dropped += src.np - dst.np;
      for (let i = 0; i < dst.np; i++) {
        // f1 remixFlip (owner 2026-12-10): the remix chamber is the room upside down, so a piece's old place is its mirrored tile
        const a = src.pieces[i], b = dst.pieces[i], ar = BASE.CONFIG.FEATURES.remixFlip && core.chambers[G.ci].kind === 'remix' ? BASE.CONFIG.ROWS - 1 - a.r : a.r; total++;
        if (Math.abs(a.c - b.c) + Math.abs(ar - b.r) < BASE.CONFIG.MOVE_MIN) bad.push('seed ' + seed + ' ' + b.type + ' moved only ' + (Math.abs(a.c - b.c) + Math.abs(ar - b.r)));
        if (dst.route[b.r * 26 + b.c] || core.DIRECTED[b.type]) onRouteN++;
      }
      core.player.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(1 / 60);
    }
  }
  check('pop-up: every piece reappears at least 3 tiles from where you put it, the room stays legal, none dropped (' + dropped + ' dropped of ' + total + ')', bad.length === 0 && dropped === 0, bad.slice(0, 5).join('; '));
  check('pop-up: most pieces land on your path (' + onRouteN + '/' + total + ')', onRouteN >= total * 0.7, onRouteN + '/' + total);
})();

// ---------- 9f. crusader shield breaks after 2 blocks ----------
(function crusader() {
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 51), G = core.G, p = core.player;
  core.startBuild(); pinFix(core); near(core, 0, 'tar', 12, 5); core.lockBuild();
  core.chambers[0].kind = 'remix'; core.chambers[0].counter = 'crusader';
  passCard(core, 1 / 60);
  const e = core.enemies.find(x => x.on && x.type === 'crusader');
  let blocks = 0;
  for (let i = 0; i < 600 && e && !e.broken; i++) {
    p.x = e.x + Math.cos(e.face) * 14; p.y = e.y + Math.sin(e.face) * 14; p.fx = -Math.cos(e.face); p.fy = -Math.sin(e.face); p.kbT = 0; p.inv = 1;
    if (p.slashCd <= 0) { core.input.slash = true; core.input.mx = p.fx * 0.3; core.input.my = p.fy * 0.3; }
    core.update(1 / 60);
  }
  const hp0 = e ? e.hp : -1;
  for (let i = 0; i < 40 && e; i++) { p.x = e.x + Math.cos(e.face) * 14; p.y = e.y + Math.sin(e.face) * 14; p.fx = -Math.cos(e.face); p.fy = -Math.sin(e.face); p.kbT = 0; if (p.slashCd <= 0) core.input.slash = true; core.update(1 / 60); }
  check('crusader: 2 blocked slashes break his shield for good, then frontal slashes hurt him', !!e && e.broken && e.blocks === 2 && e.hp < hp0, e ? 'broken ' + e.broken + ' blocks ' + e.blocks + ' hp ' + hp0 + '->' + e.hp : 'no crusader');
})();

// ---------- 9g. Test on Hero ----------
(function testRun() {
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 61), G = core.G;
  core.startBuild(); pinFix(core); near(core, 0, 'spike', 8, 5); near(core, 0, 'skeleton', 14, 6);
  const before = JSON.stringify(core.layouts[0].pieces.slice(0, core.layouts[0].np));
  core.startTest();
  const wasTest = G.state === 'test';
  let n = 0; while (G.state === 'test' && n++ < 60 * 20) core.update(1 / 60);
  const hits = G.testHits, card = G.state === 'card' && G.cardLines[0].indexOf(String(hits)) >= 0;
  passCard(core, 1 / 60);
  const after = JSON.stringify(core.layouts[0].pieces.slice(0, core.layouts[0].np));
  check('test on Hero: the dummy walks the room as built, takes hits (' + hits + '), shows them on a card, and returns to the same build', wasTest && hits >= 1 && card && G.state === 'build' && before === after && G.hearts === BASE.CONFIG.HEARTS, 'state ' + G.state + ' hits ' + hits + ' same ' + (before === after));
})();

// ---------- 9h. hazards hurt monsters (owner 2026-12-01 22:23) ----------
(function monsterHazards() {
  const S = 1 / 60, rows = [], fails = [];
  // enter chamber 0 of a dungeon whose room 0 holds `pieces`; chamber 0 becomes `kind` with `counter`
  function enter(seed, pieces, kind, counter, shape) {
    const core = BASE.createGame(freshCfg(), BASE.TEXT, seed);
    core.startBuild(); if (shape) pin(core, shape); else pinFix(core);
    for (const [type, c, r] of pieces) if (!near(core, 0, type, c, r)) fails.push(type + ' did not fit');
    core.lockBuild();
    core.chambers[0].kind = kind || 'plain'; core.chambers[0].counter = counter || '';
    passCard(core, S);
    for (const e of core.enemies) if (e.on) { e.on = false; core.room.guards--; }
    return core;
  }
  // holds a big-HP skeleton where pos() says for `secs` of game time; the player is parked and untouchable
  function hits(core, pos, secs, type) {
    const e = core.spawnEnemy(type || 'skeleton', 0, 0, 'yours', 999), p = core.player;
    const hz0 = core.G.stats.hazHits;
    for (let t = 0; t < secs; t += S) {
      e.st = 0; e.tm = 9; const q = pos(core, e); e.x = e.px = q[0]; e.y = e.py = q[1];
      p.inv = 99; if (!core._keepPlayer) { p.x = 1.5 * 16; p.y = 10.5 * 16; }
      core.update(S);
    }
    return { dmg: 999 - e.hp, hz: core.G.stats.hazHits - hz0, e };
  }
  const tileOf = (core, test) => { for (let k = 0; k < 312; k++) if (test(k)) return [((k % 26) + 0.5) * 16, (((k / 26) | 0) + 0.5) * 16]; return null; };
  const cases = [];
  { const core = enter(71, [['spike', 12, 2], ['spike', 12, 9]]); const q = tileOf(core, k => core.map[k] & core.F.SPA); cases.push(['your spikes', core, () => q]); }
  { const core = enter(72, [['spike', 12, 2], ['spike', 12, 9]], 'remix', 'ispike'); const q = tileOf(core, k => (core.map[k] & core.F.SPB) && !(core.map[k] & core.F.SPA)); cases.push(['Hero spikes', core, () => q]); }
  { const core = enter(73, [['laser', 12, 2], ['tar', 14, 9]]); const q = tileOf(core, k => core.laserMask[k]); cases.push(['laser', core, () => q]); }
  { const core = enter(74, [['lantern', 12, 2], ['tar', 14, 9]]); const o = core.lanterns.find(x => x.on); cases.push(['lantern ring', core, () => [o.x + 40, o.y]]); }
  { const core = enter(75, [['tesla', 12, 2], ['tar', 14, 9]]); const o = core.teslas.find(x => x.on); cases.push(['tesla arc', core, () => [o.x + 20, o.y]]); }
  { const core = enter(76, [['saw', 12, 2], ['tar', 14, 9]]); const o = core.saws.find(x => x.on); cases.push(['saw', core, () => [o.x0 + o.dx * o.len / 2, o.y0 + o.dy * o.len / 2]]); }
  { const core = enter(77, [['turret', 12, 2], ['tar', 14, 9]]); const o = core.turrets.find(x => x.on); cases.push(['fireball', core, () => [o.x + core.DX[o.dir] * 40, o.y + core.DY[o.dir] * 40]]); }
  { const core = enter(78, [['laser', 12, 2], ['tar', 14, 9]], 'remix', 'prism'); const o = core.turrets.find(x => x.on && x.owner === 'hero');
    cases.push(['prism shard', core, () => [o.x + core.DX[o.dir] * 40, o.y + core.DY[o.dir] * 40]]); }
  { const core = enter(79, [['tar', 6, 5], ['tar', 14, 9]]); cases.push(['fire front', core, () => [1.5 * 16, 3.5 * 16], BASE.CONFIG.FIRE_DELAY + 2 * BASE.CONFIG.FIRE_COL_TIME + 1]); }
  for (const [name, core, pos, secs] of cases) {
    const r = hits(core, pos, secs || 6);
    rows.push(name + ' ' + r.dmg);
    if (r.dmg < 1) fails.push(name + ' did no damage');
  }
  { // drone shots hit a monster in their path but never the drone that fired them
    const core = enter(80, [['drone', 12, 5], ['tar', 14, 9]]); core._keepPlayer = true;
    const d = core.spawnEnemy('drone', 12.5 * 16, 5.5 * 16, 'yours', 999), p = core.player;
    let dd = 0;
    const r = hits(core, (c, e) => { d.x = d.px = 12.5 * 16; d.y = d.py = 5.5 * 16; p.x = 18.5 * 16; p.y = 5.5 * 16; return [15.5 * 16, 5.5 * 16]; }, 8);
    dd = 999 - d.hp;
    rows.push('drone shot ' + r.dmg + ' (drone self ' + dd + ')');
    if (r.dmg < 1) fails.push('drone shot did no damage');
    if (dd !== 0) fails.push('drone shot hurt its own drone');
  }
  { // i-frames: about one hit per 0.6 s in fire
    const core = enter(81, [['tar', 6, 5], ['tar', 14, 9]]);
    // E4e3 retune: windows from the time column 1 ignites (FIRE_DELAY + FIRE_COL_TIME: was 4.7 s, now 13.4 s), 7 s of burning
    const r = hits(core, () => [1.5 * 16, 3.5 * 16], BASE.CONFIG.FIRE_DELAY + BASE.CONFIG.FIRE_COL_TIME + 7);
    const burn = 7, expect = burn / BASE.CONFIG.MON_IFRAMES;
    rows.push('fire 7 s: ' + r.dmg + ' hits');
    if (r.dmg < expect * 0.7 || r.dmg > expect + 1) fails.push('fire hit rate ' + r.dmg + ' in ' + burn + ' s, expected about ' + expect.toFixed(1));
  }
  { // crusader: shield does not block hazards; wraith: immune while faded
    const core = enter(82, [['tar', 6, 5], ['tar', 14, 9]]);
    const cr = hits(core, (c, e) => { e.face = Math.PI; return [1.5 * 16, 3.5 * 16]; }, BASE.CONFIG.FIRE_DELAY + BASE.CONFIG.FIRE_COL_TIME + 3, 'crusader');
    if (cr.dmg < 1) fails.push('crusader shield blocked the fire');
    const core2 = enter(83, [['tar', 6, 5], ['tar', 14, 9]]);
    const wf = hits(core2, (c, e) => { e.st = 1; e.tm = 9; return [1.5 * 16, 3.5 * 16]; }, BASE.CONFIG.FIRE_DELAY + BASE.CONFIG.FIRE_COL_TIME + 3, 'wraith');
    const core3 = enter(83, [['tar', 6, 5], ['tar', 14, 9]]);
    const ws = hits(core3, () => [1.5 * 16, 3.5 * 16], BASE.CONFIG.FIRE_DELAY + BASE.CONFIG.FIRE_COL_TIME + 3, 'wraith');
    rows.push('crusader ' + cr.dmg + ', wraith faded ' + wf.dmg + ' solid ' + ws.dmg);
    if (wf.dmg !== 0) fails.push('faded wraith took fire damage');
    if (ws.dmg < 1) fails.push('solid wraith took no fire damage');
  }
  check('hazards hurt monsters: spikes, Hero spikes, laser, lantern, tesla, saw, fireball, prism shard, drone shot and fire all damage a monster in them, about once per 0.6 s, shield no help, faded wraith immune (' + rows.join('; ') + ')', fails.length === 0, fails.join('; '));
})();

(function hazardKills() {
  const S = 1 / 60;
  const core = BASE.createGame(freshCfg((c) => { c.ORB_CHANCE = 1; c.FEATURES.sidekicks = false; }), BASE.TEXT, 84), G = core.G, p = core.player;
  core.startBuild(); pinFix(core); near(core, 0, 'skeleton', 6, 5); near(core, 0, 'tar', 14, 9); core.lockBuild();
  passCard(core, S);
  const e = core.enemies.find(x => x.on && x.type === 'skeleton');
  const exit0 = core.room.exitOpen, kills0 = G.stats.kills;
  // E4e3 retune: the fire starts at FIRE_DELAY (was 3 s, now 10 s)
  for (let t = 0; t < BASE.CONFIG.FIRE_DELAY + 2 * BASE.CONFIG.FIRE_COL_TIME + 1 && e.on; t += S) { e.x = e.px = 1.5 * 16; e.y = e.py = 3.5 * 16; e.st = 0; p.inv = 99; p.x = 10.5 * 16; p.y = 9.5 * 16; core.update(S); }
  const orb = core.orbs.some(o => o.on);
  check('hazard kills count: a guard burned by the fire dies, the exit unlocks and it can drop a Soul Orb', !e.on && !exit0 && core.room.exitOpen && core.room.guards === 0 && G.stats.hazKills === 1 && G.stats.kills === kills0 + 1 && orb,
    'alive ' + e.on + ' exit ' + exit0 + '->' + core.room.exitOpen + ' guards ' + core.room.guards + ' hazKills ' + G.stats.hazKills + ' orb ' + orb);
})();

// ---------- 9i. map flags are 16 bits (batch 7d1) ----------
(function mapFlags() {
  function roundTrip(B) {
    const core = B.createGame(freshCfg(), B.TEXT, 92), bad = [];
    let all = 0; for (const k in core.F) all |= core.F[k];
    const vals = [all, all | 256, 0xffff];
    for (let b = 0; b < 16; b++) vals.push(1 << b);
    for (const v of vals) { core.map[5 * 26 + 7] = v; if (core.flagsAt(7, 5) !== v) bad.push(v + '->' + core.flagsAt(7, 5)); }
    core.map[5 * 26 + 7] = 0;
    return bad;
  }
  const bad = roundTrip(BASE);
  check('map flags: every defined flag and all 16 bits round-trip through the map (Uint16Array)', bad.length === 0, bad.join(', '));
  const src8 = coreSrc.replace('const map = new Uint16Array(COLS * ROWS);', 'const map = new Uint8Array(COLS * ROWS);');
  const B8 = new Function(src8 + '\nreturn { CONFIG, TEXT, createGame };')();
  check('mutation: flag round-trip check fails on the old 8-bit map', src8 !== coreSrc && roundTrip(B8).length > 0, 'an 8-bit map passed');
})();

// ---------- 9j. Sentai rangers and learning (batch 7d1) ----------
// rg: this block checks the game under the rangers' own fights and the take-one-back card (tests/rg_checks.js checks those)
OLDFIGHT = true;
(function rangers() {
  // audit1 (owner 23:27): shipped settings except: reads the betrayal card's lines
  const freshCfg = oneCardCfg;
  const S = 1 / 60;
  function goTo(core, idx) {
    const G = core.G; G.ci = idx - 1; core.player.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0;
    for (const e of core.enemies) e.on = false; core.update(S);
  }
  function winCycle(core) {
    const G = core.G, p = core.player, h = core.hero;
    let idx = 0; while (core.chambers[idx].kind !== 'boss2') idx++;
    goTo(core, idx);
    for (let n = 0; n < 600 && G.state === 'room'; n++) {
      if (h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; }
      p.inv = 99; if (p.slashCd <= 0) { core.input.slash = true; core.input.mx = 0.3; core.input.my = 0; }
      core.update(S); holdOut(core);
    }
    // 7d1b: beating the ending ranger shows the GO ON / END HERE card; confirm with the default picks GO ON
    const won = G.state === 'card' && (G.cardNext === 'cycle' || G.cardNext === 'choice');
    core._lastWinCard = G.cardNext;
    passCard(core, S);
    passPact(core);
    return won;
  }
  function enterClimb(core) { passCard(core, S); }
  // 7c item 7: GO ON at the Red ending opens the pact card; seal it empty and confirm the reveal
  function passPact(core) { const G = core.G; if (G.state === 'card' && G.cardNext === 'pact') { passCard(core, S); passCard(core, S); }  passKeep(core, S); }
  // one hit while standing on the first tile that test() picks; prep() runs every frame before the hit lands
  function hitOn(core, test, prep) {
    const G = core.G, p = core.player, d0 = G.stats.damage;
    let q = null; for (let k = 0; k < 312 && !q; k++) if (test(core.map[k], k)) q = [((k % 26) + 0.5) * 16, (((k / 26) | 0) + 0.5) * 16];
    if (!q) return 'no tile';
    for (let n = 0; n < 600 && G.stats.damage === d0; n++) { p.inv = 0; p.dashInv = 0; if (prep) prep(); p.x = q[0]; p.y = q[1]; core.update(S); }
    holdOut(core);
    G.hearts = BASE.CONFIG.HEARTS;
    return G.stats.damage > d0 ? G.lastName : 'no hit';
  }
  function script(mut) {
    const out = { fails: [], order: [], cards: [] };
    // Imps off: this script measures counter credit only (an Imp nip landed first once Imps arrived in 7d2b)
    // Signature traps off in the boss fights: this script measures counter credit only (7d3)
    const core = BASE.createGame(freshCfg((c) => { c.FEATURES.imps = false; c.SIG_BOSS = false; c.FEATURES.greed = false; if (mut) mut(c); }), BASE.TEXT, 91), G = core.G, p = core.player, F = core.F, cfg = core.cfg;
    core.startBuild(); pinFix(core); near(core, 0, 'spike', 7, 5); near(core, 0, 'spike', 15, 6);
    core.lockBuild(); core.chambers[1].counter = 'ispike';
    out.order.push(core.ranger.i); out.cards.push(said(core));
    if (core.ranger.col !== cfg.COL.rangers[0] && cfg.FEATURES.rangers) out.fails.push('cycle 1 boss colour ' + core.ranger.col);
    enterClimb(core);
    // a spike hit within 1 s of a launch is credited to the launcher; one without a launch to nothing; a Hero spike hit directly
    const n1 = hitOn(core, (f) => (f & F.SPA), () => { p.creditKey = 'gust'; p.creditT = cfg.LEARN_WINDOW; });
    const n2 = hitOn(core, (f) => (f & F.SPA), () => { p.creditT = 0; });
    goTo(core, 1);
    const n3 = hitOn(core, (f) => (f & F.SPB) && !(f & F.SPA));
    out.names = n1 + ',' + n2 + ',' + n3;
    out.hits = JSON.stringify(core.learnHits);
    if (!winCycle(core)) out.fails.push('cycle 1 throne not won');
    out.bag1 = JSON.stringify(core.learnBag);
    out.hitsAfter = JSON.stringify(core.learnHits);
    out.cards.push(said(core));
    // the next ranger's counter bag: 4000 draws from an empty room (7d3: the Yellow Ranger adds his Lightning Rod)
    const L = core.layouts[5], cnt = { ispike: 0, prism: 0, crusader: 0, gust: 0 };
    if (core.sigKey()) cnt[core.sigKey()] = 0;
    L.np = 0; for (let i = 0; i < 4000; i++) cnt[core.drawCounter(L)]++;
    out.draw = cnt;
    // cap: 10 more Hero-spike hits this climb, then win
    core.G.state === 'build' && core.lockBuild(); out.order.push(core.ranger.i); out.cards.push(said(core)); enterClimb(core);
    core.learnHits.ispike += 10;
    if (!winCycle(core)) out.fails.push('cycle 2 throne not won');
    out.bag2 = JSON.stringify(core.learnBag);
    // cycles 3..11: no hits, learning kept through the loop back to Red
    for (let c = 3; c <= 11; c++) {
      core.lockBuild(); out.order.push(core.ranger.i); out.cards.push(said(core));
      if (cfg.FEATURES.rangers && core.ranger.col !== cfg.COL.rangers[(c - 1) % 5]) out.fails.push('cycle ' + c + ' boss colour ' + core.ranger.col);
      enterClimb(core);
      if (!winCycle(core)) { out.fails.push('cycle ' + c + ' throne not won'); break; }
    }
    out.bag11 = JSON.stringify(core.learnBag);
    // a new run (death in a chamber, tap to rise) forgets everything
    core.lockBuild(); enterClimb(core); G.hearts = 1;
    hitOn(core, () => true, () => { p.x = 1.5 * 16; });
    for (let n = 0; n < 1200 && G.state === 'room'; n++) { p.inv = 0; p.x = 1.5 * 16; p.y = 6.5 * 16; core.update(S); }
    const over = G.state === 'over';
    // E4f (game changed on purpose): past a retaken throne the death card offers CONTINUE / NEW RUN; this check wants the new run
    // b1: the death card's guard is OVER_MIN (game changed on purpose)
    G.cardT = Math.max(1, core.cfg.OVER_MIN); core.input.sel = 1; core.input.confirm = true; core.update(S);
    // fp2 noRebuild (owner 2026-12-10 10:29, game changed on purpose): the second button is GIVE UP (the title); Enter there starts the new run
    if (G.state === 'title') { core.input.confirm = true; core.update(S); }
    out.reset = over + ' ' + G.state + ' c' + G.cycle + ' ranger ' + core.ranger.i + ' ' + JSON.stringify(core.learnBag) + ' ' + JSON.stringify(core.learnHits);
    return out;
  }
  const T = BASE.TEXT, r = script();
  const fails = r.fails.slice();
  if (r.order.join(',') !== '0,1,2,3,4,0,1,2,3,4,0') fails.push('order ' + r.order.join(','));
  for (let i = 0; i < r.cards.length; i++) {
    const cyc = i === 0 ? 1 : (i === 1 ? 0 : i); // cards[1] is the cycle-1 victory card
    if (i === 1) continue;
    const ri = (cyc - 1) % 5, lines = r.cards[i];
    // plot (owner 2026-12-02 03:33): multiverse rangers after the first loop
    // E4b3 (panel 2026-12-02, m5): story line first, then the roll call, then "kept notes" (after the loop), then the Hero's line
    if (lines[0] !== (cyc > 1 ? T.betrayalAgain : T.betrayal1)) fails.push('cycle ' + cyc + ' card starts ' + lines[0]);
    if (lines[1] !== (cyc > 5 ? T.rollCallMulti : T.rollCall)[ri]) fails.push('cycle ' + cyc + ' roll call is not line 2: ' + lines[1]);
    if (lines[cyc > 5 ? 3 : 2] !== T.betrayal2) fails.push('cycle ' + cyc + ' Hero line not after the roll call: ' + lines.slice(0, 4).join(' | '));
    if ((cyc > 5) !== lines.includes(T.rollAgain)) fails.push('cycle ' + cyc + ' rollAgain ' + lines.includes(T.rollAgain));
    const ld = lines.some((l) => unq(l).indexOf(unq(T.learnLead)) === 0);
    if ((cyc > 1) !== ld) fails.push('cycle ' + cyc + ' learned line ' + ld);
  }
  check('rangers: Red, Blue, Yellow, Green, Pink by cycle, then Red again; boss colour, story line then roll-call line on every betrayal card, "kept notes" line after the loop (' + r.order.join('') + ')', fails.length === 0, fails.join('; '));
  const lf = [];
  if (r.names !== 'spike,spike,ispike') lf.push('scripted hits were ' + r.names);
  if (r.hits !== J({ ispike: 1, gust: 1 })) lf.push('credited ' + r.hits);
  if (r.bag1 !== J({ ispike: 1, gust: 1 }) || r.hitsAfter !== J()) lf.push('after win 1 bag ' + r.bag1 + ' hits ' + r.hitsAfter);
  const sh = (k) => (r.draw[k] || 0) / 4000;
  // 7d3: 7 marbles: ispike 2, prism 1, crusader 1, gust 2, Lightning Rod 1 (was 2:1:1:2 of 6)
  if (Math.abs(sh('ispike') - 2 / 7) > 0.03 || Math.abs(sh('gust') - 2 / 7) > 0.03 || Math.abs(sh('prism') - 1 / 7) > 0.03 || Math.abs(sh('crusader') - 1 / 7) > 0.03 || Math.abs(sh('rod') - 1 / 7) > 0.03) lf.push('next ranger draws ' + JSON.stringify(r.draw) + ' (expected 2:1:1:2:1 of 7)');
  const card2 = r.cards[2].join(' | ');
  if (card2.indexOf(T.names.ispike + ' +1') < 0 || card2.indexOf(T.names.gust + ' +1') < 0) lf.push('cycle 2 card: ' + card2);
  if (r.bag2 !== J({ ispike: 4, gust: 1 })) lf.push('cap: bag ' + r.bag2);
  if (r.bag11 !== r.bag2) lf.push('loop lost learning: ' + r.bag11);
  if (r.reset !== 'true build c1 ranger 0 ' + J() + ' ' + J()) lf.push('new run: ' + r.reset);
  const off = script((c) => { c.FEATURES.learning = false; c.FEATURES.rangers = false; });
  if (off.bag1 !== J() || off.cards[0][0] !== T.betrayal1) lf.push('switches off: bag ' + off.bag1 + ' card ' + off.cards[0][0]);
  check('learning: hits by a counter, or within 1 s of a launch, feed the next ranger\'s counter bag (2:1:1:2:1 draws with his signature after 1 Hero-spike hit and 1 launch hit), capped at 4, kept through the loop, cleared on a new run, off with its switch', lf.length === 0, lf.join('; '));
  // the real shove and launch set the credit window
  const real = [];
  for (const ctr of ['gust', 'crusader']) {
    const core = BASE.createGame(freshCfg(), BASE.TEXT, 93), p = core.player;
    core.startBuild(); pinFix(core); near(core, 0, 'tar', 12, 5); near(core, 0, 'tar', 15, 6); core.lockBuild();
    core.chambers[0].kind = 'remix'; core.chambers[0].counter = ctr; enterClimb(core);
    let pad = -1; for (let k = 0; k < 312 && pad < 0; k++) if (core.map[k] & core.F.PAD) pad = k;
    const e = core.enemies.find(x => x.on && x.type === 'crusader');
    let got = '', t = 0;
    for (let n = 0; n < 600 && !got; n++) {
      // pads only launch a hittable player: keep the hearts topped up instead of making him invulnerable
      p.inv = ctr === 'gust' ? 0 : 99; core.G.hearts = BASE.CONFIG.HEARTS;
      if (ctr === 'gust' && pad >= 0 && p.kbT <= 0) { p.x = ((pad % 26) + 0.5) * 16; p.y = (((pad / 26) | 0) + 0.5) * 16; }
      if (ctr === 'crusader' && e && p.kbT <= 0) { p.x = e.x + Math.cos(e.face) * 14; p.y = e.y + Math.sin(e.face) * 14; }
      core.update(S);
      if (p.creditKey === ctr && p.creditT > 0) { got = ctr; t = p.creditT; }
    }
    if (got !== ctr || t < BASE.CONFIG.LEARN_WINDOW - 0.05) real.push(ctr + ': credit ' + (got || 'never') + ' ' + t.toFixed(2) + ' s');
  }
  check('learning: a real Gust pad launch and a real Crusader shove open the 1 s credit window', real.length === 0, real.join('; '));

  // ---------- 9k. ending after Red: GO ON or END HERE (owner 2026-12-01 23:35) ----------
  (function ending() {
    const T = BASE.TEXT, fails = [];
    // play to the throne win of `cycles` cycles; returns the core sitting on the last win card (not confirmed)
    function toWinCard(seed, cycles, mut) {
      const core = BASE.createGame(freshCfg(mut), T, seed), G = core.G, p = core.player, h = core.hero;
      core.startBuild();
      for (let c = 1; c <= cycles; c++) {
        core.lockBuild(); enterClimb(core);
        let idx = 0; while (core.chambers[idx].kind !== 'boss2') idx++;
        goTo(core, idx);
        for (let n = 0; n < 600 && G.state === 'room'; n++) {
          if (h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; }
          p.inv = 99; if (p.slashCd <= 0) { core.input.slash = true; core.input.mx = 0.3; core.input.my = 0; }
          core.update(S);
        }
        if (c < cycles) { passCard(core, S); passPact(core); }
      }
      return core;
    }
    const tapBtn = (core, i) => { const b = core.ui.choice[i]; core.G.cardT = 1; core.input.tap = true; core.input.tx = b.x + b.w / 2; core.input.ty = b.y + b.h / 2; core.update(S); };
    // cycle 5 (Red, last of the loop; owner 23:38): choice card, Enter with the default goes on to Blue (Brutal)
    let core = toWinCard(94, 5), G = core.G;
    if (!(G.state === 'card' && G.cardNext === 'choice' && G.cardLines[0].indexOf(T.rangers[4]) === 0 && T.rangers[4] === 'Red Ranger' && G.cardLines.includes(T.endAsk) && G.cardLines.includes(T.endWarn) && G.choice === 0)) fails.push('Red win card: ' + G.state + ' ' + G.cardNext + ' ' + G.cardLines[0]);
    G.cardT = 0.1; core.input.confirm = true; core.update(S);
    if (G.state !== 'card') fails.push('choice accepted before CARD_MIN');
    passCard(core, S);
    if (G.cardNext !== 'pact') fails.push('GO ON did not open the pact card');
    passPact(core);
    if (!(G.state === 'build' && G.cycle === 6 && core.ranger.i === 0)) fails.push('GO ON (Enter): ' + G.state + ' c' + G.cycle);
    // tap GO ON
    core = toWinCard(95, 5); tapBtn(core, 0); passPact(core);
    if (!(core.G.state === 'build' && core.G.cycle === 6)) fails.push('GO ON (tap): ' + core.G.state + ' c' + core.G.cycle);
    // keys: 2 picks END HERE, left picks GO ON again, right picks END HERE; a tap off the buttons does nothing
    core = toWinCard(96, 5); G = core.G;
    core.input.sel = 1; core.update(S); const k2 = G.choice;
    core.input.mx = -1; core.update(S); core.input.mx = 0; const kl = G.choice;
    core.input.mx = 1; core.update(S); core.input.mx = 0; const kr = G.choice;
    G.cardT = 1; core.input.tap = true; core.input.tx = 208; core.input.ty = 40; core.update(S);
    const offTap = G.state === 'card' && G.cardNext === 'choice';
    if (!(k2 === 1 && kl === 0 && kr === 1 && offTap)) fails.push('keys: 2->' + k2 + ' left->' + kl + ' right->' + kr + ' off-button tap kept card ' + offTap);
    // END HERE (Enter on the selection): final card with the banked score, then the title with a fresh run
    const banked = G.banked;
    passCard(core, S);
    const endOk = G.state === 'card' && G.cardNext === 'title' && G.cardLines[0] === T.endTitle && G.cardLines.includes(T.score + ': ' + banked) && G.cardLines.includes(T.endRangers + ': 5');
    if (!endOk) fails.push('end card: ' + G.cardNext + ' ' + G.cardLines.join(' | '));
    core.learnBag.ispike = 3;
    passCard(core, S);
    if (!(G.state === 'title' && G.cycle === 1 && G.banked === 0 && core.learnBag.ispike === 0)) fails.push('after end: ' + G.state + ' c' + G.cycle + ' banked ' + G.banked + ' bag ' + core.learnBag.ispike);
    core.input.confirm = true; core.update(S);
    if (!(G.state === 'build' && G.cycle === 1 && core.ranger.i === 0 && T.rangers[0] === 'Blue Ranger')) fails.push('title -> build: ' + G.state + ' ranger ' + core.ranger.i);
    // tap END HERE
    core = toWinCard(97, 5); tapBtn(core, 1);
    if (!(core.G.state === 'card' && core.G.cardNext === 'title')) fails.push('END HERE (tap): ' + core.G.cardNext);
    // Blue to Pink end with the plain victory card; the next Red (cycle 10) offers the ending again
    const plain = [];
    for (const c of [1, 4, 6]) { const k = toWinCard(98, c); if (k.G.cardNext !== 'cycle') plain.push('cycle ' + c + ' ' + k.G.cardNext); }
    const red2 = toWinCard(99, 10);
    if (plain.length || red2.G.cardNext !== 'choice') fails.push('cards: ' + plain.join(',') + ' cycle 10 ' + red2.G.cardNext);
    // switch off: Red gets the plain victory card
    const off = toWinCard(94, 5, (c) => { c.FEATURES.ending = false; });
    if (off.G.cardNext !== 'cycle') fails.push('switch off: ' + off.G.cardNext);
    check('ending: one loop is Blue, Yellow, Green, Pink, Red; beating Red (cycle 5, 10, ...) offers GO ON or END HERE (keys 1/2, arrows, Enter, tap) with a Brutal warning; GO ON climbs on, END HERE shows the final score then the title with a fresh run; other rangers get the plain card; off with its switch', fails.length === 0, fails.join('; '));

    // ---------- 9l. Brutal after one loop (owner 2026-12-01 23:38) ----------
    const bf = [];
    const B0 = freshCfg(), BR = B0.BRUTAL;
    core = toWinCard(94, 5); G = core.G;
    const cfgN = core.cfg, normal = { HEARTS: cfgN.HEARTS, SKEL_HP: cfgN.SKEL_HP, HERO_HP_P2: cfgN.HERO_HP_P2, HOLY_GAP: cfgN.HOLY_GAP, FIRE_COL_TIME: cfgN.FIRE_COL_TIME };
    if (G.brutal) bf.push('brutal before the loop ended');
    passCard(core, S); passPact(core);
    const c6 = core.cfg;
    if (!(G.brutal && c6.HEARTS === BR.HEARTS && c6.ORB_CHANCE === 0 && c6.LEARN_CAP === BR.LEARN_CAP && c6.SKEL_HP === normal.SKEL_HP * BR.x.SKEL_HP && c6.HERO_HP_P2 === normal.HERO_HP_P2 * BR.x.HERO_HP_P2 && Math.abs(c6.HOLY_GAP - normal.HOLY_GAP * BR.x.HOLY_GAP) < 1e-9 && Math.abs(c6.FIRE_COL_TIME - normal.FIRE_COL_TIME * BR.x.FIRE_COL_TIME) < 1e-9))
      bf.push('cycle 6 values: brutal ' + G.brutal + ' hearts ' + c6.HEARTS + ' skel ' + c6.SKEL_HP + ' hero ' + c6.HERO_HP_P2 + ' gap ' + c6.HOLY_GAP);
    core.lockBuild();
    if (!G.cardLines.includes(T.rollAgain)) bf.push('cycle 6 card has no Brutal line');
    enterClimb(core);
    if (G.hearts !== BR.HEARTS) bf.push('climb starts with ' + G.hearts + ' hearts');
    // a new run puts every value back
    G.hearts = 1; core.player.inv = 0;
    // E4e4: bounded by the configured fire timing (column 1 ignites at FIRE_DELAY + FIRE_COL_TIME) + 5 s, not a fixed 20 s
    const dieN = Math.ceil((core.cfg.FIRE_DELAY + 2 * core.cfg.FIRE_COL_TIME + 5) / S);
    for (let n = 0; n < dieN && G.state === 'room'; n++) { core.player.inv = 0; core.player.x = 1.5 * 16; core.player.y = 6.5 * 16; core.update(S); }
    // E4f (game changed on purpose): past a retaken throne the death card offers CONTINUE / NEW RUN; this check wants the new run
    // b1: the death card's guard is OVER_MIN (game changed on purpose)
    G.cardT = Math.max(1, core.cfg.OVER_MIN); core.input.sel = 1; core.input.confirm = true; core.update(S);
    // fp2 noRebuild (owner 2026-12-10 10:29, game changed on purpose): the second button is GIVE UP (the title); Enter there starts the new run
    if (G.state === 'title') { core.input.confirm = true; core.update(S); }
    const back = core.cfg;
    if (!(G.state === 'build' && G.cycle === 1 && !G.brutal && back.HEARTS === normal.HEARTS && back.SKEL_HP === normal.SKEL_HP && back.HOLY_GAP === normal.HOLY_GAP && back.FIRE_COL_TIME === normal.FIRE_COL_TIME))
      bf.push('new run: ' + G.state + ' c' + G.cycle + ' brutal ' + G.brutal + ' hearts ' + back.HEARTS + ' skel ' + back.SKEL_HP);
    // brutal is still readable: the fairness monitors hold through a Brutal climb (3 seeds, good bot, to the throne or death)
    const brutalBad = [];
    let bossHp = 0;
    for (let seed = 1; seed <= 3; seed++) {
      const r = run({ skill: 'good', seed, maxT: 400, allowOver: true, setup(c) { c.G.cycle = 6; c.startBuild(); }, stop(c) { if (c.hero.on && c.hero.maxhp > bossHp) bossHp = c.hero.maxhp; return c.G.state === 'over' || c.G.cycle === 7; } });
      for (const b of r.bad) brutalBad.push('brutal#' + seed + ' ' + b);
    }
    if (brutalBad.length) bf.push(brutalBad.slice(0, 4).join(' | '));
    if (bossHp && bossHp < normal.HERO_HP_P2 && bossHp < B0.HERO_HP_P1 * BR.x.HERO_HP_P1) bf.push('boss hp ' + bossHp);
    check('brutal: from cycle 6 (after one full loop) 3 hearts, no orbs, doubled monster and Hero HP, faster fire and Hero; Brutal line on the card; a new run restores every value; tells >= 0.4 s and safe windows >= 0.5 s still hold in Brutal climbs', bf.length === 0, bf.join('; '));
  })();
})();
OLDFIGHT = false;

// ---------- 9m. Sidekicks: Shield Wall, Grabber, Herder (batch 7d2) ----------
(function sidekicks() {
  const S = 1 / 60, T16 = 16, fails = [], rows = [];
  const isSide = (e) => e.on && (e.type === 'wall' || e.type === 'grabber' || e.type === 'herder');
  // entry-reachable tiles through core.solid (Shield Wall links are solid)
  function reach(core) {
    const seen = new Uint8Array(312), q = [];
    for (const r of [5, 6]) { seen[r * 26 + 1] = 1; q.push(r * 26 + 1); }
    while (q.length) { const k = q.shift(), c = k % 26, r = (k / 26) | 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc > 25 || nr > 11 || core.solid(nc, nr)) continue; const nk = nr * 26 + nc; if (!seen[nk]) { seen[nk] = 1; q.push(nk); } } }
    return seen;
  }
  const exitReached = (core) => { const s = reach(core); return s[5 * 26 + 24] === 1 || s[6 * 26 + 24] === 1; };
  // chamber 0 of a dungeon with `pieces` in room 0, Sidekicks switched off so a test places exactly what it measures
  function enter(seed, pieces, kind, counter, mut) {
    const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; if (mut) mut(c); }), BASE.TEXT, seed);
    core.startBuild(); pinFix(core);
    for (const [type, c, r] of pieces) near(core, 0, type, c, r);
    core.lockBuild(); core.chambers[0].kind = kind || 'plain'; core.chambers[0].counter = counter || '';
    passCard(core, S);
    for (const e of core.enemies) if (e.on) { e.on = false; if (e.guard) core.room.guards--; }
    core.room.fire = false;
    return core;
  }
  function fireHit(core) { // one fire hit at the entry, to read what it is credited to
    const p = core.player, d0 = core.G.stats.damage;
    core.room.fire = true; p.inv = 0; p.dashInv = 0; p.x = 1.5 * T16; p.y = 6.5 * T16; core.room.t = BASE.CONFIG.FIRE_DELAY + BASE.CONFIG.FIRE_COL_TIME + 0.02; core.update(S); holdOut(core);
    core.room.fire = false; core.G.hearts = BASE.CONFIG.HEARTS;
    return core.G.stats.damage > d0;
  }

  // 1. each ranger's bag: home style 3 of 5; learned marbles add on
  { const core = BASE.createGame(freshCfg(), BASE.TEXT, 101), bad = [];
    for (let ri = 0; ri < 5; ri++) {
      core.G.cycle = ri + 1; core.startBuild();
      const home = BASE.CONFIG.SIDE_HOME[ri], cnt = { wall: 0, grabber: 0, herder: 0 };
      for (let i = 0; i < 6000; i++) cnt[core.drawStyle(true)]++;
      if (Math.abs(cnt[home] / 6000 - 3 / 5) > 0.03) bad.push(BASE.TEXT.rangers[ri] + ' home ' + home + ' ' + (cnt[home] / 60).toFixed(0) + '%');
    }
    core.G.cycle = 1; core.startBuild(); core.learnBag.grabber = 2;
    const c2 = { wall: 0, grabber: 0, herder: 0 }; for (let i = 0; i < 7000; i++) c2[core.drawStyle(true)]++;
    if (Math.abs(c2.grabber / 7000 - 3 / 7) > 0.03 || Math.abs(c2.herder / 7000 - 1 / 7) > 0.03) bad.push('Blue +2 grabber learned: ' + JSON.stringify(c2));
    const c3 = { wall: 0, grabber: 0, herder: 0 }; for (let i = 0; i < 2000; i++) c3[core.drawStyle(false)]++;
    if (c3.wall) bad.push('wall drawn where none allowed');
    if (bad.length) fails.push('bag: ' + bad.join(', '));
  }
  // 2. every chamber gets its Sidekicks; boss fights keep 3 alive; the exit rule is unchanged
  { const core = BASE.createGame(freshCfg(), BASE.TEXT, 102), G = core.G, p = core.player, bad = [];
    core.startBuild(); pinFix(core); for (let room = 0; room < 4; room++) near(core, room, 'tar', 7, 5); core.lockBuild(); passCard(core, S);
    for (let ci = 0; ci < G.chamberCount; ci++) {
      if (ci > 0) { G.ci = ci - 1; p.x = 25.5 * T16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) if (e.guard) e.on = false; core.update(S); }
      const k = core.room.kind, alive = core.enemies.filter(isSide).length, want = k === 'plain' ? BASE.CONFIG.SIDE_PLAIN : (k === 'remix' ? BASE.CONFIG.SIDE_REMIX : BASE.CONFIG.SIDE_BOSS);
      if (core.room.sideN !== want || alive < Math.min(want, 1)) bad.push(k + '@' + ci + ' sideN ' + core.room.sideN + ' alive ' + alive);
      if ((k === 'plain' || k === 'remix') && core.room.guards === 0 && !core.room.exitOpen) bad.push(k + '@' + ci + ' exit shut with no guards');
      if (k === 'boss2') {
        const h = core.hero;
        for (const e of core.enemies) if (isSide(e)) e.on = false;
        let t1 = -1;
        for (let t = 0; t < 3 * BASE.CONFIG.SIDE_RESPAWN + 1; t += S) { p.inv = 99; h.hp = 1e9; p.x = 3.5 * T16; p.y = 6.5 * T16; core.update(S); if (t1 < 0 && core.enemies.some(isSide)) t1 = t; }
        const back = core.enemies.filter(isSide).length;
        rows.push('throne respawn first at ' + t1.toFixed(1) + ' s, ' + back + ' alive later');
        if (Math.abs(t1 - BASE.CONFIG.SIDE_RESPAWN) > 0.1 || back !== BASE.CONFIG.SIDE_BOSS) bad.push('boss respawn ' + t1.toFixed(2) + ' s, ' + back + ' alive');
      }
    }
    if (bad.length) fails.push('presence: ' + bad.join(', '));
  }
  // 3. Shield Wall: blocks its gate, pushes you back on the counter beat after a 0.5 s brace, one slash breaks the whole wall
  { const core = enter(103, [['tar', 12, 9], ['tar', 5, 9]]), p = core.player, bad = [];
    const ok = core.placeWall(), links = core.enemies.filter(e => e.on && e.type === 'wall');
    if (!ok || !links.length) bad.push('no wall placed');
    else {
      if (exitReached(core)) bad.push('wall does not block its gate');
      const e = links[0], nx = Math.cos(e.ang), ny = Math.sin(e.ang), seen = reach(core);
      let sg = 1; { const c = Math.floor((e.x + nx * 16) / 16), r = Math.floor((e.y + ny * 16) / 16); if (!seen[r * 26 + c]) sg = -1; }
      p.x = e.x + nx * sg * 14; p.y = e.y + ny * sg * 14; p.inv = 99;
      const push0 = core.G.stats.wallPushes; let tPush = -1;
      for (let n = 0; n < 200 && tPush < 0; n++) { core.update(S); if (core.G.stats.wallPushes > push0) tPush = core.room.t; }
      for (let n = 0; n < 15; n++) core.update(S);
      const away = (p.x - e.x) * nx * sg + (p.y - e.y) * ny * sg, ph = core.beatPh(tPush, BASE.CONFIG.COUNTER_OFFSET);
      rows.push('wall ' + links.length + ' links, push at counter phase ' + ph.toFixed(2) + ' s (brace ' + BASE.CONFIG.SPIKE_WARN + ' s), pushed to ' + away.toFixed(0) + ' px');
      if (tPush < 0 || ph < 0.4 || ph > BASE.CONFIG.SPIKE_WARN + 0.02 || away < 14 + BASE.CONFIG.WALL_SHOVE * 0.6 || p.creditKey !== 'wall') bad.push('push: t ' + tPush.toFixed(2) + ' phase ' + ph.toFixed(2) + ' away ' + away.toFixed(0) + ' credit ' + p.creditKey);
      if (!fireHit(core) || core.learnHits.wall !== 1) bad.push('hit after a wall push not credited to the wall (' + core.learnHits.wall + ')');
      p.x = e.x + nx * sg * 14; p.y = e.y + ny * sg * 14; p.fx = -nx * sg; p.fy = -ny * sg; p.inv = 99;
      for (let n = 0; n < 30 && links.some(l => l.on); n++) { if (p.slashCd <= 0) { core.input.slash = true; core.input.mx = p.fx * 0.3; core.input.my = p.fy * 0.3; } core.update(S); p.x = e.x + nx * sg * 14; p.y = e.y + ny * sg * 14; }
      if (links.some(l => l.on) || !exitReached(core) || core.map.some((f) => f & core.F.SIDE)) bad.push('one slash did not break the wall (alive ' + links.filter(l => l.on).length + ')');
    }
    if (bad.length) fails.push('wall: ' + bad.join(', '));
  }
  // 4. Grabber: 0.45 s crouch, latches on, half speed until slashed
  { const core = enter(104, [['tar', 12, 9], ['tar', 16, 2]]), p = core.player, bad = [];
    p.x = 3.5 * T16; p.y = 6.5 * T16; p.inv = 99;
    const g = core.spawnSide('grabber', 0, 1, false); g.x = g.px = p.x + 40; g.y = g.py = p.y;
    let tCrouch = -1, tLatch = -1;
    for (let n = 0; n < 300 && tLatch < 0; n++) { core.update(S); if (tCrouch < 0 && g.st === 1) tCrouch = core.room.t; if (g.st === 3) tLatch = core.room.t; }
    const tell = tLatch - tCrouch;
    function walk(secs) { const x0 = p.x; for (let t = 0; t < secs; t += S) { core.input.mx = 1; core.input.my = 0; core.update(S); } core.input.mx = 0; return p.x - x0; }
    p.x = 3.5 * T16; p.y = 6.5 * T16;
    const slow = walk(0.4);
    const grabCredit = p.creditKey === 'grabber';
    if (!fireHit(core) || core.learnHits.grabber !== 1) bad.push('hit while grabbed not credited (' + core.learnHits.grabber + ')');
    if (!g.on) { p.held = 0; } else { p.x = 3.5 * T16; p.y = 6.5 * T16; p.fx = 1; p.fy = 0; for (let n = 0; n < 30 && g.on; n++) { if (p.slashCd <= 0) core.input.slash = true; core.update(S); holdOut(core); } }
    p.x = 3.5 * T16; p.y = 6.5 * T16;
    const free = walk(0.4);
    rows.push('grab tell ' + tell.toFixed(2) + ' s, speed held/free ' + (slow / free).toFixed(2));
    if (tCrouch < 0 || tLatch < 0 || tell < 0.4) bad.push('tell ' + tell.toFixed(2));
    // owner 2026-12-01: half speed until slashed (checked against the owner's number, not CONFIG)
    if (Math.abs(slow / free - 0.5) > 0.08 || !grabCredit || g.on || p.held) bad.push('slow ' + (slow / free).toFixed(2) + ' credit ' + grabCredit + ' still on ' + g.on + ' held ' + p.held);
    if (bad.length) fails.push('grabber: ' + bad.join(', '));
  }
  // 5. Herder: 0.45 s wind-up, shoves you toward YOUR nearest hazard tile
  { const core = enter(105, [['spike', 12, 9], ['tar', 16, 2]]), p = core.player, F = core.F, bad = [];
    let sp = -1; for (let k = 0; k < 312 && sp < 0; k++) if (core.map[k] & F.SPA) sp = k;
    const sx = (sp % 26 + 0.5) * T16, sy = (((sp / 26) | 0) + 0.5) * T16;
    const nearestSpike = () => { let b = 1e9; for (let k = 0; k < 312; k++) if (core.map[k] & F.SPA) b = Math.min(b, Math.hypot((k % 26 + 0.5) * T16 - p.x, (((k / 26) | 0) + 0.5) * T16 - p.y)); return b; };
    let spot = null; for (const [dc, dr] of [[-3, 0], [0, -3], [3, 0], [-3, -2], [2, -3]]) { const c = (sp % 26) + dc, r = ((sp / 26) | 0) + dr; if (!spot && c > 1 && r > 0 && !core.solid(c, r) && !(core.map[r * 26 + c] & F.SPA) && !core.laserMask[r * 26 + c]) spot = [(c + 0.5) * T16, (r + 0.5) * T16]; }
    p.x = spot[0]; p.y = spot[1]; p.inv = 99;
    const h = core.spawnSide('herder', 0, 1, false); h.x = h.px = p.x - 28; h.y = h.py = p.y; h.tm = 0.3;
    const d0 = nearestSpike(), herds0 = core.G.stats.herds;
    let tWind = -1, tShove = -1, dBefore = 0;
    for (let n = 0; n < 400 && tShove < 0; n++) { if (tWind < 0 && h.st === 1) { tWind = core.room.t; dBefore = nearestSpike(); } core.update(S); if (core.G.stats.herds > herds0) tShove = core.room.t; }
    for (let n = 0; n < 15; n++) core.update(S);
    const d1 = nearestSpike(), tell = tShove - tWind;
    rows.push('herd tell ' + tell.toFixed(2) + ' s, nearest spike ' + dBefore.toFixed(0) + ' -> ' + d1.toFixed(0) + ' px');
    if (tWind < 0 || tShove < 0 || tell < 0.4) bad.push('tell ' + tell.toFixed(2));
    if (!(d1 < dBefore - 12) || p.creditKey !== 'herder') bad.push('shove ' + dBefore.toFixed(0) + '->' + d1.toFixed(0) + ' credit ' + p.creditKey);
    if (!fireHit(core) || core.learnHits.herder !== 1) bad.push('hit after a shove not credited (' + core.learnHits.herder + ')');
    if (bad.length) fails.push('herder: ' + bad.join(', '));
  }
  // 6. your hazards kill Sidekicks: spikes take a Grabber and a Herder, the fire breaks a wall
  { const core = enter(106, [['spike', 12, 9], ['tar', 16, 2]]), p = core.player, F = core.F, bad = [];
    let sp = -1; for (let k = 0; k < 312 && sp < 0; k++) if (core.map[k] & F.SPA) sp = k;
    const q = [(sp % 26 + 0.5) * T16, (((sp / 26) | 0) + 0.5) * T16];
    for (const st of ['grabber', 'herder']) {
      const e = core.spawnSide(st, 0, 1, false); p.x = 1.5 * T16; p.y = 1.5 * T16; p.inv = 99;
      for (let t = 0; t < 3 && e.on; t += S) { e.x = e.px = q[0]; e.y = e.py = q[1]; e.st = 4; e.tm = 9; core.update(S); }
      if (e.on) bad.push(st + ' survived the spikes');
    }
    const core2 = enter(107, [['tar', 12, 9], ['tar', 5, 9]]);
    core2.placeWall(); const links = core2.enemies.filter(e => e.on && e.type === 'wall'), col = Math.max(...links.map(l => Math.floor(l.x / 16)));
    core2.room.fire = true; core2.room.t = BASE.CONFIG.FIRE_DELAY + (col + 1) * BASE.CONFIG.FIRE_COL_TIME; core2.player.inv = 99;
    for (let n = 0; n < 60; n++) core2.update(S);
    if (links.some(l => l.on) || !exitReached(core2)) bad.push('fire did not break the wall');
    if (bad.length) fails.push('hazards: ' + bad.join(', '));
  }
  check('sidekicks: each ranger\'s bag holds 3 of 5 home-style marbles (+ learned); every chamber gets its Sidekicks, boss fights keep 3 alive; exit rule unchanged; Shield Wall blocks its gate, pushes after a 0.5 s brace, breaks on one slash; Grabber latches after a >= 0.4 s crouch, half speed until slashed; Herder shoves you toward your spikes after a >= 0.4 s wind-up; hits after each are credited to its style; your spikes and fire kill them (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));

  // 7. style-heavy dungeons: no chamber becomes impassable; the good bot clears them by slashing and dodging; monitors hold
  const heavy = [];
  for (const st of ['wall', 'grabber', 'herder']) {
    let cleared = 0, walls = 0; const why = [];
    for (let seed = 1; seed <= 3; seed++) {
      const r = run({ skill: 'good', seed, maxT: 200, mut: (c) => { c.SIDE_HOME = [st, st, st, st, st]; c.SIDE_HOME_W = 50; c.SIDE_REMIX = 4; c.WALL_MAX = 2; },
        setup(core) { const f = core.G.onEvent; core.G.onEvent = function (ev, a) { f(ev, a); if (ev === 'room') walls += core.room.walls; }; },
        stop(core) { return core.G.ci >= 4; } });
      if (r.finished) cleared++; else why.push(r.over ? 'died:' + r.core.G.lastName : 'stuck@' + r.core.G.ci);
      for (const b of r.bad) allBad.push(st + '-heavy ' + b);
      for (const b of r.bad) why.push(b);
    }
    heavy.push(st + ' ' + cleared + '/3' + (st === 'wall' ? ' (' + walls + ' walls)' : ''));
    if (cleared < 2 || (st === 'wall' && walls < 6)) fails.push(st + '-heavy cleared ' + cleared + '/3 ' + why.slice(0, 3).join(' '));
  }
  const heavyBad = allBad.filter(b => /-heavy /.test(b));
  check('sidekicks: wall-, grabber- and herder-heavy dungeons stay passable: the good bot clears the first 4 chambers in 2 of 3 seeds each, tells, safe windows and paths hold (' + heavy.join(', ') + ')', heavyBad.length === 0 && !fails.some(f => /-heavy/.test(f)), heavyBad.slice(0, 4).join(' | ') + ' ' + fails.filter(f => /-heavy/.test(f)).join(' '));
  // 8. switch off
  { const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; }), BASE.TEXT, 108);
    core.startBuild(); pinFix(core); core.lockBuild(); passCard(core, S);
    check('sidekicks: none with the switch off', !core.enemies.some(isSide) && core.room.sideN === 0, 'sideN ' + core.room.sideN); }
})();

// ---------- 9n. Imps: the Demon Lord's own minions turn on him (batch 7d2b) ----------
(function imps() {
  // audit1 (owner 23:27): shipped settings except: reads the betrayal card's lines
  const freshCfg = oneCardCfg;
  const S = 1 / 60, T = BASE.TEXT, fails = [], rows = [];
  const isImp = (e) => e.on && e.type === 'imp';
  // 1. hidden while building: no build/title/test string mentions them; cruelty and Test on Hero unchanged
  const shown = [T.title1, T.title2, T.title2b, T.title3, T.help, T.taunt, T.lock, T.testBtn, T.testHud, T.testTook, T.testHits, T.testZero, T.testMore, T.msgFixRed, T.msgFull, T.msgBudget, T.msgArea].concat(Object.values(T.tools), T.cats);
  if (shown.some(x => /\bimps?\b/i.test(x))) fails.push('a build-screen string mentions imps');
  function build(mut, seed) {
    const core = BASE.createGame(freshCfg(mut), T, seed || 121);
    core.startBuild(); pinFix(core); near(core, 0, 'spike', 7, 5); near(core, 0, 'skeleton', 14, 6);
    core.startTest(); const testImps = core.enemies.filter(isImp).length; core.G.cardT = 1; core.input.tap = true; while (core.G.state === 'test') core.update(S);
    passCard(core, S);
    const cruelty = core.G.cruelty; core.lockBuild();
    return { core, testImps, cruelty, card: said(core) };
  }
  const on = build(), off = build((c) => { c.FEATURES.imps = false; });
  if (on.testImps || on.cruelty !== off.cruelty) fails.push('test imps ' + on.testImps + ', cruelty ' + on.cruelty + ' vs ' + off.cruelty);
  if (!on.card.includes(T.impReveal) || off.card.includes(T.impReveal)) fails.push('card reveal on ' + on.card.includes(T.impReveal) + ' off ' + off.card.includes(T.impReveal));
  // 2. present in every chamber and both boss fights; trap chambers still open on arrival
  { const core = on.core, G = core.G, p = core.player, got = [];
    passCard(core, S);
    for (let ci = 0; ci < G.chamberCount; ci++) {
      if (ci > 0) { G.ci = ci - 1; p.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) if (e.guard) e.on = false; core.update(S); }
      const k = core.room.kind, n = core.enemies.filter(isImp).length, want = k === 'boss1' || k === 'boss2' ? BASE.CONFIG.IMP_BOSS : BASE.CONFIG.IMP_COUNT;
      got.push(k + ':' + n);
      if (n !== want) fails.push(k + '@' + ci + ' has ' + n + ' imps');
      if ((k === 'plain' || k === 'remix') && core.room.guards === 0 && !core.room.exitOpen) fails.push(k + '@' + ci + ' imps locked the exit');
    }
    rows.push(got.join(' ')); }
  // 3. the hop: >= 0.4 s crouch, hit counted as YOUR creation, rangers learn nothing (even inside a shove's credit window)
  function oneImp(seed) {
    const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; }), T, seed);
    core.startBuild(); pinFix(core); near(core, 0, 'tar', 12, 9); near(core, 0, 'tar', 16, 2); core.lockBuild();
    passCard(core, S);
    const imps = core.enemies.filter(isImp);
    for (let i = 1; i < imps.length; i++) imps[i].on = false;
    core.room.fire = false;
    const p = core.player; p.x = 3.5 * 16; p.y = 6.5 * 16; imps[0].x = imps[0].px = p.x + 40; imps[0].y = imps[0].py = p.y;
    return { core, e: imps[0], p };
  }
  { const { core, e, p } = oneImp(122), G = core.G, d0 = G.stats.damage;
    let tCrouch = -1, tHit = -1, tellSeen = -1;
    G.onDamage = (owner, name, tell) => { if (tHit < 0) { tHit = core.room.t; tellSeen = tell; } };
    for (let n = 0; n < 600 && tHit < 0; n++) { p.creditKey = 'herder'; p.creditT = 1; if (tCrouch < 0 && e.st === 1) tCrouch = core.room.t; core.update(S); }
    const learned = Object.values(core.learnHits).reduce((a, b) => a + b, 0);
    rows.push('imp crouch to hit ' + (tHit - tCrouch).toFixed(2) + ' s');
    if (tHit < 0 || tHit - tCrouch < 0.4 || tellSeen < 0.4) fails.push('imp tell ' + (tHit - tCrouch).toFixed(2) + ' reported ' + tellSeen);
    if (G.lastSrc !== 'yours' || G.lastName !== 'imp' || G.stats.damage !== d0 + 1) fails.push('imp hit counted as ' + G.lastSrc + ':' + G.lastName);
    if (learned) fails.push('rangers learned ' + learned + ' from an imp'); }
  // 4. dying to one is "killed by your own creation"
  { const { core, p } = oneImp(123), G = core.G; G.hearts = 1;
    for (let n = 0; n < 900 && G.state === 'room'; n++) core.update(S);
    if (!(G.state === 'over' && G.overYours && G.cardLines[0] === T.overYours && G.cardLines[2].indexOf(T.names.imp) >= 0)) fails.push('imp death: ' + G.state + ' ' + G.cardLines.join(' | ')); }
  // 5. your spikes kill them
  { const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; }), T, 124);
    core.startBuild(); pinFix(core); near(core, 0, 'spike', 12, 9); near(core, 0, 'tar', 16, 2); core.lockBuild(); passCard(core, S);
    let sp = -1; for (let k = 0; k < 312 && sp < 0; k++) if (core.map[k] & core.F.SPA) sp = k;
    const e = core.enemies.find(isImp); core.player.inv = 99; core.player.x = 1.5 * 16; core.player.y = 1.5 * 16;
    for (let t = 0; t < 3 && e.on; t += S) { e.x = e.px = (sp % 26 + 0.5) * 16; e.y = e.py = (((sp / 26) | 0) + 0.5) * 16; e.st = 3; e.tm = 9; core.update(S); }
    if (e.on) fails.push('imp survived your spikes'); }
  // 6. switch off
  { const core = off.core; passCard(core, S);
    if (core.enemies.some(isImp)) fails.push('imps with the switch off'); }
  check('imps: never shown or costed while building and absent from Test on Hero; revealed on the betrayal card; ' + BASE.CONFIG.IMP_COUNT + ' per chamber and ' + BASE.CONFIG.IMP_BOSS + ' per boss fight; exit rule unchanged; >= 0.4 s crouch; hits and deaths count as your own creation; rangers learn nothing from them; your spikes kill them; off with its switch (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));
})();

// ---------- 9o. signature traps, one per ranger (batch 7d3) ----------
// rg: this block checks the game under the rangers' own fights and the take-one-back card (tests/rg_checks.js checks those)
OLDFIGHT = true;
(function signature() {
  const S = 1 / 60, T16 = 16, C = BASE.CONFIG, SIG = C.SIG_OF, fails = [], rows = [];
  const tileXY = (k) => [((k % 26) + 0.5) * T16, (((k / 26) | 0) + 0.5) * T16];
  const flagOf = (core, sig) => ({ flamejet: core.F.JET, riptide: core.F.RIP, rod: core.F.ROD, vine: core.F.VINE })[sig] || 0;
  const countFlag = (core, f) => { let n = 0; for (let k = 0; k < 312; k++) if (core.map[k] & f) n++; return n; };
  // chamber 0 of ranger ri's dungeon as a remix with his signature; Sidekicks and Imps off so a test measures only the trap
  function enter(ri, seed, pieces, mut) {
    const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; c.FEATURES.imps = false; if (mut) mut(c); }), BASE.TEXT, seed);
    core.G.cycle = ri + 1; core.startBuild(); pinFix(core);
    for (const [type, c, r] of (pieces || [['tar', 12, 9], ['tar', 16, 2]])) near(core, 0, type, c, r);
    core.lockBuild(); core.chambers[0].kind = 'remix'; core.chambers[0].counter = SIG[ri];
    passCard(core, S);
    for (const e of core.enemies) if (e.on && e.type !== 'charm') { e.on = false; if (e.guard) core.room.guards--; }
    core.room.fire = false;
    return core;
  }
  function fireHit(core) {
    const p = core.player, d0 = core.G.stats.damage;
    core.room.fire = true; p.inv = 0; p.dashInv = 0; p.x = 1.5 * T16; p.y = 6.5 * T16; core.room.t = C.FIRE_DELAY + C.FIRE_COL_TIME + 0.02; core.update(S); holdOut(core);
    core.room.fire = false; core.G.hearts = C.HEARTS;
    return core.G.stats.damage > d0;
  }
  // 1. bag: each ranger's signature is 1 of 5 marbles in an empty room, only in his own bag; none with the switch off
  { const bad = [];
    for (const off of [false, true]) {
      const core = BASE.createGame(freshCfg((c) => { if (off) c.FEATURES.signature = false; }), BASE.TEXT, 131);
      for (let ri = 0; ri < 5; ri++) {
        core.G.cycle = ri + 1; core.startBuild(); const L = core.layouts[0]; L.np = 0;
        const cnt = {}; for (let i = 0; i < 5000; i++) { const k = core.drawCounter(L); cnt[k] = (cnt[k] || 0) + 1; }
        const own = (cnt[SIG[ri]] || 0) / 5000, others = SIG.filter((s, j) => j !== ri && cnt[s]).length;
        // owner 2026-12-01 21:20: a 5th counter in his bag, so it must be drawn (not just match CONFIG)
        if (!off && (own < 0.1 || Math.abs(own - C.SIG_W / (4 + C.SIG_W)) > 0.03 || others)) bad.push(BASE.TEXT.rangers[ri] + ' ' + JSON.stringify(cnt));
        if (off && SIG.some(s => cnt[s])) bad.push('switch off ' + JSON.stringify(cnt));
      }
    }
    if (bad.length) fails.push('bag: ' + bad.join(', '));
  }
  // 2. presence: in his remix chambers and both his boss fights; never another ranger's; none in his bosses with the switch off
  { const bad = [], got = [];
    for (let ri = 0; ri < 5; ri++) {
      for (const off of [false, true]) {
        const core = BASE.createGame(freshCfg((c) => { if (off) c.FEATURES.signature = false; }), BASE.TEXT, 140 + ri), G = core.G, p = core.player;
        G.cycle = ri + 1; core.startBuild(); pinFix(core); core.lockBuild();
        if (!off) core.chambers[1].counter = SIG[ri];
        passCard(core, S);
        const seen = [];
        for (let ci = 0; ci < G.chamberCount; ci++) {
          if (ci > 0) { G.ci = ci - 1; p.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) if (e.guard) e.on = false; core.update(S); }
          const k = core.room.kind, has = {};
          for (const s of SIG) has[s] = s === 'charm' ? core.enemies.some(e => e.on && e.type === 'charm') : countFlag(core, flagOf(core, s)) > 0;
          const mine = has[SIG[ri]], foreign = SIG.filter(s => s !== SIG[ri] && has[s]);
          if (foreign.length) bad.push(BASE.TEXT.rangers[ri] + ' ' + k + '@' + ci + ' has ' + foreign.join(','));
          const want = !off && (k === 'boss1' || k === 'boss2' || (k === 'remix' && core.room.counter === SIG[ri]));
          if (mine !== want) bad.push(BASE.TEXT.rangers[ri] + (off ? ' (off) ' : ' ') + k + '@' + ci + ' ' + SIG[ri] + ' ' + mine);
          if (!off && mine && k !== 'plain') seen.push(k);
        }
        if (!off) got.push(SIG[ri] + ' in ' + seen.join('/'));
      }
    }
    rows.push(got.join('; '));
    if (bad.length) fails.push('presence: ' + bad.slice(0, 6).join(', '));
  }
  // 3. shapes: Flame Jet is one column through the route midpoint; Riptide RIP_N strips; Rod and Vine 2 zones of up to 9 tiles each
  { const bad = [];
    for (let ri = 0; ri < 5; ri++) {
      if (SIG[ri] === 'charm') continue;
      const core = enter(ri, 150 + ri), f = flagOf(core, SIG[ri]), cols = new Set(); let n = 0;
      for (let k = 0; k < 312; k++) if (core.map[k] & f) { n++; cols.add(k % 26); }
      rows.push(SIG[ri] + ' ' + n + ' tiles');
      // owner 2026-12-02 03:03: two fire columns
      if (SIG[ri] === 'flamejet' && (cols.size !== 2 || n < 6)) bad.push('jet ' + n + ' tiles in ' + cols.size + ' columns');
      if (SIG[ri] === 'riptide' && (n < C.RIP_N * 2 || n > C.RIP_N * C.RIP_LEN)) bad.push('riptide ' + n + ' tiles');
      if ((SIG[ri] === 'rod' || SIG[ri] === 'vine') && (n < 10 || n > 18)) bad.push(SIG[ri] + ' ' + n + ' tiles');
    }
    if (bad.length) fails.push('shapes: ' + bad.join(', '));
  }
  // 4. Flame Jet and Lightning Rod: hit on the counter beat after a >= 0.4 s tell, named and learned; they hurt monsters too (7b)
  for (const sig of ['flamejet', 'rod']) {
    const ri = SIG.indexOf(sig), core = enter(ri, 160 + ri), p = core.player, G = core.G, f = flagOf(core, sig), bad = [];
    let k0 = -1; for (let k = 0; k < 312 && k0 < 0; k++) if ((core.map[k] & f) && !(core.map[k] & core.F.SPA) && !core.laserMask[k]) k0 = k;
    const q = tileXY(k0); let tell = -1;
    G.onDamage = (o, n, t) => { if (tell < 0) tell = t; };
    for (let n = 0; n < 400 && G.stats.damage === 0; n++) { p.inv = 0; p.x = q[0]; p.y = q[1]; core.update(S); }
    const ph = core.beatPh(core.room.t, C.COUNTER_OFFSET);
    if (G.lastName !== sig || G.lastSrc !== 'hero' || tell < 0.4 || core.learnHits[sig] !== 1) bad.push('hit ' + G.lastSrc + ':' + G.lastName + ' tell ' + tell + ' learned ' + core.learnHits[sig]);
    G.hearts = C.HEARTS;
    const e = core.spawnEnemy('skeleton', q[0], q[1], 'yours', 999);
    for (let t = 0; t < 6; t += S) { e.x = e.px = q[0]; e.y = e.py = q[1]; e.st = 0; e.tm = 9; p.inv = 99; p.x = 1.5 * T16; p.y = 10.5 * T16; core.update(S); }
    rows.push(sig + ' tell ' + tell.toFixed(2) + ' s, monster ' + (999 - e.hp));
    if (999 - e.hp < 1) bad.push('did not hurt a monster');
    if (bad.length) fails.push(sig + ': ' + bad.join(', '));
  }
  // 5. Riptide Floor: on the Gust beat (>= 0.4 s warning) shoves you back toward the entry; the next hit is credited to it
  { const ri = SIG.indexOf('riptide'), core = enter(ri, 170), p = core.player, G = core.G, bad = [];
    let k0 = -1; for (let k = 0; k < 312 && k0 < 0; k++) if (core.map[k] & core.F.RIP) k0 = k;
    const q = tileXY(k0), rips0 = G.stats.rips; let tShove = -1;
    for (let n = 0; n < 400 && tShove < 0; n++) { p.inv = 0; G.hearts = C.HEARTS; p.x = q[0]; p.y = q[1]; core.update(S); if (G.stats.rips > rips0) tShove = core.room.t; }
    const d0 = core.distField[k0];
    for (let n = 0; n < 20; n++) { p.inv = 99; core.update(S); }
    const d1 = core.distField[Math.floor(p.y / 16) * 26 + Math.floor(p.x / 16)], ph = core.beatPh(tShove, C.COUNTER_OFFSET);
    rows.push('riptide at counter phase ' + ph.toFixed(2) + ' s, exit distance ' + d0 + ' -> ' + d1 + ' tiles');
    if (tShove < 0 || ph < 0.4 || d1 < d0 + 2 || p.creditKey !== 'riptide') bad.push('shove phase ' + ph.toFixed(2) + ' dist ' + d0 + '->' + d1 + ' credit ' + p.creditKey);
    p.inv = 0;
    if (!fireHit(core) || core.learnHits.riptide !== 1) bad.push('hit after a riptide not credited (' + core.learnHits.riptide + ')');
    if (bad.length) fails.push('riptide: ' + bad.join(', '));
  }
  // 6. Vine Snare: walking in vines is far slower than tar (owner: "slow you far more than tar"); hits there are credited to it; a dash is not slowed
  // teach1 (patchWalls on, game changed on purpose): the vine patch now lies on your tar patch (probe: the free walk ran on tar, ratio 0.56 = vine
  // over tar); free = plain floor, so the free walk clears tar too; the run measured has open floor after it
  { const ri = SIG.indexOf('vine'), core = enter(ri, 180), p = core.player, bad = [];
    let k0 = -1; for (let k = 0; k < 312 && k0 < 0; k++) { const c = k % 26, r = (k / 26) | 0; if (c + 4 < 26 && [0, 1, 2].every(d => core.map[r * 26 + c + d] & core.F.VINE) && [3, 4].every(d => !(core.map[r * 26 + c + d] & core.F.WALL))) k0 = k; }
    const q = tileXY(k0);
    function walk() { p.x = q[0] - 4; p.y = q[1]; p.inv = 99; const x0 = p.x; for (let t = 0; t < 0.3; t += S) { core.input.mx = 1; core.input.my = 0; core.update(S); } core.input.mx = 0; return p.x - x0; }
    const inVine = walk(); const credit = p.creditKey === 'vine' && p.creditT > 0;
    p.inv = 0; if (!fireHit(core) || core.learnHits.vine !== 1) bad.push('hit after vines not credited (' + core.learnHits.vine + ')');
    for (let k = 0; k < 312; k++) core.map[k] &= ~(core.F.VINE | core.F.TAR);
    const free = walk(), ratio = inVine / free;
    rows.push('vine speed ' + ratio.toFixed(2) + ' of free (tar ' + C.TAR_SLOW + ')');
    if (!(ratio < C.TAR_SLOW * 0.7) || !credit) bad.push('speed ratio ' + ratio.toFixed(2) + ' credit ' + credit);
    if (bad.length) fails.push('vine: ' + bad.join(', '));
  }
  // 7. Charm Bubble: swells >= 0.4 s, then reverses your controls for 1.5 s; the next hit is credited to it; a slash pops it; it respawns
  { const ri = SIG.indexOf('charm'), core = enter(ri, 190), p = core.player, G = core.G, bad = [];
    const b = core.enemies.find(e => e.on && e.type === 'charm');
    if (!b) bad.push('no bubble');
    else {
      p.x = 4.5 * T16; p.y = 6.5 * T16; b.x = b.px = p.x + 40; b.y = b.py = p.y;
      let tSwell = -1, tCharm = -1;
      for (let n = 0; n < 600 && tCharm < 0; n++) { p.inv = 99; core.input.mx = 0; core.update(S); if (tSwell < 0 && b.st === 1) tSwell = core.room.t; if (p.charmT > 0) tCharm = core.room.t; }
      const tell = tCharm - tSwell, credit = p.creditKey === 'charm';
      let x0 = p.x; for (let t = 0; t < 0.4; t += S) { core.input.mx = 1; core.update(S); } const rev = p.x - x0;
      for (let t = 0; t < C.CHARM_TIME; t += S) { core.input.mx = 0; core.update(S); }
      x0 = p.x; for (let t = 0; t < 0.3; t += S) { core.input.mx = 1; core.update(S); } const fwd = p.x - x0; core.input.mx = 0;
      rows.push('charm tell ' + tell.toFixed(2) + ' s, walk right while charmed ' + rev.toFixed(0) + ' px, after ' + fwd.toFixed(0) + ' px');
      if (tSwell < 0 || tCharm < 0 || tell < 0.4 || rev > -10 || fwd < 10 || !credit || b.on) bad.push('tell ' + tell.toFixed(2) + ' rev ' + rev.toFixed(0) + ' fwd ' + fwd.toFixed(0) + ' credit ' + credit + ' bubble left ' + b.on);
      // the credit lasts the charm plus the learning window
      core.player.creditKey = 'charm'; core.player.creditT = 0.5; p.inv = 0;
      if (!fireHit(core) || core.learnHits.charm !== 1) bad.push('hit while charmed not credited (' + core.learnHits.charm + ')');
      // respawn after CHARM_RESPAWN while you are far away
      // game time since the burst, counted in steps (fireHit jumps room.t)
      let tBack = -1, since = 0.4 + C.CHARM_TIME + 0.3 + S;
      for (let n = 0; n < 600 && tBack < 0; n++) { p.inv = 99; p.x = 1.5 * T16; p.y = 6.5 * T16; core.update(S); since += S; if (core.enemies.some(e => e.on && e.type === 'charm')) tBack = since; }
      rows.push('respawn after ' + tBack.toFixed(1) + ' s');
      if (Math.abs(tBack - C.CHARM_RESPAWN) > 0.1) bad.push('respawn ' + tBack.toFixed(2) + ' s');
      // one slash pops it (no Soul Orb); your spikes pop it too
      const b2 = core.enemies.find(e => e.on && e.type === 'charm');
      p.x = b2.x - 10; p.y = b2.y; p.fx = 1; p.fy = 0;
      for (let n = 0; n < 20 && b2.on; n++) { p.inv = 99; p.charmT = 0; p.x = b2.x - 10; p.y = b2.y; b2.st = 0; if (p.slashCd <= 0) { core.input.slash = true; core.input.mx = 0.3; } core.update(S); }
      if (b2.on || core.orbs.some(o => o.on)) bad.push('slash: bubble ' + b2.on + ' orb ' + core.orbs.some(o => o.on));
    }
    if (bad.length) fails.push('charm: ' + bad.join(', '));
  }
  // 8. safe windows: your spikes (beat 0) + each beat signature (counter beat) still leave >= 0.5 s
  { const bad = [], sw = [];
    for (let ri = 0; ri < 5; ri++) {
      const core = enter(ri, 200 + ri, [['spike', 7, 5], ['spike', 15, 6]]);
      sw.push(SIG[ri] + ' ' + core.room.safeWindow.toFixed(2));
      if (core.room.safeWindow < C.SAFE_MIN - 1e-6) bad.push(SIG[ri] + ' ' + core.room.safeWindow.toFixed(2) + ' s');
    }
    rows.push('safe windows ' + sw.join(' '));
    if (bad.length) fails.push('safe window: ' + bad.join(', '));
  }
  check('signature traps: each ranger draws his own (1 of 5 marbles in an empty room, never another\'s; off with its switch); it appears in his remix chambers and both his boss fights; Flame Jet (2 columns) and Lightning Rod hit on the counter beat after >= 0.4 s and hurt monsters; Riptide shoves you back toward the entry; Vine Snare is far slower than tar; Charm Bubble reverses controls for 1.5 s after a >= 0.4 s swell, pops on a slash, respawns; every one credits the next hit to itself; safe windows >= 0.5 s (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));
})();
OLDFIGHT = false;

// ---------- 9p. boss fights with rangers (batch 7d4): every ranger's two boss fights carry his colour, Sidekicks and signature trap, and stay winnable ----------
// rg: this block checks the game under the rangers' own fights and the take-one-back card (tests/rg_checks.js checks those)
OLDFIGHT = true;
(function rangerBosses() {
  const fails = [], rows = [];
  for (let ri = 0; ri < 5; ri++) {
    let won = 0; const why = [];
    for (let seed = 1; seed <= 2; seed++) {
      const seen = { boss1: '', boss2: '' };
      const r = run({ skill: 'good', seed, maxT: 400, allowOver: true, flow: true,
        setup(core) {
          core.G.cycle = ri + 1; core.startBuild(); pinFix(core); core.lockBuild();
          passCard(core, 1 / 60);
          let idx = 0; while (core.chambers[idx].kind !== 'boss1') idx++;
          core.G.ci = idx - 1; core.player.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(1 / 60);
        },
        stop(core) {
          const k = core.room.kind, G = core.G;
          // bosses only: after the midway boss jump straight to the throne door (chamber skill is measured by the sweep and combos)
          if (G.state === 'room' && seen.boss1 && (k === 'plain' || k === 'remix')) { let j = 0; while (core.chambers[j].kind !== 'boss2') j++; G.ci = j - 1; core.player.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(1 / 60); }
          if (G.state === 'over') return true;
          if ((k === 'boss1' || k === 'boss2') && G.state === 'room' && !seen[k]) {
            const sig = BASE.CONFIG.SIG_OF[ri], f = ({ flamejet: core.F.JET, riptide: core.F.RIP, rod: core.F.ROD, vine: core.F.VINE })[sig];
            const has = sig === 'charm' ? core.enemies.some(e => e.on && e.type === 'charm') : core.map.some(x => x & f);
            const sides = core.enemies.some(e => e.on && (e.type === 'wall' || e.type === 'grabber' || e.type === 'herder'));
            seen[k] = (core.ranger.col === BASE.CONFIG.COL.rangers[ri] ? 'col' : 'COL?') + (has ? '+sig' : '+SIG?') + (sides ? '+side' : '+SIDE?') + (k === 'boss2' ? (core.map.some(x => x & core.F.RING) ? '+rings' : '+RINGS?') : '');
          }
          return G.state === 'build' && G.cycle === ri + 2;
        } });
      if (r.finished && r.core.G.state === 'build') won++; else why.push(r.core.G.state === 'over' ? 'died:' + r.core.G.lastName : 'stuck:' + r.core.room.kind);
      for (const k of ['boss1', 'boss2']) if (/\?/.test(seen[k]) || !seen[k]) fails.push(BASE.TEXT.rangers[ri] + ' ' + k + ' ' + (seen[k] || 'never reached'));
      for (const b of r.bad) fails.push(BASE.TEXT.rangers[ri] + ' #' + seed + ' ' + b);
      if (seed === 1) rows.push(BASE.CONFIG.SIG_OF[ri] + ' ' + seen.boss1 + '/' + seen.boss2 + ' restarts ' + r.bossDeaths);
    }
    if (won < 2) fails.push(BASE.TEXT.rangers[ri] + ' boss fights won ' + won + '/2 ' + why.join(' '));
  }
  check('boss fights with rangers: for all 5 rangers both boss fights show his colour, Sidekicks and signature trap (throne rings stay); the good bot wins both (flow, hearts kept full) in 2 of 2 seeds with tells, safe windows and pools clean (' + rows.join('; ') + ')', fails.length === 0, fails.slice(0, 8).join('\n'));
})();
OLDFIGHT = false;

// ---------- 9q. 7c batch A: bosses (owner 2026-12-02 00:28, items 1 and 2) ----------
// rg: this block checks the game under the rangers' own fights and the take-one-back card (tests/rg_checks.js checks those)
OLDFIGHT = true;
(function bossesA() {
  const S = 1 / 60, C = BASE.CONFIG, fails = [], rows = [];
  function toBoss(core, kind) { const G = core.G; let j = 0; while (core.chambers[j].kind !== kind) j++; G.ci = j - 1; core.player.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(S); }
  function dungeon(seed, mut, pieces) {
    const core = BASE.createGame(freshCfg(mut), BASE.TEXT, seed);
    core.startBuild(); pinFix(core);
    for (const [room, type, c, r] of (pieces || [[0, 'spike', 7, 5], [0, 'turret', 14, 2], [1, 'laser', 10, 3], [1, 'skeleton', 12, 6], [2, 'lantern', 9, 4], [2, 'tar', 15, 6], [3, 'saw', 9, 3], [3, 'drone', 14, 6]])) near(core, room, type, c, r);
    core.lockBuild(); passCard(core, S);
    return core;
  }
  // item 2: 3 hearts; +1 at each boss door (cap 3); a retry refills; off with its switch
  { const core = dungeon(301), G = core.G, got = [];
    G.hearts = 1; toBoss(core, 'boss1'); got.push(G.hearts);
    G.hearts = C.HEARTS; toBoss(core, 'boss2'); got.push(G.hearts);
    const off = dungeon(301, (c) => { c.FEATURES.bossHeal = false; }); off.G.hearts = 1; toBoss(off, 'boss1');
    rows.push('hearts ' + C.HEARTS + ', boss door 1 -> ' + got[0] + ', full stays ' + got[1] + ', off ' + off.G.hearts);
    // owner's numbers: +1 at the door; hearts 3 (owner 2026-12-03 07:37: hearts stay 3; the 02:30 retune to 5 is void)
    if (C.HEARTS !== 3 || got[0] !== 2 || got[1] !== C.HEARTS || off.G.hearts !== 1) fails.push('heal: ' + rows[rows.length - 1]); }
  // item 1: your pieces in both arenas: BOSS_PIECES of them, >= 3 tiles (owner) from the entry and the Hero, path kept, only types you placed, weighted by cruelty
  { const bad = []; let placedN = 0, arenas = 0;
    for (let seed = 1; seed <= 10; seed++) for (const kind of ['boss1', 'boss2']) {
      const core = dungeon(310 + seed); toBoss(core, kind); arenas++;
      const placedTypes = new Set(); for (let i = 0; i < core.G.nRooms; i++) { const L = core.layouts[i]; for (let j = 0; j < L.np; j++) if (!L.pieces[j].hero) placedTypes.add(L.pieces[j].type); }
      placedN += core.room.bossN;
      const far = (c, r) => Math.max(c - 1, Math.min(Math.abs(r - 5), Math.abs(r - 6))) >= 3 && Math.max(Math.abs(c - 20), Math.abs(r - 6)) >= 3;
      for (let k = 0; k < 312; k++) if (core.map[k] & (core.F.SPA | core.F.TAR | core.F.GLYPH)) { if (!far(k % 26, (k / 26) | 0)) bad.push(kind + ' patch at ' + (k % 26) + ',' + ((k / 26) | 0)); }
      for (const list of [core.turrets, core.lanterns, core.teslas, core.lasers]) for (const o of list) if (o.on && o.owner !== 'hero' && !far(Math.floor(o.x / 16), Math.floor(o.y / 16))) bad.push(kind + ' solid piece near entry/Hero');
      for (const e of core.enemies) if (e.on && e.owner === 'yours' && e.type !== 'imp' && !far(Math.floor(e.x / 16), Math.floor(e.y / 16))) bad.push(kind + ' ' + e.type + ' near entry/Hero');
      if (core.distField[6 * 26 + 1] < 0) bad.push(kind + ' arena cut');
      for (const t of ['spike', 'tar', 'glyph']) if (!placedTypes.has(t) && core.map.some(f => f & core.F[{ spike: 'SPA', tar: 'TAR', glyph: 'GLYPH' }[t]])) bad.push(kind + ' has ' + t + ' you never placed');
    }
    rows.push('arena pieces ' + (placedN / arenas).toFixed(1) + ' per fight');
    if (placedN < arenas * C.BOSS_PIECES * 0.9) bad.push('only ' + placedN + ' pieces in ' + arenas + ' arenas');
    // weighting: you placed one spike (cruelty 3) and one tar (cruelty 1): spike about 3/4 of the draws
    let sp = 0, ta = 0;
    for (let seed = 1; seed <= 25; seed++) { const core = dungeon(340 + seed, null, [[0, 'spike', 7, 5], [0, 'tar', 15, 6]]); toBoss(core, 'boss2'); for (let k = 0; k < 312; k++) { if (core.map[k] & core.F.SPA) sp++; if (core.map[k] & core.F.TAR) ta++; } }
    const share = sp / Math.max(1, sp + ta);
    rows.push('spike share ' + share.toFixed(2));
    if (Math.abs(share - 0.75) > 0.1) bad.push('cruelty weighting: spike share ' + share.toFixed(2));
    const off = dungeon(301, (c) => { c.FEATURES.bossPieces = false; }); toBoss(off, 'boss1');
    if (off.room.bossN !== 0) bad.push('switch off still placed ' + off.room.bossN);
    if (bad.length) fails.push('arena: ' + bad.slice(0, 5).join(', ')); }
  // item 1: below half HP the Hero chains a second Holy Dash with its own full tell; above half, one dash
  { const bad = [];
    for (const low of [false, true]) {
      const core = dungeon(360, (c) => { c.FEATURES.bossPieces = false; c.FEATURES.sidekicks = false; c.FEATURES.imps = false; c.SIG_BOSS = false; }), h = core.hero, p = core.player;
      toBoss(core, 'boss2');
      const seq = []; let last = -1, t1 = 0;
      for (let n = 0; n < 60 * 12 && seq.length < 8; n++) {
        h.hp = low ? h.maxhp * 0.4 : h.maxhp; p.inv = 99; p.x = 4.5 * 16; p.y = 6.5 * 16; core.G.hearts = C.HEARTS;
        core.update(S);
        if (h.st !== last) { if (last === 1) seq.push('warn' + (core.room.t - t1).toFixed(2)); if (h.st === 1) t1 = core.room.t; if (h.st === 3) seq.push('rec'); last = h.st; }
      }
      const s2 = seq.join(' ');
      rows.push((low ? 'low HP: ' : 'full HP: ') + s2);
      const warns = seq.filter(x => x.startsWith('warn')).map(x => +x.slice(4));
      if (warns.some(w => w < C.HOLY_WARN - 0.02)) bad.push('short tell ' + s2);
      if (low && !/warn[0-9.]+ warn/.test(s2)) bad.push('no chained dash: ' + s2);
      if (!low && /warn[0-9.]+ warn/.test(s2)) bad.push('chained above half HP: ' + s2);
    }
    if (bad.length) fails.push('double dash: ' + bad.join(', ')); }
  check('bosses (7c items 1-2): 3 hearts, +1 at each boss door (cap 3), off with its switch; ' + C.BOSS_PIECES + ' of your placed pieces pop up in each arena, >= 3 tiles from the entry and the Hero, arena never cut, only types you placed, weighted by cruelty; below half HP the Hero chains a second Holy Dash with its own full tell (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));
})();
OLDFIGHT = false;

// ---------- 9r. 7c batch B: tempo, exit on the beat, pincer fire (owner 2026-12-02 00:28, items 3, 5, 6) ----------
(function chambersB() {
  const S = 1 / 60, C = BASE.CONFIG, fails = [], rows = [];
  function enterAt(seed, idx, mut, pieces, counter) {
    const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; c.FEATURES.imps = false; if (mut) mut(c); }), BASE.TEXT, seed), G = core.G;
    core.startBuild(); pinFix(core);
    for (let room = 0; room < G.nRooms; room++) for (const [type, c, r] of (pieces || [['tar', 12, 9], ['tar', 16, 2]])) near(core, room, type, c, r);
    core.lockBuild(); if (counter) core.chambers[idx].counter = counter; passCard(core, S);
    if (idx > 0) { G.ci = idx - 1; core.player.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(S); }
    for (const e of core.enemies) if (e.on && e.guard) { e.on = false; core.room.guards--; }
    return core;
  }
  const lastRemix = (core) => { let j = 0; for (let i = 0; i < core.G.chamberCount; i++) if (core.chambers[i].kind === 'remix') j = i; return j; };
  // item 6: tempo 1.0 in the first pair, the owner's 0.85 in the last pair, base in boss fights; warnings never scaled
  { const bad = [], seen = [];
    for (const which of ['first', 'last', 'boss1']) {
      const probe = BASE.createGame(freshCfg(), BASE.TEXT, 401); probe.startBuild(); pin(probe, 0); probe.lockBuild();
      const idx = which === 'first' ? 0 : (which === 'last' ? lastRemix(probe) : probe.chambers.findIndex(c => c.kind === 'boss1'));
      const core = enterAt(401, idx), want = which === 'last' ? 0.85 : 1;
      seen.push(which + ' ' + (core.cfg.BEAT / C.BEAT).toFixed(3));
      if (Math.abs(core.cfg.BEAT - C.BEAT * want) > 1e-9 || Math.abs(core.cfg.SPIKE_UP - C.SPIKE_UP * want) > 1e-9 || Math.abs(core.cfg.COUNTER_OFFSET - C.COUNTER_OFFSET * want) > 1e-9 || core.cfg.SPIKE_WARN !== C.SPIKE_WARN || core.cfg.PAD_WARN !== C.PAD_WARN) bad.push(which + ' tempo ' + (core.cfg.BEAT / C.BEAT).toFixed(3));
    }
    // the fastest remix with your spikes, lanterns and Gust pads keeps its 0.5 s safe window
    const probe = BASE.createGame(freshCfg(), BASE.TEXT, 402); probe.startBuild(); pin(probe, 0); probe.lockBuild();
    const core = enterAt(402, lastRemix(probe), null, [['spike', 7, 5], ['lantern', 15, 6]], 'gust');
    const sw = core.room.safeWindow, pads = core.map.some(f => f & core.F.PAD);
    rows.push('tempo ' + seen.join(', ') + '; last remix safe window ' + sw.toFixed(2) + ' s');
    if (sw < C.SAFE_MIN - 1e-6 || !pads) bad.push('fastest safe window ' + sw.toFixed(2) + ' pads ' + pads);
    const off = enterAt(401, lastRemix(probe), (c) => { c.FEATURES.tempo = false; });
    if (off.cfg.BEAT !== C.BEAT) bad.push('tempo switch off');
    if (bad.length) fails.push('tempo: ' + bad.join(', ')); }
  // item 5: an unlocked stairwell is open 0.9 s per beat (owner), flashes >= 0.4 s before it shuts, blocks you while shut, pulls you through while open
  { const bad = [], core = enterAt(403, 0), p = core.player, G = core.G;
    core.room.fire = false; core.room.fire2 = false;
    let open = 0, n = 0;
    for (let t = 0; t < 2 * core.cfg.BEAT; t += S) { p.x = 10.5 * 16; p.y = 9.5 * 16; p.inv = 99; core.update(S); n++; if (core.room.doorOpen) open++; }
    const openT = open * S / 2;
    // press into the shut door: blocked; keep pressing: through when it opens
    let blocked = false, through = -1;
    for (let k = 0; k < 400 && through < 0; k++) {
      // bounded: a door that never shuts must fail, not hang
      if (k === 0) { for (let w = 0; w < 300 && core.room.doorOpen; w++) core.update(S); p.x = 24.5 * 16; p.y = 6 * 16; }
      core.input.mx = 1; core.input.my = 0; p.inv = 99; core.update(S);
      if (!core.room.doorOpen && G.ci === 0 && p.x > 24.4 * 16) blocked = true;
      if (G.ci === 1) through = k;
    }
    core.input.mx = 0;
    rows.push('door open ' + openT.toFixed(2) + ' s per beat, flash ' + C.EXIT_FLASH + ' s, pressed into the shut door then through ' + (through >= 0));
    if (Math.abs(openT - 0.9) > 0.05 || C.EXIT_FLASH < 0.4 || !blocked || through < 0) bad.push('open ' + openT.toFixed(2) + ' blocked ' + blocked + ' through ' + through);
    const off = enterAt(403, 0, (c) => { c.FEATURES.exitBeat = false; }); let shut = 0;
    for (let t = 0; t < 2.4; t += S) { off.player.x = 10.5 * 16; off.player.inv = 99; off.update(S); if (!off.room.doorOpen) shut++; }
    if (shut) bad.push('switch off: shut ' + shut + ' steps');
    if (bad.length) fails.push('exit: ' + bad.join(', ')); }
  // item 3: pincer only in remix chambers, from FIRE2_DELAY, one column per FIRE_COL_TIME from the exit side, burning only on the counter beat after its warning; hurts monsters
  { const bad = [];
    const plain = enterAt(404, 0); if (plain.room.fire2) bad.push('pincer in a plain chamber');
    const core = enterAt(404, 1), p = core.player, G = core.G;
    if (!core.room.fire2) bad.push('no pincer in the remix');
    const cols = [C.FIRE2_DELAY - 0.1, C.FIRE2_DELAY + 0.1, C.FIRE2_DELAY + 2 * C.FIRE_COL_TIME + 0.1].map(t => core.fire2Col(t));
    if (cols.join() !== [26, 24, 22].join()) bad.push('front ' + cols.join());
    core.room.fire = false;
    let tell = -1, ph = -1;
    G.onDamage = (o, nme, tl) => { if (tell < 0 && nme === 'pincer') { tell = tl; ph = core.beatPh(core.room.t, core.cfg.COUNTER_OFFSET); } };
    // E4e3 retune: the pincer starts at FIRE2_DELAY (was 16 s, now 40 s)
    for (let k = 0; k < 60 * (C.FIRE2_DELAY + 5) && tell < 0; k++) { p.inv = 0; G.hearts = C.HEARTS; p.x = 24.5 * 16; p.y = 9.5 * 16; core.update(S); }
    rows.push('pincer front ' + cols.join('/') + ', first hit at counter phase ' + ph.toFixed(2) + ' s, tell ' + tell.toFixed(2) + ' s');
    if (tell < 0.4 || ph < core.cfg.SPIKE_WARN - 0.02) bad.push('tell ' + tell.toFixed(2) + ' phase ' + ph.toFixed(2));
    const e = core.spawnEnemy('skeleton', 24.5 * 16, 9.5 * 16, 'yours', 999);
    for (let t = 0; t < 4; t += S) { e.x = e.px = 24.5 * 16; e.y = e.py = 9.5 * 16; e.st = 0; e.tm = 9; p.inv = 99; p.x = 10.5 * 16; core.update(S); }
    if (999 - e.hp < 1) bad.push('pincer did not hurt a monster');
    const off = enterAt(404, 1, (c) => { c.FEATURES.pincer = false; }); if (off.room.fire2) bad.push('switch off');
    if (bad.length) fails.push('pincer: ' + bad.join(', ')); }
  check('chambers (7c items 3, 5, 6): tempo 1.0 in the first pair down to 0.85 in the last, bosses at base, warnings unscaled, fastest remix keeps >= 0.5 s; an unlocked stairwell opens 0.9 s per beat with a >= 0.4 s flash, blocks you while shut and pulls you through while open; the pincer front burns only in remix chambers, on the counter beat after its warning, one column per step from the exit side, and hurts monsters; each off with its switch (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));
})();

// ---------- 9s. 7c batch C: greed teaches the Hero, punishment pact (owner 2026-12-02 00:28, items 4 and 7) ----------
(function metaC() {
  // audit1 (owner 23:27): shipped settings except: reads the betrayal card's lines
  const freshCfg = oneCardCfg;
  const S = 1 / 60, C = BASE.CONFIG, T = BASE.TEXT, fails = [], rows = [];
  // item 4: every GREED_STEP cruelty (owner: start 5; 15 since the cruelty-60 retune) you placed adds 1 marble to the counter matching the type you spent most on; capped; card says so
  function greed(mut, pieces, preset) {
    const core = BASE.createGame(freshCfg(mut), T, 501);
    core.startBuild(); pinFix(core);
    for (const [room, type, c, r] of pieces) near(core, room, type, c, r);
    if (preset) Object.assign(core.learnBag, preset);
    const before = JSON.stringify(core.learnBag);
    core.lockBuild();
    return { cruelty: core.G.cruelty, bag: core.learnBag, before, card: unq(said(core).join(' | ')) };
  }
  const SP = [[0, 'spike', 7, 5], [1, 'spike', 7, 5], [2, 'spike', 7, 5], [3, 'turret', 14, 2], [0, 'spike', 15, 6], [1, 'spike', 15, 6]];
  const g1 = greed(null, SP), g2 = greed(null, SP, { ispike: 3 }), g3 = greed(null, [[0, 'tar', 7, 5], [1, 'tar', 7, 5]]), g4 = greed((c) => { c.FEATURES.greed = false; }, SP);
  rows.push('step ' + C.GREED_STEP + ': cruelty ' + g1.cruelty + ' -> Inverted Spikes +' + g1.bag.ispike + ', capped ' + g2.bag.ispike + ', cruelty ' + g3.cruelty + ' -> ' + (g3.before === JSON.stringify(g3.bag) ? 'nothing' : 'CHANGED'));
  const w1 = Math.min(C.LEARN_CAP, Math.floor(g1.cruelty / C.GREED_STEP));
  // greed must actually teach (owner): at least 1 marble from this 18-cruelty build
  if (g1.cruelty !== 18 || w1 < 1 || g1.bag.ispike !== w1 || g1.card.indexOf(unq(T.greedLine + ' ' + T.names.ispike + '.')) < 0) fails.push('greed 18: bag ' + g1.bag.ispike + ' want ' + w1 + ' card ' + g1.card);
  if (g2.bag.ispike !== 4 || g2.card.indexOf(unq(T.greedLine + ' ' + T.names.ispike + '.')) < 0) fails.push('greed cap: ' + g2.bag.ispike);
  if (g3.before !== JSON.stringify(g3.bag) || g3.card.indexOf(unq(T.greedLine)) >= 0) fails.push('greed under 5 cruelty changed the bag');
  if (g4.bag.ispike !== 0 || g4.card.indexOf(unq(T.greedLine)) >= 0) fails.push('greed switch off');
  // item 7: GO ON at Red opens the pact; picks toggle by key and tap; SEAL reveals they were all for you; they land on you on top of Brutal, multiply the score, and a new run clears them
  function toRedWin(seed, mut) {
    const core = BASE.createGame(freshCfg(mut), T, seed), G = core.G, p = core.player, h = core.hero;
    core.G.cycle = 5; core.startBuild(); pinFix(core); core.lockBuild(); passCard(core, S);
    let j = 0; while (core.chambers[j].kind !== 'boss2') j++;
    G.ci = j - 1; p.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(S);
    for (let n = 0; n < 600 && G.state === 'room'; n++) { if (h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; } p.inv = 99; if (p.slashCd <= 0) { core.input.slash = true; core.input.mx = 0.3; } core.update(S); }
    passCard(core, S);
    return core;
  }
  { const core = toRedWin(502), G = core.G, bad = [];
    if (G.cardNext !== 'pact') bad.push('no pact card: ' + G.cardNext);
    G.cardT = 0.1; core.input.sel = 0; core.update(S); core.input.sel = 2; core.update(S);
    const b = core.ui.pact[1]; G.cardT = 1; core.input.tap = true; core.input.tx = b.x + 5; core.input.ty = b.y + 5; core.update(S);
    const sel = G.pactSel;
    const g = core.ui.pactGo; core.input.tap = true; core.input.tx = g.x + 5; core.input.ty = g.y + 5; core.update(S);
    const reveal = G.cardLines.join(' | ');
    if (sel !== 7 || G.cardNext !== 'cycle' || reveal.indexOf(T.pactReveal2) < 0 || reveal.indexOf(T.pactMult + ': x1.75') < 0 || !T.pactOpts.slice(0, 3).every(o => reveal.indexOf(o) >= 0)) bad.push('picks ' + sel + ' reveal ' + reveal);
    passCard(core, S);
    const c = core.cfg, B = C.BRUTAL;
    const want = { SIDE_PLAIN: B.SIDE_PLAIN + C.PACT_SIDE, HEARTS: B.HEARTS - C.PACT_HEARTS, FIRE: C.FIRE_COL_TIME * B.x.FIRE_COL_TIME * C.PACT_FIRE, HP: C.HERO_HP_P2 * B.x.HERO_HP_P2 };
    rows.push('pact 1+2+3 -> sidekicks ' + c.SIDE_PLAIN + ', hearts ' + c.HEARTS + ', fire ' + c.FIRE_COL_TIME.toFixed(3) + ' s/col, Hero HP ' + c.HERO_HP_P2 + ', score x' + G.pactMult);
    // the owner's words, not just CONFIG: more Sidekicks, a hotter (faster) bonfire, fewer hearts than Brutal alone
    if (!(c.SIDE_PLAIN > B.SIDE_PLAIN && c.FIRE_COL_TIME < C.FIRE_COL_TIME * B.x.FIRE_COL_TIME && c.HEARTS < B.HEARTS)) bad.push('a pick does nothing: ' + rows[rows.length - 1]);
    if (!(G.state === 'build' && G.cycle === 6 && G.brutal && c.SIDE_PLAIN === want.SIDE_PLAIN && c.HEARTS === want.HEARTS && Math.abs(c.FIRE_COL_TIME - want.FIRE) < 1e-9 && c.HERO_HP_P2 === want.HP && G.pactMult === 1.75)) bad.push('values: ' + rows[rows.length - 1]);
    const raw = (G.pactMult = 1, core.scoreCycle(2)); G.pactMult = 1.75; const mult = core.scoreCycle(2);
    if (mult !== Math.round(raw * 1.75)) bad.push('score ' + raw + ' -> ' + mult);
    // a second cycle builds again without compounding
    core.lockBuild(); passCard(core, S); core.goNext('cycle');
    if (core.cfg.SIDE_PLAIN !== want.SIDE_PLAIN || core.cfg.HEARTS !== want.HEARTS) bad.push('compounded: ' + core.cfg.SIDE_PLAIN + ' ' + core.cfg.HEARTS);
    core.goNext('restart');
    if (G.pact !== 0 || G.pactMult !== 1 || core.cfg.HEARTS !== C.HEARTS || core.cfg.SIDE_PLAIN !== C.SIDE_PLAIN) bad.push('new run kept the pact');
    // 4 then Enter: the Hero-heal pick alone
    const k2 = toRedWin(503), G2 = k2.G; G2.cardT = 1; k2.input.sel = 3; k2.update(S); k2.input.confirm = true; k2.update(S);
    if (G2.cardLines[0] !== T.pactReveal1 || G2.cardLines.indexOf('- ' + T.pactOpts[3]) < 0) bad.push('key 4 + Enter: ' + G2.cardLines.join(' | '));
    passCard(k2, S);
    if (k2.cfg.HERO_HP_P2 <= C.HERO_HP_P2 * C.BRUTAL.x.HERO_HP_P2 || k2.cfg.HERO_HP_P2 !== C.HERO_HP_P2 * C.BRUTAL.x.HERO_HP_P2 * C.PACT_HERO_HP) bad.push('heal pick HP ' + k2.cfg.HERO_HP_P2);
    // empty pact: merciful line, plain Brutal; switch off: straight to Blue
    const k3 = toRedWin(504), G3 = k3.G; passCard(k3, S);
    if (G3.cardLines[0] !== T.pactRevealNone) bad.push('empty pact: ' + G3.cardLines[0]);
    const k4 = toRedWin(505, (c2) => { c2.FEATURES.pact = false; });
    if (!(k4.G.state === 'build' && k4.G.cycle === 6)) bad.push('switch off: ' + k4.G.state + ' ' + k4.G.cardNext);
    if (bad.length) fails.push('pact: ' + bad.join(', ')); }
  check('meta (7c items 4, 7): every GREED_STEP cruelty adds a marble to the counter matching your costliest piece type (capped, card says so, nothing under 5, off with its switch); GO ON at Red opens a pact of punishments "for the Hero" (keys 1-4 and taps toggle, SEAL or Enter confirms), the reveal says they were all for you, they apply to you on top of Brutal without compounding, multiply the score by 1 + 0.25 each, and a new run clears them (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));
})();

// ---------- 9t. Red is the strongest ranger of loop 1 (owner 2026-12-02 03:03: tougher boss and a double Flame Jet) ----------
// rg: this block checks the game under the rangers' own fights and the take-one-back card (tests/rg_checks.js checks those)
OLDFIGHT = true;
(function redStrongest() {
  const S = 1 / 60, fails = [], rows = [];
  const hp = [], gaps = [];
  for (let ri = 0; ri < 5; ri++) {
    const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; c.FEATURES.imps = false; c.FEATURES.bossPieces = false; c.SIG_BOSS = false; }), BASE.TEXT, 600 + ri), G = core.G, h = core.hero, p = core.player;
    G.cycle = ri + 1; core.startBuild(); pinFix(core); core.lockBuild(); passCard(core, S);
    let j = 0; while (core.chambers[j].kind !== 'boss2') j++;
    G.ci = j - 1; p.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(S);
    hp.push(h.maxhp);
    // time between dash wind-ups over 20 s (Hero above half HP, player parked)
    let starts = 0, last = -1;
    for (let t = 0; t < 60; t += S) { p.inv = 99; p.x = 4.5 * 16; p.y = 6.5 * 16; core.update(S); if (h.st === 1 && last !== 1) starts++; last = h.st; }
    gaps.push(starts);
  }
  rows.push('throne HP ' + hp.join('/') + ', dashes in 60 s ' + gaps.join('/'));
  if (!(hp[4] > Math.max(...hp.slice(0, 4)) && gaps[4] > Math.max(...gaps.slice(0, 4)))) fails.push(rows[0]);
  check('Red is the strongest ranger of loop 1: tougher throne boss and more Holy Dashes than Blue to Pink (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));
})();
OLDFIGHT = false;

// ---------- 9u. death card that explains (batch 8a, panel review 2026-12-02 03:25) ----------
(function deathCard() {
  // audit1 (owner 23:27): shipped settings except: reads the full death card (shipped: cycle 2 on; cycle 1 plain card: kid1 check)
  const freshCfg = oneCardCfg;
  const S = 1 / 60, T = BASE.TEXT, fails = [], rows = [];
  // every damage name the code can deal has a tip (hurt calls with a literal name, plus every shot name)
  const dmgNames = new Set(); let m;
  const re1 = /hurt\(\s*[^,()]+,\s*'([a-z]+)'/g; while ((m = re1.exec(html))) dmgNames.add(m[1]);
  const re2 = /shot:\s*'([a-z]+)'/g; while ((m = re2.exec(html))) dmgNames.add(m[1]);
  const re3 = /\.shot = ([^;]*);/g; while ((m = re3.exec(html))) { const q = m[1].match(/'([a-z]+)'/g) || []; for (const s of q) dmgNames.add(s.slice(1, -1)); }
  const missingTips = (TT) => [...dmgNames].filter(n => !(TT.tips && TT.tips[n]));
  if (dmgNames.size < 15) fails.push('only ' + dmgNames.size + ' damage names found');
  if (missingTips(T).length) fails.push('no tip for ' + missingTips(T).join(','));
  const T2 = JSON.parse(JSON.stringify(T)); if (T2.tips) delete T2.tips.spike;
  if (missingTips(T2).indexOf('spike') < 0) fails.push('mutation: a missing spike tip was not caught');
  rows.push(dmgNames.size + ' damage names, all with tips');
  // a chamber death: one bonfire hit, then a cursed spike hit while a Herder's shove credit is open
  function chamberDeath(B, mut) {
    const core = B.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; c.FEATURES.imps = false; if (mut) mut(c); }), B.TEXT, 701), G = core.G, p = core.player;
    core.startBuild(); pinFix(core); near(core, 0, 'spike', 12, 9); near(core, 0, 'tar', 16, 2); core.lockBuild();
    passCard(core, S);
    for (const e of core.enemies) if (e.on && e.guard) { e.on = false; core.room.guards--; }
    // E4e3 retune (HEARTS 3 -> 5): the scenario starts at its 3 hearts (one bonfire hit, then one cursed spike hit kills)
    G.hearts = 3;
    core.room.fire = true; p.inv = 0; p.dashInv = 0; p.creditT = 0; p.x = 1.5 * 16; p.y = 6.5 * 16; core.room.t = B.CONFIG.FIRE_DELAY + B.CONFIG.FIRE_COL_TIME + 0.02; core.update(S);
    core.room.fire = false;
    let sp = -1; for (let k = 0; k < 312 && sp < 0; k++) if (core.map[k] & core.F.SPA) sp = k;
    for (let n = 0; n < 600 && G.state === 'room'; n++) { p.inv = 0; p.dashInv = 0; p.cursed = true; p.creditKey = 'herder'; p.creditT = 1; p.x = (sp % 26 + 0.5) * 16; p.y = (((sp / 26) | 0) + 0.5) * 16; core.update(S); }
    return core;
  }
  { const core = chamberDeath(BASE), G = core.G, L = G.cardLines;
    const want = [T.overYours, T.fatal + ': ' + T.names.spike, T.via + ': ' + T.names.herder, T.cursedHit, T.tipLead + ', ' + (T.tips || {}).spike, T.tally + ': ' + T.tallyYours + ' 1, ' + T.tallyHero + ' 0, ' + T.tallyFire + ' 1', T.fellIn.replace('{n}', '1').replace('{m}', '8')];
    const missing = want.filter(w => L.indexOf(w) < 0), long = L.filter(l => l.length > 86);
    rows.push('chamber card ' + L.length + ' lines, longest ' + Math.max(...L.map(l => l.length)) + ' chars');
    if (G.state !== 'over' || missing.length || long.length || L.length > 13) fails.push('chamber card: state ' + G.state + ' missing [' + missing.join(' / ') + '] long ' + long.length + ' lines ' + L.length);
    // a new run's climb starts its tally at zero
    passCard(core, S); core.lockBuild(); passCard(core, S);
    if ((G.climbHits || []).join() !== '0,0,0') fails.push('tally not reset on a new climb: ' + (G.climbHits || []).join());
  }
  // mutation: without the reset in startClimb the tally leaks into the next climb
  { const srcM = coreSrc.replace('G.climbHits[0] = G.climbHits[1] = G.climbHits[2] = 0; ', '');
    const BM = new Function(srcM + '\nreturn { CONFIG, TEXT, createGame };')(), core = chamberDeath(BM), G = core.G;
    passCard(core, S); core.lockBuild(); passCard(core, S);
    if (srcM === coreSrc || (G.climbHits || []).join() === '0,0,0') fails.push('mutation: a tally that is never reset was not caught'); }
  // switch off: the old card, line for line
  { const core = chamberDeath(BASE, (c) => { c.FEATURES.deathCard = false; }), G = core.G;
    const old = [T.overYours, '', T.fatal + ': ' + T.names.spike, T.reached + ': 1', T.score + ': ' + G.lastScore, ''];
    if (G.cardLines.join('|') !== old.join('|')) fails.push('switch off: ' + G.cardLines.join(' | ')); }
  // boss death: the retry card names the Holy Dash and how to read it, without the climb tally
  { const core = BASE.createGame(freshCfg((c) => { c.FEATURES.sidekicks = false; c.FEATURES.imps = false; c.FEATURES.bossPieces = false; c.SIG_BOSS = false; }), T, 702), G = core.G, p = core.player;
    core.startBuild(); pinFix(core); core.lockBuild(); passCard(core, S);
    let j = 0; while (core.chambers[j].kind !== 'boss1') j++;
    G.ci = j - 1; p.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(S);
    G.hearts = 1;
    for (let n = 0; n < 60 * 30 && G.state === 'room'; n++) { p.creditT = 0; p.x = 4.5 * 16; p.y = 6.5 * 16; core.update(S); }
    const L = G.cardLines;
    rows.push('boss card: ' + L.slice(3).join(' / '));
    if (!(G.state === 'card' && G.cardNext === 'retry' && L[0] === T.bossRetry1 && L.indexOf(T.fatal + ': ' + T.names[G.lastName]) >= 0 && L.indexOf(T.tipLead + ', ' + (T.tips || {})[G.lastName]) >= 0 && !L.some(l => l.indexOf(T.tally) === 0))) fails.push('boss card: ' + G.state + ' ' + G.cardNext + ' ' + L.join(' | ')); }
  check('death card (batch 8a): every damage source has a tip; a chamber death card names the fatal blow, what put you there, the curse, a tip and this climb\'s hits by source (yours / Hero / bonfire), lines <= 86 chars and <= 13; the tally restarts with each climb; the boss retry card names the blow and a tip; off with its switch; mutations (missing tip, tally never reset) caught (' + rows.join('; ') + ')', fails.length === 0, fails.join('\n'));
})();

// ---------- 10. pause freezes the simulation ----------
(function pause() {
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 5);
  core.startBuild(); pinFix(core); near(core, 0, 'turret', 6, 2); near(core, 0, 'turret', 14, 9); core.lockBuild();
  passCard(core, 1 / 60);
  for (let i = 0; i < 120; i++) core.update(1 / 60);
  core.input.pause = true; core.update(1 / 60);
  const t0 = core.room.t, sx = core.shots.map(s => s.x).join();
  for (let i = 0; i < 300; i++) core.update(1 / 60);
  check('pause stops every time-based update (room clock, shots)', core.G.paused && core.room.t === t0 && core.shots.map(s => s.x).join() === sx, 'paused ' + core.G.paused + ' dt ' + (core.room.t - t0));
})();

// ---------- 11. monitor mutation tests ----------
(function mutation() {
  const r = run({ skill: 'good', seed: 4, idle: true, maxT: 10, allowOver: true, build: ['spike'], mut: (c) => { c.SPIKE_WARN = 0.2; },
    stop(core) {
      if (core.G.state === 'room' && core.room.kind === 'plain') { const q = onPiece(core, 'spike'); core.player.x = q[0]; core.player.y = q[1]; }
      // E4e8 entry grace (game changed on purpose): the first hit can land just after the 0.4 s grace on a spike already up; the next
      // beat's strike carries the mutated 0.2 s tell, so the run waits for the second hit
      return core.G.stats.damage > 1;
    } });
  const caught = r.finished && r.bad.some(b => b.startsWith('tell'));
  check('mutation: monitor catches a 0.2 s spike tell', caught, 'monitor stayed silent');
  const r3 = run({ skill: 'good', seed: 4, maxT: 5, build: ['spike'], mut: (c) => { c.SPIKE_UP = 1.2; },
    setup(core) { core.startBuild(); pinFix(core); near(core, 0, 'spike', 7, 5); near(core, 0, 'spike', 15, 6); core.lockBuild(); core.chambers[0].kind = 'remix'; core.chambers[0].counter = 'ispike'; } });
  check('mutation: monitor catches a remix chamber with no safe window', r3.bad.some(b => b.startsWith('safe window')), 'monitor stayed silent: ' + r3.safe.map(s => s.toFixed(2)).join(','));
})();

// ---------- 9v. first betrayal card: greed is not reported as "learned from your last climb" (panel 2026-12-03 M1) ----------
(function firstCard() {
  // checks the given build source: on cycle 1 with the budget spent (greed hits), the card has the greed line once and no "last climb" line
  function probe(src) {
    const B = new Function(src.slice(src.indexOf('/*CORE-START*/'), src.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
    const core = B.createGame(legacyCfg(B.CONFIG), B.TEXT, 5); core.startBuild(); pinFix(core);
    const kinds = ['spike', 'turret', 'lantern', 'skeleton', 'saw', 'tar'];
    for (let room = 0; room < core.G.nRooms; room++) for (const t of kinds) for (let y = 1; y < 12; y++) { let done = false; for (let x = 3; x < 23 && !done; x++) { const L = core.layouts[room], np = L.np; if (core.fits(L, t, x, y) && core.placeAt(room, t, x, y) === '' && L.np > np) { if (L.pieces[L.np - 1].ok && core.G.cruelty <= core.G.budget) done = true; else core.placeAt(room, 'erase', x, y); } } if (done) break; }
    core.lockBuild(); for (let i = 0; i < 600 && core.G.lockPend; i++) core.update(1 / 60);
    const L = said(core).map(unq), T = B.TEXT;
    return { cruelty: core.G.cruelty, greedN: core.G.greedN, lead: L.filter((l) => l.indexOf(unq(T.learnLead)) === 0).length, greed: L.filter((l) => l.indexOf(unq(T.greedLine)) === 0).length };
  }
  const now = probe(html);
  const befFile = path.join(path.dirname(file), 'game_before_E4e6.html');
  let bef = null; try { bef = probe(fs.readFileSync(befFile, 'utf8')); } catch (e) { bef = null; }
  const ok = now.greedN > 0 && now.lead === 0 && now.greed === 1 && !!bef && bef.lead === 1;
  check('first betrayal card (cycle 1, budget spent): greed reported once, no "I watched your last climb" line; the pre-fix build shows the false line (now ' + JSON.stringify(now) + '; before ' + JSON.stringify(bef) + ')', ok, 'now ' + JSON.stringify(now) + ' before ' + JSON.stringify(bef));
})();

// ---------- 9w. boss tries and the thrown bone (owner 2026-12-03 10:30-10:48) ----------
(function bossTriesAndBone() {
  function probe(src) {
    const B = new Function(src.slice(src.indexOf('/*CORE-START*/'), src.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
    const S = 1 / 60, out = { cards: [], over: '', after: '', weakLow: false, weakHigh: true, bone: false, boneTell: -1, offBone: false };
    function climbCore(seed, mut, cruel) {
      const cfg = legacyCfg(B.CONFIG); if (mut) mut(cfg);
      const core = B.createGame(cfg, B.TEXT, seed); core.startBuild(); pinFix(core);
      if (cruel) for (let room = 0; room < core.G.nRooms; room++) for (const t of ['spike', 'turret', 'saw', 'lantern', 'skeleton']) for (let y = 1; y < 12; y++) { let done = false; for (let x = 3; x < 23 && !done; x++) { const L = core.layouts[room], np = L.np; if (core.fits(L, t, x, y) && core.placeAt(room, t, x, y) === '' && L.np > np) { if (L.pieces[L.np - 1].ok && core.G.cruelty <= core.G.budget) done = true; else core.placeAt(room, 'erase', x, y); } } if (done) break; }
      core.lockBuild(); for (let i = 0; i < 600 && core.G.lockPend; i++) core.update(S);
      passCard(core, S); core.G.tut = -1;
      return core;
    }
    function toBoss(core) { let j = 0; while (core.chambers[j].kind !== 'boss1') j++; core.G.ci = j - 1; core.player.x = 25.5 * 16; core.room.exitOpen = true; core.room.guards = 0; for (const e of core.enemies) e.on = false; core.update(S); }
    function dieOnce(core) {
      for (let n = 0; n < 900 && core.G.state === 'room'; n++) {
        if (n === 0 || (n % 60 === 0)) { core.G.hearts = 1; core.player.inv = 0; core.player.dashInv = 0; const p = core.player; if (!core.enemies.some((e) => e.on && e.type === 'skeleton')) core.spawnEnemy('skeleton', p.x + 10, p.y, 'yours', 99); }
        core.input.mx = 0; core.input.my = 0; core.update(S);
      }
      return (core.G.cardLines || []).slice();
    }
    // 1. low cruelty: tries left on 4 retry cards, the 5th death ends the run with the out-of-tries line; weak blade line shown
    { const core = climbCore(11, null, false); toBoss(core);
      for (let k = 0; k < (B.CONFIG.BOSS_TRIES || 5) + 1 && core.G.state !== 'over'; k++) {
        const L = dieOnce(core); out.cards.push(core.G.state + ':' + (L.find((l) => l.indexOf('Tries left') === 0) || '-'));
        if (L.some((l) => l.indexOf(B.TEXT.weakBlade ? B.TEXT.weakBlade.slice(0, 15) : '@@') === 0)) out.weakLow = true;
        if (core.G.state === 'card') { core.G.cardT = 9; core.input.confirm = true; core.update(S); core.G.tut = -1; }
      }
      out.over = core.G.state + ':' + (((core.G.cardLines || []).indexOf(B.TEXT.bossOut) >= 0) ? 'bossOut' : '-');
    }
    // 2. cruel dungeon: no weak blade line
    { const core = climbCore(12, null, true); toBoss(core); const L = dieOnce(core); out.weakHigh = !L.some((l) => B.TEXT.weakBlade && l.indexOf(B.TEXT.weakBlade.slice(0, 15)) === 0); out.cruelty = core.G.cruelty; }
    // 3. the thrown bone: a skeleton 4.5 tiles away on a clear row throws after its tell; with the switch off it does not
    for (const on of [true, false]) {
      const core = climbCore(13, (c) => { if (c.FEATURES) c.FEATURES.skelThrow = on; }, false);
      for (const e of core.enemies) if (e.on) { e.on = false; } core.room.guards = 0;
      const p = core.player; p.x = 1.5 * 16; p.y = 6.5 * 16;
      const sk = core.spawnEnemy('skeleton', p.x + 4.5 * 16, p.y, 'yours', 99); if (sk) sk.tc = 0;
      core.G.onDamage = (owner, name, tell) => { if (name === 'bone' && on) { if (out.boneTell < 0) out.boneTell = tell; } };
      for (let n = 0; n < 180; n++) { core.G.hearts = 3; p.x = 1.5 * 16; p.y = 6.5 * 16; core.input.mx = 0; core.input.my = 0; core.update(S); if (core.shots.some((s) => s.on && s.name === 'bone')) { if (on) out.bone = true; else out.offBone = true; } }
    }
    return out;
  }
  const now = probe(html);
  let bef = null; try { bef = probe(fs.readFileSync(path.join(path.dirname(file), 'game_before_E4e7.html'), 'utf8')); } catch (e) { bef = { error: String(e).slice(0, 80) }; }
  const T = BASE.TEXT, C = BASE.CONFIG;
  const want = []; for (let k = C.BOSS_TRIES - 1; k >= 1; k--) want.push('card:' + T.triesLeft.replace('{n}', String(k)));
  const ok = now.cards.slice(0, C.BOSS_TRIES - 1).join('|') === want.join('|') && now.over === 'over:bossOut' && now.weakLow && now.weakHigh && now.bone && now.boneTell >= 0.4 && !now.offBone
    && !!bef && !(bef.over === 'over:bossOut' && bef.bone);
  check('boss tries and thrown bone (owner 10:30-10:48): ' + C.BOSS_TRIES + ' deaths in one boss fight end the run (tries left on each retry card, out-of-tries line), weak-blade line only below cruelty ' + C.WEAK_BLADE_CRUELTY + '; a skeleton in range throws a bone after a >= 0.4 s tell, none with the switch off; the pre-change build fails (now ' + JSON.stringify(now) + ')', ok, 'now ' + JSON.stringify(now) + ' before ' + JSON.stringify(bef));
})();

// ---------- 12. owner's balance targets (2026-12-01 22:50; 216 seeds, exact, owner 2026-12-02 03:03) ----------
// E4b3 (panel 2026-12-02): M3 wall taps vs doorway taps on every shape; m1 Test on Hero state follows its room's red pieces like Lock & Arm
(function e4b3Build() {
  // audit1 (owner 23:27): shipped settings except: msgFixRed and red pieces exist only with the threat rule (LEGAL_ANY off)
  const freshCfg = oldRuleCfg;
  const T = BASE.TEXT, fails = [];
  const core = BASE.createGame(freshCfg(), BASE.TEXT, 41), G = core.G;
  core.startBuild();
  let walls = 0, doors = 0;
  for (let sh = 0; sh < core.SHAPES.length; sh++) {
    pin(core, sh);
    const mask = core.shapeMask[core.layouts[0].shape];
    for (let r = 1; r < 11; r++) for (let c = 2; c < 24; c++) {
      const wall = mask[r * 26 + c] !== 0, door = !wall && (c < 3 || c > 22), m = core.placeAt(0, 'spike', c, r);
      if (m === '') core.placeAt(0, 'erase', c, r);
      if (wall) { walls++; if (m !== 'msgWall') fails.push('shape ' + sh + ' wall ' + c + ',' + r + ' gave ' + m); }
      else if (door) { doors++; if (m !== 'msgArea') fails.push('shape ' + sh + ' doorway ' + c + ',' + r + ' gave ' + m); }
      else if (m === 'msgArea' || m === 'msgWall') fails.push('shape ' + sh + ' floor ' + c + ',' + r + ' gave ' + m);
    }
  }
  if (typeof T.msgWall !== 'string' || !T.msgWall || T.msgWall === T.msgArea) fails.push('TEXT.msgWall missing');
  // T1 (owner 2026-12-09, game changed on purpose): red means a blocked path (LEGAL_ANY), so msgFixRed names the path and the way out (Remove)
  if (!/path/.test(T.msgFixRed) || !/Remove/.test(T.msgFixRed)) fails.push('msgFixRed does not say the path is blocked and how to fix it: ' + T.msgFixRed);
  // m1: a red turret in the shown room -> Lock & Arm and Test on Hero both off; a tap on Test shows msgFixRed and stays in build
  const t2 = BASE.createGame(freshCfg(), BASE.TEXT, 9), G2 = t2.G;
  t2.startBuild(); pin(t2);
  const tp = near(t2, 0, 'turret', 10, 2), tu = t2.layouts[0].pieces[0], seen = [];
  if (!tp) fails.push('turret refused everywhere');
  for (let i = 0; tp && i < 4 && tu.ok; i++) t2.placeAt(0, 'turret', tp[0], tp[1]);
  if (tp && !tu.ok) {
    seen.push('red ' + G2.lockOk + '/' + G2.testOk);
    if (G2.lockOk || G2.testOk) fails.push('red turret in the shown room: lock ' + G2.lockOk + ' test ' + G2.testOk);
    G2.buildMsg = ''; t2.startTest();
    if (G2.state !== 'build' || G2.buildMsg !== 'msgFixRed') fails.push('Test with a red piece: state ' + G2.state + ' msg ' + G2.buildMsg);
    for (let i = 0; i < 4 && !tu.ok; i++) t2.placeAt(0, 'turret', tp[0], tp[1]);
    seen.push('fixed ' + G2.lockOk + '/' + G2.testOk);
    if (!tu.ok || !G2.lockOk || !G2.testOk) fails.push('turret fixed: ok ' + tu.ok + ' lock ' + G2.lockOk + ' test ' + G2.testOk);
  } else fails.push('no red turret facing found');
  check('E4b3 build messages and Test state: wall tap = msgWall, doorway tap = msgArea on all ' + core.SHAPES.length + ' shapes (' + walls + ' wall / ' + doors + ' doorway taps); msgFixRed names the blocked path and Remove; red piece -> Lock & Arm and Test on Hero off, Test tap refused with msgFixRed (' + seen.join(', ') + ')',
    fails.length === 0 && walls > 0 && doors > 0, fails.slice(0, 6).join('; '));
})();
(function targets() {
  const name = "balance targets (cycle 1, full build, 216 seeds): clears per 12 good 4-8, mid 2-6, weak 0-2; boss restarts per run mid and weak >= 1, good > 0; your pieces > 50% of chamber hits; Test on Hero full build >= 4";
  if (process.env.NOBAL) { check(name + ' — NOT RUN (NOBAL set), not a pass', false, 'skipped'); return; }
  const out = require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'balance.js'), file, '216'], { env: Object.assign({}, process.env, { ONLY: 'full', SKILLS: '', SEED0: '0', CYCLE: '1', MUT: '' }), encoding: 'utf8', maxBuffer: 1 << 24 });
  const rows = {}, bad = [];
  let toh = -1;
  for (const l of out.split('\n')) { if (l.startsWith('{')) { const r = JSON.parse(l); rows[r.skill] = r; } const m = /^TEST-ON-HERO full: ([0-9.]+)/.exec(l); if (m) toh = +m[1]; }
  const want = { good: [4, 8], mid: [2, 6], weak: [0, 2] }, show = [];
  for (const sk of ['good', 'mid', 'weak']) {
    const r = rows[sk]; if (!r) { bad.push(sk + ' missing'); continue; }
    const yours = parseInt(r.yoursShare, 10);
    show.push(sk + ' ' + r.clearedPer12 + ' clears, ' + r.bossRestartsPerRun + ' restarts, yours ' + r.yoursShare);
    if (r.clearedPer12 < want[sk][0] || r.clearedPer12 > want[sk][1]) bad.push(sk + ' clears ' + r.clearedPer12);
    if ((sk === 'good' && !(r.bossRestartsPerRun > 0)) || (sk !== 'good' && r.bossRestartsPerRun < 1)) bad.push(sk + ' boss restarts ' + r.bossRestartsPerRun);
    if (!(yours > 50)) bad.push(sk + ' yours ' + r.yoursShare);
  }
  show.push('Test on Hero ' + toh);
  if (toh < 4) bad.push('Test on Hero ' + toh);
  check(name + ' (' + show.join('; ') + ')', bad.length === 0, bad.join('; '));
})();

// ---------- 9z. E4e1 fix 9 (owner 2026-12-03 00:42): no monster spawns on a tile a trap or hazard covers ----------
// 7 room shapes x 8 seeds, every room packed with hazards and monsters (budget lifted), then the good bot climbs (hearts kept full) to the
// throne. Every monster that appears (room set-up, Bone Summoner skeletons, boss respawns, Charm Bubbles) is checked on the tick it appears
// against this test's own coverage map: spikes, tar, glyph, pads, riptide, vines, jets, rods, the throne ring, laser lines, saw rails, tesla
// range, lantern ring reach, the fire and pincer columns at that time.
(function safeSpawns() {
  const C = BASE.CONFIG, T = C.TILE, COLS = C.COLS, S = 1 / 60;
  const PLAN = ['spike', 'summoner', 'tar', 'lantern', 'glyph', 'tesla', 'saw', 'skeleton', 'laser', 'wraith', 'drone', 'turret'];
  const SPOTS = [[6, 5], [9, 3], [11, 7], [14, 4], [16, 8], [18, 5], [8, 9], [13, 2]];
  function coverOf(core, k) {
    const F = core.F, c = k % COLS, r = (k / COLS) | 0, x = (c + 0.5) * T, y = (r + 0.5) * T, t = core.room.t;
    if (core.map[k] & (F.SPA | F.SPB | F.TAR | F.PAD | F.RING | F.GLYPH | F.JET | F.RIP | F.ROD | F.VINE)) return 'flags ' + core.map[k];
    if (core.laserMask[k]) return 'laser';
    if (c <= core.fireCol(t)) return 'fire';
    if (c >= core.fire2Col(t)) return 'pincer';
    for (const o of core.lanterns) if (o.on && Math.hypot(x - o.x, y - o.y) < C.LANTERN_R * T + C.LANTERN_RING_W) return 'lantern';
    for (const o of core.teslas) if (o.on && Math.hypot(x - o.x, y - o.y) < C.TESLA_R * T) return 'tesla';
    for (const o of core.saws) {
      if (!o.on) continue;
      const ax = (x - o.x0) * o.dx + (y - o.y0) * o.dy, px = (x - o.x0) * o.dy - (y - o.y0) * o.dx;
      if (Math.abs(px) < T / 2 && ax > -T / 2 && ax < o.len + T / 2) return 'saw';
    }
    return '';
  }
  let spawns = 0, mid = 0, bossN = 0;
  const bad = [];
  for (let sh = 0; sh < 7; sh++) for (let seed = 1; seed <= 8; seed++) {
    const core = BASE.createGame(freshCfg(), BASE.TEXT, seed * 31 + sh), G = core.G;
    core.startBuild(); pin(core, sh); G.budget = 999;
    for (let room = 0; room < G.nRooms; room++) for (let j = 0; j < SPOTS.length; j++) near(core, room, PLAN[(j + seed + room) % PLAN.length], SPOTS[j][0], SPOTS[j][1]);
    const bot = makeBot(core, { skill: 'good', seed, build: 'skip' });
    const prev = new Uint8Array(core.enemies.length);
    const look = (label) => {
      for (let i = 0; i < core.enemies.length; i++) {
        const e = core.enemies[i];
        if (e.on && !prev[i]) {
          spawns++; if (label !== 'room') mid++;
          const k = Math.floor(e.y / T) * COLS + Math.floor(e.x / T), why = coverOf(core, k);
          if (why && bad.length < 12) bad.push('shape ' + sh + ' seed ' + seed + ' ' + core.room.kind + ' ' + label + ' ' + e.type + ' tile ' + (k % COLS) + ',' + ((k / COLS) | 0) + ' ' + why);
          else if (why) bad.push('');
        }
        prev[i] = e.on ? 1 : 0;
      }
    };
    G.onEvent = (ev) => { if (ev === 'room') { prev.fill(0); look('room'); if (core.room.kind === 'boss1' || core.room.kind === 'boss2') bossN++; } };
    core.lockBuild();
    for (let t = 0; t < 240 && G.cycle === 1 && G.state !== 'over'; t += S) {
      bot(S); core.update(S);
      if (G.state === 'room') { G.hearts = C.HEARTS; look('play'); }
    }
  }
  check('E4e1 safe spawns (owner 2026-12-03 00:42): 56 hazard-packed dungeons (7 shapes x 8 seeds), ' + spawns + ' monster spawns (' + mid + ' during play, ' + bossN + ' boss fights): 0 on a tile a trap or hazard covers',
    bad.length === 0 && spawns > 500 && mid > 50 && bossN > 20, bad.length + ' covered: ' + bad.filter(Boolean).join(' | '));
})();

// ---------- 9x. E4f continue (owner 2026-12-03 12:21-12:23): unlocked by a retaken throne, costs a quarter of the banked cruelty points ----------
(function contCheck() {
  const NAME = 'continue (E4f, owner 12:21-12:23): throne point at the next build, none after a cycle 1 death, CONTINUE costs a quarter of the banked cruelty points and keeps the Hero\'s marbles, NEW RUN wipes, title resume (armed paid, unarmed free), malformed saves refused, switch off';
  try {
  const errs = [], step = 1 / 60;
  const drive = (core, until, pick, limit) => { const bot = makeBot(core, { skill: 'weak', seed: 5 }); let t = 0;
    for (; t < (limit || 900) && !until(core); t += step) { if (core.G.state === 'build' || core.G.state === 'room' || (core.G.state === 'card' && (core.G.cardNext !== 'choice' || core.G.choiceKind === 'lock' || core.G.choiceKind === 'test'))) bot(step); core.update(step); }
    return t; };
  const choose = (core, i) => { for (let k = 0; k < 400 && (core.G.state === 'over' || core.G.state === 'card'); k++) { core.input.sel = i; core.input.confirm = k > 0; core.update(step); } };
  const fin = sweep.good.filter(r => r.finished);
  if (fin.length < 2) errs.push('need 2 finished sweep runs, got ' + fin.length);
  // a) the throne point: taken at the cycle 2 build, not armed, banked score and cruelty points from cycle 1
  for (const r of fin) { const c = r.core, k = c.cont; if (!k.ok || k.cycle !== 2 || k.armed || k.banked !== c.G.banked || !(k.cruelPts > 0) || k.cruelPts !== c.G.cruelPts || k.cruelPts > k.banked) errs.push('throne point ' + JSON.stringify(c.contGet()) + ' banked ' + c.G.banked); }
  // b) a cycle 1 death offers no continue
  // (rg: the death is dealt in cycle 1's first chamber; the weak bot of seed 1 can now win three cycles before it falls)
  const d1 = run({ skill: 'weak', seed: 1, stop: (c) => c.G.state === 'room', allowOver: true }).core;
  d1.G.hearts = 1; d1.player.inv = 0; d1.player.dashInv = 0; d1.room.t = 9; d1.hurt('yours', 'spike', 1);
  if (d1.G.state !== 'over' || d1.G.cycle !== 1 || d1.G.cardNext !== 'choice' || d1.G.choiceKind !== 'rise' || d1.cont.ok) errs.push('cycle 1 death: state ' + d1.G.state + ' cycle ' + d1.G.cycle + ' next ' + d1.G.cardNext + ' kind ' + d1.G.choiceKind + ' cont ' + d1.cont.ok);
  if (fin.length >= 2) {
    // c) a cycle 2 death after Lock & Arm: CONTINUE back to the cycle 2 build, penalty off banked score and cruelty points, the Hero's marbles kept
    const c = fin[0].core, k0 = c.contGet(), pen = Math.round(k0.cruelPts * BASE.CONFIG.CONT_PENALTY);
    // (2026-12-13, game changed on purpose: the mid boss at 24 HP lets the weak bot win cycle 2 and fall in cycle 3; the death is now dealt
    // in cycle 2's first chamber, as in b), so the check tests the cycle 2 continue it names, not the bot's luck)
    drive(c, (x) => x.G.state === 'room' && x.G.cycle === 2);
    if (c.G.state === 'room') { c.G.hearts = 1; c.player.inv = 0; c.player.dashInv = 0; c.room.t = 9; c.hurt('yours', 'spike', 1); }
    const last = c.G.cardLines[c.G.cardLines.length - 1], want = BASE.TEXT.contCost.replace('{c}', '2').replace('{n}', String(pen));
    if (c.G.state !== 'over' || !c.cont.armed || c.G.cardNext !== 'choice' || c.G.choiceKind !== 'rise' || last !== want) errs.push('cycle 2 death card: state ' + c.G.state + ' armed ' + c.cont.armed + ' next ' + c.G.cardNext + ' last "' + last + '"');
    for (const key of c.LEARN_KEYS) c.learnBag[key] = 4;
    const tr0 = c.layouts.slice(0, c.G.nRooms).map((L) => L.pieces.slice(0, L.np).filter((p) => !p.hero).map((p) => p.type + p.c + ',' + p.r).join(' ')).join('|');
    choose(c, 0);
    // fp2 noRebuild (owner 2026-12-10 10:29, game changed on purpose): RISE AGAIN pays the same price and climbs the same dungeon again; the
    // lock it passes adds this dungeon's greed marbles to the throne's (never to the dead climb's)
    let extra = 0, bagOk = true; for (const key of c.LEARN_KEYS) { const d = c.learnBag[key] - (k0.bag[key] | 0); extra += d; if (d < 0 || c.learnHits[key] !== 0) bagOk = false; }
    if (extra > Math.floor(c.G.cruelty / BASE.CONFIG.GREED_STEP)) bagOk = false;
    const tr1 = c.layouts.slice(0, c.G.nRooms).map((L) => L.pieces.slice(0, L.np).filter((p) => !p.hero).map((p) => p.type + p.c + ',' + p.r).join(' ')).join('|');
    if (c.G.state !== 'room' || c.G.ci !== 0 || tr1 !== tr0 || c.G.cycle !== 2 || c.G.banked !== k0.banked - pen || c.G.cruelPts !== k0.cruelPts - pen || c.G.conts !== 1 || !bagOk || !c.cont.armed || !c.cont.ok)
      errs.push('after CONTINUE: ' + c.G.state + ' cycle ' + c.G.cycle + ' banked ' + c.G.banked + ' (want ' + (k0.banked - pen) + ') cruelPts ' + c.G.cruelPts + ' conts ' + c.G.conts + ' bag ' + bagOk);
    // d) NEW RUN wipes everything
    const n = fin[1].core;
    // exact3 (the bot's spike planner, 2026-12-15: the weak bot of seed 5 no longer falls within the drive's 900 s): the death is dealt in a
    // chamber, as in b) and c), so the check tests what NEW RUN wipes, not the bot's luck
    drive(n, (x) => x.G.state === 'room');
    if (n.G.state === 'room') { n.G.hearts = 1; n.player.inv = 0; n.player.dashInv = 0; n.room.t = 9; n.hurt('yours', 'spike', 1); }
    choose(n, 1); if (n.G.state === 'title') { n.input.sel = -1; n.input.confirm = true; n.update(step); }
    let zero = true; for (const key of n.LEARN_KEYS) if (n.learnBag[key] !== 0) zero = false;
    if (n.G.state !== 'build' || n.G.cycle !== 1 || n.G.banked !== 0 || n.G.cruelPts !== 0 || n.G.conts !== 0 || n.cont.ok || !zero) errs.push('after NEW RUN: ' + n.G.state + ' cycle ' + n.G.cycle + ' banked ' + n.G.banked + ' cont ' + n.cont.ok + ' bag zero ' + zero);
  }
  // e) a saved point met on the title: armed costs the penalty, unarmed is free; malformed saves are refused; switch off = no offer
  const title = (save, mut) => { const c = BASE.createGame(freshCfg(mut), BASE.TEXT, 21); const ok = c.contLoad(save); c.input.confirm = true; c.update(step); return { c, ok }; };
  const t1 = title({ cycle: 3, banked: 4000, pact: 0, cruelPts: 1000, conts: 0, armed: true, bag: {} });
  if (!t1.ok || t1.c.G.cardNext !== 'choice' || t1.c.G.choiceKind !== 'cont' || t1.c.G.cardLines[2] !== BASE.TEXT.contFled.replace('{c}', '3').replace('{n}', '250')) errs.push('title armed card: ' + t1.ok + ' ' + t1.c.G.cardNext + ' "' + t1.c.G.cardLines[2] + '"');
  choose(t1.c, 0);
  if (t1.c.G.state !== 'build' || t1.c.G.cycle !== 3 || t1.c.G.banked !== 3750 || t1.c.G.conts !== 1) errs.push('title armed continue: ' + t1.c.G.state + ' cycle ' + t1.c.G.cycle + ' banked ' + t1.c.G.banked + ' conts ' + t1.c.G.conts);
  const t2 = title({ cycle: 3, banked: 4000, pact: 0, cruelPts: 1000, conts: 0, armed: false, bag: {} });
  choose(t2.c, 0);
  if (t2.c.G.banked !== 4000 || t2.c.G.conts !== 0 || t2.c.G.cycle !== 3) errs.push('title unarmed continue: banked ' + t2.c.G.banked + ' conts ' + t2.c.G.conts);
  const bad = [null, { cycle: 1, banked: 0, pact: 0, cruelPts: 0, conts: 0, armed: false, bag: {} }, { cycle: '2', banked: 0, pact: 0, cruelPts: 0, conts: 0, armed: false, bag: {} },
    { cycle: 2.5, banked: 0, pact: 0, cruelPts: 0, conts: 0, armed: false, bag: {} }, { cycle: 2, banked: -1, pact: 0, cruelPts: 0, conts: 0, armed: false, bag: {} }, { cycle: 2, banked: 0, pact: 16, cruelPts: 0, conts: 0, armed: false, bag: {} }];
  for (let i = 0; i < bad.length; i++) { const b = title(bad[i]); if (b.ok || b.c.G.state !== 'build') errs.push('malformed save ' + i + ' accepted: ' + b.ok + ' ' + b.c.G.state); }
  const off = title({ cycle: 3, banked: 4000, pact: 0, cruelPts: 1000, conts: 0, armed: true, bag: {} }, (cf) => { cf.FEATURES.cont = false; });
  if (off.c.G.state !== 'build' || off.c.G.cycle !== 1) errs.push('switch off still offers: ' + off.c.G.state);
  check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// ask1 (owner 2026-12-03 14:28: testers pressed the flashing LOCK & ARM at once and climbed with 1 turret): LOCK & ARM (tap or Enter) and
// TEST ON HERO open a confirm window first. Lock starts on KEEP BUILDING and names unspent cruelty and the rooms the Hero fills; Enter there goes
// back with nothing lost, Esc too; 1 + Enter locks; TEST asks, START TEST runs it; with FEATURES.ask off a tap locks at once. Fails on game_before_ask1.html
(function askWindows() {
  const NAME = 'ask1: LOCK & ARM and TEST ON HERO ask first (lock on KEEP BUILDING with unspent cruelty and Hero-filled rooms; Enter / Esc back, nothing lost; 1 + Enter locks; START TEST tests; switch off locks at once)';
  try {
    const errs = [];
    const mk = (mut) => { const c = BASE.createGame(freshCfg(mut), BASE.TEXT, 21); c.G.tutOn = false; c.startBuild(); pin(c, 0); return c; };
    const step = (c, n) => { for (let i = 0; i < n; i++) c.update(1 / 60); };
    const tapRect = (c, b) => { c.queueTap(b.x + b.w / 2, b.y + b.h / 2); step(c, 1); };
    const c = mk(), G = c.G;
    near(c, 0, 'turret', 7, 5);
    const spent = G.cruelty, np0 = c.layouts[0].np;
    tapRect(c, c.ui.lock);
    const lines = (G.cardLines || []).join(' | ');
    if (!(G.state === 'card' && G.cardNext === 'choice' && G.choiceKind === 'lock' && G.choice === 1)) errs.push('lock tap: ' + G.state + ' ' + G.cardNext + ' ' + G.choiceKind + ' ' + G.choice);
    if (lines.indexOf('Unspent: ' + (G.budget - spent)) < 0 || lines.indexOf('Room 1, 2, 3, 4') < 0) errs.push('lock lines: ' + lines);
    step(c, 30); c.input.confirm = true; step(c, 1);
    if (G.state !== 'build' || c.layouts[0].np !== np0 || G.chamberCount && G.cardNext === 'climb') errs.push('Enter on KEEP BUILDING: ' + G.state + ' np ' + c.layouts[0].np);
    tapRect(c, c.ui.lock); step(c, 30); c.input.pause = true; step(c, 1);
    if (G.state !== 'build' || c.input.pause) errs.push('Esc on the window: ' + G.state + ' pause left ' + c.input.pause);
    c.input.confirm = true; step(c, 1);
    if (G.state !== 'card' || G.choiceKind !== 'lock') errs.push('Enter on the build screen: ' + G.state + ' ' + G.choiceKind);
    step(c, 30); c.input.sel = 0; c.input.confirm = true; step(c, 1);
    if (G.state === 'build' || G.choiceKind !== '') errs.push('1 + Enter did not lock: ' + G.state + ' ' + G.choiceKind);
    const t = mk(), T = t.G;
    near(t, 0, 'spike', 7, 5);
    tapRect(t, t.ui.test);
    if (!(T.state === 'card' && T.choiceKind === 'test' && T.choice === 0)) errs.push('test tap: ' + T.state + ' ' + T.choiceKind + ' ' + T.choice);
    step(t, 30); t.input.confirm = true; step(t, 1);
    if (T.state !== 'test') errs.push('START TEST: ' + T.state);
    const off = mk((cf) => { cf.FEATURES.ask = false; });
    near(off, 0, 'turret', 7, 5);
    tapRect(off, off.ui.lock);
    if (off.G.choiceKind === 'lock' || off.G.state === 'build') errs.push('switch off still asks: ' + off.G.state + ' ' + off.G.choiceKind);
    check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// path1 (owner 2026-12-03 14:42: "show only the hero path. cannot block hero path. only flash red on trap if it block route"): with LEGAL_ANY on, a turret that
// threatens nothing is fine (no red, Lock & Arm and Test on Hero open), a pillar or turret that would wall off the route is refused and its ghost is
// red before the tap, the tutorial skips the red-frame line, and in the climb the Hero still moves every piece onto a spot that threatens his path.
// Fails on game_before_path1.html
(function pathOnly() {
  const NAME = 'path1: only blocking the route is refused (red ghost first); a spike grid that threatens nothing is fine; Lock / Test open; climb pieces still threaten';
  try {
    const errs = [];
    // gate1 (2026-12-13): this check is about the first plain chamber's pieces; the gate is tested in gate1_checks.js
    const c = BASE.createGame(freshCfg((cf) => { cf.LEGAL_ANY = true; if (cf.FEATURES) cf.FEATURES.gate = false; }), BASE.TEXT, 31), G = c.G;
    c.G.tutOn = false; c.startBuild(); pin(c, 0);
    const L = c.layouts[0], BT = c.cfg.BUILD_TILE, px = (cc, rr) => [c.ui.grid.ox + (cc + 0.5) * BT, c.ui.grid.oy + (rr + 0.5) * BT];
    // a spike grid off the route and every gate threatens nothing (the old rule's red piece)
    let idle = null;
    for (let r = 1; r < 11 && !idle; r++) for (let cc = 3; cc < 23 && !idle; cc++) {
      if (!c.fits(L, 'spike', cc, r) || c.placeAt(0, 'spike', cc, r) !== '') continue;
      if (!L.pieces[L.np - 1].ok) idle = [cc, r]; else c.placeAt(0, 'erase', cc, r);
    }
    if (!idle) errs.push('no idle spike spot');
    else if (!(c.buildOk && c.buildOk(L)) || !G.lockOk || !G.testOk) errs.push('idle spike held against the player: buildOk ' + (c.buildOk && c.buildOk(L)) + ' lockOk ' + G.lockOk + ' testOk ' + G.testOk);
    let block = null;
    for (let r = 1; r < 11 && !block; r++) for (let cc = 3; cc < 23 && !block; cc++) {
      const np = L.np, npl = L.npl, m = c.placeAt(0, 'pillar', cc, r);
      if (m === 'msgBlocks') block = [cc, r]; else if (L.npl > npl) c.placeAt(0, 'erase', cc, r); else if (L.np > np) c.placeAt(0, 'erase', cc, r);
    }
    if (!block) errs.push('no blocking pillar spot');
    else {
      G.tool = c.TOOLS.indexOf('pillar'); G.hc = -1; c.hover(px(block[0], block[1])[0], px(block[0], block[1])[1]);
      if (G.ghostOk) errs.push('pillar ghost on a blocking tile is not red');
      G.tool = c.TOOLS.indexOf('turret'); G.hc = -1; c.hover(px(block[0], block[1])[0], px(block[0], block[1])[1]);
      const m = c.placeAt(0, 'turret', block[0], block[1]);
      if (G.ghostOk || m !== 'msgBlocks') errs.push('turret on a blocking tile: ghost ' + G.ghostOk + ' place ' + m);
    }
    G.tut = 2; c.G.tutOn = true;
    if (c.redPiece && c.redPiece() !== -1) errs.push('tutorial still finds a red piece');
    G.tut = -1;
    G.lockOk && c.lockBuild();
    if (G.state === 'build') errs.push('lock refused: ' + G.buildMsg);
    else {
      c.goNext('climb');
      const bad = [];
      for (let i = 0; i < c.climbL.np; i++) if (!c.climbL.pieces[i].ok) bad.push(c.climbL.pieces[i].type);
      if (c.room.kind !== 'plain' || bad.length) errs.push('climb chamber ' + c.room.kind + ' pieces not threatening: ' + bad.join(','));
    }
    check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// jam1 (owner 2026-12-03 16:05, after the jam bots: every skip-reader filled Room 1 and never found Rooms 2-4; mashers looped on the lock window):
// a piece tap on a full room moves you to the next room with space (all full: says so); rooms not opened yet are tracked for the tab pulse;
// the lock window defaults to KEEP BUILDING under half the budget spent and to SEND HIM IN from half. Fails on game_before_jam1.html
(function roomNudge() {
  const NAME = 'jam1: a full room moves the next tap to the next room with space (all full: msgAllFull); unopened rooms tracked; lock default follows the cruelty spent (half = SEND HIM IN)';
  try {
    const errs = [];
    const c = BASE.createGame(freshCfg(), BASE.TEXT, 41), G = c.G;
    c.G.tutOn = false; c.startBuild(); pin(c, 0);
    if (G.roomSeen !== 1) errs.push('roomSeen at build ' + G.roomSeen);
    const fill = (room) => { const L = c.layouts[room]; for (let r = 1; r < 11 && L.np < c.cfg.MAX_PIECES; r++) for (let cc = 3; cc < 23 && L.np < c.cfg.MAX_PIECES; cc++) { G.cruelty = 0; G.budget = 999; c.placeAt(room, 'skeleton', cc, r); } };
    fill(0);
    if (c.layouts[0].np !== c.cfg.MAX_PIECES) errs.push('could not fill room 1: ' + c.layouts[0].np);
    G.tool = c.TOOLS.indexOf('spike');
    // turn1: the tap goes on an empty floor tile (a tap on a piece turns it or says what is there, it does not move rooms)
    const g = c.ui.grid, BT = c.cfg.BUILD_TILE, tapGrid = () => { const L = c.layouts[G.buildRoom]; let t = null; for (let r = 2; r < 10 && !t; r++) for (let cc = 4; cc < 22 && !t; cc++) if (c.fits(L, 'skeleton', cc, r)) t = [cc, r]; c.queueTap(g.ox + (t[0] + 0.5) * BT, g.oy + (t[1] + 0.5) * BT); c.update(1 / 60); };
    tapGrid();
    if (G.buildRoom !== 1 || G.buildMsg !== 'msgNextRoom' || !(G.roomSeen & 2) || c.layouts[1].np !== 0) errs.push('full room 1: room ' + (G.buildRoom + 1) + ' msg ' + G.buildMsg + ' seen ' + G.roomSeen + ' room 2 pieces ' + c.layouts[1].np);
    for (let i = 1; i < G.nRooms; i++) fill(i);
    G.buildRoom = 3; tapGrid();
    if (G.buildMsg !== 'msgAllFull' || G.buildRoom !== 3) errs.push('all full: ' + G.buildMsg + ' room ' + (G.buildRoom + 1));
    const d = BASE.createGame(freshCfg(), BASE.TEXT, 42), D = d.G;
    d.G.tutOn = false; d.startBuild(); pin(d, 0);
    D.cruelty = Math.ceil(D.budget * d.cfg.LOCK_SEND_AT) - 1; d.queueTap(d.ui.lock.x + 4, d.ui.lock.y + 4); d.update(1 / 60);
    const lowPick = D.choiceKind + ' ' + D.choice;
    D.state = 'build'; D.choiceKind = ''; D.cruelty = Math.ceil(D.budget * d.cfg.LOCK_SEND_AT); d.queueTap(d.ui.lock.x + 4, d.ui.lock.y + 4); d.update(1 / 60);
    const highPick = D.choiceKind + ' ' + D.choice;
    if (lowPick !== 'lock 1' || highPick !== 'lock 0') errs.push('lock default: under half ' + lowPick + ', at half ' + highPick);
    const off = BASE.createGame(freshCfg((cf) => { cf.FEATURES.roomNudge = false; }), BASE.TEXT, 43);
    off.G.tutOn = false; off.startBuild(); pin(off, 0);
    { const L = off.layouts[0]; for (let r = 1; r < 11 && L.np < off.cfg.MAX_PIECES; r++) for (let cc = 3; cc < 23 && L.np < off.cfg.MAX_PIECES; cc++) { off.G.cruelty = 0; off.G.budget = 999; off.placeAt(0, 'skeleton', cc, r); } }
    off.G.tool = off.TOOLS.indexOf('spike'); { const L = off.layouts[0], og = off.ui.grid, OB = off.cfg.BUILD_TILE; let t = [12, 5]; for (let r = 2; r < 10; r++) for (let cc = 4; cc < 22; cc++) if (off.fits(L, 'skeleton', cc, r)) t = [cc, r]; off.queueTap(og.ox + (t[0] + 0.5) * OB, og.oy + (t[1] + 0.5) * OB); } off.update(1 / 60);
    if (off.G.buildRoom !== 0) errs.push('switch off still moves rooms');
    check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// jam2 (owner 2026-12-03 16:5x, jam bots: a tapper spent all 60 cruelty and tapped the grid for 50 s): with nothing left to place (cruelty below the
// cheapest piece, or every room full) LOCK & ARM pulses (G.lockNudge) and a refused tap says msgSpent; with points left a too-dear piece still says msgBudget.
// Fails on game_before_jam2.html
(function lockNudge() {
  const NAME = 'jam2: nothing left to place (cruelty spent, or every room full) -> LOCK & ARM pulses and a tap says msgSpent; points left -> msgBudget, no pulse';
  try {
    const errs = [];
    const c = BASE.createGame(freshCfg(), BASE.TEXT, 51), G = c.G;
    c.G.tutOn = false; c.startBuild(); pin(c, 0);
    const room0 = c.layouts[0];
    for (let r = 1; r < 11; r++) for (let cc = 3; cc < 23; cc++) if (room0.np < 2) c.placeAt(0, 'skeleton', cc, r);
    if (G.lockNudge) errs.push('pulse with points left: cruelty ' + G.cruelty + '/' + G.budget);
    G.budget = G.cruelty + 2;
    let m = '';
    for (let r = 1; r < 11 && !m; r++) for (let cc = 3; cc < 23 && !m; cc++) if (c.fits(room0, 'turret', cc, r)) m = c.placeAt(0, 'turret', cc, r);
    if (m !== 'msgBudget') errs.push('2 left, turret: ' + m);
    // every point spent: the budget is set to what is spent, then a free pillar runs the recount as any placement does
    G.budget = G.cruelty;
    for (let r = 1; r < 11 && room0.npl < 1; r++) for (let cc = 3; cc < 23 && room0.npl < 1; cc++) c.placeAt(0, 'pillar', cc, r);
    const before = G.cruelty;
    let m2 = '';
    for (let r = 1; r < 11 && !m2; r++) for (let cc = 3; cc < 23 && !m2; cc++) if (c.fits(room0, 'tar', cc, r)) m2 = c.placeAt(0, 'tar', cc, r);
    if (!G.lockNudge || m2 !== 'msgSpent' || G.cruelty !== before) errs.push('all spent: pulse ' + G.lockNudge + ' msg ' + m2 + ' cruelty ' + before + ' -> ' + G.cruelty);
    const off = BASE.createGame(freshCfg((cf) => { cf.FEATURES.roomNudge = false; }), BASE.TEXT, 52);
    off.G.tutOn = false; off.startBuild(); pin(off, 0); off.G.budget = 0;
    let m3 = '';
    for (let r = 1; r < 11 && !m3; r++) for (let cc = 3; cc < 23 && !m3; cc++) if (off.fits(off.layouts[0], 'tar', cc, r)) m3 = off.placeAt(0, 'tar', cc, r);
    if (off.G.lockNudge || m3 !== 'msgBudget') errs.push('switch off: pulse ' + off.G.lockNudge + ' msg ' + m3);
    check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// kid1 (owner 2026-12-03 18:13, kid review): 3 s safe start at cycle 1 chamber 1 only; the betrayal card in short cards with the same lines;
// a first-sight name banner for the Sidekick kinds / Imps in the room after its own banner; cycle-1 death card = killed by + tip + score;
// rising again restores the locked build. Fails on game_before_kid1.html
(function kidCards() {
  const NAME = 'kid1: 3 s safe start (cycle 1 chamber 1 only); betrayal lines split into short cards, none lost; first-sight name banner; plain cycle-1 death card; rising again keeps the build';
  try {
    const errs = [], on = (cf) => { for (const k of ['safeStart', 'sideTag', 'seenBanner', 'splitCards', 'plainDeath', 'keepBuild']) cf.FEATURES[k] = true; };
    const mk = (mut, seed) => { const c = BASE.createGame(freshCfg(mut), BASE.TEXT, seed); c.G.tutOn = false; c.startBuild(); pin(c, 0); near(c, 0, 'skeleton', 7, 5); near(c, 1, 'turret', 7, 5); return c; };
    const a = mk(on, 61), b = mk((cf) => { for (const k of ['safeStart', 'sideTag', 'seenBanner', 'splitCards', 'plainDeath', 'keepBuild']) cf.FEATURES[k] = false; }, 61);
    a.lockBuild(); b.lockBuild();
    const all = [];
    for (let i = 0; i < 4 && a.G.state === 'card'; i++) { all.push(...a.G.cardLines); if (a.G.cardLines.filter((l) => l !== '').length > 5) errs.push('card ' + i + ' has ' + a.G.cardLines.length + ' lines'); if (a.G.cardNext !== 'cardq') break; a.goNext('cardq'); }
    const want = b.G.cardLines.filter((l) => l !== '').join('|'), got = all.filter((l) => l !== '').join('|');
    if (got !== want) errs.push('split lines differ: ' + got + ' vs ' + want);
    if (a.G.cardNext !== 'climb') errs.push('last card next ' + a.G.cardNext);
    a.goNext('climb');
    const S = 1 / 60;
    a.player.inv = 0; a.player.dashInv = 0; a.room.t = 1;
    if (a.hurt('hero', 'fire', 1)) errs.push('hurt at 1 s of cycle 1 chamber 1');
    a.room.t = a.cfg.SAFE_START + 0.1; a.G.hearts = 3;
    if (!a.hurt('hero', 'fire', 1)) errs.push('no hurt after the safe start');
    for (let i = 0; i < 8 * 60 && a.G.banner !== 'seen'; i++) { a.player.inv = 9; a.update(S); }
    if (a.room.seenHas && !(a.G.banner === 'seen' && a.text.seen[a.G.seenKey])) errs.push('no first-sight banner (room kinds ' + a.room.seenHas + ', banner ' + a.G.banner + ')');
    a.player.inv = 0; a.player.dashInv = 0; a.room.t = 5; a.G.hearts = 1; a.G.lastVia = '';
    a.hurt('yours', 'skeleton', 0.5);
    const dl = a.G.cardLines.join(' | ');
    if (a.G.state !== 'over' || dl.indexOf('Killed by: ') < 0 || dl.indexOf(a.text.via) >= 0 || dl.indexOf(a.text.tally) >= 0 || dl.indexOf(a.text.reached) >= 0) errs.push('cycle-1 death card: ' + dl);
    const before = a.layouts[0].pieces.slice(0, a.layouts[0].np).filter((p) => !p.hero).map((p) => p.type + p.c + ',' + p.r).join(' ');
    a.G.cardT = 1; a.goNext('restart');
    const after = a.layouts[0].pieces.slice(0, a.layouts[0].np).map((p) => p.type + p.c + ',' + p.r).join(' ');
    if (a.G.state !== 'build' || after !== before || a.G.cruelty === 0) errs.push('rebuild: ' + after + ' vs ' + before + ' cruelty ' + a.G.cruelty);
    const c2 = BASE.createGame(freshCfg(on), BASE.TEXT, 62); c2.G.tutOn = false; c2.G.cycle = 2; c2.startBuild(); pin(c2, 0); near(c2, 0, 'skeleton', 7, 5); c2.lockBuild();
    for (let i = 0; i < 4 && c2.G.state === 'card'; i++) { if (c2.G.cardNext === 'climb') break; c2.goNext('cardq'); }
    c2.goNext('climb'); c2.player.inv = 0; c2.player.dashInv = 0; c2.room.t = 1;
    if (!c2.hurt('hero', 'fire', 1)) errs.push('safe start also on cycle 2');
    c2.player.inv = 0; c2.G.hearts = 1; c2.room.t = 5; c2.hurt('yours', 'skeleton', 0.5);
    if (c2.G.cardLines.join(' | ').indexOf(c2.text.fatal + ': ') < 0) errs.push('cycle 2 death card lost the full lines');
    check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// turn1 (owner video 2026-12-03 21:52: "the angle is wrong yet every press just threw me to next room"): a tap on a turret / laser / saw turns it with
// any tool but Erase (help line: "Tap turret/laser/saw: turn."), also in a full room, where only a tap on an empty floor tile moves you on. Fails on game_before_turn1.html
(function turnAny() {
  const NAME = 'turn1: a tap on a turret turns it whatever tool is picked (not Erase), also in a full room (no room jump); an empty tile in a full room still moves on';
  try {
    const errs = [];
    const c = BASE.createGame(freshCfg((cf) => { cf.FEATURES.roomNudge = true; }), BASE.TEXT, 71), G = c.G, BT = c.cfg.BUILD_TILE, g = c.ui.grid;
    c.G.tutOn = false; c.startBuild(); pin(c, 0);
    const L = c.layouts[0], tap = (cc, r) => { c.queueTap(g.ox + (cc + 0.5) * BT, g.oy + (r + 0.5) * BT); c.update(1 / 60); };
    let tu = null;
    for (let r = 2; r < 10 && !tu; r++) for (let cc = 4; cc < 22 && !tu; cc++) if (c.placeAt(0, 'turret', cc, r) === '') tu = [cc, r];
    const p = L.pieces[L.np - 1], d0 = p.dir;
    G.tool = c.TOOLS.indexOf('skeleton'); tap(tu[0], tu[1]);
    if (p.dir !== (d0 + 1) % 4 || L.np !== 1) errs.push('skeleton picked, tap on turret: dir ' + d0 + ' -> ' + p.dir + ', pieces ' + L.np);
    for (let r = 1; r < 11; r++) for (let cc = 3; cc < 23; cc++) if (L.np < c.cfg.MAX_PIECES) { G.cruelty = 0; G.budget = 999; c.placeAt(0, 'skeleton', cc, r); }
    if (L.np !== c.cfg.MAX_PIECES) errs.push('room not full: ' + L.np);
    const d1 = p.dir; G.tool = c.TOOLS.indexOf('spike'); G.buildMsg = ''; tap(tu[0], tu[1]);
    if (G.buildRoom !== 0 || p.dir !== (d1 + 1) % 4) errs.push('full room, tap on turret: room ' + (G.buildRoom + 1) + ' dir ' + d1 + ' -> ' + p.dir + ' msg ' + G.buildMsg);
    let e = null;
    for (let r = 2; r < 10 && !e; r++) for (let cc = 4; cc < 22 && !e; cc++) if (c.fits(L, 'skeleton', cc, r)) e = [cc, r];
    if (e) { tap(e[0], e[1]); if (G.buildRoom !== 1 || G.buildMsg !== 'msgNextRoom') errs.push('full room, empty tile: room ' + (G.buildRoom + 1) + ' msg ' + G.buildMsg); }
    else errs.push('no empty tile left in the full room');
    G.buildRoom = 0; G.tool = c.TOOLS.indexOf('erase'); const n0 = L.np; tap(tu[0], tu[1]);
    if (L.np !== n0 - 1) errs.push('erase on turret did not remove it');
    check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// audit1 (owner 2026-12-03 23:27, audit questions 1-16 "fix them"; "follow theme and player not to know the twist"): core side.
// Fails on game_before_audit1.html (lantern shows 2, lock window says slash and Hero fill, no msgAllFull / msgNoFit, ghost turns pieces, Esc does not end the test)
(function audit1Core() {
  const NAME = 'audit1 core: shown costs = charged cruelty; no pre-lock text gives away the twist; every-room-full and 3x3 lines; ghost is read-only (red only when blocking, none where a tap does not place); one tap turns once; turn hint; Esc / P end Test on Hero with its banner';
  try {
    const errs = [], T = BASE.TEXT, C = BASE.CONFIG, S = 1 / 60;
    // F2: every tool button's cost (TEXT.tools "<name> <cost>") is what placing it charges
    for (const k in C.CRUELTY) { const t = T.tools[k], shown = +t.slice(t.lastIndexOf(' ') + 1); if (shown !== C.CRUELTY[k]) errs.push('button "' + t + '" but CRUELTY.' + k + ' ' + C.CRUELTY[k]); }
    // the twist: nothing a player reads before Lock & Arm (title, intro, her build lines, tools, patterns, build messages, both windows, Test on Hero)
    const pre = ['title1', 'title2', 'title2b', 'title3', 'help', 'taunt', 'lock', 'testBtn'].concat(Object.keys(T).filter((k) => /^(tut[1-8]$|msg|lock|test)/.test(k)));
    const strs = [];
    for (const k of pre) { const v = T[k]; if (typeof v === 'string') strs.push([k, v]); }
    for (const v of T.intro) strs.push(['intro', v]);
    for (const k in T.tools) strs.push(['tools.' + k, T.tools[k]]);
    for (const k in T.patterns) strs.push(['patterns.' + k, T.patterns[k]]);
    T.cats.forEach((v) => strs.push(['cats', v]));
    const TWIST = /\b(slash|climb|(?<!tar )pit|fight|hearts?|fills?|filled|throws?|betray\w*|yourself|your own|down the)\b/i;
    for (const [k, v] of strs) if (TWIST.test(v)) errs.push('pre-lock text gives the twist away: ' + k + ' "' + v + '"');
    const mk = () => { const c = BASE.createGame(freshCfg(), T, 81); c.G.tutOn = false; c.startBuild(); pin(c, 0);
      // builds before audit1 have no read-only ghost hooks: stand-ins so the check reports what they do instead of throwing
      if (!c.buildable) { c.buildable = (L, x, r) => c.inBuild(x, r) && !c.shapeMask[L.shape][r * 26 + x]; errs.push('no core.buildable / ghostEval / occupiedBy (pre-audit1 build)'); }
      if (!c.occupiedBy) c.occupiedBy = (L, x, r) => { for (let i = 0; i < L.np; i++) if (L.pieces[i].c === x && L.pieces[i].r === r) return i; return -1; };
      if (!c.ghostEval) c.ghostEval = () => -1;
      return c; };
    const g = (c) => c.ui.grid, tap = (c, cc, r) => { c.queueTap(g(c).ox + (cc + 0.5) * C.BUILD_TILE, g(c).oy + (r + 0.5) * C.BUILD_TILE); c.update(S); };
    // Q7: every room full: a tap on a piece or pillar says msgAllFull (empty floor already did)
    const a = mk(), A = a.G; A.budget = 999;
    for (let k = 0; k < A.nRooms; k++) { const L = a.layouts[k]; for (let r = 2; r < 10 && L.npl < 1; r++) for (let x = 4; x < 22 && L.npl < 1; x++) a.placeAt(k, 'pillar', x, r); for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (L.np < C.MAX_PIECES && a.fits(L, 'skeleton', x, r)) a.placeAt(k, 'skeleton', x, r); }
    A.tool = a.TOOLS.indexOf('tar'); A.buildRoom = 0;
    const sk = a.layouts[0].pieces.find((p) => p.type === 'skeleton'), pl = a.layouts[0].pillars[0];
    tap(a, sk.c, sk.r); const m1 = A.buildMsg; A.buildMsg = ''; tap(a, pl.c, pl.r); const m2 = A.buildMsg;
    if (m1 !== 'msgAllFull' || m2 !== 'msgAllFull') errs.push('every room full: tap on skeleton ' + m1 + ', on pillar ' + m2);
    // Q8: a 3x3 patch touching a wall or doorway: msgNoFit; one overlapping a piece: msgOccupied
    const b = mk(), L = b.layouts[0];
    let wallSpot = null, pieceSpot = null;
    for (let r = 1; r < 11 && !wallSpot; r++) for (let x = 3; x < 23 && !wallSpot; x++) if (b.buildable(L, x, r) && !b.fits(L, 'spike', x, r)) wallSpot = [x, r];
    if (!wallSpot || !/^msgNoFit/.test(b.placeAt(0, 'spike', wallSpot[0], wallSpot[1]))) errs.push('3x3 by a wall: ' + (wallSpot ? b.placeAt(0, 'spike', wallSpot[0], wallSpot[1]) : 'no spot'));
    for (let r = 2; r < 10 && !pieceSpot; r++) for (let x = 4; x < 22 && !pieceSpot; x++) if (b.fits(L, 'spike', x, r)) pieceSpot = [x, r];
    if (pieceSpot) { b.placeAt(0, 'skeleton', pieceSpot[0] + 1, pieceSpot[1]); const m = b.placeAt(0, 'spike', pieceSpot[0], pieceSpot[1]); if (m !== 'msgOccupied') errs.push('3x3 over a piece: ' + m); } else errs.push('no free 3x3 spot');
    // F1 + Q6: the ghost is read-only; own aimed piece of another type: green, shows that piece's next facing; one tap turns it once
    const c = mk(), CL = c.layouts[0];
    let tu = null; for (let r = 3; r < 9 && !tu; r++) for (let x = 6; x < 20 && !tu; x++) if (c.placeAt(0, 'turret', x, r) === '') tu = [x, r];
    const p = CL.pieces[0], d0 = p.dir, snap = () => JSON.stringify(CL.pieces.slice(0, CL.np).map((q) => [q.type, q.c, q.r, q.dir, q.ok])) + CL.pathOk + c.G.cruelty;
    const before = snap();
    for (const t of ['laser', 'saw', 'turret', 'skeleton', 'pillar']) {
      c.G.tool = c.TOOLS.indexOf(t); c.G.hc = -1;
      for (let k = 0; k < 3; k++) { c.hover(g(c).ox + (tu[0] + 0.5) * C.BUILD_TILE, g(c).oy + (tu[1] + 0.5) * C.BUILD_TILE); c.G.hc = -1; }
      c.hover(g(c).ox + (tu[0] + 0.5) * C.BUILD_TILE, g(c).oy + (tu[1] + 0.5) * C.BUILD_TILE);
      if (snap() !== before) errs.push(t + ' ghost over own turret changed the layout');
      if (!(c.G.ghostOn && c.G.ghostOk && c.G.ghostT === 'turret' && c.G.ghostDir === (d0 + 1) % 4)) errs.push(t + ' ghost over own turret: on ' + c.G.ghostOn + ' ok ' + c.G.ghostOk + ' ' + c.G.ghostT + ' dir ' + c.G.ghostDir);
    }
    c.G.tool = c.TOOLS.indexOf('laser'); tap(c, tu[0], tu[1]); c.update(S);
    if (p.dir !== (d0 + 1) % 4 || CL.np !== 1) errs.push('laser picked, one tap on turret: dir ' + d0 + ' -> ' + p.dir + ' np ' + CL.np);
    // ghost states: placeable green; wall none; Erase on empty floor none; full room empty floor none (the tap moves on); blocking pillar red
    const e = mk(), EL = e.layouts[0], E = e.G, gs = (t, x, r) => e.ghostEval(EL, t, x, r);
    let fl = null, wl = null; for (let r = 2; r < 10 && !fl; r++) for (let x = 4; x < 22 && !fl; x++) if (e.fits(EL, 'tesla', x, r)) fl = [x, r];
    for (let r = 1; r < 11 && !wl; r++) for (let x = 3; x < 23 && !wl; x++) if (!e.buildable(EL, x, r)) wl = [x, r];
    if (gs('tesla', fl[0], fl[1]) !== 1 || gs('tesla', wl[0], wl[1]) !== 0 || gs('erase', fl[0], fl[1]) !== 0) errs.push('ghost: floor ' + gs('tesla', fl[0], fl[1]) + ' wall ' + gs('tesla', wl[0], wl[1]) + ' erase-empty ' + gs('erase', fl[0], fl[1]));
    let blk = null; for (let r = 1; r < 11 && !blk; r++) for (let x = 3; x < 23 && !blk; x++) if (e.buildable(EL, x, r) && e.occupiedBy(EL, x, r) === -1) { const n = EL.npl, m = e.placeAt(0, 'pillar', x, r); if (m === 'msgBlocks') blk = [x, r]; else if (EL.npl > n) e.placeAt(0, 'erase', x, r); }
    if (!blk || gs('pillar', blk[0], blk[1]) !== 2) errs.push('blocking pillar ghost: ' + (blk ? gs('pillar', blk[0], blk[1]) : 'no spot'));
    E.budget = 999; for (let r = 2; r < 10; r++) for (let x = 4; x < 22; x++) if (EL.np < C.MAX_PIECES && e.fits(EL, 'skeleton', x, r)) e.placeAt(0, 'skeleton', x, r);
    let ef = null; for (let r = 2; r < 10 && !ef; r++) for (let x = 4; x < 22 && !ef; x++) if (e.fits(EL, 'skeleton', x, r)) ef = [x, r];
    if (!ef || gs('skeleton', ef[0], ef[1]) !== 0) errs.push('full room, empty floor ghost: ' + (ef ? gs('skeleton', ef[0], ef[1]) : 'no spot'));
    // Q12: a new turret / laser / saw shows the turn hint (not red); a refusal is red
    const h = mk(); let hs = null; for (let r = 3; r < 9 && !hs; r++) for (let x = 6; x < 20 && !hs; x++) if (h.fits(h.layouts[0], 'laser', x, r)) hs = [x, r];
    h.G.tool = h.TOOLS.indexOf('laser'); tap(h, hs[0], hs[1]);
    const hint = h.G.buildMsg + ' ' + h.G.buildMsgOk;
    tap(h, wl[0], wl[1]);
    // gh1 dragAim (game changed on purpose): with the switch on, the hint names the drag
    if (hint !== (h.cfg.FEATURES.dragAim ? 'msgAimHint true' : 'msgTurnHint true') || h.G.buildMsgOk) errs.push('turn hint: ' + hint + ', then wall ' + h.G.buildMsg + ' ok ' + h.G.buildMsgOk);
    // Q11: Esc / P (input.pause) end Test on Hero; its banner says how, all test long, and is gone after
    for (const how of ['pause', 'tap', 'confirm']) {
      const t = mk(); near(t, 0, 'spike', 7, 5); t.startTest(); t.update(S);
      const ban = t.G.banner + ' ' + (t.G.bannerT > C.TEST_TIME * 0.9);
      for (let k = 0; k < 120; k++) t.update(S);
      const still = t.G.state + ' ' + t.G.banner;
      if (how === 'tap') t.queueTap(200, 100); else t.input[how] = true;
      t.update(S);
      if (ban !== 'testStop true' || still !== 'test testStop' || t.G.state !== 'card' || t.G.banner !== '' || t.input.pause) errs.push(how + ': banner ' + ban + ', after 2 s ' + still + ', then ' + t.G.state + ' banner "' + t.G.banner + '"');
    }
    check(NAME, errs.length === 0, errs.join('\n'));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();

// audit2 (owner 2026-12-03 23:32: "smarten up the minion not to walk into the trap, let kaymuse attack have a knock back effect").
// (a) chase map: from every floor tile of real chambers (your spikes, tar, glyph, lasers, saws placed), the path a minion follows down the map
// crosses fewer covered tiles with FEATURES.monAvoid on than off, in total and never more from any tile, reaches the same tiles, and some
// paths that crossed traps cross none. (b) a slashed skeleton is shoved SLASH_KB px away from her (off: not moved by the slash); it does not
// pass through a wall. Fails on game_before_audit2.html (no monAvoid / slashKb, no hooks)
(function audit2() {
  const NAME = 'audit2: minions walk round traps (never more trap tiles on any chase path, fewer in total, some paths made clean, same reach); a slash shoves a minion SLASH_KB px away, not with the switch off, walls stop it';
  try {
    const errs = [], S = 1 / 60, C = BASE.CONFIG;
    const enter = (mut, seed, room) => { const c = BASE.createGame(freshCfg(mut), BASE.TEXT, seed); c.G.tutOn = false; c.startBuild(); pinFix(c);
      for (const [t, x, r] of [['spike', 7, 5], ['spike', 13, 4], ['tar', 15, 7], ['laser', 11, 2], ['saw', 18, 5], ['glyph', 6, 8]]) near(c, room || 0, t, x, r);
      c.lockBuild(); passCard(c); return c; };
    if (!('monAvoid' in C.FEATURES) || !('slashKb' in C.FEATURES)) errs.push('no FEATURES.monAvoid / slashKb (pre-audit2 build)');
    const pathCost = (c) => { // per floor tile: covered tiles on the descending chase path to the player (-1 unreachable)
      const out = new Int16Array(312).fill(-1), COLS = 26;
      for (let k = 0; k < 312; k++) {
        if (c.chase[k] < 0) continue;
        let cur = k, n = 0, guard = 0;
        while (c.chase[cur] > 0 && guard++ < 400) {
          if (c.covered(cur)) n++;
          const cc = cur % COLS, rr = (cur / COLS) | 0; let best = c.chase[cur], nx = cur;
          for (let d = 0; d < 4; d++) { const q = (rr + c.DY[d]) * COLS + cc + c.DX[d], v = c.chase[q]; if (v >= 0 && v < best) { best = v; nx = q; } }
          if (nx === cur) break; cur = nx;
        }
        out[k] = n;
      }
      return out;
    };
    let totOn = 0, totOff = 0, worse = 0, reach = 0, rooms = 0, cleanOn = 0, cleanOff = 0;
    for (const seed of [91, 92, 93]) {
      const on = enter(null, seed), off = enter((cf) => { cf.FEATURES.monAvoid = false; }, seed);
      if (!on.chase || !on.computeChase) { errs.push('no chase hooks (pre-audit2 build)'); break; }
      for (const [px, py] of [[1.5, 6], [12.5, 6], [23.5, 5]]) {
        for (const c of [on, off]) { c.player.x = px * 16; c.player.y = py * 16; c.computeChase(); }
        const a = pathCost(on), b = pathCost(off); rooms++;
        for (let k = 0; k < 312; k++) {
          if ((a[k] < 0) !== (b[k] < 0)) reach++;
          if (a[k] < 0) continue;
          totOn += a[k]; totOff += b[k]; if (a[k] > b[k]) worse++;
          if (b[k] > 0) { if (a[k] === 0) cleanOn++; cleanOff++; }
        }
      }
    }
    if (!(totOn < totOff) || worse || reach || !(cleanOn > 0)) errs.push('chase paths: trap tiles crossed on ' + totOn + ' vs off ' + totOff + ', tiles worse ' + worse + ', reach differs ' + reach + ', paths made clean ' + cleanOn + ' of ' + cleanOff);
    // (b) knockback: a skeleton right in front of her, slashed: shoved SLASH_KB px (open floor); switch off: not pushed away (it walks at her); against a wall: stopped
    const kb = (mut, wallSide) => { const c = enter(mut, 95); for (const e of c.enemies) e.on = false;
      const p = c.player; p.x = 12.5 * 16; p.y = 6.5 * 16; p.fx = 1; p.fy = 0; p.inv = 99;
      let ex = p.x + 14, ey = p.y;
      if (wallSide) { for (let x = 3; x < 24; x++) if (c.solid(x + 1, 6) && !c.solid(x, 6) && !c.solid(x - 1, 6)) { p.x = (x - 1 + 0.5) * 16; ex = (x + 0.5) * 16; break; } }
      const e = c.spawnEnemy('skeleton', ex, ey, 'yours', 99); e.st = 0;
      const x0 = e.x; p.slashId++; if (c.applySlash) c.applySlash(); else { c.input.slash = true; }
      for (let i = 0; i < Math.round(C.SLASH_KB_T / S) + 1; i++) { e.st = 0; c.update(S); holdOut(c); }
      return { moved: e.x - x0, inWall: c.solid(Math.floor((e.x + 5) / 16), Math.floor(e.y / 16)), hp: e.hp };
    };
    const k1 = kb(null, false), k2 = kb((cf) => { cf.FEATURES.slashKb = false; }, false), k3 = kb(null, true);
    if (!(k1.moved >= C.SLASH_KB * 0.85 && k1.hp < 99) || k2.moved > 1 || k3.inWall || k3.moved > C.SLASH_KB * 0.85) errs.push('knockback: open floor ' + JSON.stringify(k1) + ', switch off ' + JSON.stringify(k2) + ', at a wall ' + JSON.stringify(k3));
    check(NAME + ' (trap tiles on chase paths ' + totOn + ' vs ' + totOff + ' without; ' + cleanOn + ' of ' + cleanOff + ' trap paths made clean; shove ' + (k1 ? k1.moved.toFixed(1) : '-') + ' px)', errs.length === 0, errs.join('\n'));
  } catch (e) { check('audit2: minions walk round traps; slash knockback', false, 'threw: ' + e.message); }
})();

// gate1 (owner 2026-12-04 01:54: entry speed check over 4 ms). Correctness guards for two speed changes; both also pass on
// game_before_gate1.html (no cache, per-pixel slab), so they guard behaviour, not speed. Mutation-tested (probe/gate mini_gate1.js: a cache
// that ignores the mask fails gate1a; a slab skip from x = 1 fails gate1b).
(function gate1a() {
  const NAME = 'gate1: the shared gate cache gives the same gate tiles as a fresh markGates for every room and shape; a changed shape mask is recomputed, not served';
  try {
    const errs = [], nS = BASE.createGame(freshCfg(), BASE.TEXT, 21).SHAPES.length;
    const same = (L, core) => { const f = new Uint8Array(L.gate.length); core.markGates(L, f); for (let k = 0; k < f.length; k++) if (f[k] !== L.gate[k]) return false; return true; };
    for (let pass = 0; pass < 2; pass++) { const core = BASE.createGame(freshCfg(), BASE.TEXT, 21 + pass);
      for (let i = 0; i < core.layouts.length; i++) for (let s = 0; s < nS; s++) { core.setShape(i, s); if (!same(core.layouts[i], core)) errs.push('pass ' + pass + ' room ' + i + ' shape ' + s); } }
    const cut = BASE.createGame(freshCfg(), BASE.TEXT, 23), s = (cut.layouts[0].shape + 1) % nS, m = cut.shapeMask[s], before = m.slice();
    for (let k = 0; k < m.length; k++) m[k] = 0;
    cut.setShape(0, s); if (!same(cut.layouts[0], cut)) errs.push('changed mask served from the cache');
    const ref = BASE.createGame(freshCfg(), BASE.TEXT, 24); ref.setShape(0, s);
    if (!same(ref.layouts[0], ref)) errs.push('cache wrong after a changed mask');
    let differs = false; for (let k = 0; k < m.length; k++) if (cut.layouts[0].gate[k] !== ref.layouts[0].gate[k]) differs = true;
    if (!differs) errs.push('the changed mask did not change any gate tile (test is blind)');
    for (let k = 0; k < m.length; k++) m[k] = before[k];
    check(NAME, errs.length === 0, errs.slice(0, 6).join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();
(function gate1b() {
  const NAME = 'gate1: the stone slab draw skips its middle columns yet makes the same fill calls as the per-pixel draw, for every size up to 260 x 48';
  try {
    const a = html.indexOf('  function slabCol('), c = html.indexOf('  function uiSlab(');
    const src = html.slice(a, html.indexOf('\n  }\n', a) + 4) + html.slice(c, html.indexOf('\n  }\n', c) + 4);
    const UI = { CORNER: +/CORNER: (\d+)/.exec(html)[1], OUTLINE: '#o' };
    let L = [];
    const uiR = (g, x, y, w, h, col) => L.push(x + ',' + y + ',' + w + ',' + h + ',' + col);
    const env = new Function('UI', 'uiR', src + '\nreturn { slabCol: slabCol, uiSlab: uiSlab };')(UI, uiR);
    const perPixel = (x0, y0, w, h, rim, face) => { for (let y = 0; y < h; y++) { let run = 0, col = env.slabCol(0, y, w, h, rim, face);
      for (let x = 1; x <= w; x++) { const q = x < w ? env.slabCol(x, y, w, h, rim, face) : '#end'; if (q !== col) { if (col) uiR(null, x0 + run, y0 + y, x - run, 1, col); run = x; col = q; } } } };
    const R = ['#r0', '#r1', '#r2'], F = ['#f0', '#f1', '#f2', '#f3'], bad = [];
    for (let w = 1; w <= 260; w++) for (let h = 1; h <= 48; h++) { L = []; perPixel(3, 5, w, h, R, F); const want = L.join(';'); L = []; env.uiSlab(null, 3, 5, w, h, R, F); if (L.join(';') !== want && bad.length < 5) bad.push(w + 'x' + h); }
    check(NAME, bad.length === 0, 'differs at ' + bad.join(' '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();
// it1 (owner 2026-12-04 08:51 "replace all it with other words"): no player text says "it" (players see the screen but do not
// know what is happening yet, so every line names the thing). Fails on game_before_it1.html (28 strings).
(function it1Text() {
  const NAME = 'it1: no player text (every TEXT string, nested lists and tables included; cutscene lines; spoken lines) uses "it", "its", "it\'s" or "itself"';
  try {
    const bad = [], walk = (v, k) => { if (typeof v === 'string') { if (/\b(it|its|it's|itself)\b/i.test(v)) bad.push(k + ' "' + v + '"'); } else if (v && typeof v === 'object') for (const q in v) walk(v[q], k + '.' + q); };
    walk(BASE.TEXT, 'TEXT');
    // less1 (owner 2026-12-14 02:47 "avoid the use of it"): the cutscene lines and every spoken line too (voice scripts in tools/voice2)
    const fs2 = require('fs'), p2 = require('path'), here = p2.dirname(p2.resolve(file));
    walk(JSON.parse(fs2.readFileSync(p2.join(here, 'assets/scene/ambush_scripts.json'), 'utf8')), 'scenes');
    for (const f of ['lines.json', 'hero_lines.json']) { const q = p2.join(here, '../../tools/voice2', f); if (!fs2.existsSync(q)) { bad.push('missing ' + q); continue; } const o = JSON.parse(fs2.readFileSync(q, 'utf8')); delete o._note; walk(o, 'voice/' + f); }
    check(NAME, bad.length === 0, bad.length + ': ' + bad.slice(0, 6).join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();
// fix1 (perf1 crash): the bot's shot dodge with a shot exactly on her (d = 0) must give finite input; the old bot gave NaN, NaN.
// The monitor half: one NaN input step must be caught by the run() finite invariant (mutation of the monitor)
(function fix1Bot() {
  const NAME = 'fix1: bot with a shot exactly on her gives finite input, and the run() finite invariant catches a NaN input step';
  try {
    const core = BASE.createGame(freshCfg(), BASE.TEXT, 1);
    core.startBuild(); core.lockBuild(); passCard(core, 1 / 60);
    const bot = makeBot(core, { skill: 'good', seed: 1 }), p = core.player;
    for (const e of core.enemies) e.on = false;
    const s = core.shots[0]; s.on = true; s.x = p.x; s.y = p.y; s.vx = 60; s.vy = 0; s.owner = 'yours'; s.name = 'fireball';
    bot(1 / 60);
    const fin = Number.isFinite(core.input.mx) && Number.isFinite(core.input.my);
    let n = 0;
    const r = run({ seed: 3, maxT: 60, flow: true, setup: (c) => { const u = c.update; c.update = function (dt) { if (c.G.state === 'room' && n++ === 30) { c.input.mx = NaN; c.input.my = NaN; } u(dt); }; } });
    const caught = r.bad.some((b) => /non-finite/.test(b));
    check(NAME, fin && caught, 'input ' + core.input.mx + ',' + core.input.my + '; monitor caught NaN step: ' + caught + ' (' + r.bad.slice(0, 2).join('; ') + ')');
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();
// fx1 (owner 2026-12-05 20:5x): hit-stop and trap fire flash, logic side (the drawing is checked in tests/fx1_checks.js).
// (a) a landed slash holds room time, enemies and her for HITSTOP_HIT; a DASH pressed in the hold acts on the first step after it;
// (b) her hurt holds HITSTOP_HURT; (c) switch off: no hold; (d) the next room starts with no hold and no buffered press;
// (e) a spike strike (beat edge to state 2) stamps room.flA with that step's room time; the next room clears it. Fails on 7aa3004e / da877907.
(function fx1Logic() {
  const NAME = 'fx1: a landed slash holds the room HITSTOP_HIT s, her hurt HITSTOP_HURT s, a DASH in the hold acts right after it, no hold with the switch off or in the next room; a spike strike stamps room.flA, cleared in the next room';
  const S = 1 / 60, C = BASE.CONFIG, bad = [], rows = [];
  try {
    const mk = (mut) => { const core = BASE.createGame(freshCfg(mut), BASE.TEXT, 5); core.startBuild(); pinFix(core); near(core, 0, 'spike', 7, 5); core.lockBuild(); passCard(core, S); for (const e of core.enemies) e.on = false; return core; };
    // steps until room time moves again (the hold), reading what moved meanwhile
    const held = (core, during) => { let n = 0; const t0 = core.room.t; while (n < 30 && core.room.t === t0) { if (during) during(n); core.update(S); if (core.room.t === t0) n++; } return n; };
    const slashHit = (core) => { const p = core.player; p.x = 12.5 * 16; p.y = 6.5 * 16; p.fx = 1; p.fy = 0; p.inv = 99; const e = core.spawnEnemy('skeleton', p.x + 14, p.y, 'yours', 99); e.st = 0;
      const hp = e.hp; core.input.slash = true; core.update(S); return { e, hit: e.hp < hp }; };
    // (a)
    { const core = mk(), { e, hit } = slashHit(core), ex = e.x, ey = e.y, px = core.player.x, d0 = core.G.sfx[6];
      let dashIn = -1, moved = false;
      const n = held(core, (k) => { if (e.x !== ex || e.y !== ey || core.player.x !== px) moved = true; if (k === 0) core.input.dash = true; if (core.G.sfx[6] !== d0 && dashIn < 0) dashIn = k; });
      const dashAfter = core.G.sfx[6] - d0;
      rows.push('slash hold ' + n + ' steps');
      if (!hit) bad.push('slash did not land');
      if (!(Math.abs(n * S - C.HITSTOP_HIT) <= S)) bad.push('slash hold ' + n + ' steps (' + (n * S).toFixed(3) + ' s, want ' + C.HITSTOP_HIT + ')');
      if (moved) bad.push('something moved in the hold');
      if (dashIn >= 0 || dashAfter !== 1) bad.push('dash in the hold: during ' + dashIn + ', after ' + dashAfter);
    }
    // (b) her hurt, on a spike tile of yours after the safe start
    { const core = mk(), p = core.player, G = core.G, F = core.F;
      let k0 = -1; for (let k = 0; k < core.map.length && k0 < 0; k++) if (core.map[k] & F.SPA) k0 = k;
      if (k0 < 0) bad.push('no spike tile');
      else {
        core.room.t = 5; const d0 = G.stats.damage;
        for (let i = 0; i < 600 && G.stats.damage === d0; i++) { p.inv = 0; p.dashInv = 0; p.x = (k0 % 26 + 0.5) * 16; p.y = (((k0 / 26) | 0) + 0.5) * 16; core.update(S); }
        const n = G.stats.damage > d0 ? held(core) : -1;
        rows.push('hurt hold ' + n + ' steps');
        if (n < 0 || !(Math.abs(n * S - C.HITSTOP_HURT) <= S)) bad.push('hurt hold ' + n + ' steps (want ' + C.HITSTOP_HURT + ' s)');
      }
    }
    // (c) switch off
    { const core = mk((c) => { c.FEATURES.hitStop = false; }), { hit } = slashHit(core), n = held(core);
      if (!hit || n !== 0) bad.push('switch off: hit ' + hit + ', hold ' + n + ' steps'); }
    // (d) the next room
    { const core = mk(), G = core.G; slashHit(core); core.input.dash = true; core.update(S);
      const was = G.hitStop > 0 && G.hsBuf !== 0; G.ci = 0; core.goNext('next');
      if (!was || G.hitStop !== 0 || G.hsBuf !== 0) bad.push('next room: hold before ' + was + ', after ' + G.hitStop + ' / ' + G.hsBuf); }
    // (e) trap flash stamp
    { const core = mk(), p = core.player; p.x = 22.5 * 16; p.y = 9.5 * 16; p.inv = 99;
      let prev = core.spikeState(core.room.t, 0), edge = -1, stamp = -9;
      for (let i = 0; i < 600 && edge < 0; i++) { p.inv = 99; core.update(S); const a = core.spikeState(core.room.t, 0); if (a === 2 && prev !== 2) { edge = core.room.t; stamp = core.room.flA; } prev = a; }
      if (edge < 0 || stamp !== edge) bad.push('strike at ' + edge + ', room.flA ' + stamp);
      core.G.ci = 0; core.goNext('next');
      if (core.room.flA !== -9 || core.room.flB !== -9) bad.push('next room flA ' + core.room.flA + ' flB ' + core.room.flB);
      rows.push('strike stamp ' + (stamp === edge)); }
    check(NAME + ' (' + rows.join(', ') + ')', bad.length === 0, bad.join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message); }
})();
// c1 Mana Corruption (owner 2026-12-05 22:0x; docs/design/content1.md): with the switch on, from cycle CORRUPT_FROM the betrayal card names
// the type you spent the most Cruelty on and what it does now; every piece of that type in the climb carries CORRUPT_KIND: spike / laser
// also on his counter beat (and hurt her there), turret shots / saw CORRUPT_SPEED x, monster HP CORRUPT_HP x, tar / glyph 5x5, lantern /
// tesla reach +1 tile. Cycle 2 and the switch off: nothing. Fails on 2b1d5fa1 (no corruption).
(function c1Corruption() {
  const NAME = 'c1: Mana Corruption from cycle 3 names your most-spent type on the betrayal card and changes every piece of that type in the climb (beat, speed, HP, reach); not in cycle 2, not with the switch off; a corrupted spike or laser hurts on his beat';
  const S = 1 / 60, C = BASE.CONFIG, bad = [], rows = [];
  try {
    const mk = (type, cycle, on) => {
      const core = BASE.createGame(freshCfg((c) => { c.FEATURES.manaCorruption = on; }), BASE.TEXT, 7);
      core.G.cycle = cycle; core.startBuild(); pinFix(core); near(core, 0, type, 7, 5); near(core, 0, type, 16, 6);
      core.lockBuild(); const lines = [];
      for (const l of (core.G.tauntTx || [])) if (l) lines.push(l);
      for (let i = 0; i < 12 && core.G.state === 'card'; i++) { for (const l of core.G.cardLines) lines.push(l); core.G.cardT = 1; core.input.confirm = true; core.update(S); }
      return { core, lines: lines.join(' | ') };
    };
    const rd = (core) => {
      const F = core.F; let spa = 0, both = 0, tar = 0, glyph = 0, m2 = 0;
      for (let k = 0; k < core.map.length; k++) { const f = core.map[k]; if (f & F.SPA) { spa++; if (f & F.SPB) both++; } if (f & F.TAR) tar++; if (f & F.GLYPH) glyph++; if (core.laserMask[k] === 2) m2++; }
      const tu = core.turrets ? core.turrets.filter((t) => t.on && t.owner === 'yours') : [];
      const sk = core.enemies.filter((e) => e.on && e.owner === 'yours' && e.type === 'skeleton');
      return { spa, both, tar, glyph, m2, tuSpd: tu.map((t) => t.spd), sawSpd: core.saws.filter((o) => o.on).map((o) => o.spd), lanK: core.lanterns.filter((o) => o.on).map((o) => o.k),
        tesR: core.teslas.filter((o) => o.on).map((o) => o.r), skHp: sk.map((e) => e.hp) };
    };
    const name = (t) => BASE.TEXT.names[t];
    // standing on tile k0 for 3 beats (hearts kept): a hit lands while his beat is up and yours is down
    const hitOnB = (core, isTile) => { const p = core.player, G = core.G; let k0 = -1; for (let k = 0; k < core.map.length && k0 < 0; k++) if (isTile(k)) k0 = k;
      core.room.t = 5; for (const e of core.enemies) e.on = false;
      for (let i = 0; i < 3 * 60 * C.BEAT; i++) { G.hearts = C.HEARTS; p.dashInv = 0; p.x = (k0 % 26 + 0.5) * 16; p.y = (((k0 / 26) | 0) + 0.5) * 16; p.inv = 0; const d0 = G.stats.damage;
        core.update(S); if (G.stats.damage > d0 && core.spikeState(core.room.t, C.COUNTER_OFFSET) === 2 && core.spikeState(core.room.t, 0) !== 2) return true; holdOut(core); }
      return false; };
    // the card and G.corrupt
    { const a = mk('spike', 3, true), b = mk('spike', 2, true), c = mk('spike', 3, false);
      if (a.core.G.corrupt !== 'spike' || a.lines.indexOf(name('spike')) < 0 || a.lines.indexOf(BASE.TEXT.corruptWhat.beat) < 0) bad.push('cycle 3: corrupt ' + a.core.G.corrupt + ', card ' + a.lines.slice(0, 160));
      if (b.core.G.corrupt !== '' || c.core.G.corrupt !== '') bad.push('cycle 2 / switch off corrupt: ' + b.core.G.corrupt + ' / ' + c.core.G.corrupt);
      const ra = rd(a.core), rc = rd(c.core);
      rows.push('spike tiles on both beats ' + ra.both + '/' + ra.spa + ' (off ' + rc.both + ')');
      if (!(ra.spa > 0 && ra.both === ra.spa) || rc.both !== 0) bad.push('spike: both ' + ra.both + '/' + ra.spa + ', off ' + rc.both);
      // a corrupted spike hurts on his beat while yours is down
      const core = a.core, p = core.player, G = core.G; let k0 = -1; for (let k = 0; k < core.map.length && k0 < 0; k++) if (core.map[k] & core.F.SPA) k0 = k;
      if (!hitOnB(core, (k) => k === k0)) bad.push('corrupted spike: no hit on his beat'); }
    // each kind
    const want = { laser: (r) => r.m2 > 0, turret: (r) => r.tuSpd.length > 0 && r.tuSpd.every((v) => v === C.CORRUPT_SPEED), saw: (r) => r.sawSpd.length > 0 && r.sawSpd.every((v) => v === C.CORRUPT_SPEED),
      skeleton: (r) => r.skHp.length > 0 && r.skHp.every((v) => Math.abs(v - C.SKEL_HP * C.CORRUPT_HP) < 1e-9), tar: (r) => r.tar > 18, glyph: (r) => r.glyph > 18,
      lantern: (r) => r.lanK.length > 0 && r.lanK.every((v) => v === C.LANTERN_R + 1), tesla: (r) => r.tesR.length > 0 && r.tesR.every((v) => v === C.TESLA_R + 1) };
    const plain = { laser: (r) => r.m2 === 0, turret: (r) => r.tuSpd.every((v) => v === 1), saw: (r) => r.sawSpd.every((v) => v === 1), skeleton: (r) => r.skHp.every((v) => v === C.SKEL_HP),
      tar: (r) => r.tar <= 18, glyph: (r) => r.glyph <= 18, lantern: (r) => r.lanK.every((v) => v === C.LANTERN_R), tesla: (r) => r.tesR.every((v) => v === C.TESLA_R) };
    for (const t of Object.keys(want)) {
      const a = mk(t, 3, true), c = mk(t, 3, false), ra = rd(a.core), rc = rd(c.core);
      if (a.core.G.corrupt !== t || !want[t](ra) || !plain[t](rc)) bad.push(t + ': corrupt ' + a.core.G.corrupt + ' on ' + JSON.stringify(ra) + ' off ' + JSON.stringify(rc));
    }
    // a corrupted laser burns her on his beat
    { const a = mk('laser', 3, true), core = a.core, p = core.player, G = core.G; let k0 = -1; for (let k = 0; k < core.map.length && k0 < 0; k++) if (core.laserMask[k] === 2) k0 = k;
      if (k0 < 0) bad.push('no corrupted laser tile');
      else if (!hitOnB(core, (k) => k === k0)) bad.push('corrupted laser: no hit on his beat'); }
    check(NAME + ' (' + rows.join(', ') + ')', bad.length === 0, bad.join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
})();
// c2 Hero new moves (owner 2026-12-05 22:0x "Smite + Fan throw"): switch on, in the throne fight: cycle 1 (not Red) neither; cycle 2 the
// Smite (a 3x3 square marked under her SMITE_WARN s, then burning SMITE_TIME s: hurts her inside with a tell >= 0.4, not outside, and a
// monster inside); cycle 3 also the Fan throw (his glow FAN_WARN s with no Holy Dash starting, then FAN_N holy bolts from the shots pool);
// Red in cycle 1 gets both; switch off in cycle 3: neither. Fails on 8ad30910 (no moves).
// rg: this block checks the game under the rangers' own fights and the take-one-back card (tests/rg_checks.js checks those)
OLDFIGHT = true;
(function c2HeroMoves() {
  const NAME = 'c2: Hero Smite from cycle 2 and Fan throw from cycle 3 (Red both), each with its tell (>= 0.4 s), no Holy Dash in the Fan glow, Smite hurts inside the square only and hurts monsters; none in cycle 1 or with the switch off';
  const S = 1 / 60, C = BASE.CONFIG, bad = [], rows = [];
  try {
    const mk = (cycle, on, red) => {
      const core = BASE.createGame(freshCfg((c) => { c.FEATURES.heroNewMoves = on; }), BASE.TEXT, 11), G = core.G;
      G.cycle = cycle; core.startBuild(); pinFix(core); core.lockBuild(); passCard(core, S);
      let j = 0; while (core.chambers[j].kind !== 'boss2') j++; G.ci = j - 1; core.goNext('next'); passCard(core, S);
      if (red) core.ranger.i = C.ENDING_RANGER;
      for (const e of core.enemies) e.on = false;
      return core;
    };
    // watch 20 s of the fight with her safe (no damage taken); what moves started
    const watch = (core) => { const h = core.hero, p = core.player, G = core.G; let sm = 0, fan = 0, dashInGlow = 0, bolts = 0;
      let lastSm = 0, lastSp = 0;
      for (let i = 0; i < 20 * 60 && G.state === 'room'; i++) { p.inv = 99; h.hp = h.maxhp; p.x = 6.5 * 16; p.y = 6.5 * 16; core.update(S); holdOut(core);
        if (h.smOn === 1 && lastSm === 0) sm++; if (h.sp === 2 && lastSp === 0) fan++; if (h.sp === 2 && h.st !== 0) dashInGlow++; lastSm = h.smOn; lastSp = h.sp;
        for (const s of core.shots) if (s.on && s.name === 'holybolt') bolts = Math.max(bolts, core.shots.filter((x) => x.on && x.name === 'holybolt').length); }
      return { sm, fan, dashInGlow, bolts, state: G.state }; };
    // cycles from CONFIG (owner 2026-12-06: Smite from SMITE_FROM, Fan Red only when FAN_FROM is past the loop)
    const c1 = watch(mk(C.SMITE_FROM - 1, true, false)), c2 = watch(mk(C.SMITE_FROM, true, false)), c3 = watch(mk(Math.min(C.FAN_FROM, 9), true, false)), red = watch(mk(1, true, true)), off = watch(mk(Math.max(C.SMITE_FROM, Math.min(C.FAN_FROM, 9)), false, false));
    const fanByCycle = C.FAN_FROM <= 9;
    rows.push('smites c1/c2/c3/red/off ' + [c1, c2, c3, red, off].map((r) => r.sm).join('/') + ', fans ' + [c1, c2, c3, red, off].map((r) => r.fan).join('/'));
    if (c1.sm || c1.fan || c2.sm < 2 || (c2.fan && C.FAN_FROM > C.SMITE_FROM) || c3.sm < 2 || (fanByCycle && c3.fan < 2) || red.sm < 2 || red.fan < 2 || off.sm || off.fan) bad.push(rows[0]);
    if (c3.dashInGlow || red.dashInGlow) bad.push('Holy Dash started in the Fan glow (' + c3.dashInGlow + ', ' + red.dashInGlow + ' steps)');
    if ((fanByCycle ? c3 : red).bolts < C.FAN_N) bad.push('Fan bolts on at once ' + (fanByCycle ? c3 : red).bolts + ' (want ' + C.FAN_N + ')');
    // the Smite: tell and hit inside; nothing outside; a monster inside is hurt
    const smiteHit = (stay) => { const core = mk(C.SMITE_FROM, true, false), h = core.hero, p = core.player, G = core.G; const tells = []; G.onDamage = (o, n, tell) => { if (n === 'smite') tells.push(tell); };
      let warnSteps = 0, mon = null;
      for (let i = 0; i < 12 * 60 && G.state === 'room'; i++) {
        h.hp = h.maxhp; G.hearts = C.HEARTS; p.dashInv = 0; h.gap = 99; h.st = 0;
        if (h.smOn === 0) { p.x = 6.5 * 16; p.y = 6.5 * 16; p.inv = 99; }
        else if (h.smOn === 1) { warnSteps++; p.inv = 0; if (!stay) { p.x = (h.smC + 3 + 0.5) * 16; p.y = (h.smR + 0.5) * 16; }
          if (!mon) { mon = core.spawnEnemy('skeleton', (h.smC + 0.5) * 16, (h.smR + 1 + 0.5) * 16, 'yours', 99); mon.st = 0; } }
        if (mon) mon.st = 0;
        const was = h.smOn; core.update(S); holdOut(core); if (was === 2 && h.smOn === 0) break; }
      return { tells, warnSteps, monHp: mon ? mon.hp : -1 }; };
    const inS = smiteHit(true), outS = smiteHit(false);
    rows.push('smite tell ' + (inS.tells[0] !== undefined ? inS.tells[0].toFixed(2) : '-') + ' s, warn ' + (inS.warnSteps / 60).toFixed(2) + ' s');
    if (inS.tells.length !== 1 || !(inS.tells[0] >= 0.4) || Math.abs(inS.warnSteps / 60 - C.SMITE_WARN) > S * 1.5) bad.push('smite inside: tells ' + JSON.stringify(inS.tells) + ', warn steps ' + inS.warnSteps);
    if (outS.tells.length !== 0) bad.push('smite outside hit her ' + outS.tells.length + 'x');
    if (!(inS.monHp >= 0 && inS.monHp < 99)) bad.push('smite: monster in the square hp ' + inS.monHp);
    check(NAME + ' (' + rows.join(', ') + ')', bad.length === 0, bad.join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
})();
OLDFIGHT = false;
// c3 throne phase 3 "Throne crumbles" (owner 2026-12-05 22:0x): switch on, the throne Hero at 0 HP starts phase 3 (HERO_HP_P3 x ranger, rings
// quiet, banner); every CRUMBLE_EVERY s a wave cracks floor (first crack within 2 tiles of her), a crack falls after CRUMBLE_WARN s, a hole
// hurts her (tell >= 0.4) and never more than CRUMBLE_MAX of the floor falls; CRUMBLE_SURVIVE s in phase 3 wins the fight; a death in
// phase 3 retries in phase 3; boss1 still flees at 0 HP; switch off: 0 HP in phase 2 wins at once. Fails on 449212d1 (no phase 3).
(function c3Phase3() {
  const NAME = 'c3: throne phase 3 starts at his 0 HP (fresh HP, rings quiet), cracks fall after CRUMBLE_WARN with the first crack near her, holes hurt her, at most CRUMBLE_MAX falls, surviving CRUMBLE_SURVIVE s wins, a death retries in phase 3; switch off: no phase 3';
  const S = 1 / 60, C = BASE.CONFIG, bad = [], rows = [];
  try {
    const mk = (on, kind) => {
      const core = BASE.createGame(freshCfg((c) => { c.FEATURES.phase3 = on; }), BASE.TEXT, 13), G = core.G;
      core.startBuild(); pinFix(core); core.lockBuild(); passCard(core, S);
      let j = 0; while (core.chambers[j].kind !== (kind || 'boss2')) j++; G.ci = j - 1; core.goNext('next'); passCard(core, S);
      for (const e of core.enemies) e.on = false;
      return core;
    };
    const kill = (core) => { const h = core.hero, p = core.player, G = core.G; const ph0 = h.phase;
      for (let n = 0; n < 300 && G.state === 'room' && h.phase === ph0 && h.on; n++) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; p.inv = 99; if (p.slashCd <= 0) core.input.slash = true; core.update(S); holdOut(core); } };
    // (a) into phase 3
    const a = mk(true), h = a.hero, G = a.G; kill(a);
    const mult = C.FEATURES.rangers ? C.RANGER_HERO_HP[a.ranger.i] : 1;
    const rings = Array.from(a.ringActive).reduce((x, y) => x + y, 0);
    if (!(h.on && h.phase === 3 && Math.abs(h.maxhp - C.HERO_HP_P3 * mult) < 1e-9 && rings === 0 && G.banner === 'crumble' && G.p3ck && G.state === 'room')) bad.push('phase 3 start: on ' + h.on + ' phase ' + h.phase + ' maxhp ' + h.maxhp + ' rings ' + rings + ' banner ' + G.banner + ' ck ' + G.p3ck + ' state ' + G.state);
    // (b)-(d) the floor: track cracks, their fall time, distance of each wave's first crack, holes hurting her
    { const p = a.player, cr = a.crumble, first = new Map(); let waves = 0, nearOk = 0, fallOk = 0, fallBad = 0, maxShare = 0, holeHit = 0, holeTell = 0;
      let floor = 0; for (let k = 0; k < cr.length; k++) if (a.solid(k % 26, (k / 26) | 0) === false) floor++;
      const tells = []; G.onDamage = (o, n, tell) => { if (n === 'crumble') tells.push(tell); };
      for (let i = 0; i < 18 * 60 && G.state === 'room' && h.on; i++) {
        h.hp = h.maxhp; G.hearts = C.HEARTS; h.gap = 99; h.st = 0; p.inv = 99; p.x = 12.5 * 16; p.y = 5.5 * 16;
        const before = Array.from(cr), pc = Math.floor(p.x / 16), pr = Math.floor(p.y / 16);
        a.update(S); holdOut(a);
        let newCr = 0, near = false;
        for (let k = 0; k < cr.length; k++) {
          if (before[k] === 0 && cr[k] === 1) { first.set(k, i); newCr++; if (Math.abs((k % 26) - pc) <= 2 && Math.abs(((k / 26) | 0) - pr) <= 2) near = true; }
          if (before[k] === 1 && cr[k] === 2) { const d = (i - first.get(k)) * S; if (Math.abs(d - C.CRUMBLE_WARN) <= S * 1.5) fallOk++; else fallBad++; }
        }
        if (newCr) { waves++; if (near) nearOk++; }
        let holes = 0; for (let k = 0; k < cr.length; k++) if (cr[k] === 2) holes++;
        maxShare = Math.max(maxShare, holes / floor);
      }
      // she steps on a hole
      let hk = -1; for (let k = 0; k < cr.length && hk < 0; k++) if (cr[k] === 2) hk = k;
      if (hk >= 0 && G.state === 'room') { p.inv = 0; p.dashInv = 0; p.x = (hk % 26 + 0.5) * 16; p.y = (((hk / 26) | 0) + 0.5) * 16; const d0 = G.stats.damage; a.update(S); holeHit = G.stats.damage - d0; holdOut(a); }
      holeTell = tells.length ? tells[tells.length - 1] : -1;
      rows.push(waves + ' waves, first crack near her ' + nearOk + ', falls on time ' + fallOk + '/' + (fallOk + fallBad) + ', max share ' + maxShare.toFixed(2));
      if (waves < 10 || nearOk < waves * 0.8 || fallBad > 0 || fallOk < 5) bad.push('floor: ' + rows[rows.length - 1]);
      if (maxShare > C.CRUMBLE_MAX + 0.01) bad.push('share ' + maxShare.toFixed(2) + ' over ' + C.CRUMBLE_MAX);
      if (holeHit !== 1 || !(holeTell >= 0.4)) bad.push('hole: hit ' + holeHit + ', tell ' + holeTell); }
    // (e) survive -> win
    { const b = mk(true), hb = b.hero, Gb = b.G, p = b.player; kill(b);
      for (let i = 0; i < (C.CRUMBLE_SURVIVE + 1) * 60 && Gb.state === 'room'; i++) { hb.hp = hb.maxhp; p.inv = 99; Gb.hearts = C.HEARTS; b.update(S); holdOut(b); }
      const won = Gb.state === 'card' && (Gb.cardNext === 'cycle' || Gb.cardNext === 'choice' || Gb.cardNext === 'cardq');
      rows.push('survive win ' + won);
      if (!won || Gb.p3ck) bad.push('survive: state ' + Gb.state + ' next ' + Gb.cardNext + ' ck ' + Gb.p3ck); }
    // (f) a death in phase 3 retries in phase 3
    { const c = mk(true), hc = c.hero, Gc = c.G, p = c.player; kill(c);
      Gc.hearts = 1; p.inv = 0; p.dashInv = 0; c.room.t = 9; c.hurt('hero', 'holy', 1);
      const card = Gc.state === 'card' && Gc.cardNext === 'retry'; passCard(c, S);
      if (!card || Gc.state !== 'room' || hc.phase !== 3 || !hc.on) bad.push('retry: card ' + card + ', state ' + Gc.state + ', phase ' + hc.phase); }
    // (g) switch off and (h) boss1
    { const d = mk(false); kill(d); const won = d.G.state === 'card' && d.hero.phase === 2;
      // cards1 (owner 2026-12-13 20:55, game changed on purpose): with fleeBanner the mid boss flees on a banner in his chamber, not a card
      const e = mk(true, 'boss1'); kill(e); const fled = e.hero.phase === 1 && (e.cfg.FEATURES.fleeBanner ? e.G.state === 'room' && e.G.fleeT > 0 && e.G.banner === 'flee' : e.G.state === 'card');
      if (!won) bad.push('switch off: state ' + d.G.state + ' phase ' + d.hero.phase);
      if (!fled) bad.push('boss1: state ' + e.G.state + ' phase ' + e.hero.phase); }
    check(NAME + ' (' + rows.join(', ') + ')', bad.length === 0, bad.join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
})();
// fit1 (owner 2026-12-06 "patch may touch walls"; player report 2026-12-05 23:10): with FEATURES.patchWalls on, a Spike Grid tap on an
// empty build tile places on most tiles (the 3x3 may overlap walls); never with its centre on a wall, never over a doorway column, never
// over another piece; in the climb a patch marks floor tiles only. Switch off: the old rule (msgNoFit where any patch tile is a wall).
// Fails on b7750169 (no switch: refused as before).
(function fit1Patch() {
  const NAME = 'fit1: patchWalls lets a 3x3 Spike Grid overlap walls (centre on floor; doorways, pieces still refuse); its climb tiles are floor only; switch off keeps the old rule';
  const S = 1 / 60, bad = [], rows = [];
  try {
    const tapAll = (on) => { let placed = 0, noFit = 0, n = 0, wallC = 0, door = 0;
      for (let sh = 0; sh < 7; sh++) {
        const core = BASE.createGame(freshCfg((c) => { c.FEATURES.patchWalls = on; }), BASE.TEXT, 3); core.startBuild(); core.setShape(0, sh);
        const L = core.layouts[0];
        for (let r = 0; r < 13; r++) for (let x = 0; x < 26; x++) {
          const m0 = core.placeAt(0, 'spike', x, r); if (!m0) { core.placeAt(0, 'erase', x, r); }
          if (!core.buildable(L, x, r)) { if (!m0) wallC++; continue; }
          if (core.occupiedBy(L, x, r) !== -1) continue;
          n++; if (!m0) placed++; else if (/^msgNoFit/.test(m0)) noFit++;
          if (!m0 && (x - 1 < 3 || x + 1 > 22)) door++;
        }
      }
      return { n, placed, noFit, wallC, door }; };
    const on = tapAll(true), off = tapAll(false);
    rows.push('spike placed on ' + on.placed + ' of ' + on.n + ' empty tiles (switch off ' + off.placed + ')');
    if (!(on.placed > on.n * 0.5) || off.placed > on.n * 0.25 || on.wallC || on.door) bad.push(rows[0] + ', centre on a wall placed ' + on.wallC + ', over a doorway column ' + on.door);
    // climb: patch flags on floor only, for a build with spikes / tar / glyph hugging walls
    { const core = BASE.createGame(freshCfg((c) => { c.FEATURES.patchWalls = true; }), BASE.TEXT, 5); core.startBuild(); pinFix(core);
      const L = core.layouts[0];
      for (const [t, c0, r0] of [['spike', 6, 3], ['tar', 12, 8], ['glyph', 18, 3], ['spike', 20, 9]]) near(core, 0, t, c0, r0);
      // patches of this room that overlap a wall tile
      let k = 0; for (let i = 0; i < L.np; i++) { const q = L.pieces[i]; if (q.type !== 'spike' && q.type !== 'tar' && q.type !== 'glyph') continue;
        let w = false; for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (!core.buildable(L, q.c + dc, q.r + dr)) w = true; if (w) k++; }
      core.lockBuild(); passCard(core, S);
      const F = core.F; let onWall = 0; for (let i = 0; i < core.map.length; i++) if ((core.map[i] & F.WALL) && (core.map[i] & (F.SPA | F.TAR | F.GLYPH))) onWall++;
      rows.push(k + ' wall-hugging patches, flags on walls ' + onWall);
      if (k < 1 || onWall) bad.push('climb: ' + rows[1]); }
    check(NAME + ' (' + rows.join(', ') + ')', bad.length === 0, bad.join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
})();
// ret1 (owner 2026-12-06 00:56 "after defeat each ranger, kaymuse should be back at her throne first before continuing next build"):
// with scenes loaded, beating the throne Hero (any ranger, Red's ending choice too) starts the 'return' scene over the victory card; the
// scene ends on game time (or taps), then the card, then the next cycle's build. Switch off: no scene. Fails on 3d330ec2 (no return scene).
(function ret1Return() {
  const NAME = 'ret1: beating each ranger plays the throne-return scene first (over the victory card), then the card, then the next build; Red too; switch off none';
  const S = 1 / 60, C = BASE.CONFIG, bad = [], rows = [];
  try {
    const mk = (on) => { const core = BASE.createGame(freshCfg((c) => { c.FEATURES.throneReturn = on; }), BASE.TEXT, 21);
      // scenes as the shell hands them over: 14 scripts, 'return' = 13, 6.3 s long, no caption (cap = end)
      const end = new Array(14).fill(8), cap = new Array(14).fill(6); end[13] = 6.3; cap[13] = 6.3;
      core.setScenes({ n: 14, end, cap, cyc: [-1, -1, -1, -1, -1, -1, -1, -1, -1, -1], rot: [-1, -1, -1], ending: 12, ret: 13, seen: 0 });
      core.startBuild(); pinFix(core); core.lockBuild(); passCard(core, S); return core; };
    const win = (core) => { const G = core.G, h = core.hero, p = core.player; let j = 0; while (core.chambers[j].kind !== 'boss2') j++; G.ci = j - 1; core.goNext('next'); passCard(core, S);
      for (let n = 0; n < 600 && G.state === 'room'; n++) { if (h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; } p.inv = 99; if (p.slashCd <= 0) core.input.slash = true; core.update(S); holdOut(core); } };
    { const core = mk(true), G = core.G; win(core);
      const sceneNow = G.scene, next = G.cardNext, cyc = G.cycle;
      let steps = 0; while (G.scene >= 0 && steps < 1000) { core.update(S); steps++; }
      const stillCard = G.state === 'card' && G.cardNext === 'cycle';
      passCard(core, S);
      rows.push('scene ' + sceneNow + ' for ' + (steps / 60).toFixed(2) + ' s, then card ' + stillCard + ', then ' + G.state + ' cycle ' + G.cycle);
      if (sceneNow !== 13 || next !== 'cycle' || Math.abs(steps / 60 - 6.3) > 2 * S || !stillCard || G.state !== 'build' || G.cycle !== cyc + 1) bad.push(rows[0]); }
    { const core = mk(true), G = core.G; core.ranger.i = C.ENDING_RANGER; win(core);
      if (G.scene !== 13 || G.cardNext !== 'choice') bad.push('Red: scene ' + G.scene + ', next ' + G.cardNext); }
    { const core = mk(false), G = core.G; win(core);
      if (G.scene !== -1 || G.cardNext !== 'cycle') bad.push('switch off: scene ' + G.scene + ', next ' + G.cardNext); }
    { const core = mk(true), G = core.G; let j = 0; while (core.chambers[j].kind !== 'boss1') j++; G.ci = j - 1; core.goNext('next'); passCard(core, S);
      const h = core.hero, p = core.player; for (let n = 0; n < 600 && G.state === 'room'; n++) { if (h.on) { h.hp = Math.min(h.hp, 0.001); p.x = h.x - 10; p.y = h.y; p.fx = 1; p.fy = 0; } p.inv = 99; if (p.slashCd <= 0) core.input.slash = true; core.update(S); holdOut(core); }
      if (G.scene !== -1) bad.push('midway boss flee played the scene'); }
    check(NAME + ' (' + rows.join(', ') + ')', bad.length === 0, bad.join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
})();
// tune2 (owner 2026-12-06 09:xx, panel PANEL_TUNE_2026-12-06): a refused 3x3 tap (Spike Grid, Tar Pit, Curse Glyph by a wall) says the
// rule for that piece (msgNoFitSpike / Tar / Glyph, text names the piece and "3x3") and starts a NOFIT_FLASH s outline at that tile,
// which runs out in build time; a tap that places shows none. Fails on f3f5e080 (one plain msgNoFit, no outline).
(function tune2NoFit() {
  const NAME = 'tune2: a refused 3x3 tap names the piece and the 3x3 rule and flashes the 3x3 outline for NOFIT_FLASH s; a placing tap does not';
  const S = 1 / 60, C = BASE.CONFIG, T = BASE.TEXT, bad = [], rows = [];
  try {
    const want = { spike: 'msgNoFitSpike', tar: 'msgNoFitTar', glyph: 'msgNoFitGlyph' }, word = { spike: 'Spikes', tar: 'Tar Pit', glyph: 'Glyph' }; // T1 text v2 (owner 2026-12-09): the name as the tool shows it
    for (const t of Object.keys(want)) {
      const core = BASE.createGame(freshCfg(), T, 3), G = core.G; core.startBuild(); pinFix(core); const L = core.layouts[0];
      let spot = null; for (let r = 1; r < 12 && !spot; r++) for (let x = 3; x < 23 && !spot; x++) if (core.buildable(L, x, r) && !core.buildable(L, x, r - 1) && core.occupiedBy(L, x, r) === -1) spot = [x, r];
      const m = core.placeAt(0, t, spot[0], spot[1]);
      const text = T[m] || '', flash = G.nfT, at = G.nfC + ',' + G.nfR;
      let n = 0; G.state = 'build'; while (G.nfT > 0 && n < 120) { core.update(S); n++; }
      rows.push(t + ' ' + m);
      if (m !== want[t] || text.indexOf(word[t]) < 0 || text.indexOf('3x3') < 0 || Math.abs(flash - C.NOFIT_FLASH) > 1e-9 || at !== spot.join(',') || Math.abs(n * S - C.NOFIT_FLASH) > 2 * S)
        bad.push(t + ': ' + m + ' "' + text + '" flash ' + flash + ' at ' + at + ' (tap ' + spot + ') ran ' + n + ' steps');
      // a placing tap leaves no outline
      G.nfT = 0; let ok = null; for (let r = 1; r < 12 && !ok; r++) for (let x = 3; x < 23 && !ok; x++) if (core.fits(L, t, x, r) && core.placeAt(0, t, x, r) === '') ok = [x, r];
      if (!ok || G.nfT !== 0) bad.push(t + ': placing tap outline ' + G.nfT);
    }
    check(NAME + ' (' + rows.join(', ') + ')', bad.length === 0, bad.join('; '));
  } catch (e) { check(NAME, false, 'threw: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
})();
// ---------- report ----------
// teach1 (owner 2026-12-06 18:05-18:15): lock guard, fitting tiles, Remove (was Erase), the Remove hint. On an older build each part FAILs
// (no lockGuarded / fitMap hooks, Erase strings): never throws
try {
  const S = 1 / 60, C0 = BASE.CONFIG, T0 = BASE.TEXT, BT = C0.BUILD_TILE;
  const mk = (seed, tut) => { const c = BASE.createGame(freshCfg(), T0, seed); c.G.tutOn = tut; c.startBuild(); pin(c, 0); return c; };
  const tapAt = (c, cc, r) => { c.queueTap(c.ui.grid.ox + (cc + 0.5) * BT, c.ui.grid.oy + (r + 0.5) * BT); c.update(S); };
  const tapRect = (c, b) => { c.queueTap(b.x + b.w / 2, b.y + b.h / 2); c.update(S); };
  // 1. lock guard: tutorial on, cycle 1, room 1 empty: LOCK & ARM grey and a tap says msgLockEmpty; one piece in room 1 opens it; tutorial
  // off: open as before; switch off: open as before
  {
    const e = [];
    const a = mk(31, true);
    const g0 = a.G.lockOk, has = typeof a.lockGuarded === 'function';
    tapRect(a, a.ui.lock);
    const r0 = a.G.state + ' ' + a.G.choiceKind + ' ' + a.G.buildMsg;
    if (!has || g0 || a.G.cycle !== 1 || a.G.state !== 'build' || a.G.buildMsg !== 'msgLockEmpty') e.push('empty room 1: hook ' + has + ', lockOk ' + g0 + ', cycle ' + a.G.cycle + ', tap -> ' + r0);
    near(a, 1, 'skeleton', 7, 5);
    if (a.G.lockOk) e.push('a piece in room 2 only opened the lock');
    near(a, 0, 'skeleton', 7, 5);
    a.G.buildMsg = '';
    const g1 = a.G.lockOk; tapRect(a, a.ui.lock);
    if (!g1 || a.G.choiceKind !== 'lock') e.push('one piece in room 1: lockOk ' + g1 + ', tap -> ' + a.G.state + ' ' + a.G.choiceKind + ' ' + a.G.buildMsg);
    const b = mk(32, false);
    if (!b.G.lockOk) e.push('tutorial off: lock closed on an empty build');
    const d = BASE.createGame(freshCfg((c) => { c.FEATURES.lockGuard = false; }), T0, 33); d.G.tutOn = true; d.startBuild(); pin(d, 0);
    if (!d.G.lockOk) e.push('switch off: lock closed on an empty build');
    check('teach1 lock guard: a run\'s first build with the tutorial on keeps LOCK & ARM grey until room 1 has a piece (a tap says msgLockEmpty); tutorial off or switch off as before', e.length === 0, e.join('; '));
  }
  // 2. fitting tiles: for every tool, a lit tile places on a tap (or is refused only for walling off the route); every unlit empty floor
  // tile refuses; nothing lit with Remove, in a full room or with the budget spent
  {
    const e = [], counts = [];
    const c = mk(34, false), L = c.layouts[0], out = new Uint8Array(C0.COLS * C0.ROWS);
    near(c, 0, 'turret', 9, 4); near(c, 0, 'tar', 14, 7);
    if (typeof c.fitMap !== 'function') e.push('no fitMap hook');
    else {
      for (const t of ['spike', 'tar', 'glyph', 'turret', 'skeleton', 'lantern', 'laser', 'saw', 'tesla', 'drone', 'wraith', 'summoner', 'pillar']) {
        const n = c.fitMap(L, t, out); let bad = 0, blocks = 0;
        for (let r = 0; r < C0.ROWS; r++) for (let x = 0; x < C0.COLS; x++) {
          if (!c.buildable(L, x, r) || c.occupiedBy(L, x, r) !== -1) { if (out[r * C0.COLS + x]) bad++; continue; }
          const np = L.np, npl = L.npl, m = c.placeAt(0, t, x, r), placed = L.np > np || L.npl > npl;
          if (placed) c.placeAt(0, 'erase', x, r);
          if (out[r * C0.COLS + x] ? !(placed || m === 'msgBlocks') : placed) bad++;
          if (m === 'msgBlocks') blocks++;
        }
        counts.push(t + ' ' + n + (blocks ? '/' + blocks + 'b' : ''));
        if (bad || n === 0) e.push(t + ': ' + bad + ' tiles disagree with a tap, ' + n + ' lit');
      }
      if (c.fitMap(L, 'erase', out) !== 0) e.push('Remove lights tiles');
      c.G.cruelty = c.G.budget; if (c.fitMap(L, 'skeleton', out) !== 0) e.push('budget spent, still lit');
    }
    check('teach1 fitting tiles: every tool lights exactly the empty floor tiles a tap would place it on (route-blocking ones lit, their ghost red); none for Remove or a spent budget (' + counts.join(', ') + ')', e.length === 0, e.join('; '));
  }
  // 3. Remove: the tool is named Remove, no player text says "erase"; Remove on an empty tile buzzes with no line
  {
    const e = [];
    if (T0.tools.erase !== 'Remove') e.push('tool name ' + T0.tools.erase);
    const words = []; (function walk(o, k) { if (typeof o === 'string') { if (/erase/i.test(o)) words.push(k); } else if (o && typeof o === 'object') for (const q in o) walk(o[q], k + '.' + q); })(T0, 'TEXT');
    if (words.length) e.push('"erase" in ' + words.join(', '));
    const c = mk(35, false); let fl = null;
    for (let r = 2; r < 10 && !fl; r++) for (let x = 4; x < 22 && !fl; x++) if (c.buildable(c.layouts[0], x, r) && c.occupiedBy(c.layouts[0], x, r) === -1) fl = [x, r];
    c.G.tool = c.TOOLS.indexOf('erase'); c.G.buildMsg = ''; tapAt(c, fl[0], fl[1]);
    if (c.G.buildMsg !== '') e.push('empty tile with Remove says ' + c.G.buildMsg);
    check('teach1 Remove: the tool is named Remove, no player text says "erase", Remove on an empty tile shows no line', e.length === 0, e.join('; '));
  }
  // 4. the first piece placed where it threatens nothing names Remove, once; an aimed piece keeps the turn line
  {
    const e = [];
    const c = mk(36, false), L = c.layouts[0];
    let spot = null, ty = '';
    for (const t of ['lantern', 'tesla', 'tar', 'spike', 'glyph', 'drone', 'wraith', 'summoner', 'skeleton']) {
      if (c.DIRECTED[t]) continue;
      for (let r = 1; r < 11 && !spot; r++) for (let x = 3; x < 23 && !spot; x++) {
        if (!c.fits(L, t, x, r) || c.placeAt(0, t, x, r) !== '') continue;
        const ok = L.pieces[L.np - 1].ok; c.placeAt(0, 'erase', x, r); if (!ok) { spot = [x, r]; ty = t; }
      }
      if (spot) break;
    }
    if (!spot) e.push('no tile where an unaimed piece threatens nothing');
    else {
      c.G.tool = c.TOOLS.indexOf(ty); tapAt(c, spot[0], spot[1]);
      const m1 = c.G.buildMsg + ' ' + c.G.buildMsgOk;
      c.placeAt(0, 'erase', spot[0], spot[1]); c.G.buildMsg = ''; tapAt(c, spot[0], spot[1]);
      if (m1 !== 'msgRemoveHint true' || c.G.buildMsg !== '') e.push('first ' + m1 + ', second ' + c.G.buildMsg);
    }
    check('teach1 Remove hint: the first piece placed where it hurts nobody names Remove (a hint, not red), once', e.length === 0, e.join('; '));
  }
} catch (err) { check('teach1 checks', false, 'threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }

// b1 (owner 2026-12-07 22:03 "glyph 3 x 3 don't cut, aesthetic it look bad when not 3x3"): on the shipped settings (patchWalls on) a
// Curse Glyph places only where all 9 tiles are open build floor, on every room shape; a Spike Grid still overlaps walls (the owner named
// only the glyph). Fails on c7431ee0 (glyph in PATCH_WALL_TYPES: placed overlapping walls).
(function b1Glyph() {
  const NAME = 'b1: a Curse Glyph is never cut by walls (all 9 tiles open floor, every room shape); a Spike Grid still may overlap walls';
  const bad = []; let gPlaced = 0, gCut = 0, sCut = 0;
  try {
    for (let sh = 0; sh < 7; sh++) {
      const core = BASE.createGame(freshCfg(), BASE.TEXT, 3); core.startBuild(); core.setShape(0, sh);
      const L = core.layouts[0];
      const full = (x, r) => { for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (!core.buildable(L, x + dc, r + dr)) return false; return true; };
      for (let r = 0; r < 13; r++) for (let x = 0; x < 26; x++) {
        if (!core.placeAt(0, 'glyph', x, r)) { gPlaced++; if (!full(x, r)) gCut++; core.placeAt(0, 'erase', x, r); }
        if (!core.placeAt(0, 'spike', x, r)) { if (!full(x, r)) sCut++; core.placeAt(0, 'erase', x, r); }
      }
    }
    if (!core0ok()) bad.push('shipped patchWalls is off');
    if (gCut) bad.push(gCut + ' glyphs placed cut by walls');
    if (!gPlaced) bad.push('no glyph placed at all');
    if (!sCut) bad.push('no Spike Grid overlaps a wall (patchWalls lost for spikes)');
  } catch (e) { bad.push('threw: ' + e.message); }
  function core0ok() { return freshCfg().FEATURES.patchWalls === true; }
  check(NAME + ' (glyph placed ' + gPlaced + ', cut ' + gCut + '; spike over walls ' + sCut + ')', bad.length === 0, bad.join('; '));
})();

// c4 (owner 2026-12-08 10:08): minions wait at live traps (tests/c4_checks.js)
require('./c4_checks.js')(html, check, makeBot);
// inbuf (owner 2026-12-08 "Yes, 0.12 s"): slash / dash pressed early fire when ready (tests/inbuf_checks.js)
require('./inbuf_checks.js')(html, check);
// T1 batch 1 (owner 2026-12-09 grill): room stepper < > (tests/rs1_checks.js)
require('./rs1_checks.js')(html, check);
// T1 batch 3 (owner 2026-12-09): hit tint (tests/t1c_checks.js), and its mutants: each must FAIL there
require('./t1c_checks.js')(html, check);
{
  const M = {
    'solid traps keep the old route': (x) => x.replace('rm = findRoute(hitRoute) ? hitRoute : null;', 'rm = L.route;'),
    'aimed traps tried in one facing': (x) => x.replace("dirs = DIRECTED[tool] ? 4 : 1;", 'dirs = 1;'),
    'gates ignored': (x) => x.replace('if (threat[i] && (rm[i] || (cfg.LEGAL_GATES && L.gate[i]))) return true; return false; }\n  function hitMap', 'if (threat[i] && rm[i]) return true; return false; }\n  function hitMap')
  };
  const caught = [];
  for (const k in M) {
    let fails = 0;
    require('./t1c_checks.js')(html, (n, ok) => { if (!ok) fails++; }, (x) => { const y = M[k](x); if (y === x) throw new Error('mutant ' + k + ' did not apply'); return y; });
    caught.push(k + ': ' + (fails ? 'caught' : 'MISSED'));
  }
  check('T1 hit tint mutants: the check FAILs on ' + Object.keys(M).length + ' mutants (' + caught.join('; ') + ')', caught.every((c) => / caught$/.test(c)), caught.join('; '));
}
// T1 batch 2 (owner 2026-12-09): next-step arrow and barks (tests/t1b_checks.js), and its mutants: each must FAIL there
require('./t1b_checks.js')(html, check);
{
  const M = {
    // T1 batch 4 (game changed on purpose): the chamber step also runs tauntRoom(); the mutant is the same (a bark holds the chamber)
    // gate1 (game changed on purpose, 2026-12-13): the chamber step skips the lines outside the door; the mutant is the same
    'a bark holds the chamber': (x) => x.replace("roomStep(dt); if (G.state === 'room' && room.kind !== 'gate') { barkRoom(); tauntRoom(); barkStep(dt); }", "if (G.tut < 0) roomStep(dt); if (G.state === 'room' && room.kind !== 'gate') { barkRoom(); tauntRoom(); barkStep(dt); }"),
    'a bark fires again': (x) => x.replace('G.barkSeen |= 1 << i; G.barkPend |= 1 << i;', 'G.barkPend |= 1 << i;'),
    'the arrow skips TEST': (x) => x.replace('if (!G.testRan) return G.testOk ? ARR_TEST : 0;', '')
  };
  const caught = [];
  for (const k in M) {
    let fails = 0;
    require('./t1b_checks.js')(html, (n, ok) => { if (!ok) fails++; }, (x) => { const y = M[k](x); if (y === x) throw new Error('mutant ' + k + ' did not apply'); return y; });
    caught.push(k + ': ' + (fails ? 'caught' : 'MISSED'));
  }
  check('T1 mutants: the arrow / bark checks FAIL on ' + Object.keys(M).length + ' mutants (' + caught.join('; ') + ')', caught.every((c) => / caught$/.test(c)), caught.join('; '));
}
// T1 batch 4 (owner 2026-12-09 "Betrayal: scene only"): the betrayal card's lines become the Hero's taunt barks; chamber 1 ring
// (tests/t1d_checks.js), and its mutants: each must FAIL there
require('./t1d_checks.js')(html, check);
{
  const M = {
    'taunt lines stay on the card': (x) => x.replace('if (cfg.FEATURES.taunts) tauntMake(ll, greedK, greedN);\n    else {', 'if (cfg.FEATURES.taunts) tauntMake(ll, greedK, greedN);\n    {'),
    'a taunt shields her': (x) => x.replace('G.tut >= TUT_BUILD && G.tut < TAUNT0 && G.tutT', 'G.tut >= TUT_BUILD && G.tutT'),
    'every fill in room 1': (x) => x.replace('const k = T_FILL - TAUNT0 + lockFillRoom[j]', 'const k = T_FILL - TAUNT0'),
    'ring kept past chamber 1': (x) => x.replace('    if (i !== 0) G.ringC = -1;\n', ''),
    'card after the scene': (x) => x.replace("if (cfg.FEATURES.taunts && G.state === 'card' && !G.cardLines.length) goNext(G.cardNext);", '')
  };
  const caught = [];
  for (const k in M) {
    let fails = 0;
    require('./t1d_checks.js')(html, (n, ok) => { if (!ok) fails++; }, (x) => { const y = M[k](x); if (y === x) throw new Error('mutant ' + k + ' did not apply'); return y; });
    caught.push(k + ': ' + (fails ? 'caught' : 'MISSED'));
  }
  check('T1 taunt mutants: the check FAILs on ' + Object.keys(M).length + ' mutants (' + caught.join('; ') + ')', caught.every((c) => / caught$/.test(c)), caught.join('; '));
}
// f1 (owner 2026-12-10 07:19): the fresh-player list, stacked characters, dead taps (tests/f1_checks.js; each with its switch off must fail)
require('./f1_checks.js')(html, check);
// fp2 (owner 2026-12-10 10:28, 10:29): no build after a death, her slash line, stains, the revenge script (tests/fp2_checks.js)
require('./fp2_checks.js')(html, check);
// rg (owner 2026-12-10 15:24): take one back, the five ranger fights  (tests/rg_checks.js)
require('./rg_checks.js')(html, check);
// gh1 (owner 2026-12-11 13:22 "do all fix"): Ghost522's feedback: arrow reason, drag aim, monster slow, ranger touch, slower floor (tests/gh1_checks.js)
require('./gh1_checks.js')(html, check);
// arrow1 (owner 2026-12-13 15:10): the arrow points at what clears it, the Cruelty header counts down (tests/arrow1_checks.js)
require('./arrow1_checks.js')(html, check);
// fix1 (owner 2026-12-10 22:52): her line before the Hero's off-beat spikes, her turret beside her (tests/fix1_checks.js)
require('./fix1_checks.js')(html, check);
// you1 (owner 2026-12-11 00:00): a mouse click slashes toward the pointer, E and touch the way she faces (tests/you1_checks.js)
require('./you1_checks.js')(html, check);

let pass = 0;
for (const r of results) { if (r.ok) pass++; console.log((r.ok ? 'PASS ' : 'FAIL ') + r.name); if (!r.ok && r.detail) console.log('     ' + r.detail.split('\n').join('\n     ')); }
console.log('\nSWEEP (finish rate to cycle 2 build): ' + ['good', 'mid', 'weak'].map(s => s + ' ' + sweep[s].filter(r => r.finished).length + '/6').join(', '));
for (const s of ['good', 'mid', 'weak']) {
  const fin = sweep[s].filter(r => r.finished);
  const dmg = {};
  for (const r of sweep[s]) for (const k in r.dmg) dmg[k] = (dmg[k] || 0) + r.dmg[k];
  const deaths = sweep[s].filter(r => r.over).map(r => r.core.G.lastSrc + ':' + r.core.G.lastName);
  console.log('  ' + s + ': avg game time ' + (fin.length ? (fin.reduce((a, r) => a + r.gameTime, 0) / fin.length).toFixed(0) + 's' : '-') +
    ', boss restarts ' + sweep[s].reduce((a, r) => a + r.bossDeaths, 0) + ', fatal blows ' + (deaths.join(' ') || 'none') + ', hits ' + JSON.stringify(dmg));
}
console.log('SAFE WINDOWS (remix): ' + comboSafe.filter(s => /\+(riptide|rod|vine|charm|flamejet) /.test(s)).join(' | '));
console.log('\n' + pass + ' of ' + results.length + ' checks pass');
process.exitCode = pass === results.length ? 0 : 1;

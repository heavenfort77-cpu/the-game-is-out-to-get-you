#!/usr/bin/env node
// Instruction audit for "The Game Is Out To Get You": plays the whole game headless and pins a note
// (Fly Notes format: notes/notes.json + notes/NOTES.md) wherever an instruction can send a player wrong.
// Usage: node instr_audit.js <index.html> <out dir> [game seconds cap, default 2400]
// Players: literal (does only what the arrow or the shown line asks), fourRooms (reads "Four rooms" as one trap
// per room, then "Done? Tap LOCK & ARM"), bot1-3 (tests/bot.js, good skill, the whole game for coverage).
'use strict';
const fs = require('fs'), path = require('path');
const FILE = process.argv[2], OUT = process.argv[3] || 'audit_out', CAP = +process.argv[4] || 2400;
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(path.join(path.dirname(FILE), 'tests/bot.js'));
const sha = require('crypto').createHash('sha256').update(html).digest('hex').slice(0, 12);
const STEP = 1 / 60, T = B.TEXT;
// reading time a slow reader needs: 3 words per second plus 0.4 s to notice the line
const WPS = 3, NOTICE = 0.4;

// ---------- notes (Fly Notes schema; notes.py reads and answers them) ----------
const notes = [], byKey = new Map();
function pin(rule, key, text, ctx, node) {
  const k = rule + '|' + key;
  if (byKey.has(k)) { const n = byKey.get(k); n.context.seen++; return; }
  const n = { id: notes.length + 1, text: '[' + rule + '] ' + text, status: 'open', created: new Date().toISOString().slice(0, 19),
    scene: ctx.scene, on: { node: node || ctx.node, source: 'builds/e4b/index.html' }, point: [], normal: [], surface: false,
    context: Object.assign({ seen: 1 }, ctx.state), reply: '' };
  notes.push(n); byKey.set(k, n);
}

// ---------- what each signal asks the player to do ----------
// tutorial lines by index (TEXT.tut1 = 0): the action they ask; null = information only
const TUT_ADVICE = { 1: 1, 2: 1 };
const TUT_ACT = { 0: 'place', 1: 'pick', 2: 'place', 3: 'remove', 4: null, 5: null, 6: 'test', 7: 'lock', 8: 'walk', 9: 'slash', 10: 'dash', 11: 'move', 12: 'waitBeat', 13: 'killGuards' };
function arrowAct(c) {
  const a = c.G.arrow;
  return a === c.ARR_TILE ? 'place' : a === c.ARR_TAB || a === c.ARR_STEP ? 'nextRoom' : a === c.ARR_TEST ? 'test' : a === c.ARR_LOCK ? 'lock' : null;
}
const ARR_NAME = ['none', 'TILE', 'TAB', 'TEST', 'STEP', 'LOCK'];
function lineText(c, i) { return i < 0 ? '' : i < c.TAUNT0 ? T['tut' + (i + 1)] : (c.G.tauntTx && c.G.tauntTx[i - c.TAUNT0]) || ('line ' + i); }
// panel15: a banner key's text ('seen:wall' -> TEXT.seen.wall), or '' when the audit cannot read it
const bannersSeen = new Set();
function banText(k) { const [a, b] = k.split(':'); const v = b ? (T[a] || {})[b] : T[a]; return typeof v === 'string' ? v : ''; }
function wordsNeed(s) { return String(s).split(/\s+/).filter(Boolean).length / WPS + NOTICE; }

// what a shown line claims must be true while it is up (only checkable claims)
function claimFalse(c, i) {
  const G = c.G, room = c.room;
  switch (i) {
    case 0: return G.state === 'build' && G.nRooms !== 4 ? 'says "Four rooms" but there are ' + G.nRooms : '';
    case 3: return G.state === 'build' && c.redPiece() < 0 ? 'says "that trap blocks his path. Tap Remove" but no placed trap is red (only the ghost of an unplaced one)' : '';
    case 6: return G.state === 'build' && !G.testOk ? 'asks for TEST ON HERO while the test is refused' : '';
    case 7: return G.state === 'build' && !G.lockOk ? 'asks for LOCK & ARM while LOCK & ARM is refused' : '';
    case 12: return G.state === 'room' && room.guards > 0 && !room.exitOpen ? 'says the door opens on the beat while the door is shut until the monsters die' : '';
    case 13: return G.state === 'room' && room.guards === 0 ? 'says "kill the monsters" with no monsters left' : '';
  }
  return '';
}

function ctxOf(c, who) {
  const G = c.G;
  return { scene: G.state + (G.state === 'room' ? ':' + c.room.kind : ''), node: G.state === 'build' ? 'build/room ' + (G.buildRoom + 1) : 'chamber ' + (G.ci + 1),
    state: { player: who, cycle: G.cycle, chamber: G.ci + 1, room: G.buildRoom + 1, cruelty: G.cruelty + '/' + G.budget,
      traps: c.layouts.slice(0, G.nRooms).map((L) => L.np).join(','), arrow: ARR_NAME[G.arrow | 0], line: G.tut, build: sha } };
}

// ---------- the literal player: build phase ----------
function literal(c, opts) {
  const G = c.G, inp = c.input, ui = c.ui, BT = c.cfg.BUILD_TILE;
  const st = { stepRun: 0, lastSig: '', cool: 0, phase: 'follow', locks: 0, added: 0, kept: 0, full: {}, inBuild: false };
  const tapBox = (b) => { inp.tap = true; inp.tx = b.x + 4; inp.ty = b.y + 4; };
  function placeOne(ri) {
    const L = c.layouts[ri];
    for (let k = 0; k < 312; k++) {
      if (!L.route[k]) continue;
      const q = k % 26, r = (k / 26) | 0;
      if (c.occupiedBy(L, q, r) !== -1 || !c.fits(L, 'spike', q, r)) continue;
      const np = L.np; c.placeAt(ri, 'spike', q, r);
      if (L.np > np && !c.layoutOk(L)) { c.placeAt(ri, 'erase', q, r); continue; }
      if (L.np > np) { G.uiVersion++; return true; }
    }
    return false;
  }
  const act = function act(dt) {
    if (G.state === 'card' && G.choiceKind === 'lock') { if (G.cardT >= c.cfg.CARD_MIN + 3) { const sel = opts.mode === 'fourRooms' ? 0 : G.choice; inp.sel = sel; inp.confirm = true; if (sel === 1) st.kept++; } return true; }
    if (G.state !== 'build') { st.inBuild = false; return false; }
    if (!st.inBuild) { st.inBuild = true; st.cool = 1.5; }
    st.cool -= dt; if (st.cool > 0) return true;
    // a reader: the line on screen is read before the next tap (up to the time the game keeps it up)
    if (G.tut >= 0 && opts.upT() < Math.min(wordsNeed(lineText(c, G.tut)), G.tut < c.TUT_BUILD ? c.cfg.TUT.BARK_BUILD : c.cfg.TUT.BARK_SHOW)) return true;
    st.cool = 0.6;
    const sig = G.arrow + ':' + G.arrowRoom + ':' + G.cruelty + ':' + c.layouts.slice(0, G.nRooms).map((L) => L.np).join('');
    const a = arrowAct(c);
    if (opts.mode === 'fourRooms') {
      for (let i = 0; i < G.nRooms; i++) if (c.layouts[i].np === 0) { if (G.buildRoom !== i) tapBox(ui.tabs[i]); else placeOne(i); return true; }
      if (!G.testRan) { tapBox(ui.test); return true; }
      tapBox(ui.lock); st.locks++; return true;
    }
    if (a === 'nextRoom') {
      st.stepRun = sig.replace(/^[^:]*:[^:]*:/, '') === st.lastSig ? st.stepRun + 1 : 1;
      st.lastSig = sig.replace(/^[^:]*:[^:]*:/, '');
      if (st.stepRun > G.nRooms) {
        pin('LOOP', 'arrow-step-c' + G.cycle, 'The arrow keeps pointing at the next-room button; following it ' + G.nRooms + ' times went round every room back to Room 1 and nothing changed. ' +
          'Every room has a trap (' + ctxOf(c, opts.name).state.traps + '), cruelty ' + G.cruelty + '/' + G.budget + '. The hidden reason: the arrow waits for ' + (c.cfg.LOCK_SEND_AT * 100) + '% of the budget (' + G.budget * c.cfg.LOCK_SEND_AT + '), which no line on screen says.',
        ctxOf(c, opts.name), 'build/stepper ">"');
        // a stuck literal player: adds one more trap per lap, and counts the laps the arrow needs
        if (placeOne(G.buildRoom)) { st.added++; st.stepRun = 0; return true; }
        tapBox(ui.lock); return true;
      }
      tapBox(G.arrow === c.ARR_TAB ? ui.tabs[G.arrowRoom] : ui.stepR); return true;
    }
    st.stepRun = 0;
    if (a === 'place') { if (G.buildRoom !== G.arrowRoom && G.arrow === c.ARR_TILE && ui.tabs[G.arrowRoom]) { tapBox(ui.tabs[G.arrowRoom]); return true; } placeOne(G.buildRoom); return true; }
    if (a === 'test') { tapBox(ui.test); return true; }
    if (a === 'lock' && opts.mode === 'spendAll' && G.budget - G.cruelty >= 3 && !st.noRoom) { if (placeOne(G.buildRoom)) return true; for (let i = 1; i < G.nRooms; i++) { const ri = (G.buildRoom + i) % G.nRooms; if (c.layouts[ri].np < c.cfg.MAX_PIECES && !st.full[ri]) { st.full[G.buildRoom] = 1; tapBox(ui.tabs[ri]); return true; } } st.noRoom = true; }
    if (a === 'lock') { tapBox(ui.lock); st.locks++; return true; }
    // no arrow: the shown line, else nothing to follow
    const la = G.tut >= 0 && G.tut < c.TAUNT0 ? TUT_ACT[G.tut] : null;
    if (la === 'lock') { tapBox(ui.lock); return true; }
    if (la === 'place' || la === 'pick') { placeOne(G.buildRoom); return true; }
    if (la === 'test') { tapBox(ui.test); return true; }
    if (!G.lockOk) pin('STUCK', 'nothing-c' + G.cycle, 'Build screen: no arrow and no line says what to do, and LOCK & ARM is refused.', ctxOf(c, opts.name), 'build');
    tapBox(ui.lock); return true;
  };
  act.st = st; return act;
}

// ---------- one journey ----------
const seen = new Map();          // line index -> {n, short, minShown}
const cardTexts = new Map();     // card text -> count
const report = [];
function journey(name, seed, opts) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP;
  // MUT='{"FEATURES":{"arrowAll":false}}' changes config values for a mutation check
  const M = JSON.parse(process.env.MUT || '{}'); for (const k in M) typeof M[k] === 'object' ? Object.assign(cfg[k], M[k]) : (cfg[k] = M[k]);
  const c = B.createGame(cfg, B.TEXT, seed); const G = c.G;
  G.tutOn = true; c.startBuild();
  const bot = makeBot(c, { skill: 'good', seed, build: ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  let upT = 0;
  let banI = '', banT = 0;
  const lit = opts.literal ? literal(c, Object.assign({ name, upT: () => upT }, opts)) : null;
  let t = 0, prevVer = -1, prevCi = 0, prevState = 'build', upI = -1, maxCycle = 1, lastCard = '', confirmLockSeen = 0;
  for (; t < (opts.cap || CAP); t += STEP) {
    if (!(lit && lit(STEP))) bot(STEP);
    c.update(STEP);
    c.input.tap = false;
    // shown line bookkeeping
    if (G.tut !== upI) {
      if (upI >= 0) {
        const s = seen.get(upI) || { n: 0, short: 0, minShown: 99, text: lineText(c, upI) }; s.n++;
        const need = wordsNeed(s.text);
        if (upT + 1e-6 < need) { s.short++; if (upT < s.minShown) s.minShown = upT; }
        seen.set(upI, s);
        const by = G.tut >= 0 ? 'replaced by "' + lineText(c, G.tut).slice(0, 40) + '"' : G.ci !== prevCi && G.state === 'room' ? 'next chamber' : c.room.version !== prevVer && G.state === 'room' ? 'room restarted' : G.state !== prevState ? 'screen changed ' + prevState + ' -> ' + G.state : (upI === 0 && c.layouts[0].np > 0) || (upI === 6 && G.testRan) ? 'step done' : 'timed out';
        const counts = upT + 1e-6 < need && by !== 'step done' && by !== 'room restarted' && !(prevState === 'build' && !lit);
        if (counts) pin('SHORT', 'line' + upI + '|' + by.slice(0, 12), '"' + s.text + '" was up ' + upT.toFixed(1) + ' s (' + by + '); a slow reader needs ' + need.toFixed(1) + ' s (' + WPS + ' words/s + ' + NOTICE + ' s).', ctxOf(c, name), 'bark strip');
        if (false) pin('SHORT', 'line' + upI, '"' + s.text + '" was up ' + upT.toFixed(1) + ' s; a slow reader needs ' + need.toFixed(1) + ' s (' + WPS + ' words/s + ' + NOTICE + ' s).', ctxOf(c, name), 'bark strip');
      }
      upI = G.tut; upT = 0;
    } else upT += STEP;
    // panel15: banners (outside the door, seen lines, guards, moved) timed like strip lines; text from TEXT[key] or TEXT.seen[seenKey]
    const bk = G.banner ? G.banner + (G.banner === 'seen' ? ':' + G.seenKey : '') : '';
    if (bk !== banI) {
      if (banI) {
        const bt = banText(banI), needB = bt ? wordsNeed(bt) : 0;
        const byB = bk ? 'replaced by banner ' + bk : G.ci !== prevCi ? 'next chamber' : G.state !== prevState ? 'screen changed ' + prevState + ' -> ' + G.state : 'timed out';
        if (!bt) pin('COVER', 'banner' + banI, 'banner "' + banI + '" has no TEXT entry the audit can read; check in the browser pass.', ctxOf(c, name), 'banner');
        else if (banT + 1e-6 < needB && !/next chamber|screen changed/.test(byB))
          pin('SHORT', 'banner' + banI + '|' + byB.slice(0, 12), 'banner "' + bt + '" was up ' + banT.toFixed(1) + ' s (' + byB + '); a slow reader needs ' + needB.toFixed(1) + ' s.', ctxOf(c, name), 'banner');
        bannersSeen.add(banI);
      }
      banI = bk; banT = 0;
    } else if (banI) banT += STEP;
    prevState = G.state; prevCi = G.ci; prevVer = c.room.version;
    // what is on screen at once
    if (G.state === 'build') {
      const la = G.tut >= 0 && G.tut < c.TAUNT0 ? TUT_ACT[G.tut] : null, aa = arrowAct(c);
      if (la && aa && la !== aa && !(la === 'pick' && aa === 'place') && !(la === 'place' && aa === 'nextRoom' && c.layouts[G.buildRoom].np > 0 && false))
        pin(TUT_ADVICE[G.tut] ? 'MIXED' : 'CONFLICT', la + '/' + aa, 'Two signals at once: the line "' + lineText(c, G.tut) + '" asks to ' + la + ', the arrow (' + ARR_NAME[G.arrow] + ') asks to ' + aa + '.', ctxOf(c, name), 'bark strip + arrow');
      let all = true; for (let i = 0; i < G.nRooms; i++) if (!c.layouts[i].np) all = false;
      if (all && G.lockOk && aa === 'nextRoom' && G.cycle === 1)
        pin('UNSAID', 'arrow-why', 'Every room has a trap and LOCK & ARM is allowed, but the arrow still sends her to the next room (cruelty ' + G.cruelty + '/' + G.budget + '). Nothing on screen gives the reason (spend ' + G.budget * cfg.LOCK_SEND_AT + ').', ctxOf(c, name), 'build/stepper ">"');
    }
    const cf = G.tut >= 0 && G.tut < c.TAUNT0 && upT < 0.25 ? claimFalse(c, G.tut) : '';
    if (cf) pin('FALSE', 'line' + G.tut + ':' + cf.slice(0, 30), '"' + lineText(c, G.tut) + '" ' + cf + '.', ctxOf(c, name), 'bark strip');
    if (G.state === 'card' && G.cardLines) { const k = G.cardLines.filter(Boolean).join(' / '); if (k !== lastCard) { cardTexts.set(k, (cardTexts.get(k) || 0) + 1); lastCard = k; if (G.choiceKind === 'lock') confirmLockSeen++; } }
    if (G.cycle > maxCycle) maxCycle = G.cycle;
    if (G.state === 'build') G.lastLockCruelty = G.cruelty + '/' + G.budget;
    if (opts.stopAfterLock && G.state === 'room') break;
    if (G.state === 'title') break;
  }
  report.push(name + ' seed ' + seed + ' (cruelty at lock ' + (G.lastLockCruelty || '-') + '): ' + t.toFixed(0) + ' s game time, reached cycle ' + maxCycle + ', ended in ' + G.state + ', lock cards ' + confirmLockSeen + (lit ? ', extra traps it took to move the arrow ' + lit.st.added + ', lock card sent it back ' + lit.st.kept + 'x' : ''));
}

journey('literal', 7, { literal: true, mode: 'follow', cap: 900 });
journey('spendAll', 9, { literal: true, mode: 'spendAll', stopAfterLock: true, cap: 400 });
journey('fourRooms', 8, { literal: true, mode: 'fourRooms', stopAfterLock: true, cap: 300 });
for (const s of [11, 12, 13]) journey('bot' + (s - 10), s, {});

// coverage: tutorial lines never shown to anyone
// lines whose trigger the headless core cannot reach: 3 (a red ghost under the pointer), 5 (fired by the drawing code on the beat)
const RENDER_ONLY = { 3: 'needs the pointer hovering a red ghost', 5: 'fired by the drawing code (index.html bark(5) in the frame)' };
for (const i in RENDER_ONLY) if (!seen.has(+i)) pin('COVER', 'line' + i, '"' + T['tut' + (+i + 1)] + '": not reachable headless (' + RENDER_ONLY[i] + '); check in the browser pass.', { scene: 'all', node: 'bark strip', state: { build: sha } });
for (let i = 0; i < 14; i++) if (!seen.has(i) && !RENDER_ONLY[i]) pin('UNSEEN', 'line' + i, '"' + T['tut' + (i + 1)] + '" was never shown in any journey: either unreachable or its trigger never fires.', { scene: 'all', node: 'bark strip', state: { build: sha } });
// static: buttons a line names must exist with that label
const labels = [T.testBtn, T.lock, T.tools && T.tools.erase, T.slash, T.dash].filter(Boolean).map((s) => s.toUpperCase());
for (let i = 1; i <= 14; i++) { const s = T['tut' + i]; const m = s.match(/\b(?:Tap|Press|Click)\s+([A-Z][A-Z &]+[A-Z]|Remove)\b/); if (m && !labels.includes(m[1].toUpperCase())) pin('LABEL', 'tut' + i, '"' + s + '" names "' + m[1] + '", which is no button label.', { scene: 'all', node: 'bark strip', state: { build: sha } }); }

fs.mkdirSync(path.join(OUT, 'notes'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'notes', 'notes.json'), JSON.stringify({ version: 1, notes }, null, 1));
const cov = [...seen.keys()].filter((i) => i < 14).length;
const lines = ['# Instruction audit, build ' + sha, '', 'Journeys:', ...report.map((r) => '- ' + r), '',
  'Tutorial lines shown: ' + cov + ' of 14. Notes: ' + notes.length + '.', '',
  '## Lines shown (times shown, times cut short, shortest up)', ...[...seen.entries()].sort((a, b) => a[0] - b[0]).map(([i, s]) => '- ' + i + ' x' + s.n + ', short ' + s.short + (s.short ? ', ' + s.minShown.toFixed(1) + ' s' : '') + ': ' + s.text),
  '', '## Card texts seen', ...[...cardTexts.entries()].map(([k, n]) => '- x' + n + ': ' + k)];
lines.push('', 'Banners shown (panel15): ' + [...bannersSeen].sort().join(', '));
fs.writeFileSync(path.join(OUT, 'SUMMARY.md'), lines.join('\n') + '\n');
console.log('build ' + sha + ' | ' + report.join(' | ') + ' | lines ' + cov + '/14 | notes ' + notes.length);
for (const n of notes) console.log('#' + n.id + ' ' + n.text.slice(0, 170) + (n.context.seen > 1 ? ' (x' + n.context.seen + ')' : ''));

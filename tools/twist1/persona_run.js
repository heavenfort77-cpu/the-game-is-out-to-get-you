#!/usr/bin/env node
// twist1 persona run: plays cycle 1 headless, records every text the game shows after LOCK & ARM (bark strip, banner, card)
// with its real time on screen and whether Kaymuse was under attack, then asks for each player type which lessons it could
// have taken. Usage: node persona_run.js <abs index.html> <out dir>
'use strict';
const fs = require('fs'), path = require('path');
const FILE = process.argv[2], OUT = process.argv[3] || 'persona_out';
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(path.join(path.dirname(FILE), 'tests/bot.js'));
const sha = require('crypto').createHash('sha256').update(html).digest('hex').slice(0, 12);
const STEP = 1 / 60, T = B.TEXT;
const scripts = JSON.parse(fs.readFileSync(path.join(path.dirname(FILE), 'assets/scene/ambush_scripts.json'), 'utf8'));

// ---------- lessons each text carries: [item, word index where the lesson is complete, kind] ----------
// kind: plain = said to the player ("your traps", "Press SLASH"); voice = Kaymuse's "my" or the Hero's sneer, the player has to
// work out that it means his own build; third = told about Kaymuse in the third person
const LESSONS = [
  [/^Walk to the door\. My own dungeon/, [['GOAL', 4, 'plain'], ['HERS', 7, 'voice']]],
  [/^Press SLASH/, [['SLASH', 2, 'plain']]],
  [/^Press DASH/, [['DASH', 2, 'plain']]],
  [/^Fire comes from behind/, [['FIRE', 4, 'plain']]],
  [/^The door opens on the beat/, [['BEAT', 6, 'plain']]],
  [/^The door is locked/, [['GUARDS', 11, 'plain']]],
  [/^Guards first\. Then the door/, [['GUARDS', 5, 'plain']]],
  [/^The Hero moved your traps/, [['HERS', 5, 'plain'], ['MOVED', 9, 'plain']]],
  [/^He throws Kaymuse down her own pit/, [['HERS', 7, 'third'], ['MOVED', 10, 'third'], ['GOAL', 12, 'plain']]],
  [/Your cruelty taught me a trick/, [['WHY', 8, 'voice']]],
  [/You left gaps\. I filled them/, [['MOVED', 6, 'voice']]],
  [/^The crueller my dungeon/, [['HERS', 4, 'voice'], ['WHY', 8, 'voice']]],
  [/^Your imps don't recognise you/, [['HERS', 8, 'voice']]],
  [/^Your own Imps/, [['HERS', 3, 'plain']]],
  [/Shoves you into your own traps/, [['HERS', 9, 'plain']]],
  [/your grid glows|Killed by: /, [['HERS', 12, 'plain']]],
  [/^His spikes glow/, [['MOVED', 2, 'voice']]],
  [/^\[bladeFed picture\]/, [['WHY', 0, 'picture']]],
  // voice1: Kaymuse's spoken lines (ids as FE.VOICE); word index where the lesson is complete; kinds as for text
  [/^\[voice:what\]/, [['HERS', 3, 'voice']]],
  [/^\[voice:why\]/, [['WHY', 5, 'voice']]],
  [/^\[voice:moved\]/, [['MOVED', 3, 'plain']]],
  [/^\[voice:slash/, [['SLASH', 4, 'plain']]],
  [/^\[voice:fire\]/, [['FIRE', 4, 'plain']]],
  [/^\[voice:guards\]/, [['GUARDS', 5, 'plain']]],
  [/^\[voice:cruel\]/, [['HERS', 4, 'voice'], ['WHY', 8, 'voice']]],
  // gate1: the Hero's lines (plain: you / your) and the gate's banners
  [/^\[voice:h1\]/, [['HERS', 8, 'plain'], ['MOVED', 11, 'plain']]],
  [/^\[voice:h2\]/, [['WHY', 10, 'plain']]],
  [/^\[voice:h3\]/, [['GOAL', 5, 'plain']]],
  [/^Your dungeon\. Your traps\. The Hero moved them/, [['HERS', 4, 'plain'], ['MOVED', 8, 'plain'], ['GOAL', 13, 'plain']]],
  [/^Every point of Cruelty you spent/, [['WHY', 10, 'plain']]],
  [/^The door is sealed\. SLASH/, [['SLASH', 6, 'plain']]],
  [/Corrupted\. Now that toy answers to me/, [['HERS', 6, 'voice'], ['MOVED', 12, 'voice']]]
];
const ITEMS = ['HERS', 'MOVED', 'WHY', 'GOAL', 'SLASH', 'DASH', 'BEAT', 'GUARDS', 'FIRE'];
function lessonsOf(text) { for (const [re, l] of LESSONS) if (re.test(text)) return l; return []; }
const words = (s) => String(s).split(/\s+/).filter(Boolean).length;

// ---------- record one cycle-1 journey ----------
function record(seed, skill, mute) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP;
  const M = JSON.parse(process.env.MUT || '{}'); for (const k in M) typeof M[k] === 'object' ? Object.assign(cfg[k], M[k]) : (cfg[k] = M[k]);
  const c = B.createGame(cfg, B.TEXT, seed), G = c.G, p = c.player;
  G.tutOn = true; c.startBuild();
  const bot = makeBot(c, { skill, seed, build: ['spike', 'turret', 'skeleton', 'tar'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  const ex = [], dens = { t: 0, two: 0, none: 0 };
  const open = { bark: null, banner: null, card: null };
  let t = 0, tClimb = -1, lastHearts = G.hearts, hitT = -9, deaths = 0, maxCi = 0, ciT = [], lastBanN = -1, stuck = 0, prevCi = -1;
  const lineText = (i) => i < c.TAUNT0 ? T['tut' + (i + 1)] : (G.tauntTx && G.tauntTx[i - c.TAUNT0]) || '';
  const banText = (k) => k === 'seen' ? (T.seen && T.seen[G.seenKey]) || '' : typeof T[k] === 'string' ? T[k] : k === 'guards' ? (T.guardBanner || '') : k === 'crumble' ? (T.crumbleBanner || '') : (T.remixBan && (typeof T.remixBan === 'string' ? T.remixBan : T.remixBan[k])) || ('[' + k + ']');
  const pressure = () => {
    if (t - hitT < 1.5) return true;
    const nr = 64 * 64;
    for (const e of c.enemies) if (e.on && e.side !== 'yours' && (e.x - p.x) ** 2 + (e.y - p.y) ** 2 < nr) return true;
    for (const o of c.shots) if (o.on && (o.x - p.x) ** 2 + (o.y - p.y) ** 2 < nr) return true;
    return false;
  };
  const start = (ch, text, extra) => { open[ch] = Object.assign({ ch, text, t0: t - tClimb, up: 0, calm: 0, alone: 0, ci: G.ci + 1 - (G.gateOn ? 1 : 0), kind: G.state === 'room' ? c.room.kind : G.state }, extra); };
  const stop = (ch) => { if (open[ch]) { if (open[ch].text) ex.push(open[ch]); open[ch] = null; } };
  let curBark = -1, curBan = '', curCard = '';
  for (; t < 900; t += STEP) {
    bot(STEP);
    if (mute && G.state === 'room') { if (mute.dash) c.input.dash = false; if (mute.slash) c.input.slash = false; }
    c.update(STEP); c.input.tap = false;
    if (G.cycle > 1 || G.state === 'title') break;
    const climbing = G.state === 'room' || (tClimb >= 0 && G.state === 'card');
    if (tClimb < 0 && G.state === 'room') tClimb = t;
    if (tClimb < 0) continue;
    if (G.hearts < lastHearts) hitT = t; lastHearts = G.hearts; deaths = G.stats.deaths + G.stats.bossDeaths;
    if (G.ci !== prevCi) { ciT.push([G.ci + 1 - (G.gateOn ? 1 : 0), c.room.kind, +(t - tClimb).toFixed(1)]); prevCi = G.ci; }
    if (G.ci > maxCi) maxCi = G.ci;
    // bark strip
    const bi = G.state === 'room' ? G.tut : -1;
    if (bi !== curBark) { stop('bark'); curBark = bi; if (bi >= 0) start('bark', lineText(bi), { idx: bi }); }
    // banner
    const bk = G.state === 'room' && G.bannerT > 0 ? G.banner + ':' + (G.banner === 'seen' ? G.seenKey : '') + ':' + G.ci : '';
    if (bk !== curBan) { stop('banner'); curBan = bk; if (bk) start('banner', banText(G.banner), { key: G.banner }); }
    // card
    const ck = G.state === 'card' && G.cardLines ? G.cardLines.filter(Boolean).join(' / ') : '';
    if (ck !== curCard) { stop('card'); curCard = ck; if (ck) start('card', ck, { min: cfg.CARD_MIN }); }
    const pr = G.state === 'room' && pressure();
    const n = (open.bark ? 1 : 0) + (open.banner ? 1 : 0);
    for (const ch of ['bark', 'banner', 'card']) if (open[ch]) { open[ch].up += STEP; if (!pr) open[ch].calm += STEP; if (ch === 'card' || n === 1) open[ch].alone += STEP; }
    if (G.state === 'room' && G.ci === (G.gateOn ? 1 : 0) && c.room.t < 15) { dens.t += STEP; if (n === 2) dens.two += STEP; if (n === 0) dens.none += STEP; }
  }
  stop('bark'); stop('banner'); stop('card');
  return { seed, skill, mute, ex, dens, deaths, maxCi: maxCi + 1 - (G.gateOn ? 1 : 0), total: G.chamberCount - (G.gateOn ? 1 : 0), ciT, done: G.cycle > 1, t: +(t - tClimb).toFixed(0), state: G.state };
}

// ---------- the cutscene before chamber 1 (browser only; times from the script data and CONFIG.SCENE.TURN, not run here) ----------
function sceneExposures() {
  const s = scripts.scripts.blue, out = [];
  for (const st of s.steps) if (st.do === 'say') out.push({ ch: 'scene', text: st.text.join(' '), t0: st.t - 99, up: st.for, calm: st.for, alone: st.for, ci: 0, kind: 'ambush scene' });
  const turnT = (B.CONFIG.SCENE && B.CONFIG.SCENE.TURN && B.CONFIG.SCENE.TURN.T) || 5.4;
  out.push({ ch: 'scene', text: scripts.captions[0], t0: -turnT, up: turnT, calm: turnT, alone: 0, ci: 0, kind: 'turn scene (caption over 8 flying traps, x2 stamp, iris)', busy: true });
  // why1 bladeFed: a picture, no words: from the first pip landing to full black (times from CONFIG.SCENE.TURN and .BLADE, 8 traps shown)
  if (PIC.on) out.push({ ch: 'pic', text: '[bladeFed picture]', t0: -turnT + PIC.from, up: PIC.to - PIC.from, calm: PIC.to - PIC.from, alone: 0, ci: 0, kind: 'picture: her spent Cruelty flies into her slash' });
  return out;
}

// why1: pictures. A picture lands for a type that watches the turn scene when it has LOOK s free of reading in its window; readers who
// read one thing at a time read the caption first (notice + words / wps from the scene's start). MODEL: says seen, not understood.
const PIC = (() => { const SCN = B.CONFIG.SCENE || {}, TU = SCN.TURN || {}, BL = SCN.BLADE, M = JSON.parse(process.env.MUT || '{}');
  const on = !!(BL && ((M.FEATURES && M.FEATURES.bladeFed !== undefined) ? M.FEATURES.bladeFed : (B.CONFIG.FEATURES && B.CONFIG.FEATURES.bladeFed)));
  if (!on) return { on: false };
  const stamp = TU.START + (TU.MAX - 1) * TU.STEP + TU.FLY + TU.STAMP;
  return { on: true, from: stamp + BL.AT + BL.FLY, to: TU.T - 0.12, look: 1.0, words: words(scripts.captions[0]) }; })();

// voice1: the voice, a channel with no reading. The game says line k when the text it is tied to shows (new player's first climb, as in
// the shell's voTick), one line at a time in order; lengths from voice/durations.json. MODEL: every type has sound on (owner 2026-12-13:
// sound-off players rely on text and pictures); a spoken line lands if the type accepts its wording (hear, else kinds, else all) and,
// for the turn scene's lines, does not skip the scene. Speech needs no free eyes and is not cut by a second text.
const VOX = (() => { const M = JSON.parse(process.env.MUT || '{}'), on = !!((M.FEATURES && M.FEATURES.voice !== undefined) ? M.FEATURES.voice : (B.CONFIG.FEATURES && B.CONFIG.FEATURES.voice));
  if (!on || !B.CONFIG.FE || !B.CONFIG.FE.VOICE) return { on: false };
  let dur = {}; try { dur = JSON.parse(fs.readFileSync(path.join(path.dirname(FILE), 'voice/durations.json'), 'utf8')); } catch (err) { /* no lengths: 3 s each */ }
  return { on: true, dur, text: { what: 'My own dungeon. My own traps.', why: 'All that cruelty... my blade now.', moved: 'He moved them. Same room, new places.',
    slash_key: 'Slash! E, or click.', slash2_key: 'Slash them. E, or click. Now.', fire: 'Fire behind me. Move.', guards: 'Guards first. Then the door.',
    cruel: 'The crueller my dungeon, the harder I slash.', h1: 'Welcome home, Demon Lord. Your dungeon. Your traps. I moved them.',
    h2: 'Every point of cruelty you spent... is in your blade now. Use it.', h3: 'Go on. Through that door. Climb your own cruelty.' } }; })();
function voiceExposures(ex) {
  if (!VOX.on) return [];
  const want = [], said = {};
  const turnT = (B.CONFIG.SCENE && B.CONFIG.SCENE.TURN && B.CONFIG.SCENE.TURN.T) || 5.4;
  want.push({ k: 'what', t: -turnT + (B.CONFIG.SCENE.TURN.START - 0.5), scene: true });
  const gate = ex.some((e) => e.ch === 'banner' && /^Your dungeon\. Your traps\./.test(e.text));
  if (PIC.on && !gate) want.push({ k: 'why', t: -turnT + PIC.from, scene: true });
  let slashN = 0;
  for (const e of ex) {
    const x = e.text;
    if (e.ch === 'banner' && /^Your dungeon\. Your traps\./.test(x)) want.push({ k: 'h1', t: e.t0, ci: e.ci, once: true });
    else if (e.ch === 'banner' && /^Every point of Cruelty you spent/.test(x)) want.push({ k: 'h2', t: e.t0, ci: e.ci, once: true });
    else if ((e.ch === 'banner' && /^The door is sealed/.test(x)) || (e.ch === 'bark' && /^Press SLASH/.test(x))) {
      want.push({ k: slashN++ ? 'slash2_key' : 'slash_key', t: e.t0, ci: e.ci });
      // the Hero's "through that door" as the seal breaks (the bot breaks it at once; a person a little later)
      if (/^The door is sealed/.test(x)) want.push({ k: 'h3', t: e.t0 + 0.1, ci: e.ci, once: true });
    }
    else if (e.ch === 'bark' && /^Fire comes from behind/.test(x)) want.push({ k: 'fire', t: e.t0, ci: e.ci, once: true });
    else if (/^The door is locked|^Guards first/.test(x)) want.push({ k: 'guards', t: e.t0, ci: e.ci, once: true });
    else if (e.ch === 'banner' && /^The Hero moved your traps/.test(x)) want.push({ k: 'moved', t: e.t0, ci: e.ci, once: true });
    else if (/^The crueller my dungeon/.test(x)) want.push({ k: 'cruel', t: e.t0, ci: e.ci, once: true });
  }
  want.sort((a, b) => a.t - b.t);
  const out = []; let end = -1e9;
  for (const w of want) {
    if (w.once && said[w.k]) continue; said[w.k] = 1;
    const t0 = Math.max(w.t, end), d = VOX.dur[w.k] || VOX.dur['kay_' + w.k] || VOX.dur['hero_' + w.k] || 3; end = t0 + d;
    out.push({ ch: 'voice', text: '[voice:' + w.k + '] ' + VOX.text[w.k], t0, up: d, calm: d, alone: d, ci: w.ci || 0, kind: 'spoken', scene: !!w.scene });
  }
  return out;
}

// ---------- player types (sources: PERSONAS.md) ----------
// wps words/s; notice s before reading starts; ch which channels are read; pressure reads while under attack; multi reads two
// texts that are up together; kinds which wording lands; gloss reads only the first N words; need exposures of HERS before it sticks
const P = {
  careful:   { say: 'reads every word, 3 words/s', wps: 3, notice: 0.4, ch: 'bark banner card scene', pressure: true, multi: true, kinds: 'plain voice third', need: 1 },
  overload:  { say: 'reads, but one thing at a time and not while being hit', wps: 3, notice: 0.4, ch: 'bark banner card scene', pressure: false, multi: false, kinds: 'plain voice third', need: 1 },
  skipper:   { say: 'reads no instruction text at all', wps: 0, notice: 0, ch: '', pressure: false, multi: false, kinds: '', need: 1 },
  masher:    { skipScene: true, say: 'presses everything, confirms cards at once, reads only what sits still in calm', wps: 4, notice: 1.0, ch: 'banner', pressure: false, multi: false, kinds: 'plain', gloss: 4, need: 1 },
  glosser:   { say: 'reads the first 4 words of each text', wps: 4, notice: 0.4, ch: 'bark banner card scene', pressure: false, multi: true, kinds: 'plain voice third', gloss: 4, need: 1 },
  nongamer:  { say: 'new to games: slow, eyes on the keys, takes text literally', wps: 2.5, notice: 1.0, ch: 'bark banner card scene', pressure: false, multi: false, kinds: 'plain', need: 1 },
  esl:       { say: 'English is a second language: 1.8 words/s, jokes and sneers do not land', wps: 1.8, notice: 0.4, ch: 'bark banner card scene', pressure: false, multi: false, kinds: 'plain third', need: 1 },
  jamrater:  { skipScene: true, say: 'rates 30 games tonight: fast reader, skips cutscenes and cards, leaves after 2 deaths', wps: 4, notice: 0.4, ch: 'bark banner', pressure: false, multi: false, kinds: 'plain voice', need: 1, quitDeaths: 2 },
  veteran:   { say: 'tower-defence player: sure the traps are for the Hero, needs it said plainly twice', wps: 4, notice: 0.4, ch: 'bark banner card scene', pressure: true, multi: true, kinds: 'plain', need: 2 },
  storyfan:  { say: 'watches the cutscene, treats the talk in play as flavour', wps: 3, notice: 0.4, ch: 'banner card scene', pressure: false, multi: false, kinds: 'plain voice third', need: 1 },
  phone:     { say: 'on a phone: thumbs on the sticks, small strip, never reads under attack', wps: 3, notice: 1.0, ch: 'bark banner card scene', pressure: false, multi: false, kinds: 'plain voice third', need: 1 }
};

let FIRST = 'banner';
function takes(pp, e, wordIdx, kind) {
  if (e.ch === 'voice') {
    if (e.scene && pp.skipScene) return 'skips the scene';
    const hk = pp.hear || pp.kinds || 'plain voice third';
    return hk.includes(kind) ? '' : 'wording heard (' + kind + ')';
  }
  if (e.ch === 'pic') {
    if (pp.skipScene) return 'skips the scene';
    const readEnd = pp.multi || !pp.wps || !pp.ch.includes('scene') ? 0 : pp.notice + Math.min(PIC.words, pp.gloss || 99) / pp.wps;
    const free = PIC.to - Math.max(PIC.from, readEnd);
    return free + 1e-6 >= PIC.look ? '' : 'reading the caption: ' + Math.max(0, free).toFixed(1) + ' s free of ' + (PIC.to - PIC.from).toFixed(1);
  }
  if (!pp.ch.includes(e.ch) || !pp.kinds.includes(kind)) return pp.ch.includes(e.ch) ? 'wording (' + kind + ')' : 'does not read ' + e.ch;
  if (pp.gloss && wordIdx > pp.gloss) return 'past word ' + pp.gloss;
  if (e.ch === 'scene' && e.busy && !pp.multi) return 'watching the traps fly';
  let avail = e.up;
  if (!pp.pressure) avail = Math.min(avail, e.calm);
  if (!pp.multi && e.ch !== FIRST) avail = Math.min(avail, e.alone);
  const need = pp.notice + wordIdx / pp.wps;
  if (avail + 1e-6 >= need) return '';
  return 'needs ' + need.toFixed(1) + ' s, had ' + avail.toFixed(1) + (avail < e.up - 0.05 ? ' of ' + e.up.toFixed(1) + (e.calm < e.up - 0.05 ? ' (under attack)' : ' (two texts up)') : '');
}

function judge(pp, run) {
  const all = sceneExposures().concat(run.ex, voiceExposures(run.ex)).sort((a, b) => a.t0 - b.t0);
  const got = {}, cnt = {}, misses = {};
  let deaths = 0;
  for (const e of all) {
    if (e.ch === 'card' && /died/i.test(e.text)) { deaths++; if (pp.quitDeaths && deaths >= pp.quitDeaths) { got.QUIT = e.t0; break; } }
    for (const [item, wi, kind] of lessonsOf(e.text)) {
      if (got[item] !== undefined) continue;
      const why = takes(pp, e, wi, kind);
      if (why === '') { cnt[item] = (cnt[item] || 0) + 1; if (cnt[item] >= (item === 'HERS' ? pp.need : 1)) got[item] = { t: e.t0, ci: e.ci, by: e.ch + ': ' + e.text.slice(0, 44) }; }
      else (misses[item] = misses[item] || []).push({ ci: e.ci, ch: e.ch, text: e.text.slice(0, 40), why });
    }
  }
  return { got, misses };
}

// ---------- run ----------
fs.mkdirSync(OUT, { recursive: true });
const runs = [record(21, 'mid'), record(22, 'weak'), record(23, 'mid')];
const lines = ['# twist1 persona run, build ' + sha, ''];
lines.push('## Journeys (cycle 1, tutorial on)');
for (const r of runs) lines.push('- seed ' + r.seed + ' bot ' + r.skill + ': ' + r.t + ' s of climb, reached chamber ' + r.maxCi + ' of ' + r.total + ', deaths ' + r.deaths + ', ' + (r.done ? 'throne retaken' : 'ended in ' + r.state));
// exposure table for the first journey: every text that carries a lesson
lines.push('', '## Every text that carries a lesson, seed 21 (t = s after chamber 1 starts; calm = s not under attack; alone = s with no other text up)');
lines.push('| t | chamber | where | text | up | calm | alone | words | lesson |', '|---|---|---|---|---|---|---|---|---|');
for (const e of sceneExposures().concat(runs[0].ex)) { const l = lessonsOf(e.text); if (!l.length) continue; lines.push('| ' + e.t0.toFixed(1) + ' | ' + e.ci + ' ' + e.kind + ' | ' + e.ch + ' | ' + e.text.slice(0, 70) + ' | ' + e.up.toFixed(1) + ' | ' + e.calm.toFixed(1) + ' | ' + e.alone.toFixed(1) + ' | ' + words(e.text) + ' | ' + l.map((x) => x[0] + ':' + x[2]).join(' ') + ' |'); }
// how often each HERS / MOVED text shows over all journeys
const freq = {};
for (const r of runs) for (const e of r.ex) for (const [item] of lessonsOf(e.text)) if (item === 'HERS' || item === 'MOVED') { const k = e.ch + ': ' + e.text.slice(0, 50); const f = freq[k] = freq[k] || { n: 0, up: 0, calm: 0, alone: 0 }; f.n++; f.up += e.up; f.calm += e.calm; f.alone += e.alone; }
lines.push('', '## Texts that say the traps are hers or were changed: times shown in 3 journeys, mean s up / calm / alone');
for (const k in freq) { const f = freq[k]; lines.push('- x' + f.n + ' ' + k + ': ' + (f.up / f.n).toFixed(1) + ' / ' + (f.calm / f.n).toFixed(1) + ' / ' + (f.alone / f.n).toFixed(1)); }
lines.push('', '## Chamber 1, first 15 s: how much text');
for (const r of runs) { const e1 = r.ex.filter((e) => e.ci === 1 && e.t0 < 15 && e.ch !== 'card'); lines.push('- seed ' + r.seed + ': ' + e1.length + ' texts (' + e1.filter((e) => e.ch === 'banner').length + ' banners, ' + e1.filter((e) => e.ch === 'bark').length + ' strip lines), ' + e1.reduce((a, e) => a + words(e.text), 0) + ' words; two texts up at once ' + r.dens.two.toFixed(1) + ' s, one ' + (r.dens.t - r.dens.two - r.dens.none).toFixed(1) + ' s, none ' + r.dens.none.toFixed(1) + ' s; chamber 1 lasted ' + ((r.ciT[1] || [0, 0, r.t])[2]) + ' s; order: ' + e1.filter((e) => e.ch === 'bark').map((e) => (lessonsOf(e.text)[0] || ['taunt'])[0]).join(' > ')); }
// persona verdicts
const verdict = {};
for (const first of ['banner', 'bark']) {
FIRST = first;
lines.push('', '## Player types, when two texts are up the one-at-a-time readers look at the ' + (first === 'banner' ? 'banner (top)' : 'strip (her line)') + ' first: when each lesson first lands (chamber, s after the climb starts), per journey');
lines.push('| player | ' + ITEMS.join(' | ') + ' |', '|---|' + ITEMS.map(() => '---').join('|') + '|');
for (const name in P) {
  const cells = ITEMS.map((it) => runs.map((r) => { const j = judge(P[name], r); const g = j.got[it]; return g ? 'c' + g.ci + ' ' + g.t.toFixed(0) + 's' : 'never'; }).join(' / '));
  lines.push('| ' + name + ' | ' + cells.join(' | ') + ' |');
  verdict[name] = runs.map((r) => judge(P[name], r));
}
}
FIRST = 'banner';
for (const name in P) verdict[name] = runs.map((r) => judge(P[name], r));
lines.push('', '## Why HERS was missed, per player type (seed 21, first 6 misses)');
for (const name in P) { const m = verdict[name][0].misses.HERS || []; lines.push('- ' + name + ' (' + P[name].say + '): ' + (verdict[name][0].got.HERS ? 'landed c' + verdict[name][0].got.HERS.ci + ' via ' + verdict[name][0].got.HERS.by + '. Before that: ' : 'NEVER. ') + m.slice(0, 6).map((x) => 'c' + x.ci + ' ' + x.ch + ' "' + x.text + '": ' + x.why).join('; ')); }
// what not knowing a control costs: the same bot with one input removed
lines.push('', '## A player who never learned a control (same bot, that input removed)');
for (const [nm, mu, sk] of [['knows all, mid', null, 'mid'], ['never dashes, mid', { dash: 1 }, 'mid'], ['never slashes, mid', { slash: 1 }, 'mid'], ['neither, weak', { dash: 1, slash: 1 }, 'weak']]) {
  const rs = [21, 22, 23].map((s) => record(s, sk, mu));
  lines.push('- ' + nm + ': ' + rs.map((r) => 'chamber ' + r.maxCi + '/' + r.total + ' deaths ' + r.deaths + (r.done ? ' done' : ' stuck in ' + r.state + ' at ' + r.t + ' s')).join(' | '));
}
fs.writeFileSync(path.join(OUT, 'PERSONA_RUN.md'), lines.join('\n') + '\n');
fs.writeFileSync(path.join(OUT, 'exposures.json'), JSON.stringify(runs.map((r) => ({ seed: r.seed, skill: r.skill, ciT: r.ciT, ex: r.ex })), null, 1));
console.log(lines.join('\n'));

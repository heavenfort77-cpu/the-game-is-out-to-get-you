#!/usr/bin/env node
// twist1 checks (owner 2026-12-13 14:13 "b. and d. and c."): each fix passes with its switch on and its mark fails with the switch off.
// Usage: node tests/twist1_checks.js index.html
'use strict';
const fs = require('fs'), path = require('path');
const FILE = path.resolve(process.argv[2] || 'index.html');
const html = fs.readFileSync(FILE, 'utf8');
const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
const { makeBot } = require(path.join(path.dirname(FILE), 'tests/bot.js'));
const STEP = 1 / 60, cfg0 = B.CONFIG;
let pass = 0, total = 0;
function check(name, ok, detail) { total++; if (ok) pass++; console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '\n     ' + detail)); }

// plays to the first step of chamber 1 with the game's bot, then hands the game back
function toChamber1(seed, off) {
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP;
  // gate1 (2026-12-13): chamber 1 tested directly; the gate before it is tested in gate1_checks.js
  if (cfg.FEATURES) cfg.FEATURES.gate = false;
  if (off) cfg.FEATURES[off] = false;
  const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = true; c.startBuild();
  const bot = makeBot(c, { skill: 'mid', seed, build: ['spike', 'turret', 'skeleton', 'tar'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  for (let t = 0; t < 300 && c.G.state !== 'room'; t += STEP) { bot(STEP); c.update(STEP); c.input.tap = false; }
  return { c, cfg, bot };
}
// she stands still and cannot die: what the game shows a player who does nothing
function idle(c, cfg, secs, each) {
  for (let t = 0; t < secs; t += STEP) { c.player.inv = 99; c.G.hearts = cfg.HEARTS; c.update(STEP); c.input.tap = false; each(t); }
}

// B twistHold
function holdRun(off) {
  const { c, cfg } = toChamber1(31, off), G = c.G;
  let up = 0, other = 0, stripBad = 0;
  idle(c, cfg, 12, () => { if (G.banner === 'moved' && G.bannerT > 0) { up += STEP; if (G.tut >= 0 && G.tut !== 9) stripBad += STEP; } else if (G.bannerT > 0 && up < 4) other += STEP; });
  return { up, other, stripBad, max: cfg.TWIST.HOLD_MAX, min: cfg.TWIST.HOLD_MIN };
}
function walkRun(off) {
  const { c, cfg, bot } = toChamber1(31, off), G = c.G;
  let up = 0;
  for (let t = 0; t < 12 && G.ci === 0; t += STEP) { bot(STEP); c.player.inv = 99; G.hearts = cfg.HEARTS; c.update(STEP); c.input.tap = false; if (G.banner === 'moved' && G.bannerT > 0) up += STEP; }
  return up;
}
{
  const a = holdRun(null), w = walkRun(null), o = holdRun('twistHold');
  check('B twistHold: a player who stands still keeps "The Hero moved your traps" for HOLD_MAX (' + a.up.toFixed(1) + ' s), no other banner cuts in, the strip shows only SLASH under it; a walking player keeps it at least HOLD_MIN (' + w.toFixed(1) + ' s)',
    Math.abs(a.up - a.max) < 0.1 && a.other === 0 && a.stripBad === 0 && w >= a.min - 0.05 && w < a.max, JSON.stringify(a) + ' walk ' + w);
  check('B twistHold off: the banner is back to BANNER_TIME (' + o.up.toFixed(1) + ' s)', Math.abs(o.up - B.CONFIG.BANNER_TIME) < 0.1, JSON.stringify(o));
}

// C slashFirst
function slashRun(off) {
  const { c, cfg } = toChamber1(31, off), G = c.G;
  // returns = times the SLASH line came back while guards still lock the door; gap = longest wait from its leaving to its return
  let shows = 0, returns = 0, prev = -1, firstSlash = -1, firstGuard = -1, after = 0, slashed = false, left = -1, gap = 0, bothGuard = 0;
  idle(c, cfg, 60, (t) => {
    if (G.tut !== prev) {
      if (prev === 9) left = t;
      if (G.tut === 9) { shows++; if (firstSlash < 0) firstSlash = t; else if (!slashed && c.room.guards > 0) { returns++; gap = Math.max(gap, t - left); } if (slashed) after++; }
      if (G.tut === 13 && firstGuard < 0) firstGuard = t;
      prev = G.tut;
    }
    if (G.banner === 'guards' && G.bannerT > 0) bothGuard += STEP;
    if (t >= 40 && !slashed) { c.input.slash = true; slashed = true; }
  });
  return { shows, returns, gap: +gap.toFixed(1), firstSlash: +firstSlash.toFixed(1), firstGuard: +firstGuard.toFixed(1), after, bothGuard: +bothGuard.toFixed(1), limit: cfg.TWIST.SLASH_EVERY + cfg.TWIST.C1_MIN + 0.2 };
}
{
  // panel15 readAll (owner 2026-12-15): one line lasts C1_MIN or, if longer, a slow reader's time for the SLASH line
  const oneLine = Math.max(cfg0.TWIST.C1_MIN, cfg0.FEATURES.readAll ? cfg0.TUT.READ_N + B.TEXT.tut10.split(' ').length / cfg0.TUT.READ_WPS : 0);
  const a = slashRun(null), o = slashRun('slashFirst');
  check('C slashFirst: for a player who never slashes the SLASH line returns while guards lock the door (' + a.returns + ' return, wait ' + a.gap + ' s, limit SLASH_EVERY + one line = ' + a.limit.toFixed(1) + ' s); the locked-door line is the next line after it (' + a.firstSlash + ' s, then ' + a.firstGuard + ' s) the "Guards first" banner still shows after the held banner (owner 2026-12-03 00:50, ' + a.bothGuard + ' s); after her first slash it does not return',
    a.returns >= 1 && a.gap <= a.limit && a.firstSlash >= 0 && a.firstGuard > a.firstSlash && a.firstGuard - a.firstSlash <= oneLine + 0.2 && Math.abs(a.bothGuard - cfg0.BANNER_TIME) < 0.1 && a.after === 0, JSON.stringify(a));
  check('C slashFirst off: the SLASH line never returns (' + o.returns + ') and the locked-door line is no longer next after it', o.returns === 0 && !(o.firstGuard > o.firstSlash && o.firstGuard - o.firstSlash <= cfg0.TWIST.C1_MIN + 0.2), JSON.stringify(o));
}

// D lessLessons
function lessRun(off) {
  const { c, cfg, bot } = toChamber1(21, off), G = c.G;
  const c1 = new Set(); let c1seen = 0, prev = -1, prevBan = 0, worstT = 0, worstS = 0, rt = 0, rs = 0, lastCi = -1, lastVer = -1, dashCi = -1;
  for (let t = 0; t < 900 && G.cycle === 1; t += STEP) {
    bot(STEP); c.update(STEP); c.input.tap = false;
    if (G.state !== 'room') continue;
    if (G.ci !== lastCi || c.room.version !== lastVer) { lastCi = G.ci; lastVer = c.room.version; rt = 0; rs = 0; prev = -1; }
    if (G.tut !== prev) { if (G.tut >= 0) { if (G.ci === 0) c1.add(G.tut); if (G.tut === 10 && dashCi < 0) dashCi = G.ci; if (G.tut >= c.TAUNT0 && G.tut !== c.T_SPIKE) { rt++; if (rt > worstT) worstT = rt; } } prev = G.tut; }
    if (G.bannerN !== prevBan) { prevBan = G.bannerN; if (G.banner === 'seen' && G.bannerT > 0) { if (G.ci === 0) c1seen++; rs++; if (rs > worstS) worstS = rs; } }
  }
  return { c1: [...c1].sort((a, b) => a - b), c1seen, worstT, worstS, dashCi, done: G.cycle > 1 };
}
{
  const a = lessRun(null), o = lessRun('lessLessons');
  const okSet = a.c1.every((i) => [8, 9, 11, 12, 13].includes(i));
  check('D lessLessons: chamber 1 strip shows only walk, slash, fire, door, guards (lines ' + a.c1.join(',') + '), no first-sight banner there; later chambers get at most ' + B.CONFIG.TWIST.TAUNTS_PER_ROOM + ' taunt and ' + B.CONFIG.TWIST.SEEN_PER_ROOM + ' first-sight banner each (worst ' + a.worstT + ', ' + a.worstS + '); DASH is taught from chamber 2 (chamber ' + (a.dashCi + 1) + '); the bot still retakes the throne',
    okSet && a.c1seen === 0 && a.worstT <= B.CONFIG.TWIST.TAUNTS_PER_ROOM && a.worstS <= B.CONFIG.TWIST.SEEN_PER_ROOM && a.dashCi >= 1 && a.done, JSON.stringify(a));
  check('D lessLessons off: chamber 1 carries the extra lines again (lines ' + o.c1.join(',') + ', first-sight banners ' + o.c1seen + ')', !o.c1.every((i) => [8, 9, 11, 12, 13].includes(i)) || o.c1seen > 0, JSON.stringify(o));
}
// D: a tutorial line cut short by the chamber change comes back
{
  const cut = (off) => { const { c } = toChamber1(31, off), G = c.G; G.barkSeen |= 1 << 11; G.tut = 11; G.tutT = 0.5; c.setupRoom(1); return (G.barkSeen >> 11) & 1; };
  check('D lessLessons: a tutorial line up 0.5 s when the chamber changes is due again (and stays spent with the switch off)', cut(null) === 0 && cut('lessLessons') === 1, cut(null) + ' ' + cut('lessLessons'));
}
// a returning player (climb part stored as done) gets none of twist1
{
  const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = STEP;
  const c = B.createGame(cfg, B.TEXT, 31), G = c.G; G.tutOn = true; G.tutDone = 3; c.startBuild();
  const bot = makeBot(c, { skill: 'mid', seed: 31, build: ['spike', 'turret', 'skeleton', 'tar'], spots: [[5, 5], [10, 3], [15, 7], [19, 4]] });
  for (let t = 0; t < 300 && G.state !== 'room'; t += STEP) { bot(STEP); c.update(STEP); c.input.tap = false; }
  let up = 0, slash = 0;
  idle(c, cfg, 12, () => { if (G.banner === 'moved' && G.bannerT > 0) up += STEP; if (G.tut === 9) slash++; });
  check('returning player (tutorial climb part already done): no held banner (' + up.toFixed(1) + ' s), no SLASH line, G.tutNew false', Math.abs(up - cfg.BANNER_TIME) < 0.1 && slash === 0 && !G.tutNew && !c.room.hold, up + ' ' + slash + ' ' + G.tutNew);
}
console.log('\n' + pass + ' of ' + total + ' twist1 checks pass');
process.exit(pass === total ? 0 : 1);

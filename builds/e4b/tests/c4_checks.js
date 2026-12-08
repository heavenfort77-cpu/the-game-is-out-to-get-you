// c4 (owner 2026-12-08 10:08 "current minion still walk into trap too much"). Headless core, called from tests/run.js:
//   1 staged (seed 3 room): a column of spikes (beat A) across the whole room between an imp and her (no route round), 8 start phases over one beat:
//     with monWait the imp is never hit by the spikes (it waits at the edge and crosses while they are down), and it still reaches her side
//     in every phase; the control with monWait off is hit at least once (the case is real).
//   2 bot play (good bot, full build, cycle 1, 12 seeds, hearts kept full): trap hits on monsters (tile traps, lantern ring, saws, tesla,
//     fire; shots left out) per monster-minute in the chambers <= 4.0 (52c8eea3 / b8: 7.4 on 24 seeds, tools/c4/minion_traps.js).
// Both FAIL on the b8 build (no monWait: the imp walks into the spikes; 7+ hits per monster-minute).
const path = require('path');
module.exports = function c4Checks(html, check, makeBot) {
  let src = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
  // shots are tagged so the count below leaves them out (the core is copied here; the game file is not changed)
  const site = 'if (hurtEnemy(e)) { s.on = false; break; }';
  const site2 = 'e.hinv = cfg.MON_IFRAMES; e.hp -= cfg.HAZARD_DMG;';
  if (src.split(site).length === 2 && src.split(site2).length === 2) src = src.replace(site, 'globalThis.__C4SHOT = 1; const hs = hurtEnemy(e); globalThis.__C4SHOT = 0; if (hs) { s.on = false; break; }').replace(site2, 'if (globalThis.__C4SHOT) globalThis.__C4S++; ' + site2);
  else check('c4 checks: patch sites found in the core', false, 'shot / hurtEnemy sites changed');
  globalThis.__C4S = 0; globalThis.__C4SHOT = 0;
  const B = new Function(src + '\nreturn { CONFIG, TEXT, createGame };')();
  // 1 staged spikes
  function staged(wait) {
    const out = { hits: 0, crossed: 0, phases: 0 };
    for (let ph = 0; ph < 8; ph++) {
      const cfg = JSON.parse(JSON.stringify(B.CONFIG)); if (cfg.FEATURES) cfg.FEATURES.monWait = wait;
      const core = B.createGame(cfg, B.TEXT, 3), G = core.G, T = cfg.TILE, COLS = cfg.COLS, ROWS = cfg.ROWS;
      G.tutOn = false; G.tut = -1; core.startBuild(); core.lockBuild();
      while (G.state === 'card' || G.scene >= 0) { G.cardT = 9; if (G.scene >= 0) G.sceneT = 1e3; core.input.confirm = true; core.update(1 / 60); }
      G.tut = -1;
      if (G.state !== 'room') continue;
      out.phases++;
      core.room.fire = false; core.room.fire2 = false;
      for (const e of core.enemies) e.on = false;
      for (const o of core.lanterns) o.on = false; for (const o of core.teslas) o.on = false; for (const o of core.saws) o.on = false; for (const o of core.turrets) o.on = false;
      for (let k = 0; k < COLS * ROWS; k++) { core.map[k] &= ~(core.F.SPA | core.F.SPB | (core.F.JET || 0) | (core.F.ROD || 0)); core.laserMask[k] = 0; }
      for (let r = 0; r < ROWS; r++) if (!(core.map[r * COLS + 12] & core.F.WALL)) core.map[r * COLS + 12] |= core.F.SPA;
      core.room.t = 3 + ph * cfg.BEAT / 8;
      const imp = core.spawnEnemy('imp', 9.5 * T, 6.5 * T, 'yours', 99); imp.px = imp.x; imp.py = imp.y;
      const h0 = G.stats.hazHits;
      for (let i = 0; i < 60 * 6; i++) {
        core.player.x = core.player.px = 16.5 * T; core.player.y = core.player.py = 6.5 * T; core.player.inv = 99; G.hearts = cfg.HEARTS;
        core.update(1 / 60);
        if (!imp.on) break;
        if (imp.x > 13 * T) { out.crossed++; break; }
      }
      out.hits += G.stats.hazHits - h0;
    }
    return out;
  }
  const on = staged(true), off = staged(false);
  check('c4 minions wait at live spikes: a spike column across the room between an imp and her, 8 beat phases: hits with monWait ' + on.hits +
    ' (crossed in ' + on.crossed + ' of ' + on.phases + '), control monWait off ' + off.hits + ' hits (crossed ' + off.crossed + ')',
  on.phases === 8 && on.hits === 0 && on.crossed === 8 && off.hits >= 1, JSON.stringify({ on, off }));
  // 2 bot play
  const PLAN = { plan: ['spike', 'turret', 'skeleton', 'tar', 'laser', 'saw', 'lantern', 'drone'], spots: [[5, 5], [10, 3], [15, 7], [19, 4], [8, 8], [13, 2]] };
  let traps = 0, monT = 0;
  for (let seed = 1; seed <= 12; seed++) {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG));
    const core = B.createGame(cfg, B.TEXT, seed), G = core.G; G.cycle = 1;
    const bot = makeBot(core, { skill: 'good', seed, build: PLAN.plan, spots: PLAN.spots });
    const S = cfg.STEP;
    for (let t = 0; t < 900; t += S) {
      G.hearts = cfg.HEARTS; bot(S);
      const h0 = G.stats.hazHits, s0 = globalThis.__C4S;
      core.update(S);
      if (G.state === 'room' && core.room.kind !== 'boss1' && core.room.kind !== 'boss2') {
        traps += (G.stats.hazHits - h0) - (globalThis.__C4S - s0);
        for (const e of core.enemies) if (e.on && e.type !== 'wall') monT += S;
      }
      if (G.state === 'build' && G.cycle === 2) break;
      if (G.state === 'over') break;
    }
  }
  const rate = traps / (monT / 60);
  check('c4 minions in bot play (good bot, full build, cycle 1, 12 seeds): trap hits on monsters ' + rate.toFixed(2) + ' per monster-minute <= 4.0 (' + traps + ' hits, ' + (monT / 60).toFixed(1) + ' monster-min; shots left out)',
    monT > 600 && rate <= 4.0, 'rate ' + rate.toFixed(2));
};

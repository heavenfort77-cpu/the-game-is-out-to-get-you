// Prototype "take one back" (owner 2026-12-10 14:55 "prototype"): the game's own core with the reclaim powers added. Used by build.js (the
// page) and test.js (bots). Each edit must match the core exactly once, or it throws.
module.exports = function (html) {
  let s = html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/'));
  const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(n + ' matches: ' + a); s = s.replace(a, () => b); };
  rep("    G.lastCursed = p.cursed; sfx(p.cursed ?", "    if (rcBlock()) return true;\n    G.lastCursed = p.cursed; sfx(p.cursed ?");
  rep("    updateRoom(dt);\n  }", "    updateRoom(dt);\n    if (G.state === 'room') rcStep(dt);\n  }");
  rep("    startBuild, layoutBuild,", "    rc, RC, startBuild, layoutBuild,");
  rep("  function roomStep(dt) {", `  // ===== reclaim (prototype) =====
  const RC = {
    // spikes: tiles that stab out ahead of a slash, by level 0-3 (level = how many of that trap she placed)
    SPIKE_TILES: [0, 2, 3, 4],
    // spikes: damage of one stab, as a share of her slash, by level
    SPIKE_DMG: [0, 0.6, 0.8, 1],
    // spikes: seconds the stabbed tiles stay drawn
    SPIKE_SHOW: 0.22,
    // lantern: seconds until the shield is back, by level
    SHIELD_CD: [0, 10, 7, 4],
    // lantern: the burst when the shield eats a hit: reach px, damage by level
    SHIELD_R: 40, SHIELD_DMG: [0, 1, 2, 3],
    // lantern: seconds she cannot be hurt after the shield eats a hit
    SHIELD_INV: 0.8,
    // turret: seconds between its shots, by level
    PET_GAP: [0, 1.3, 0.9, 0.6],
    // turret: range px, damage as a share of her slash, shot speed px/s
    PET_RANGE: 110, PET_DMG: 0.5, PET_SPEED: 190
  };
  const rc = { spike: 0, lantern: 0, turret: 0, cd: 0, boom: 0, sid: -1, n: 0, t: 0, sx: new Float32Array(4), sy: new Float32Array(4), px: 0, py: 0, gap: 0,
    b: pool(12, function () { return { on: false, x: 0, y: 0, vx: 0, vy: 0, life: 0 }; }) };
  function rcHit(e, dmg) { e.hp -= dmg; e.flash = 0.12; sfx(X_HIT); if (e.hp <= 0) killEnemy(e); }
  function rcHero(dmg) { hero.hp -= dmg; hero.flash = 0.12; burst(hero.x, hero.y, true, 3); sfx(X_HIT); if (hero.hp <= 0) heroDefeated(); }
  function rcGhost(e) { return e.type === 'wraith' && e.st === 1; }
  function rcBlock() {
    const L = rc.lantern;
    if (!L || rc.cd > 0) return false;
    rc.cd = RC.SHIELD_CD[L]; rc.boom = 0.3; player.inv = RC.SHIELD_INV; player.cursed = false; burst(player.x, player.y, false, 12); sfx(X_DEFLECT);
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (e.on && !rcGhost(e) && Math.hypot(e.x - player.x, e.y - player.y) < RC.SHIELD_R) rcHit(e, RC.SHIELD_DMG[L]); }
    if (hero.on && Math.hypot(hero.x - player.x, hero.y - player.y) < RC.SHIELD_R) rcHero(RC.SHIELD_DMG[L]);
    return true;
  }
  // her slash throws spikes ahead, up to a wall
  function rcStab() {
    const p = player, d = Math.hypot(p.fx, p.fy) || 1, ux = p.fx / d, uy = p.fy / d, dmg = slashDamage() * RC.SPIKE_DMG[rc.spike];
    rc.n = 0; rc.t = RC.SPIKE_SHOW;
    for (let k = 0; k < RC.SPIKE_TILES[rc.spike]; k++) {
      const x = p.x + ux * (22 + k * T), y = p.y + uy * (22 + k * T);
      if (!floorAt(Math.floor(x / T), Math.floor(y / T))) break;
      rc.sx[rc.n] = x; rc.sy[rc.n] = y; rc.n++;
    }
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (!e.on || rcGhost(e)) continue;
      for (let k = 0; k < rc.n; k++) if (Math.hypot(e.x - rc.sx[k], e.y - rc.sy[k]) < 13) { rcHit(e, dmg); break; }
    }
    for (let k = 0; k < rc.n && hero.on; k++) if (Math.hypot(hero.x - rc.sx[k], hero.y - rc.sy[k]) < 14) { rcHero(dmg); break; }
  }
  // a clear line over floor from (x, y) to (x2, y2)
  function rcSees(x, y, x2, y2) {
    const n = Math.ceil(Math.hypot(x2 - x, y2 - y) / 8);
    for (let k = 1; k < n; k++) if (!floorAt(Math.floor((x + (x2 - x) * k / n) / T), Math.floor((y + (y2 - y) * k / n) / T))) return false;
    return true;
  }
  function rcPet(dt) {
    const p = player, k = Math.min(1, dt * 6);
    rc.px += (p.x - p.fx * 14 - rc.px) * k; rc.py += (p.y - 10 - rc.py) * k;
    rc.gap -= dt;
    if (rc.gap > 0) return;
    let tx = 0, ty = 0, bd = RC.PET_RANGE;
    for (let i = 0; i < enemies.length; i++) { const e = enemies[i]; if (!e.on || rcGhost(e)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd && rcSees(p.x, p.y, e.x, e.y)) { bd = d; tx = e.x; ty = e.y; } }
    if (hero.on) { const d = Math.hypot(hero.x - p.x, hero.y - p.y); if (d < bd && rcSees(p.x, p.y, hero.x, hero.y)) { bd = d; tx = hero.x; ty = hero.y; } }
    if (bd >= RC.PET_RANGE) return;
    rc.gap = RC.PET_GAP[rc.turret];
    const o = rc.b.find(function (q) { return !q.on; });
    if (!o) return;
    const dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy) || 1;
    o.on = true; o.x = p.x; o.y = p.y; o.vx = dx / d * RC.PET_SPEED; o.vy = dy / d * RC.PET_SPEED; o.life = 0.9;
  }
  function rcBolts(dt) {
    const dmg = slashDamage() * RC.PET_DMG;
    for (let i = 0; i < rc.b.length; i++) {
      const o = rc.b[i];
      if (!o.on) continue;
      o.x += o.vx * dt; o.y += o.vy * dt; o.life -= dt;
      if (o.life <= 0 || !floorAt(Math.floor(o.x / T), Math.floor(o.y / T))) { o.on = false; continue; }
      for (let j = 0; j < enemies.length && o.on; j++) { const e = enemies[j]; if (e.on && !rcGhost(e) && Math.hypot(e.x - o.x, e.y - o.y) < 9) { o.on = false; rcHit(e, dmg); } }
      if (o.on && hero.on && Math.hypot(hero.x - o.x, hero.y - o.y) < 12) { o.on = false; rcHero(dmg); }
    }
  }
  function rcStep(dt) {
    if (rc.cd > 0) rc.cd -= dt;
    if (rc.boom > 0) rc.boom -= dt;
    if (rc.t > 0) rc.t -= dt;
    if (player.slashId !== rc.sid) { rc.sid = player.slashId; if (rc.spike && player.slashT > 0) rcStab(); }
    if (rc.turret && G.state === 'room') rcPet(dt);
    if (G.state === 'room') rcBolts(dt);
  }
  function roomStep(dt) {`);
  return s;
};
// a dungeon of n = { spike, lantern, turret } in each of two rooms, two skeletons with it, locked; chambers: room 1, room 1 upside down,
// room 2, room 2 upside down, the Hero. Returns the core in chamber 1.
module.exports.start = `function rcStart(createGame, CONFIG, TEXT, seed, n) {
  const cfg = JSON.parse(JSON.stringify(CONFIG)), F = cfg.FEATURES;
  cfg.ROOM_CAP = 2; cfg.BUDGET_PER_ROOM = 60;
  for (const k of ['greed', 'learning', 'manaCorruption', 'heroNewMoves', 'signature', 'scenes', 'tutorial', 'taunts', 'pincer', 'cont', 'ages', 'cruelBark']) F[k] = false;
  const c = createGame(cfg, TEXT, seed), G = c.G;
  G.tutOn = false; c.startBuild(); G.tut = -1;
  let h = seed >>> 0; const rnd = (m) => { h = (Math.imul(h, 1103515245) + 12345) >>> 0; return (h >>> 8) % m; };
  for (let r = 0; r < G.nRooms; r++) for (const t of ['skeleton', 'spike', 'lantern', 'turret']) {
    const L = c.layouts[r], want = t === 'skeleton' ? 2 : n[t];
    for (let got = 0, k = 0; got < want && k < 4000; k++) {
      const x = 4 + rnd(18), y = 1 + rnd(10), np = L.np;
      if (!c.fits(L, t, x, y) || c.placeAt(r, t, x, y) !== '' || L.np <= np) continue;
      if (c.layoutOk(L)) got++; else c.placeAt(r, 'erase', x, y);
    }
  }
  c.lockBuild(true);
  const ch = c.chambers, set = (i, kind, room, counter) => { ch[i].kind = kind; ch[i].room = room; ch[i].counter = counter; };
  set(0, 'plain', 0, ''); set(1, 'remix', 0, 'ispike'); set(2, 'plain', 1, ''); set(3, 'remix', 1, 'crusader'); set(4, 'boss1', -1, '');
  G.chamberCount = 5; c.goNext('climb');
  return c;
}`;

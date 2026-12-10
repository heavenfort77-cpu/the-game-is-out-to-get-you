// rg (owner 2026-12-10 15:24 "do it and add variety each ranger should be unique"): take one back (12 powers), five ranger fights.
// Headless core, from tests/run.js. Each check runs on the shipped switches and again with its switch off, where it must FAIL.
module.exports = function rgChecks(html, check) {
  const B = new Function(html.slice(html.indexOf('/*CORE-START*/'), html.indexOf('/*CORE-END*/')) + '\nreturn { CONFIG, TEXT, createGame };')();
  const S = 1 / 60, NAMES = ['Blue', 'Yellow', 'Green', 'Pink', 'Red'];
  const mk = (seed, mut, cycle) => {
    const cfg = JSON.parse(JSON.stringify(B.CONFIG)); cfg.STEP = S; for (const k of ['scenes', 'tutorial', 'taunts']) cfg.FEATURES[k] = false; if (mut) mut(cfg);
    const c = B.createGame(cfg, B.TEXT, seed); c.G.tutOn = false; c.G.cycle = cycle || 1; c.startBuild(); return c;
  };
  const both = (name, key, f) => {
    try {
      const on = f(() => {}), off = f((cf) => { cf.FEATURES[key] = false; });
      check(name + ' (' + on.say + '; switch off: ' + (off.errs.length ? 'fails, as it must' : 'NOT caught') + ')', on.errs.length === 0 && off.errs.length > 0, on.errs.slice(0, 5).join('; '));
    } catch (err) { check(name, false, 'threw: ' + err.message + ' ' + (err.stack || '').split('\n')[1]); }
  };
  const put = (c, ri, t, n) => { const L = c.layouts[ri]; for (let k = 0, got = 0; k < 312 && got < n; k++) { const x = k % 26, y = (k / 26) | 0; if (!c.fits(L, t, x, y)) continue; const n0 = L.np; if (c.placeAt(ri, t, x, y) !== '' || L.np <= n0) continue; if (c.layoutOk(L)) got++; else c.placeAt(ri, 'erase', x, y); } };
  const pass = (c) => { for (let k = 0; k < 80 && c.G.state === 'card' && c.G.cardNext !== 'take'; k++) { c.G.cardT = 9; c.input.confirm = true; c.update(S); } };
  const lock = (c) => { c.lockBuild(true); pass(c); };
  const at = (c, kind) => { let j = 0; while (c.chambers[j].kind !== kind) j++; return j; };
  const go = (c, j) => { c.G.ci = j; c.G.state = 'room'; c.setupRoom(j); };
  // open the door and walk her out of the chamber she is in
  const leave = (c) => { for (let k = 0; k < 200 && c.G.state === 'room' && c.G.ci === leave.ci; k++) { for (const e of c.enemies) e.on = false; c.room.guards = 0; c.room.fire = false; c.player.inv = 9; c.player.x = 25 * 16 + 4; c.player.y = 6 * 16; c.input.mx = 1; c.update(S); c.player.inv = 9; } c.input.mx = 0; };
  const out = (c) => { leave.ci = c.G.ci; leave(c); };

  // ---- 1. the card
  both('rg reclaim: after a trapped-again chamber (never a plain one) a card offers up to 3 traps she built; a tap or a key takes one (none before the guard time), its level = how many she built (3 at most), the climb goes on; kept on a boss retry, gone with a new climb', 'reclaim', (mut) => {
    const errs = []; let n = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const c = mk(seed, mut), G = c.G;
      put(c, 0, 'spike', 4); put(c, 0, 'turret', 1); put(c, 1, 'laser', 2);
      lock(c); go(c, 0); out(c);
      if (G.state !== 'room' || G.ci !== 1) errs.push('a plain chamber led to ' + G.state + ' ' + G.cardNext);
      out(c);
      if (G.state !== 'card' || G.cardNext !== 'take') { errs.push('no card after a trapped-again chamber: ' + G.state + ' ci ' + G.ci); continue; }
      const opts = [...c.rc.opt].slice(0, c.rc.optN).map((k) => c.TYPES[k]);
      if (opts.join() !== 'spike,turret,laser') errs.push('options ' + opts);
      const b = c.ui.take[seed % 2 ? 0 : 2], pick = seed % 2 ? 0 : 8;
      const press = () => { if (seed < 3) { c.input.tap = true; c.input.tx = b.x + 5; c.input.ty = b.y + 5; } else c.input.sel = seed % 2 ? 0 : 2; };
      press(); c.update(S);
      if (G.state !== 'card') errs.push('taken before the guard time');
      for (let k = 0; k < 60; k++) c.update(S);
      press(); c.update(S); n++;
      const built = c.rcCount(pick, -1);
      if (G.state !== 'room' || G.ci !== 2) errs.push('after the pick: ' + G.state + ' ci ' + G.ci);
      if (c.rc.lv[pick] !== Math.min(3, built) || [...c.rc.lv].filter((v) => v).length !== 1) errs.push('levels ' + [...c.rc.lv] + ' built ' + built);
      go(c, at(c, 'boss1')); c.goNext('retry');
      if (!c.rc.lv[pick]) errs.push('lost on a boss retry');
      c.startClimb ? c.startClimb() : c.goNext('climb');
      if ([...c.rc.lv].some((v) => v)) errs.push('kept into a new climb');
    }
    // every card of a whole climb: never the same trap twice, never one she did not build; nothing built = no card
    { const c = mk(9, mut), G = c.G; for (let i = 0; i < G.nRooms; i++) put(c, i, ['spike', 'tar', 'skeleton', 'glyph'][i], 1); lock(c); go(c, 0); const got = []; for (let k = 0; k < 20 && G.ci < G.chamberCount - 1; k++) { if (c.room.kind.indexOf('boss') === 0) { c.hero.on = false; c.goNext('next'); continue; } out(c); if (G.cardNext === 'take' && G.state === 'card') { const o = c.TYPES[c.rc.opt[0]]; got.push(o); c.rcTake(0); } }
      if (got.length !== 4 || new Set(got).size !== 4) errs.push('a climb with four kinds gave ' + got); }
    return { errs, say: n + ' cards taken' };
  });

  // owner 2026-12-10 20:00 "if received, then the option is not shown. this should always depend on what was built", 20:01 "build nothing, nothing is offered"
  { const errs = [], seen = new Set(); let none = 0;
    const walk = (c, pick) => { const G = c.G; lock(c); go(c, 0); let n = 0;
      for (let k = 0; k < 30 && G.ci < G.chamberCount - 1; k++) {
        if (c.room.kind.indexOf('boss') === 0) { c.hero.on = false; c.goNext('next'); pass(c); continue; }
        out(c); if (!(G.state === 'card' && G.cardNext === 'take')) continue;
        n++; for (let i = 0; i < c.rc.optN; i++) { const o = c.rc.opt[i], T = c.TYPES[o]; if (c.rc.lv[o]) errs.push(T + ' offered again'); if (!c.rcCount(o, -1)) errs.push(T + ' offered, not built'); }
        pick(c);
      } return n; };
    // nothing built (the Hero fills the rooms with his own): no card in the whole climb, no power, the plain slash
    for (let seed = 1; seed <= 4; seed++) { const c = mk(seed), n = walk(c, () => {}); const his = c.layouts.slice(0, c.G.nRooms).reduce((s, L) => s + L.np, 0); none++; if (n || c.rc.any || c.slashDamage() !== c.cfg.SLASH_DMG) errs.push('nothing built, yet ' + n + ' cards, slash ' + c.slashDamage()); if (!his) errs.push('the Hero built nothing either (the check proves nothing)'); }
    // each of the twelve, built alone: offered, taken, never offered again
    for (let k = 0; k < 12; k++) { const c = mk(50 + k), T = c.TYPES[k]; for (let i = 0; i < c.G.nRooms; i++) put(c, i, T, 1); const n = walk(c, (c) => { if (c.rc.opt[0] === k) seen.add(T); c.rcTake(0); }); if (n !== 1) errs.push(T + ' alone: ' + n + ' cards'); }
    if (seen.size !== 12) errs.push('offered only ' + [...seen]);
    check('rg offers: only traps she built, each of the 12 once, never one she already has; nothing built = nothing offered and the plain slash (' + none + ' empty climbs)', errs.length === 0, [...new Set(errs)].slice(0, 5).join('; ')); }
  // ---- 2. every power works, and without the power nothing happens
  both('rg powers: each of the 12 does its own job in a fight and nothing without the power', 'reclaim', (mut) => {
    const errs = [], say = [], on = mk(1, mut).cfg.FEATURES.reclaim;
    const T = ['spike', 'turret', 'skeleton', 'tar', 'lantern', 'glyph', 'wraith', 'summoner', 'laser', 'tesla', 'saw', 'drone'];
    const arena = (k, lv) => {
      const c = mk(30 + k, mut); lock(c); go(c, 0); c.clearPools && c.clearPools();
      for (const e of c.enemies) e.on = false; c.room.guards = 0; c.room.fire = false; c.map.fill(0); for (let i = 0; i < 312; i++) { const x = i % 26, y = (i / 26) | 0; if (!x || !y || x === 25 || y === 11) c.map[i] = c.F.WALL; }
      if (lv && on) { c.rc.lv[k] = lv; c.rc.any = 1; }
      c.room.t = 9; const p = c.player; p.x = p.px = 100; p.y = p.py = 96; p.fx = 1; p.fy = 0; p.inv = 0; return c;
    };
    // a post: a foe that stands still and cannot be slashed (fallen out of her arc)
    const post = (c, dx, dy, hp) => { const e = c.spawnEnemy('skeleton', 100 + dx, 96 + dy, 'hero', hp || 99); e.post = [100 + dx, 96 + dy]; return e; };
    const run = (c, s, each) => { for (let i = 0; i < s * 60; i++) { for (const e of c.enemies) if (e.on && e.post) { e.x = e.px = e.post[0]; e.y = e.py = e.post[1]; e.st = 2; e.tm = 9; e.kbT = 0; } c.G.hearts = 3; if (each) each(i); c.update(S); } };
    const slash = (c) => (i) => { c.input.slash = i % 24 === 0; };
    const job = [
      (c) => { const e = post(c, 46, 0); run(c, 1, slash(c)); return 99 - e.hp; },
      (c) => { const e = post(c, 80, 0); run(c, 4); return 99 - e.hp; },
      (c) => { const e = post(c, 70, 20); run(c, 4); return 99 - e.hp; },
      (c) => { const e = post(c, 0, 4); c.input.dash = true; run(c, 2, (i) => { if (i === 30) { c.player.x = 300; } }); return 99 - e.hp; },
      (c) => { c.hurt('hero', 'holy', 1); return 3 - c.G.hearts === 0 ? 1 : 0; },
      (c) => { const e = post(c, 18, 0); run(c, 3, slash(c)); const d = []; return (99 - e.hp) / c.slashDamage(); },
      (c) => { const e = post(c, 24, 0); c.input.dash = true; run(c, 0.3); return 99 - e.hp; },
      (c) => { const e = post(c, 16, 0, 1), f = post(c, 0, 80); run(c, 3, (i) => { c.input.slash = i === 0; }); return 99 - f.hp; },
      (c) => { const e = post(c, 200, 0); run(c, 1, slash(c)); return 99 - e.hp; },
      (c) => { post(c, 18, 0); const f = post(c, 18, 40); run(c, 1, slash(c)); return 99 - f.hp; },
      (c) => { const e = post(c, -22, 12); run(c, 4); return 99 - e.hp; },
      (c) => { const s = c.shots[0]; s.on = true; s.x = 160; s.y = 96; s.vx = -60; s.vy = 0; s.owner = 'hero'; s.name = 'holybolt'; s.src = -1; let hit = 0; c.G.onDamage = () => { hit++; }; run(c, 1.5); return hit ? 0 : 1; }
    ];
    for (let k = 0; k < 12; k++) {
      const without = job[k](arena(k, 0)), one = job[k](arena(k, 1)), three = job[k](arena(k, 3));
      if (!(one > without + 0.01)) errs.push(T[k] + ': ' + one + ' with, ' + without + ' without');
      if (three < one - 0.01) errs.push(T[k] + ': level 3 (' + three + ') under level 1 (' + one + ')');
      say.push(T[k] + ' ' + (+one.toFixed(1)));
    }
    return { errs, say: say.join(', ') };
  });

  // ---- 3. five fights
  // the ranger's fight alone (no traps, no minions), her hearts kept full; she stands where spot() puts her
  const fight = (kind, phase, seed, mut, secs, spot) => {
    const c = mk(seed, (cf) => { cf.FEATURES.sidekicks = false; cf.FEATURES.imps = false; cf.SIG_BOSS = false; cf.FEATURES.bossPieces = false; if (mut) mut(cf); }, kind + 1), G = c.G, h = c.hero;
    lock(c); go(c, at(c, phase === 1 ? 'boss1' : 'boss2')); G.hearts = 3; c.player.x = c.player.px = 12 * 16;
    const r = { c, hits: {}, st: new Set(), tell: 9, bad: [] }; let since = 0, was = -1;
    G.onDamage = (w, n, t) => { if (w === 'hero') { r.hits[n] = (r.hits[n] || 0) + 1; if (n !== 'bone' && n !== 'skeleton') r.tell = Math.min(r.tell, t); } };
    for (let i = 0; i < secs * 60 && G.state === 'room'; i++) {
      G.hearts = 3; if (spot) spot(c, i);
      c.update(S); r.st.add(h.st); since = h.st === was ? since + S : 0; was = h.st;
      if (!(h.x >= 16 && h.x <= 400 && h.y >= 16 && h.y <= 176)) { r.bad.push('off the floor at ' + h.x.toFixed(0) + ',' + h.y.toFixed(0)); break; }
    }
    return r;
  };
  both('rg five fights: each ranger hurts her with moves no other ranger of cycles 1-4 has, every hit at least 0.4 s after its tell, always on the floor; only Red keeps the Holy Dash and the rings; on a throne THRONE_HP times the old HP', 'rangerFights', (mut) => {
    const errs = [], own = [];
    const WANT = [['wave', 'splash'], ['zap', 'lash'], ['thorn'], ['heart'], ['holy', 'wave']];
    for (let kind = 0; kind < 5; kind++) {
      const got = {}; let rings = false;
      for (const phase of kind === 4 ? [2] : [1, 2]) for (let seed = 1; seed <= 4; seed++) {
        const r = fight(kind, phase, seed, mut, 45, (c, i) => { if (i % 300 < 2) { c.player.x = 100 + (i % 7) * 30; c.player.y = 40 + (i % 5) * 25; } });
        for (const k in r.hits) got[k] = 1;
        if (r.tell < 0.4) errs.push(NAMES[kind] + ' hit ' + r.tell.toFixed(2) + ' s after a tell');
        errs.push(...r.bad.map((b) => NAMES[kind] + ' ' + b));
        if (phase === 2 && [...r.c.ringActive].some((v) => v)) rings = true;
        if (phase === 2 && Math.abs(r.c.hero.maxhp + r.c.hero.armor - 44 * r.c.cfg.RANGER_HERO_HP[kind] * r.c.cfg.RF.THRONE_HP) > 0.1) errs.push(NAMES[kind] + ' HP ' + r.c.hero.maxhp + '+' + r.c.hero.armor);
      }
      for (const w of WANT[kind]) if (!got[w]) errs.push(NAMES[kind] + ' never hit with ' + w);
      if (kind < 4 && (got.holy || got.smite && kind !== 3)) errs.push(NAMES[kind] + ' has a move that is not theirs: ' + Object.keys(got));
      if (rings !== (kind === 4)) errs.push(NAMES[kind] + ' rings ' + rings);
      own.push(NAMES[kind] + ': ' + Object.keys(got).join('+'));
    }
    return { errs, say: own.join(', ') };
  });
  both('rg Blue: standing in the gap, where he surfs, no wave ever hurts; the gap opens within reach of her; he lies still afterwards', 'rangerFights', (mut) => {
    const errs = []; let waves = 0, rest = 0;
    for (let seed = 1; seed <= 8; seed++) {
      let on = 0;
      const r = fight(0, seed % 2 + 1, seed, mut, 40, (c) => {
        const h = c.hero, p = c.player;
        if (h.wOn && !on) { waves++; const far = Math.max(0, Math.abs(p.y - h.wy) - c.cfg.RF.WAVE_GAP) / c.cfg.PLAYER_SPEED; if (far > c.cfg.RF.WAVE_WARN) errs.push('gap ' + far.toFixed(2) + ' s away'); }
        on = h.wOn; if (h.wOn) { const dy = h.wy - p.y; c.input.my = Math.abs(dy) > 3 ? Math.sign(dy) : 0; } else c.input.my = 0;
        if (h.st === 3) rest++;
      });
      if (r.hits.wave) errs.push('seed ' + seed + ': the wave hurt her ' + r.hits.wave + ' times on her way to the gap');
    }
    if (waves < 20 || !rest) errs.push(waves + ' waves, rest ' + rest);
    return { errs, say: waves + ' waves' };
  });
  both('rg Yellow: the lash takes her strongest power instead of a heart; he drops the loot after LOOT_HITS hits; a dash dodges the lash', 'rangerFights', (mut) => {
    const errs = [], c = fight(1, 1, 3, mut, 0.1).c, h = c.hero, p = c.player;
    c.rc.lv[0] = 2; c.rc.lv[8] = 3; c.rc.any = 2;
    const lash = () => { h.x = 200; h.y = 96; p.x = 260; p.y = 96; h.dx = 1; h.dy = 0; h.st = 5; h.tm = 0.02; p.inv = 0; p.dashInv = 0; c.G.hearts = 3; c.room.t = 9; };
    lash(); p.dashInv = 0.5; c.update(S); c.update(S); if (h.lost >= 0) errs.push('the lash hit a dash');
    lash(); c.update(S); c.update(S);
    if (h.lost !== 8 || c.rc.lv[8] !== 0 || c.rc.lv[0] !== 2 || c.G.hearts !== 3) errs.push('stole ' + h.lost + ' levels ' + [...c.rc.lv] + ' hearts ' + c.G.hearts);
    for (let k = 0; k < c.cfg.RF.LOOT_HITS; k++) { if (h.lost < 0) errs.push('dropped after ' + k); c.woundHero(0.5); }
    if (h.lost !== -1 || c.rc.lv[8] !== 3) errs.push('not given back: ' + [...c.rc.lv]);
    c.rc.lv.fill(0); lash(); c.update(S); c.update(S); if (c.G.hearts !== 2) errs.push('with no powers the lash should cost a heart, hearts ' + c.G.hearts);
    c.rc.lv[3] = 1; lash(); c.update(S); c.update(S); h.hp = 0.1; c.woundHero(1); if (c.rc.lv[3] !== 1) errs.push('beaten with the loot still on him');
    // she falls with the loot still on him: hers again on the retry; gone with a new climb
    c.rc.lv.fill(0); c.G.state = 'room'; c.setupRoom(c.G.ci); c.rc.lv[8] = 3; c.rc.any = 1; lash(); c.update(S); c.update(S); if (h.lost !== 8) errs.push('second theft missed');
    c.setupRoom(c.G.ci); if (c.rc.lv[8] !== 3 || h.lost !== -1) errs.push('on the retry the stolen level is ' + c.rc.lv[8]);
    h.lost = 8; h.lostLv = 3; c.rc.lv[8] = 0; c.rcReset(); c.setupRoom(c.G.ci); if (c.rc.lv[8] !== 0) errs.push('a stolen power came back in a new climb');
    return { errs, say: 'laser taken and returned' };
  });
  both('rg Green: LATE s late to his throne (no hit lands, no hit from him) while his skeletons fight; his flower heals him up to BLOOM_CAP and a cut flower heals nothing', 'rangerFights', (mut) => {
    const errs = [], c = fight(2, 2, 2, mut, 0.5).c, h = c.hero, hp = h.hp;
    const bones = c.enemies.filter((e) => e.on && e.type === 'skeleton').length;
    if (!(h.late > 0) || bones !== c.cfg.RF.LATE_HELP) errs.push('late ' + h.late + ' skeletons ' + bones);
    c.player.x = h.x - 14; c.player.y = h.y; c.player.fx = 1; c.player.slashId++; c.applySlash(); c.woundHero(5);
    if (h.hp !== hp) errs.push('hit while away');
    let t = 0; while (h.late > 0 && t < 20) { c.G.hearts = 3; c.player.inv = 9; c.update(S); t += S; }
    if (Math.abs(t + 0.5 - c.cfg.RF.LATE) > 0.2) errs.push('arrived after ' + (t + 0.5).toFixed(1));
    for (const e of c.enemies) e.on = false;
    h.hp = 10; h.blOn = true; h.blX = h.x; h.blY = h.y; h.blHp = 2; h.st = 3; h.tm = 999;
    for (let k = 0; k < 60 * 30; k++) { c.G.hearts = 3; c.player.inv = 9; c.player.x = 40; c.player.y = 40; c.update(S); }
    const cap = h.maxhp * c.cfg.RF.BLOOM_CAP;
    if (Math.abs(h.hp - 10 - cap) > 0.2) errs.push('healed ' + (h.hp - 10).toFixed(1) + ', cap ' + cap);
    h.healed = 0; h.hp = 10; c.player.x = h.blX - 10; c.player.y = h.blY; c.player.fx = 1; c.player.fy = 0; h.x = 40; h.y = 40;
    for (let k = 0; k < 2; k++) { c.player.slashId++; c.applySlash(); }
    if (h.blOn) errs.push('two slashes did not cut the flower');
    return { errs, say: 'late ' + c.cfg.RF.LATE + ' s' };
  });
  both('rg Pink: of three, one is real and only that one loses HP; a slashed fake swells at least 0.4 s before its hearts; finding the real one ends the trick and stuns her', 'rangerFights', (mut) => {
    const errs = []; let n = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const r = fight(3, 1, seed, mut, 0.1), c = r.c, h = c.hero, p = c.player;
      let t = 0; while (h.st !== 6 && t < 30) { p.inv = 9; c.G.hearts = 3; c.update(S); t += S; }
      if (h.dcN !== 2) { errs.push('no three at seed ' + seed); continue; }
      n++;
      const hp = h.hp; for (const s of c.shots) s.on = false; h.vol = 9;
      p.x = h.dcX[0] - 10; p.y = h.dcY[0]; p.fx = 1; p.fy = 0; p.slashId++; h.x = h.dcX[0] < 208 ? 380 : 30; h.y = 96; c.applySlash();
      if (h.hp !== hp) errs.push('a fake cost Pink HP');
      let w = 0; while (!c.shots.some((s) => s.on && s.name === 'heart') && w < 3) { p.inv = 9; c.update(S); w += S; }
      if (w < 0.4 || w > 1 || !h.dcOff[0]) errs.push('the fake burst after ' + w.toFixed(2));
      p.x = h.x - 10; p.y = h.y; p.slashId++; c.applySlash();
      if (h.dcN !== 0 || h.st !== 3 || !(h.hp < hp)) errs.push('found: dcN ' + h.dcN + ' st ' + h.st);
    }
    return { errs, say: n + ' tricks' };
  });
  both('rg Red: plot armour: beaten on his throne he gets up once, cannot be hurt for ARMOR_T s, and the second time stays down', 'rangerFights', (mut) => {
    const errs = [], c = fight(4, 2, 1, (cf) => { cf.FEATURES.phase3 = false; mut(cf); }, 0.1).c, h = c.hero;
    c.woundHero(999);
    if (!h.on || Math.abs(h.hp - 44 * 1.25 * c.cfg.RF.THRONE_HP * c.cfg.RF.ARMOR) > 0.1 || !(h.safe > 1)) errs.push('up ' + h.on + ' hp ' + h.hp + ' safe ' + h.safe);
    const hp = h.hp; c.woundHero(5); if (h.hp !== hp) errs.push('hurt while safe');
    let t = 0; while (h.safe > 0 && t < 3) { c.player.inv = 9; c.update(S); t += S; }
    c.woundHero(999); if (h.on) errs.push('got up twice');
    return { errs, say: 'up at ' + hp.toFixed(0) + ' HP' };
  });
  // ---- 4. the cycle's own ranger (owner 17:20 "blue should be blue. pink should not pop in")
  { const errs = [], say = [];
    for (let cyc = 1; cyc <= 6; cyc++) {
      const c = mk(cyc, null, cyc); lock(c); const home = (cyc - 1) % 5;
      for (let j = 0; j < c.G.chamberCount; j++) {
        go(c, j);
        if (c.ranger.i !== home || c.ranger.col !== c.cfg.COL.rangers[home]) errs.push('cycle ' + cyc + ' ' + c.room.kind + ' is ' + NAMES[c.ranger.i]);
        if (c.hero.on && c.hero.kind !== home) errs.push('cycle ' + cyc + ' ' + c.room.kind + ' fights as ' + NAMES[c.hero.kind]);
      }
      say.push(NAMES[home]);
    }
    check('rg own ranger: in every chamber and at both bosses of cycles 1-6 only that cycle\'s ranger appears and fights (' + say.join(', ') + ')', errs.length === 0, errs.slice(0, 4).join('; ')); }
  // ---- 5. nothing of one fight leaks into the next try; every line the new moves need exists
  { const errs = [];
    for (let kind = 0; kind < 5; kind++) for (const phase of [1, 2]) {
      const r = fight(kind, phase, 5, null, 25), c = r.c, h = c.hero;
      c.setupRoom(c.G.ci);
      for (const [k, v] of [['wOn', 0], ['mkN', 0], ['lost', -1], ['dcN', 0], ['blOn', false], ['safe', 0], ['st', 0], ['healed', 0], ['lashT', 0]]) if (h[k] !== v) errs.push(NAMES[kind] + ' phase ' + phase + ' ' + k + ' ' + h[k]);
      if (c.shots.some((s) => s.on) || c.rc.b.some((s) => s.on)) errs.push('shots kept');
    }
    for (const k of ['wave', 'splash', 'zap', 'lash', 'thorn', 'heart']) if (!B.TEXT.names[k] || !B.TEXT.tips[k]) errs.push('no name or tip: ' + k);
    if (B.TEXT.take.length !== 12 || B.TEXT.fight.length !== 5 || B.TEXT.flee.length !== 4) errs.push('lines');
    const all = JSON.stringify([B.TEXT.take, B.TEXT.fight, B.TEXT.flee, B.TEXT.fightBan, B.TEXT.takeTitle, B.TEXT.takeSub]);
    if (/\bit\b/i.test(all)) errs.push('the word "it" in a line');
    check('rg state: a retry starts every ranger\'s fight clean; every new hit has a name and a tip', errs.length === 0, errs.slice(0, 5).join('; ')); }
};

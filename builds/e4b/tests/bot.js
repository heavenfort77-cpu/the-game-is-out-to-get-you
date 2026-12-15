// Bot player for Thronefall Reversal. Works in Node (require) and in the browser (globalThis.makeBot).
(function (root) {
  const SKILLS = {
    // jitter: up to this far off (s) the bot misreads the beat, one steady bias per chamber like a newer player's wrong rhythm (batch 7c calibration)
    good: { react: 0.05, look: 0.7, slashMiss: 0.0, jitter: 0 },
    mid: { react: 0.12, look: 0.5, slashMiss: 0.15, jitter: 0.15 },
    weak: { react: 0.22, look: 0.35, slashMiss: 0.35, jitter: 0.3 }
  };
  const DIRS = [];
  for (let i = 0; i < 16; i++) DIRS.push([Math.cos(i * Math.PI / 8), Math.sin(i * Math.PI / 8)]);
  DIRS.push([0, 0]);

  function makeBot(core, opts) {
    const sk = SKILLS[opts.skill || 'good'];
    const cfg = core.cfg, T = cfg.TILE, F = core.F, G = core.G, inp = core.input, p = core.player, hero = core.hero, room = core.room;
    // 7d3 signature tiles (0 on builds without them)
    const F_BEAT_B = F.SPB | (F.JET || 0) | (F.ROD || 0), F_RIP = F.RIP || 0, F_VINE = F.VINE || 0;
    let seed = opts.seed || 1;
    function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
    const plUsed = opts.planUsed || { n: 0 };
    let terr = 0, think = 0, mx = 0, my = 0, _r = -1, queue = [], lastRoom = -1, stuckT = 0, lastX = 0, lastProg = 0, bestD = 1e9, boldT = 0;

    function tileF(x, y) { return core.flagsAt(Math.floor(x / T), Math.floor(y / T)); }
    const guess = { was: 6, n: 0, x: 0, y: 0 };
    function idolGuess() {
      const h = core.hero;
      if (h.st !== 6 || !h.dcN || ((opts.skill || 'good') === 'good' && h.tm < cfg.RF.IDOL_TIME - 1.5)) { if (h.st !== 6) guess.was = 0; return h; }
      // a new trick: the first try goes to one of the three (the seed and the tricks so far decide)
      if (!guess.was) { guess.was = 1; guess.n = (seed + core.hero.mv) % 3; }
      for (let k = 0; k < 3; k++) {
        const i = (guess.n + k) % 3;
        if (i === 2) return h;
        if (h.dcOff[i] || h.dcP[i] > 0) continue;
        guess.x = h.dcX[i]; guess.y = h.dcY[i]; return guess;
      }
      return h;
    }
    function rangerDanger(h, x, y, look) {
      const R = cfg.RF;
      let d = 0;
      if (h.wOn === 2 && Math.abs(y - h.wy) > R.WAVE_GAP - 5) {
        const far = (x - h.wx) * h.wd;
        if (far > -R.WAVE_R - 2 && far < R.WAVE_R + 4 + R.WAVE_SPEED * look) d += 4 * (1 + look);
        else if (far > 0) d += 0.8;
      } else if (h.wOn === 1 && Math.abs(y - h.wy) > R.WAVE_GAP - 5) d += 0.8;
      if (h.kind === 1 && h.st === 1) for (let i = 0; i < h.mkN; i++) if (Math.hypot(x - h.mkX[i], y - h.mkY[i]) < R.ZAP_R + 5) d += 3 * (1 + look);
      if (h.kind === 1 && h.st === 5) { const dx = x - h.x, dy = y - h.y, a = dx * h.dx + dy * h.dy; if (a > 0 && a < R.LASH_LEN && Math.abs(dx * h.dy - dy * h.dx) < R.LASH_R + 5) d += 3 * (1 + look); }
      if (h.kind === 2 && (h.st === 1 || h.st === 2) && core.thornAt(Math.floor(x / T), Math.floor(y / T))) d += 3 * (1 + look);
      return d;
    }
    function hazardAt(x, y, look, t0, noFoes) {
      const f = tileF(x, y), t = room.t + (t0 || 0) + terr, off = cfg.COUNTER_OFFSET;
      let d = 0;
      const ri = core.ringIdx[Math.floor(y / T) * cfg.COLS + Math.floor(x / T)];
      // like a person, don't loiter on live throne rings between beats (7c: it parked on them and died to the same beat on every retry)
      if ((f & F.RING) && core.ringActive[ri]) d += 0.4;
      // 7d3: vines are slow ground; riptide strips throw you back toward the fire
      // E4e6 (cause: trace turret+vine / laser+vine 2026-12-03: the flat vine tax x 40 beat 16 px of progress, so the bot stood at vine-covered
      // routes until time ran out): once path progress has stalled 1.5 s, vines are only slow ground
      if ((f & F_VINE) && boldT <= 1.5) d += 0.4;
      // c3 / c2 (a player sees these): holes and cracks of the falling throne room; the Smite square while it is marked or burning
      const ck = Math.floor(y / T) * cfg.COLS + Math.floor(x / T), hz = core.hero;
      if (core.crumble && core.crumble[ck] === 2) d += 4 * (1 + look);
      // P3 (2026-12-08, cause: tools/p3/phase3_page_probe.js run 2: hole-free path to him for 16 s, she stood 5 tiles off with input 0,0):
      // every crack cost as much as a hole, and cracks open within 2 tiles of her every 0.8 s, so standing still won. A crack only hurts when
      // it falls; a player sees it blink and walks over it. Cost only when it falls before this look ends (its age as the bot saw it)
      else if (core.crumble && core.crumble[ck] === 1 && (crAt[ck] < 0 || cfg.CRUMBLE_WARN - (room.t - crAt[ck]) < look + (t0 || 0) + 0.1)) d += 3 * (1 + look);
      if (hz && hz.on && hz.smOn && Math.abs(Math.floor(x / T) - hz.smC) <= 1 && Math.abs(Math.floor(y / T) - hz.smR) <= 1) d += 3 * (1 + look);
      // rg (a player sees these): the rangers' own tells and hazards
      if (hz && hz.on && hz.late <= 0 && hz.kind >= 0) d += rangerDanger(hz, x, y, look);
      for (let tau = 0; tau <= look; tau += 0.05) {
        const tt = t + tau, w = 1 + (look - tau);
        if ((f & F.SPA) && core.spikeState(tt, 0) === 2) d += 3 * w;
        if ((f & F_BEAT_B) && core.spikeState(tt, off) === 2) d += 3 * w;
        if ((f & F.RING) && (core.ringActive[ri] || (core.ringWarn[ri] > 0 && core.ringWarn[ri] < tau)) && core.spikeState(tt, off) === 2) d += 3 * w;
        if ((f & F.PAD) && core.padState(tt) === 2) d += 0.6;
        if ((f & F_RIP) && core.padState(tt) === 2) d += 1.2;
        // E4e6 (cause: trace 2026-12-03, glyph+ispike seed 1: the glyph tax 0.6-0.9 x 40 beat 16 px of progress, so standing still won for
        // 80 s at the only gap): a curse is one-time, so no tax while already cursed or once path progress has stalled 1.5 s
        if ((f & F.GLYPH) && tau === 0 && !p.cursed && boldT <= 1.5) d += 0.3;
        if (Math.floor(x / T) <= core.fireCol(tt + 0.15)) d += 4 * w;
        // 7c item 3: the pincer columns burn on the counter beat
        if (core.fire2Col && Math.floor(x / T) >= core.fire2Col(tt) && Math.floor(x / T) < cfg.COLS - 1 && core.spikeState(tt, off) === 2) d += 3 * w;
        const lp = core.beatPh(tt, 0);
        const lmk = core.laserMask[Math.floor(y / T) * cfg.COLS + Math.floor(x / T)];
        if (lmk && core.spikeState(tt, 0) === 2) d += 3 * w;
        // c1: a corrupted laser (mask 2) also burns on his beat
        if (lmk === 2 && core.spikeState(tt, off) === 2) d += 3 * w;
        if (lp >= cfg.SPIKE_WARN && lp < cfg.SPIKE_WARN + cfg.LANTERN_RING_TIME) {
          for (let i = 0; i < core.lanterns.length; i++) { const o = core.lanterns[i]; if (o.on && Math.abs(Math.hypot(x - o.x, y - o.y) - core.lanternR(lp, o.k)) < 9) d += 3 * w; }
        }
        if (lp > cfg.TESLA_CHARGE - 0.35 && lp < cfg.TESLA_CHARGE + 0.05) for (let i = 0; i < core.teslas.length; i++) { const o = core.teslas[i]; if (o.on && Math.hypot(x - o.x, y - o.y) < (o.r || cfg.TESLA_R) * T + 8) d += 3 * w; }
        for (let i = 0; i < core.saws.length; i++) {
          const o = core.saws[i];
          if (!o.on) continue;
          const L2 = 2 * o.len; let q = L2 > 0 ? (tt * cfg.SAW_SPEED * (o.spd || 1)) % L2 : 0; if (q > o.len) q = L2 - q;
          // E4e6 (cause: trace f9 Switchback 2026-12-03: a 1-tile rail across a 2-wide corridor; a 13 px margin judged every lane unsafe at every
          // moment, the game hits at 8 px): once path progress has stalled 1.5 s, judge the blade at the game's reach + 2 px
          const sm = boldT > 1.5 ? 10 : 13;
          if (Math.abs(o.x0 + o.dx * q - x) < sm && Math.abs(o.y0 + o.dy * q - y) < sm) d += 4 * w;
        }
      }
      for (let i = 0; i < core.shots.length; i++) {
        const s = core.shots[i];
        if (!s.on) continue;
        for (let tau = 0; tau <= 0.5; tau += 0.05) {
          const sx = s.x + s.vx * tau, sy = s.y + s.vy * tau;
          if (Math.abs(sx - x) < 10 && Math.abs(sy - y) < 10) { d += 6; break; }
        }
      }
      for (let i = 0; i < core.enemies.length; i++) {
        const e = core.enemies[i];
        if (!e.on || noFoes) continue;
        const dd = Math.hypot(e.x - x, e.y - y);
        // 7d2 Sidekicks: read the crouch, the wind-up and the wall's brace like a person would
        // 7d2b Imps: hop-and-nip after a crouch
        if (e.type === 'imp') { if ((e.st === 1 || e.st === 2) && dd < cfg.IMP_REACH + 12) d += 6; else if (e.st === 0 && dd < 16) d += 0.5; continue; }
        // 7d3 Charm Bubble: back off its swell
        if (e.type === 'charm') { if (e.st === 1 && dd < cfg.CHARM_REACH + 10) d += 5; else if (dd < cfg.CHARM_REACH + 4) d += 0.8; continue; }
        if (e.type === 'grabber') { if ((e.st === 1 || e.st === 2) && dd < cfg.GRAB_REACH + 12) d += 4; else if (e.st === 0 && dd < 20) d += 0.5; continue; }
        if (e.type === 'herder') { if (e.st === 1 && dd < cfg.HERD_REACH + 10) d += 2; continue; }
        if (e.type === 'wall') { const cp = core.beatPh(t, cfg.COUNTER_OFFSET); if (cp > cfg.SPIKE_WARN - 0.3 && cp < cfg.SPIKE_WARN + cfg.WALL_PUSH_T && Math.abs(e.x - x) < cfg.WALL_PUSH_R + 4 && Math.abs(e.y - y) < cfg.WALL_PUSH_R + 4) d += 0.5; continue; }
        if (e.type === 'skeleton') { if (e.st === 1 && dd < cfg.SKEL_REACH + 10) d += 8; else if (e.st === 0 && dd < cfg.SKEL_REACH - 4) d += 0.5; }
        else if (e.type === 'wraith') { if (e.aw > 0 && dd < 24) d += 8; else if (e.st === 0 && dd < 18) d += 1; }
        else if (e.type === 'summoner' || e.type === 'drone') { if (dd < 10) d += 0.3; }
        else if (dd < 26) d += e.st === 1 ? 2 : 0.4;
      }
      if (hero.on) {
        const dd = Math.hypot(hero.x - x, hero.y - y);
        if (hero.st === 1 || hero.st === 2) {
          const L = cfg.HOLY_SPEED * cfg.HOLY_TIME, vx = x - hero.x, vy = y - hero.y;
          let u = vx * hero.dx + vy * hero.dy; if (u < 0) u = 0; if (u > L) u = L;
          const px = hero.x + hero.dx * u - x, py = hero.y + hero.dy * u - y;
          if (Math.hypot(px, py) < 16) d += 10;
        } else if (dd < 16) d += 0.5;
      }
      return d;
    }
    function target() {
      if (hero.on) {
        const dd = Math.hypot(hero.x - p.x, hero.y - p.y) || 1;
        // rg: which of Pink's three is real is not told to the bot: a good one sees the shadow after 1.5 s, the others try them in turn
        if (hero.st === 6 && hero.dcN > 0) { const q = idolGuess(); return [q.x, q.y, true]; }
        if (hero.st === 3 || (hero.st === 0 && hero.gap > 0.9)) return [hero.x, hero.y, true];
        return [hero.x + (p.x - hero.x) / dd * 60, hero.y + (p.y - hero.y) / dd * 60, false];
      }
      let best = null, bd = 1e9;
      for (let i = 0; i < core.enemies.length; i++) {
        const e = core.enemies[i];
        // 7d2: Sidekicks that don't lock the exit are obstacles, not targets (walls are slashed on the way, grabbers when they latch)
        if (!e.on || e.guard === false) continue;
        const dd = Math.hypot(e.x - p.x, e.y - p.y) + (e.type === 'wraith' && e.st === 1 ? 200 : 0);
        if (dd < bd) { bd = dd; best = e; }
      }
      if (best) {
        if (best.type === 'crusader') return [best.x - Math.cos(best.face) * 18, best.y - Math.sin(best.face) * 18, true];
        return [best.x, best.y, true];
      }
      return [(cfg.COLS - 0.5) * T, 6 * T, 'exit'];
    }
    // path distance to a target tile, weighted so tiles under always-on blades and beat hazards cost extra
    // (gated rooms, batch 7a: the shortest way can be a saw on a 1-tile rail; take the timed crossing instead)
    const NT = cfg.COLS * cfg.ROWS, cost = new Uint8Array(NT);
    let costVer = -1;
    function buildCost() {
      costVer = room.version; cost.fill(0);
      for (let k = 0; k < NT; k++) { const f = core.map[k]; if (f & (F.SPA | F_BEAT_B)) cost[k] = 2; if (core.laserMask[k]) cost[k] += 2; if (F.SIDE && (f & F.SIDE)) cost[k] += 6; if (f & F_VINE) cost[k] += 3; if (f & F_RIP) cost[k] += 1; }
      for (let i = 0; i < core.saws.length; i++) {
        const o = core.saws[i];
        if (!o.on) continue;
        const n = Math.round(o.len / T), add = n <= 2 ? 12 : 4;
        for (let j = 0; j <= n; j++) { const c = Math.floor(o.x0 / T) + o.dx * j, r = Math.floor(o.y0 / T) + o.dy * j; cost[r * cfg.COLS + c] += add; }
      }
    }
    function weighted(field, seeds) {
      if (costVer !== room.version) buildCost();
      field.fill(-1);
      const buckets = [];
      for (const k of seeds) { field[k] = 0; (buckets[0] = buckets[0] || []).push(k); }
      for (let d = 0; d < buckets.length; d++) {
        const b = buckets[d]; if (!b) continue;
        for (let bi = 0; bi < b.length; bi++) {
          const k = b[bi]; if (field[k] !== d) continue;
          const c = k % cfg.COLS, r = (k / cfg.COLS) | 0;
          for (let q = 0; q < 4; q++) {
            const nc = c + core.DX[q], nr = r + core.DY[q];
            // a Shield Wall link is a door to slash through, not a wall
            if (nc < 0 || nr < 0 || nc >= cfg.COLS || nr >= cfg.ROWS || (core.solid(nc, nr) && !(F.SIDE && (core.flagsAt(nc, nr) & F.SIDE)))) continue;
            const nk = nr * cfg.COLS + nc, nd = d + 1 + cost[nk];
            if (field[nk] >= 0 && field[nk] <= nd) continue;
            field[nk] = nd; (buckets[nd] = buckets[nd] || []).push(nk);
          }
        }
      }
    }
    let fTile = -1, fVer = -1, eVer = -1; const fField = new Int16Array(NT), eField = new Int16Array(NT);
    function pathDist(x, y, tx, ty) {
      const tk = Math.floor(ty / T) * cfg.COLS + Math.floor(tx / T);
      if (tk !== fTile || fVer !== room.version) { fTile = tk; fVer = room.version; weighted(fField, [tk]); }
      const v = fField[Math.floor(y / T) * cfg.COLS + Math.floor(x / T)];
      return (v < 0 ? 999 : v) * T + Math.hypot(tx - x, ty - y) * 0.3;
    }
    function exitDist(x, y) {
      if (eVer !== room.version || room.exitOpen !== eOpen) { eVer = room.version; eOpen = room.exitOpen; weighted(eField, [5 * cfg.COLS + cfg.COLS - 1, 6 * cfg.COLS + cfg.COLS - 1]); }
      const c = Math.floor(x / T), r = Math.floor(y / T), v = eField[r * cfg.COLS + c];
      // tie-break pulls past the doorway (it used to pull back to column 24 and hover in the exit)
      return (v < 0 ? 999 : v) * T + Math.hypot((cfg.COLS + 1) * T - x, 6 * T - y) * 0.05;
    }
    let eOpen = false;
    // P3 (2026-12-08, cause: tools/p3/phase3_probe.js seed 1: 0 slashes in 20 s with a hole-free path to him; she held column 1 the whole
    // window): in the fight the bot steered by straight-line distance to him and met holes only as a hazard tax on the next steps, so a
    // ring of holes between them was a dead end it never walked round. A player sees the holes and walks round them. While the throne
    // floor is cracking, the distance to him is a path over the floor with holes and cracks costing extra (crossable: a hole hurts, it is not
    // a wall). Preallocated arrays, rebuilt when his tile or the crumble count changes; no allocation per call
    const hField = new Int16Array(NT), hDone = new Uint8Array(NT), crAt = new Float32Array(NT).fill(-1);
    let hTile = -1, hSum = -1;
    function crumbleSum() { const cr = core.crumble; if (!cr) return 0; let n = 0; for (let k = 0; k < NT; k++) n += cr[k]; return n; }
    function holeDist(x, y, tx, ty, sum) {
      const tk = Math.floor(ty / T) * cfg.COLS + Math.floor(tx / T), cr = core.crumble;
      if (tk !== hTile || sum !== hSum) {
        hTile = tk; hSum = sum; hField.fill(32767); hDone.fill(0); hField[tk] = 0;
        for (;;) {
          let k = -1, best = 32767;
          for (let i = 0; i < NT; i++) if (!hDone[i] && hField[i] < best) { best = hField[i]; k = i; }
          if (k < 0) break;
          hDone[k] = 1;
          const c = k % cfg.COLS, r = (k / cfg.COLS) | 0;
          for (let q = 0; q < 4; q++) {
            const nc = c + core.DX[q], nr = r + core.DY[q];
            if (nc < 0 || nr < 0 || nc >= cfg.COLS || nr >= cfg.ROWS || core.solid(nc, nr)) continue;
            const nk = nr * cfg.COLS + nc, nd = best + 1 + (cr[nk] === 2 ? 12 : cr[nk] === 1 ? 6 : 0);
            if (nd < hField[nk]) hField[nk] = nd;
          }
        }
      }
      const v = hField[Math.floor(y / T) * cfg.COLS + Math.floor(x / T)];
      return (v >= 32767 ? 999 : v) * T + Math.hypot(tx - x, ty - y) * 0.3;
    }
    // exact3 spike planner (owner 2026-12-15 22:52 "you are giving false readings"; referee probe: every Inverted Spike room had a route that
    // never touched a raised spike or the fire, 13 of 13, while the good bot was hit in 9 and died in 4; it judged 0.2 s at a time). Near
    // or on spike floor, like a person reading the beat: search the next PL_N steps of PL_DT s over (tile, dash cooldown): wait, walk one
    // tile 4-way (PL_W steps, slower than she is), dash 3 tiles in a line (no harm, DASH_COOLDOWN); the first plan that ends off spike floor
    // and 2 tiles further along her path gives this step's move. Times are as the bot sees them (terr, its skill's timing error); spikes
    // and fire only (foes stay with decide). noSpikeDash: the bot as before (comparison)
    const PL_DT = 0.05, PL_N = 60, PL_W = 4, PL_CD = Math.round(cfg.DASH_COOLDOWN / PL_DT), PL_S = NT * (PL_CD + 1);
    const plSeen = new Uint8Array((PL_N + 1) * PL_S), plPar = new Int32Array((PL_N + 1) * PL_S), plList = new Int32Array((PL_N + 1) * PL_S), plCnt = new Int32Array(PL_N + 1), plAct = new Uint8Array((PL_N + 1) * PL_S);
    const PL_D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]], F_SPK = F.SPA | F_BEAT_B;
    // safe as the bot sees it: its own hazard reading at that tile's centre at that time (spikes, lantern rings, lasers, fire, ...; foes left
    // to decide), so the plan knows no more than the bot did (first try with spikes and fire only walked her into lanterns and saws)
    // memo per plan (0 not read, 1 safe, 2 not): each tile and step read once
    const plMemo = new Uint8Array(NT * (PL_N + 2));
    function plSafe(k, n) {
      const m = plMemo[n * NT + k];
      if (m) return m === 1;
      const c = k % cfg.COLS, r = (k / cfg.COLS) | 0;
      const ok = !core.solid(c, r) && hazardAt((c + 0.5) * T, (r + 0.5) * T, 0, n * PL_DT, true) < 1;
      plMemo[n * NT + k] = ok ? 1 : 2;
      return ok;
    }
    function plSpk(k) { return (core.flagsAt(k % cfg.COLS, (k / cfg.COLS) | 0) & F_SPK) !== 0; }
    // returns the first move [dx, dy, dash] or null (no plan: decide as before)
    function plan(fld) {
      const C = cfg.COLS, k0 = Math.floor(p.y / T) * C + Math.floor(p.x / T), f0 = fld[k0];
      if (f0 < 0) return null;
      // near spike floor: on it, or on one of the next 2 tiles down the path field
      let near = plSpk(k0), kk = k0;
      for (let st = 0; st < 2 && !near; st++) {
        let bv = fld[kk], nk = kk;
        for (const [dx, dy] of PL_D4) { const c = kk % C + dx, r = ((kk / C) | 0) + dy; if (c < 0 || r < 0 || c >= C || r >= cfg.ROWS) continue; const q = r * C + c, v = fld[q]; if (v >= 0 && v < bv) { bv = v; nk = q; } }
        if (nk === kk) break; kk = nk; if (plSpk(kk)) near = true;
      }
      if (!near) return null;
      plSeen.fill(0); plCnt.fill(0); plMemo.fill(0);
      const cd0 = Math.min(PL_CD, Math.ceil(Math.max(0, p.dashCd) / PL_DT)), s0 = k0 * (PL_CD + 1) + cd0;
      plSeen[s0] = 1; plPar[s0] = -1; plList[0] = s0; plCnt[0] = 1;
      const put = (n, s, from, act) => { const g = n * PL_S + s; if (plSeen[g]) return; plSeen[g] = 1; plPar[g] = from; plAct[g] = act; plList[n * PL_S + plCnt[n]++] = s; };
      for (let n = 0; n < PL_N; n++) {
        for (let i = 0; i < plCnt[n]; i++) {
          const s = plList[n * PL_S + i], k = (s / (PL_CD + 1)) | 0, cd = s % (PL_CD + 1), from = n * PL_S + s;
          if (n > 0 && !plSpk(k) && fld[k] >= 0 && fld[k] <= f0 - 2) {
            // back to the first move
            let g = from, prev = -1;
            while (plPar[g] >= 0) { prev = g; g = plPar[g]; }
            if (prev < 0) return null;
            // steer to the planned tile's centre (she is 10 px wide: a pure 4-way press off the tile's line caught a wall corner and stood,
            // probe plan_dbg.js); waiting: hold still
            const s1 = prev % PL_S, k1 = (s1 / (PL_CD + 1)) | 0;
            if (k1 === k0) return [0, 0, false];
            const ex = ((k1 % C) + 0.5) * T - p.x, ey = (((k1 / C) | 0) + 0.5) * T - p.y, el = Math.hypot(ex, ey) || 1;
            return [ex / el, ey / el, plAct[prev] === 2];
          }
          const c = k % C, r = (k / C) | 0, cdn = (m) => Math.max(0, cd - m);
          if (plSafe(k, n + 1)) put(n + 1, k * (PL_CD + 1) + cdn(1), from, 0);
          for (const [dx, dy] of PL_D4) {
            const c2 = c + dx, r2 = r + dy; if (c2 < 0 || r2 < 0 || c2 >= C || r2 >= cfg.ROWS || core.solid(c2, r2)) continue;
            const k2 = r2 * C + c2;
            // slow ground (tar, vines) takes longer to walk, as it does for her
            const fs2 = core.flagsAt(c, r) | core.flagsAt(c2, r2), slow = (fs2 & F_VINE) ? cfg.VINE_SLOW : ((fs2 & F.TAR) ? cfg.TAR_SLOW : 1), W2 = Math.ceil(PL_W / slow);
            if (n + W2 <= PL_N) {
              let ok = plSafe(k, n) && plSafe(k2, n);
              for (let j = 1; j <= W2 && ok; j++) ok = plSafe(k2, n + j) && (j > W2 / 2 || plSafe(k, n + j));
              if (ok) put(n + W2, k2 * (PL_CD + 1) + cdn(W2), from, 1);
            }
            if (n + PL_W > PL_N) continue;
            // (walk above: she can be anywhere in her tile, so the next tile is safe the whole move and from this moment (probe plan_dbg.js
            // seed 2: on a tile's edge she stepped onto her spikes in their last 0.03 s up); her own tile the first half)
            if (cd === 0) {
              let ok = true, k3 = k;
              for (let j = 1; j <= 3; j++) { const c3 = c + dx * j, r3 = r + dy * j; if (c3 < 0 || r3 < 0 || c3 >= C || r3 >= cfg.ROWS || core.solid(c3, r3)) { ok = false; break; } k3 = r3 * C + c3; }
              if (ok && plSafe(k3, n + PL_W) && plSafe(k3, n + PL_W + 1)) put(n + PL_W, k3 * (PL_CD + 1) + (PL_CD - PL_W), from, 2);
            }
          }
        }
      }
      return null;
    }
    function decide() {
      const [tx, ty, mode] = target();
      if (!opts.noSpikeDash && !hero.on) {
        // the path field for this target (pathDist / exitDist build it), then the planner
        if (mode === 'exit') exitDist(p.x, p.y); else pathDist(p.x, p.y, tx, ty);
        const mv = plan(mode === 'exit' ? eField : fField);
        if (mv) { mx = mv[0]; my = mv[1]; if (mv[2]) inp.dash = true; plUsed.n++; return 0; }
      }
      const tf = tileF(p.x, p.y);
      const speed = cfg.PLAYER_SPEED * ((tf & F_VINE) ? cfg.VINE_SLOW : ((tf & F.TAR) ? cfg.TAR_SLOW : 1));
      let best = 1e9, bx = 0, by = 0, pd = 1e9, pdx = 0, pdy = 0;
      const here = hazardAt(p.x, p.y, sk.look);
      const crSum = hero.on ? crumbleSum() : 0;
      for (let i = 0; i < DIRS.length; i++) {
        const dx = DIRS[i][0], dy = DIRS[i][1];
        const nx = p.x + dx * speed * 0.2, ny = p.y + dy * speed * 0.2;
        if (core.solid(Math.floor(nx / T), Math.floor(ny / T))) continue;
        let hz = 0;
        // no path progress for 1.5 s (a trapped gate): judge only the next 0.25 s and push through on a safe beat
        const lookFar = boldT > 1.5 ? 0.25 : sk.look;
        for (let k = 0; k <= 4; k++) { const f = k === 0 ? 1 / 60 : k * 0.05; hz += hazardAt(p.x + dx * speed * f, p.y + dy * speed * f, k === 4 ? lookFar : 0.1, f); }
        // spike floor: only standing still pays (7d1 trace: a per-step tax kept the good bot out of a gate fully ringed by Inverted Spikes until the fire caught it)
        if (dx === 0 && dy === 0 && (tileF(p.x, p.y) & (F.SPA | F_BEAT_B))) hz += 2;
        const dist = mode === 'exit' ? exitDist(nx, ny) : (hero.on ? (crSum ? holeDist(nx, ny, tx, ty, crSum) : Math.hypot(tx - nx, ty - ny)) : pathDist(nx, ny, tx, ty));
        const score = hz * 40 + dist + (dx === mx && dy === my ? -2 : 0) + (stuckT > 4 ? rnd() * 40 : 0);
        if ((dx || dy) && dist < pd) { pd = dist; pdx = dx; pdy = dy; }
        if (opts.debug) opts.debug.push([i, +hz.toFixed(2), +dist.toFixed(0), +score.toFixed(0)]);
        if (score < best) { best = score; bx = dx; by = dy; }
      }
      mx = bx; my = by;
      // E4e6 (cause: trace fuzz f6 Spiral / f20 Switchback 2026-12-03: a still saw (rail 0) or a 1-tile rail on the only gap; no lane is ever
      // clear, so the bot stood until the fire came; a person dashes through, dash i-frames 0.24 s over 47 px): stalled 1.5 s with dash ready,
      // dash along the best path direction when the way is open and the landing is safe
      if (boldT > 1.5 && p.dashCd <= 0 && (pdx || pdy)) {
        // aim 3 steps ahead along the bot's own path field (the route can bend right after a blade), dash only on a clear straight line
        const fld = mode === 'exit' ? eField : fField, C = cfg.COLS;
        let tc = Math.floor(p.x / T), tr = Math.floor(p.y / T);
        for (let st = 0; st < 3; st++) {
          let bv = fld[tr * C + tc], nc = tc, nr = tr;
          for (let ddy = -1; ddy <= 1; ddy++) for (let ddx = -1; ddx <= 1; ddx++) {
            if (!ddx && !ddy) continue;
            const qc = tc + ddx, qr = tr + ddy;
            if (qc < 0 || qr < 0 || qc >= C || qr >= cfg.ROWS || core.solid(qc, qr)) continue;
            if (ddx && ddy && (core.solid(tc + ddx, tr) || core.solid(tc, tr + ddy))) continue;
            const v = fld[qr * C + qc];
            if (v >= 0 && (bv < 0 || v < bv)) { bv = v; nc = qc; nr = qr; }
          }
          if (nc === tc && nr === tr) break;
          tc = nc; tr = nr;
        }
        const ax = (tc + 0.5) * T - p.x, ay = (tr + 0.5) * T - p.y, al = Math.hypot(ax, ay);
        const reach = Math.min(cfg.DASH_SPEED * cfg.DASH_TIME, al);
        let open = al > 4;
        for (let d2 = 4; d2 <= reach && open; d2 += 4) if (core.solid(Math.floor((p.x + ax / al * d2) / T), Math.floor((p.y + ay / al * d2) / T))) open = false;
        const lh = open ? hazardAt(p.x + ax / al * reach, p.y + ay / al * reach, 0.3, cfg.DASH_TIME) : -1;
        if (opts.debug) opts.debug.push(['dash', open, +lh.toFixed(2), tc, tr, +(p.x / T).toFixed(1), +(p.y / T).toFixed(1)]);
        if (open && lh < 1) { mx = ax / al; my = ay / al; inp.dash = true; boldT = 0; }
      }
      const dNow = mode === 'exit' ? exitDist(p.x, p.y) : (hero.on ? 0 : pathDist(p.x, p.y, tx, ty));
      if (dNow < bestD - 8 || hero.on) { bestD = dNow; boldT = 0; }
      return here;
    }
    function tryAttack() {
      if (rnd() < sk.slashMiss * 0.1) return;
      for (let i = 0; i < core.shots.length; i++) {
        const s = core.shots[i];
        if (!s.on) continue;
        // fix1 (cause: perf1 page error, drawImage of A_BUL[NaN] at index.html 6170: a shot exactly on her gave d = 0 here, 0 / 0 = NaN input,
        // NaN player, NaN aimed shot / removed by: || 1, a shot on her gives 0, 0 and a slash / proof: run.js "bot: a shot exactly on her")
        const d = Math.hypot(s.x - p.x, s.y - p.y) || 1;
        if (d < 22) {
          const ax = (s.x - p.x) / d, ay = (s.y - p.y) / d;
          if (rnd() >= sk.slashMiss) { inp.mx = ax; inp.my = ay; inp.slash = true; }
          else if (p.dashCd <= 0) { inp.mx = -ay; inp.my = ax; inp.dash = true; }
          return;
        }
      }
      let tgt = null;
      for (let i = 0; i < core.enemies.length; i++) {
        const e = core.enemies[i];
        if (e.on && !(e.type === 'wraith' && e.st === 1) && Math.hypot(e.x - p.x, e.y - p.y) < cfg.SLASH_RANGE + 3) { tgt = e; break; }
      }
      const foe = hero.on ? idolGuess() : hero;
      if (!tgt && hero.on && Math.hypot(foe.x - p.x, foe.y - p.y) < cfg.SLASH_RANGE + 4) tgt = foe;
      if (tgt && tgt.type === 'crusader') {
        let a = Math.atan2(p.y - tgt.y, p.x - tgt.x) - tgt.face;
        while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI;
        if (Math.abs(a) < cfg.CRUS_BLOCK + 0.15) {
          const d = Math.hypot(tgt.x - p.x, tgt.y - p.y) || 1, ax = (tgt.x - p.x) / d, ay = (tgt.y - p.y) / d;
          if (p.dashCd <= 0 && hazardAt(p.x + ax * 45, p.y + ay * 45, 0.4, 0.2) < 1) { inp.mx = ax; inp.my = ay; inp.dash = true; }
          tgt = null;
        }
      }
      if (tgt) {
        const d = Math.hypot(tgt.x - p.x, tgt.y - p.y) || 1;
        const ax = (tgt.x - p.x) / d, ay = (tgt.y - p.y) / d;
        if (hazardAt(p.x + ax * 3, p.y + ay * 3, 0.3, 0, true) < 1) { inp.mx = ax * 0.3; inp.my = ay * 0.3; inp.slash = true; }
      }
    }
    // a legal tile for a piece near (c0, r0) that will threaten the route (the shapes have walls, batch 7a)
    const SOLID = { turret: 1, laser: 1, tesla: 1, lantern: 1 }, PATCH = { spike: 1, tar: 1, glyph: 1, saw: 1 };
    function pickTile(room, type, c0, r0) {
      const L = core.layouts[room], COLS = cfg.COLS;
      let best = null, bd = 1e9;
      for (let r = 1; r < cfg.ROWS - 1; r++) for (let c = 3; c < COLS - 3; c++) {
        if (!core.fits(L, type, c, r)) continue;
        let dr = 9;
        for (let y = r - 2; y <= r + 2; y++) for (let x = c - 2; x <= c + 2; x++) if (x >= 0 && y >= 0 && x < COLS && y < cfg.ROWS && L.route[y * COLS + x]) dr = Math.min(dr, Math.max(Math.abs(x - c), Math.abs(y - r)));
        const ok = PATCH[type] ? dr === 0 : (SOLID[type] ? dr === 1 : dr <= 2);
        if (!ok) continue;
        const d = Math.abs(c - c0) + Math.abs(r - r0);
        if (d < bd) { bd = d; best = [c, r]; }
      }
      return best;
    }
    return tick;
    function tick(dt) {
      const s = G.state;
      inp.mx = 0; inp.my = 0;
      if (s === 'title') { inp.confirm = true; return; }
      if (s === 'build') {
        if (!queue.length && !opts._queued) {
          opts._queued = true;
          const plan = opts.build || ['spike', 'turret', 'skeleton', 'tar'];
          const BT = cfg.BUILD_TILE, g = core.ui.grid;
          const tile = (c, r) => [g.ox + (c + 0.5) * BT, g.oy + (r + 0.5) * BT];
          const box = (b) => [b.x + 4, b.y + 4];
          if (plan !== 'skip') {
            let pi = 0;
            for (let room = 0; room < G.nRooms; room++) {
              queue.push(box(core.ui.tabs[room]));
              if (opts.pillars && room % 2 === 1) { queue.push(box(core.ui.tools[4])); for (const r of [3, 4, 5, 6, 7]) queue.push(tile(12, r)); }
              for (const [c, r] of (opts.spots || [[7, 5], [16, 6]])) {
                const type = plan[pi++ % plan.length];
                const ti = core.TOOLS.indexOf(type);
                queue.push(box(core.ui.cats[ti >> 2])); queue.push(box(core.ui.tools[ti & 3]));
                queue.push(() => { const q = pickTile(room, type, c, r); return q ? tile(q[0], q[1]) : null; });
              }
            }
          }
          if (!opts.noLock) queue.push(box(core.ui.lock));
        }
        while (queue.length) {
          let q = queue.shift();
          if (typeof q === 'function') q = q();
          if (!q) continue;
          inp.tap = true; inp.tx = q[0]; inp.ty = q[1];
          return;
        }
        tick.done = true;
        if (opts.noLock) return;
        // lock refused (a red piece): erase red pieces once, then lock again
        if (!opts._fixed) {
          opts._fixed = true;
          for (let room = 0; room < G.nRooms; room++) { const L = core.layouts[room]; for (let i = L.np - 1; i >= 0; i--) if (!L.pieces[i].ok) core.placeAt(room, 'erase', L.pieces[i].c, L.pieces[i].r); }
          const b = core.ui.lock; inp.tap = true; inp.tx = b.x + 4; inp.ty = b.y + 4;
        }
        return;
      }
      opts._queued = false; opts._fixed = false;
      // ask1: on the LOCK & ARM / TEST ON HERO confirm window the bot picks the first button (SEND HIM IN / START TEST)
      if (s === 'card' && (G.choiceKind === 'lock' || G.choiceKind === 'test')) { if (G.cardT >= cfg.CARD_MIN) { inp.sel = 0; inp.confirm = true; } return; }
      // keep2 (2026-12-13): a kept dungeon's choice: the bot builds (opts.keep: sends it as it is)
      // keep3: the throne room: the bot walks left to the map and builds (opts.keep: walks out, sending the dungeon unchanged)
      if (s === 'keep') { inp.mx = opts.keep ? 1 : -1; return; }
      if (s === 'card' && G.choiceKind === 'keep') { if (G.cardT >= cfg.CARD_MIN) { inp.sel = opts.keep ? 0 : 1; inp.confirm = true; } return; }
      if (s === 'card' || s === 'over') { if (G.cardT >= cfg.CARD_MIN) inp.confirm = true; return; }
      if (s !== 'room' || G.paused) return;
      // fx1 hit-stop: the room holds still; a player sees the hold and does not count it as being stuck (the bot's timers wait too)
      if (G.hitStop > 1e-6) return;
      if (opts.idle) return;
      if (room.version !== lastRoom) { terr = (rnd() * 2 - 1) * sk.jitter; lastRoom = room.version; stuckT = 0; lastProg = 0; think = 0; fTile = -1; bestD = 1e9; boldT = 0; }
      // P3: the room time each crack was first seen (-1 = not a crack)
      if (core.crumble) { const cr = core.crumble; for (let k = 0; k < NT; k++) { if (cr[k] === 1) { if (crAt[k] < 0) crAt[k] = room.t; } else crAt[k] = -1; } }
      if (Math.abs(p.x - lastX) > 0.5) { lastProg = 0; } else lastProg += dt;
      lastX = p.x;
      stuckT = lastProg;
      think -= dt; boldT += dt;
      let here = 0;
      if (think <= 0) { think = sk.react; here = decide(); if (here > 6 && p.dashCd <= 0 && (mx || my)) inp.dash = true; }
      // 7d3 Charm Bubble: controls are reversed while charmed; the bot reads the hearts over its head and steers the other way
      const flip = p.charmT > 0 ? -1 : 1;
      inp.mx = mx * flip; inp.my = my * flip;
      // exploit probe (tests/exploit.js only): dash whenever it is ready and the bot is moving
      if (opts.dashSpam && p.dashCd <= 0 && (mx || my)) inp.dash = true;
      tryAttack();
      // gate1 (2026-12-13): outside the door the seal breaks on a slash once the SLASH banner is up (what the banner and her voice ask)
      if (room.kind === 'gate' && !room.exitOpen && cfg.GATE && room.gateK >= cfg.GATE.AT.length) inp.slash = true;
      // gate3: outside she only walks the bridge: up it to the tower door
      if (room.kind === 'gate') { inp.mx = 1; inp.my = 0; }
    }
  }
  root.makeBot = makeBot;
  if (typeof module !== 'undefined') module.exports = { makeBot };
})(typeof globalThis !== 'undefined' ? globalThis : this);

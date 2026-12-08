# c5 PORT (owner 2026-12-08 12:39 picked "mixed" = A palette swap + B creep + C takeover together): edits builds/e4b/index.html in place.
# Sample code: tools/c5/make_corrupt_sample.py. Port notes done here: every corrupted kind is drawn (lantern, tesla, turret, laser, saw
# sprites; spike tiles; tar / glyph tiles over the baked layer; monster figures), colours cached on change (no string per frame), the
# takeover plays once per cycle in the first chamber holding corrupted pieces (G.ctRoom / G.ctAt; a retry of that chamber does not replay
# it). What is corrupted is read from the same values the rules use (lantern k, tesla r, turret / saw spd, laser both, spike SPA+SPB,
# monster e.cor), so the look never says corrupted when the piece plays normal.
# Swap rule widened from the sample (lantern-only, violets): every coloured pixel but gold / yellow / orange (warn tells kept) takes his
# ramp, so teal (tesla, laser), red (turret, spike tips) change too; tar (dark olive) takes his ramp on every pixel; monsters keep a 1 px outline in his colour (bone has none to swap).
# usage: python3 tools/c5/port_c5.py   (once; asserts every spot is unique)
import os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
P = os.path.join(ROOT, 'builds/e4b/index.html')
src = open(P).read()
def rep(a, b):
    global src
    assert src.count(a) == 1, (src.count(a), a[:90])
    src = src.replace(a, b)

# ---- CONFIG
rep("    GRADE: [0.09, '#5a78c8', '#7a6ec8', '#c85a78', '#dc5032'],\n  },",
    "    GRADE: [0.09, '#5a78c8', '#7a6ec8', '#c85a78', '#dc5032'],\n"
    "    // c5 corruption creep (owner 2026-12-08 12:39 \"mixed\"): radius px, dark share of his colour\n"
    "    CREEP: [22, 0.38],\n"
    "    // c5 takeover: tendril time s, flash s, tendrils per piece, start (room time s) in the first chamber of the cycle with corrupted pieces\n"
    "    TAKE: [0.8, 0.1, 5, 0.5],\n  },")
rep("  FEATURES: { fireLook: true,",
    "  // c5 (owner 2026-12-08 12:39 picked \"mixed\"): corruptSwap (A, his colours on corrupted pieces) corruptCreep (B, dithered creep under\n"
    "  // them) corruptTake (C, tendrils then a flash, once per cycle)\n"
    "  FEATURES: { corruptSwap: true, corruptCreep: true, corruptTake: true, fireLook: true,")

# ---- core state
rep("    popT: 9, popC: 0,", "    ctAt: -9, ctRoom: -1, ctDone: false, popT: 9, popC: 0,")
rep("    G.corrupt = cfg.FEATURES.manaCorruption && G.cycle >= cfg.CORRUPT_FROM ? greedBest() : '';\n",
    "    G.corrupt = cfg.FEATURES.manaCorruption && G.cycle >= cfg.CORRUPT_FROM ? greedBest() : '';\n"
    "    // c5: a new corruption gets its takeover in its first chamber\n"
    "    G.ctDone = false;\n")
rep("kbT: 0, kbVx: 0, kbVy: 0 }));", "kbT: 0, kbVx: 0, kbVy: 0, cor: false }));")
rep("e.kbT = 0; e.kbVx = 0; e.kbVy = 0;\n      e.tm = type === 'wraith'", "e.kbT = 0; e.kbVx = 0; e.kbVy = 0; e.cor = false;\n      e.tm = type === 'wraith'")
rep("  const room = { flA: -9,", "  // c5: centres of this chamber's corrupted pieces (not monsters: they walk), count in room.corN\n"
    "  const COR_MAX = 32, corX = new Float32Array(COR_MAX), corY = new Float32Array(COR_MAX);\n  const room = { corN: 0, flA: -9,")
rep("  function clearPools() {\n    G.kfAt = -9; G.kfI = -1;", "  function clearPools() {\n    G.kfAt = -9; G.kfI = -1; room.corN = 0;")
rep("    const cr = cfg.FEATURES.manaCorruption && G.corrupt === type ? cfg.CORRUPT_KIND[type] : '', rad = cr === 'area' ? 2 : 1;\n",
    "    const cr = cfg.FEATURES.manaCorruption && G.corrupt === type ? cfg.CORRUPT_KIND[type] : '', rad = cr === 'area' ? 2 : 1;\n"
    "    if (cr && cr !== 'hp' && room.corN < COR_MAX) { corX[room.corN] = x; corY[room.corN] = y; room.corN++; }\n")
rep("      spawnEnemy(type, x, y, 'yours', hpScale ? 1 : hp * (cr === 'hp' ? cfg.CORRUPT_HP : 1));",
    "      const e = spawnEnemy(type, x, y, 'yours', hpScale ? 1 : hp * (cr === 'hp' ? cfg.CORRUPT_HP : 1));\n"
    "      if (e) e.cor = cr === 'hp' && !hpScale;")
rep("    if (G.tutOn && cfg.FEATURES.tutorial && !(G.tutDone & 2) && G.cycle === 1 && i === 0 && ch.kind === 'plain') tutStart(TUT_BUILD);",
    "    // c5: the takeover plays once per corruption, in the first chamber holding corrupted pieces; a retry of it does not replay it\n"
    "    G.ctRoom = -1;\n"
    "    if (G.corrupt && !G.ctDone) {\n"
    "      let cn = room.corN;\n"
    "      for (let k = 0; k < enemies.length && cn === 0; k++) if (enemies[k].on && enemies[k].cor) cn = 1;\n"
    "      if (cn > 0) { G.ctDone = true; G.ctRoom = i; G.ctAt = cfg.ART.TAKE[3]; }\n"
    "    }\n"
    "    if (G.tutOn && cfg.FEATURES.tutorial && !(G.tutDone & 2) && G.cycle === 1 && i === 0 && ch.kind === 'plain') tutStart(TUT_BUILD);")
rep("fireCol, fire2Col, doorOpenAt, lanterns, teslas, saws, lasers,", "fireCol, fire2Col, doorOpenAt, corX, corY, lanterns, teslas, saws, lasers,")

# ---- GLX: shader branches and the marker (as the sample; alpha kept for wraiths)
rep("    'void main() {\\n' +\n    '  if (vRc.x < -4e7)",
    "    // c5: 4x4 Bayer threshold by arithmetic (same 16 values as the table [0 8 2 10 / 12 4 14 6 / 3 11 1 9 / 15 7 13 5] + 0.5, over 16);\n"
    "    // the const float[16] table with a dynamic index pushed E4c2 splash entries to 5.0-9.4 ms (4 of 4 runs; this form 2 of 10, old build 1 of 10)\n"
    "    'float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }\\n' +\n"
    "    'float bayer4(vec2 q) { return bayer2(0.5 * q) * 0.25 + bayer2(q) + 0.03125; }\\n' +\n"
    "    'void main() {\\n' +\n"
    "    '  if (vRc.x < -8e7) { vec2 p = floor(vUv) + 0.5; float d = length(p - vRc.zw) / max(vRc.y, 1.0); float n = vn(p * 0.22 + vec2(time * 0.6, -time * 0.4));\\n' +\n"
    "    '    float e = 1.0 - d + (n - 0.5) * 0.45; if (e <= 0.0) discard;\\n' +\n"
    "    '    if (e < 0.07) { outColor = vec4(vCol.rgb, 1.0); return; }\\n' +\n"
    "    '    if (bayer4(p) > clamp(e * 1.6, 0.0, 0.55)) discard; outColor = vec4(vCol.rgb * vCol.a, 1.0); return; }\\n' +\n"
    "    '  if (vRc.x < -7e7) { vec4 t = texture(map, vUv); float l = dot(t.rgb, vec3(0.299, 0.587, 0.114)), ch = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b));\\n' +\n"
    "    '    vec3 o = vRc.x < -7.7e7 || (ch > 0.12 && !(t.r > t.b + 0.1 && t.g > t.b + 0.05)) ? vCol.rgb * (l < 0.25 ? 0.4 : (l < 0.5 ? 0.7 : 1.0)) : t.rgb; outColor = vec4(o, t.a * vCol.a); return; }\\n' +\n"
    "    '  if (vRc.x < -6e7) { outColor = vec4(vCol.rgb, texture(map, vUv).a * vCol.a); return; }\\n' +\n"
    "    '  if (vRc.x < -4e7)")
rep("Rc[o + i] = whiteOn ? -5e7 : rx0;", "Rc[o + i] = whiteOn ? -5e7 : (markV !== 0 ? markV : rx0);")
rep("for (let i = 0; i < 16; i += 4) { Cc[o + i] = r; Cc[o + i + 1] = g; Cc[o + i + 2] = b;",
    "if (markV !== 0) { r = mR; g = mG; b = mB; }\n      for (let i = 0; i < 16; i += 4) { Cc[o + i] = r; Cc[o + i + 1] = g; Cc[o + i + 2] = b;")
rep("    let whiteOn = false;\n",
    "    let whiteOn = false;\n    // c5: a marker for the following image draws (-6.5e7 silhouette in the mark colour, -7.5e7 palette swap to it, -7.9e7 all pixels by lightness) and its colour\n"
    "    let markV = 0, mR = 255, mG = 255, mB = 255;\n")
rep("      silhouette: function (on) { whiteOn = on; },",
    "      silhouette: function (on) { whiteOn = on; },\n"
    "      mark: function (v, r, g, b) { markV = v; mR = r; mG = g; mB = b; },\n"
    "      // c5 creep: one quad, disc of radius rad round cx, cy (screen px), dithered in the shader\n"
    "      creep: function (cx, cy, rad, r, g, b, dark) { if (flat) return; rx0 = -8.5e7; ry0 = rad; rx1 = cx; ry1 = cy;\n"
    "        quad(curT === null ? white : curT, 1, 1, cx - rad - 3, cy - rad - 3, 2 * rad + 6, 2 * rad + 6, cx - rad - 3, cy - rad - 3, 2 * rad + 6, 2 * rad + 6, r, g, b, Math.round(dark * 255)); rx0 = -BIG; ry0 = -BIG; rx1 = BIG; ry1 = BIG; },")

# ---- render side
rep("    const sa = core.spikeState(t, 0), sb = core.spikeState(t, cfg.COUNTER_OFFSET), pd = core.padState(t);\n    artHazards(t, sa, sb, pd);\n    artFire(t, sb);",
    "    const sa = core.spikeState(t, 0), sb = core.spikeState(t, cfg.COUNTER_OFFSET), pd = core.padState(t);\n"
    "    corPrep(sb);\n"
    "    if (corOn && cfg.FEATURES.corruptCreep && ctx.creep) artCreep();\n"
    "    if (corOn && corGL) artCorTiles();\n"
    "    artHazards(t, sa, sb, pd);\n    artFire(t, sb);")
rep("    artTeslasSaws(t, lp);\n    const orbs = core.orbs,",
    "    artTeslasSaws(t, lp);\n    if (corOn && corPh === 0) artTendrils();\n    const orbs = core.orbs,")
# pieces
rep("      if ((f & F.SPA) && sa > 0) { if (sa === 2 && flA) spkFlash(0, x, y); else S(A_SPK[sa - 1], x, y); }\n      if ((f & F.SPB) && sb > 0) { if (sb === 2 && flB) spkFlash(1, x, y); else S(A_SPK[1 + sb], x, y); }",
    "      const cs = corSpk && (f & F.SPA) !== 0 && (f & F.SPB) !== 0;\n"
    "      if ((f & F.SPA) && sa > 0) { if (sa === 2 && flA) spkFlash(0, x, y); else if (cs) corS(A_SPK[sa - 1], x, y); else S(A_SPK[sa - 1], x, y); }\n"
    "      if ((f & F.SPB) && sb > 0) { if (sb === 2 && flB) spkFlash(1, x, y); else if (cs) corS(A_SPK[1 + sb], x, y); else S(A_SPK[1 + sb], x, y); }")
rep("      S(A_TUR[o * 10 + (tu.dir + 1) * 2 + (ph < cfg.TURRET_WARN ? 1 : 0)], tu.x - 8, OY + tu.y - 8);",
    "      if (corOn && tu.spd > 1) corS(A_TUR[o * 10 + (tu.dir + 1) * 2 + (ph < cfg.TURRET_WARN ? 1 : 0)], tu.x - 8, OY + tu.y - 8);\n"
    "      else S(A_TUR[o * 10 + (tu.dir + 1) * 2 + (ph < cfg.TURRET_WARN ? 1 : 0)], tu.x - 8, OY + tu.y - 8);")
rep("    for (let i = 0; i < lan.length; i++) if (lan[i].on) S(A_LAN[lp < cfg.SPIKE_WARN ? 1 : 0], lan[i].x - 8, OY + lan[i].y - 8);",
    "    for (let i = 0; i < lan.length; i++) if (lan[i].on) { if (corOn && lan[i].k > cfg.LANTERN_R) corS(A_LAN[lp < cfg.SPIKE_WARN ? 1 : 0], lan[i].x - 8, OY + lan[i].y - 8); else S(A_LAN[lp < cfg.SPIKE_WARN ? 1 : 0], lan[i].x - 8, OY + lan[i].y - 8); }")
rep("      S(A_LAS[o.dir], o.x - 8, OY + o.y - 8);", "      if (corOn && o.both) corS(A_LAS[o.dir], o.x - 8, OY + o.y - 8); else S(A_LAS[o.dir], o.x - 8, OY + o.y - 8);")
rep("      S(A_TES[charging ? 1 : 0], o.x - 8, OY + o.y - 8);", "      if (corOn && o.r > cfg.TESLA_R) corS(A_TES[charging ? 1 : 0], o.x - 8, OY + o.y - 8); else S(A_TES[charging ? 1 : 0], o.x - 8, OY + o.y - 8);")
rep("      S(A_SAW[sf], o.x - 8, OY + o.y - 8);", "      if (corOn && o.spd > 1) corS(A_SAW[sf], o.x - 8, OY + o.y - 8); else S(A_SAW[sf], o.x - 8, OY + o.y - 8);")
# monsters
rep("    blit(IMG_FIG, fsx, fsy, cw, ch, fx0, fy0);\n    if (i < 32) {",
    "    if (corOn && e.cor) corBlit(fsx, fsy, cw, ch, fx0, fy0, x, y); else blit(IMG_FIG, fsx, fsy, cw, ch, fx0, fy0);\n    if (i < 32) {")
# helpers, before artLanterns
rep("  function artLanterns(lp) {",
r"""  // c5 corruption look: helpers (state and colour cache above the /*FRAME*/ marker)
  // phase 0 = hers with the tendrils (and before them in the takeover chamber), 1 = flash in his colour, 2 = his (swapped)
  function corPrep(sb) {
    corOn = G.corrupt !== '' && cfg.FEATURES.manaCorruption;
    if (!corOn) return;
    if (core.ranger.col !== corKey) corColour(core.ranger.col);
    corGL = !!ctx.mark && cfg.FEATURES.corruptSwap; corSpk = G.corrupt === 'spike'; corOut = sb === 1;
    const TK = cfg.ART.TAKE;
    corTa = cfg.FEATURES.corruptTake && G.ctRoom === room.entryIndex && G.state === 'room' ? room.t - G.ctAt : 99;
    corPh = corTa < TK[0] ? 0 : (corTa < TK[0] + TK[1] ? 1 : 2);
  }
  // a corrupted piece's sprite at screen x, y (top left)
  function corS(id, x, y) {
    if (corPh === 1 && ctx.mark) { ctx.mark(-6.5e7, corR, corG, corB); S(id, x, y); ctx.mark(0, 255, 255, 255); return; }
    if (corPh === 0 || !corGL) { S(id, x, y); return; }
    if (corOut) { ctx.mark(-6.5e7, corLR, corLG, corLB); S(id, x - 1, y); S(id, x + 1, y); S(id, x, y - 1); S(id, x, y + 1); }
    ctx.mark(corMode, corR, corG, corB); S(id, x, y); ctx.mark(0, 255, 255, 255);
  }
  // a corrupted monster's figure cell; the tendrils follow it during the takeover (cx, cy its centre, screen)
  function corBlit(sx, sy, w, h, x, y, cx, cy) {
    if (corPh === 1 && ctx.mark) { ctx.mark(-6.5e7, corR, corG, corB); blit(IMG_FIG, sx, sy, w, h, x, y); ctx.mark(0, 255, 255, 255); return; }
    if (corPh === 0 || !corGL) { blit(IMG_FIG, sx, sy, w, h, x, y); if (corPh === 0 && corTa >= 0) tendrilsAt(cx, cy - OY, 7); return; }
    // figures: the 1 px outline in his colour stays on (bone and steel have no colour to swap), lightened on his beat's warn
    if (corOut) ctx.mark(-6.5e7, corLR, corLG, corLB); else ctx.mark(-6.5e7, corR, corG, corB);
    { blit(IMG_FIG, sx, sy, w, h, x - 1, y); blit(IMG_FIG, sx, sy, w, h, x + 1, y); blit(IMG_FIG, sx, sy, w, h, x, y - 1); blit(IMG_FIG, sx, sy, w, h, x, y + 1); }
    ctx.mark(-7.5e7, corR, corG, corB); blit(IMG_FIG, sx, sy, w, h, x, y); ctx.mark(0, 255, 255, 255);
  }
  // B: creep under every corrupted piece (centres from the rules' placement), growing during the takeover
  function artCreep() {
    const C5 = cfg.ART.CREEP, TK = cfg.ART.TAKE, grow = corPh === 0 ? (corTa < 0 ? 0.15 : Math.max(0.15, corTa / TK[0])) : 1, n = room.corN;
    for (let i = 0; i < n; i++) ctx.creep(core.corX[i], OY + core.corY[i] + 2, C5[0] * grow, corR, corG, corB, C5[1]);
  }
  // C: tendrils crawl in from the creep rim and curl round each corrupted piece: 1 px bodies in his dark colour, tips in his colour
  function artTendrils() {
    if (corTa < 0) return;
    const n = room.corN;
    for (let i = 0; i < n; i++) tendrilsAt(core.corX[i], core.corY[i], i);
  }
  function tendrilsAt(x, y, i) {
    const TK = cfg.ART.TAKE, g = Math.min(1, corTa / (TK[0] * 0.85)), R0 = cfg.ART.CREEP[0];
    for (let j = 0; j < TK[2]; j++) {
      const a0 = j * 6.2832 / TK[2] + i * 0.7;
      let lx = 0, ly = 0;
      for (let s = 0; s <= 18; s++) {
        const u = s / 18; if (u > g) break;
        const rad = R0 * (1 - u) + 5 * u, a = a0 + Math.sin(u * 3.1416) * 0.9 + u * 1.6;
        lx = Math.round(x + Math.cos(a) * rad); ly = Math.round(y + Math.sin(a) * rad);
        R(lx, OY + ly, 1, 2, corDark);
      }
      R(lx, OY + ly, 1, 1, corKey);
    }
  }
  // A on tar / glyph: their tiles are in the baked room layer, so corrupted ones are drawn again over it through the marker
  // (tile list rebuilt only when room.version changes)
  function artCorTiles() {
    const fl = G.corrupt === 'tar' ? F.TAR : (G.corrupt === 'glyph' ? F.GLYPH : 0);
    if (!fl) return;
    if (corTV !== room.version) {
      corTV = room.version; corTN = 0;
      for (let r = 1; r < cfg.ROWS - 1; r++) for (let c = 1; c < cfg.COLS - 1; c++) {
        if (!(core.flagsAt(c, r) & fl) || corTN >= corTI.length) continue;
        corTI[corTN] = fl === F.TAR ? A_TAR[((hashBits(c, r) >>> 10) % 3) * 16 + nbMask(c, r, F.TAR)] : A_GLYPH[runPos(c, r, 1, 0) + 3 * runPos(c, r, 0, 1)];
        corTX[corTN] = c * T; corTY[corTN] = OY + r * T; corTN++;
      }
    }
    if (corPh === 0) return;
    // whole-tile art: no beat outline (it would draw light seams between the tiles of one patch)
    // tar is dark olive with no colour to swap: all its pixels take his ramp by lightness
    const ko = corOut; corOut = false; if (fl === F.TAR) corMode = -7.9e7;
    for (let i = 0; i < corTN; i++) corS(corTI[i], corTX[i], corTY[i]);
    corOut = ko; corMode = -7.5e7;
  }
  function artLanterns(lp) {""")
# setup outside the per-frame region: state, tile list, colour parse (runs only when the ranger colour changes)
rep("  let kfSeen = 0;\n  /*FRAME*/\n",
r"""  let kfSeen = 0;
  // c5 corruption look (owner 2026-12-08 12:39 "mixed"): per frame state (corPrep), corrupted tar / glyph tiles of this room version,
  // his colour (parsed only when the ranger changes)
  let corOn = false, corGL = false, corSpk = false, corPh = 2, corTa = 99, corOut = false, corKey = '', corR = 0, corG = 0, corB = 0, corLR = 0, corLG = 0, corLB = 0, corDark = '#000000', corTV = -1, corTN = 0, corMode = -7.5e7;
  const corTI = new Int16Array(400), corTX = new Int16Array(400), corTY = new Int16Array(400);
  function corColour(h) {
    corKey = h; corR = parseInt(h.slice(1, 3), 16); corG = parseInt(h.slice(3, 5), 16); corB = parseInt(h.slice(5, 7), 16);
    corLR = (corR + 255) >> 1; corLG = (corG + 255) >> 1; corLB = (corB + 255) >> 1;
    corDark = 'rgb(' + Math.round(corR * 0.45) + ',' + Math.round(corG * 0.45) + ',' + Math.round(corB * 0.45) + ')';
  }
  /*FRAME*/
""")
open(P, 'w').write(src)
print('index.html ported', len(src))

# c5 SAMPLE (owner 2026-12-08 10:08: corruption glitch "look cheap. we are on 3js. /reframe /pixel-vfx for a better proposal").
# builds/e4b/sample_c5.html = index.html + three switches, nothing in index.html:
#   corruptSwap  (A) corrupted pieces: palette swap of her violets to the Hero's ramp in the batch shader (lightness bands; greys, gold kept);
#                    on his counter beat's warn (0.5 s before his strike) a 1 px outline in his colour lightened half to white (4 offsets)
#   corruptCreep (B) creep under each corrupted piece: a disc of his dark colour, Bayer 4x4 ordered dither (whole pixels), a crawling noise
#                    edge in his colour (dissolve edge), all one quad in the batch shader
#   corruptTake  (C) the takeover: 5 tendrils per piece crawl in from the creep rim and wrap it over 0.8 s while the creep grows, then a
#                    0.1 s flash of the piece in his colour and the swap is on (G.ctAt = start, room time)
# usage: python3 tools/c5/make_corrupt_sample.py
import os
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
src = open(os.path.join(ROOT, 'builds/e4b/index.html')).read()
def rep(a, b):
    global src
    assert src.count(a) == 1, (src.count(a), a[:80])
    src = src.replace(a, b)
rep("    GRADE: [0.09, '#5a78c8', '#7a6ec8', '#c85a78', '#dc5032'],\n  },",
    "    GRADE: [0.09, '#5a78c8', '#7a6ec8', '#c85a78', '#dc5032'],\n"
    "    // c5 SAMPLE: creep radius px, creep dark share of his colour; takeover tendril time s, flash s, tendrils per piece\n"
    "    CREEP: [22, 0.38],\n    TAKE: [0.8, 0.1, 5],\n  },")
rep("  FEATURES: { fireLook: true,", "  // c5 SAMPLE switches (not approved): corruptSwap corruptCreep corruptTake\n  FEATURES: { corruptSwap: true, corruptCreep: true, corruptTake: true, fireLook: true,")
rep("    popT: 9, popC: 0,", "    ctAt: -9, popT: 9, popC: 0,")
# shader: bayer + three branches
rep("    'void main() {\\n' +\n    '  if (vRc.x < -4e7)",
    "    'float bayer4(vec2 q) { ivec2 i = ivec2(mod(q, 4.0)); const float m[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0); return (m[i.x + i.y * 4] + 0.5) / 16.0; }\\n' +\n"
    "    'void main() {\\n' +\n"
    "    '  if (vRc.x < -8e7) { vec2 p = floor(vUv) + 0.5; float d = length(p - vRc.zw) / max(vRc.y, 1.0); float n = vn(p * 0.22 + vec2(time * 0.6, -time * 0.4));\\n' +\n"
    "    '    float e = 1.0 - d + (n - 0.5) * 0.45; if (e <= 0.0) discard;\\n' +\n"
    "    '    if (e < 0.07) { outColor = vec4(vCol.rgb, 1.0); return; }\\n' +\n"
    "    '    if (bayer4(p) > clamp(e * 1.6, 0.0, 0.55)) discard; outColor = vec4(vCol.rgb * vCol.a, 1.0); return; }\\n' +\n"
    "    '  if (vRc.x < -7e7) { vec4 t = texture(map, vUv); float l = dot(t.rgb, vec3(0.299, 0.587, 0.114)), ch = max(t.r, max(t.g, t.b)) - min(t.r, min(t.g, t.b));\\n' +\n"
    "    '    vec3 o = ch > 0.12 && t.b > t.g + 0.08 ? vCol.rgb * (l < 0.25 ? 0.4 : (l < 0.5 ? 0.7 : 1.0)) : t.rgb; outColor = vec4(o, t.a); return; }\\n' +\n"
    "    '  if (vRc.x < -6e7) { outColor = vec4(vCol.rgb, texture(map, vUv).a); return; }\\n' +\n"
    "    '  if (vRc.x < -4e7)")
rep("Rc[o + i] = whiteOn ? -5e7 : rx0;", "Rc[o + i] = whiteOn ? -5e7 : (markV !== 0 ? markV : rx0);")
rep("for (let i = 0; i < 16; i += 4) { Cc[o + i] = r; Cc[o + i + 1] = g; Cc[o + i + 2] = b;",
    "if (markV !== 0) { r = mR; g = mG; b = mB; }\n      for (let i = 0; i < 16; i += 4) { Cc[o + i] = r; Cc[o + i + 1] = g; Cc[o + i + 2] = b;")
rep("    let whiteOn = false;\n", "    let whiteOn = false;\n    // c5 sample: a marker for the following image draws (-6.5e7 his-colour silhouette, -7.5e7 palette swap) and its colour\n    let markV = 0, mR = 255, mG = 255, mB = 255;\n")
rep("      silhouette: function (on) { whiteOn = on; },",
    "      silhouette: function (on) { whiteOn = on; },\n"
    "      mark: function (v, r, g, b) { markV = v; mR = r; mG = g; mB = b; },\n"
    "      creep: function (cx, cy, rad, r, g, b, dark) { if (flat) return; rx0 = -8.5e7; ry0 = rad; rx1 = cx; ry1 = cy;\n"
    "        quad(curT === null ? white : curT, 1, 1, cx - rad - 3, cy - rad - 3, 2 * rad + 6, 2 * rad + 6, cx - rad - 3, cy - rad - 3, 2 * rad + 6, 2 * rad + 6, r, g, b, Math.round(dark * 255)); rx0 = -BIG; ry0 = -BIG; rx1 = BIG; ry1 = BIG; },")
# render side
rep("    artHazards(t, sa, sb, pd);\n    artFire(t, sb);",
    "    artHazards(t, sa, sb, pd);\n    if (G.corrupt && cfg.FEATURES.corruptCreep && ctx.creep) artCreep(t);\n    artFire(t, sb);")
rep("  function artLanterns(lp) {\n    const lan = core.lanterns, ringOn = lp >= cfg.SPIKE_WARN && lp < cfg.SPIKE_WARN + cfg.LANTERN_RING_TIME;\n    for (let i = 0; i < lan.length; i++) if (lan[i].on) S(A_LAN[lp < cfg.SPIKE_WARN ? 1 : 0], lan[i].x - 8, OY + lan[i].y - 8);",
    "  function artLanterns(lp) {\n    const lan = core.lanterns, ringOn = lp >= cfg.SPIKE_WARN && lp < cfg.SPIKE_WARN + cfg.LANTERN_RING_TIME;\n"
    "    for (let i = 0; i < lan.length; i++) if (lan[i].on) { if (G.corrupt === 'lantern') corruptSpr(A_LAN[lp < cfg.SPIKE_WARN ? 1 : 0], lan[i].x, lan[i].y, i); else S(A_LAN[lp < cfg.SPIKE_WARN ? 1 : 0], lan[i].x - 8, OY + lan[i].y - 8); }")
rep("  function artLanterns(lp) {",
r"""  // c5 sample: his colour as 0-255 numbers (ranger colour of this cycle)
  function hisRGB(k) { const h = core.ranger.col; return parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16); }
  // c5 sample (A + C): a corrupted piece sprite (16 px, centred on x, y room coords): before the takeover ends it is drawn as hers with the
  // tendrils over it; then a flash in his colour; then palette-swapped, with a 1 px outline in his colour during his counter beat's warn
  function corruptSpr(spr, x, y, i) {
    const r = hisRGB(0), g = hisRGB(1), b = hisRGB(2), TK = cfg.ART.TAKE, ta = cfg.FEATURES.corruptTake ? room.t - G.ctAt : 99;
    if (!ctx.mark || !cfg.FEATURES.corruptSwap) { S(spr, x - 8, OY + y - 8); if (ta >= 0 && ta < TK[0]) artTendrils(x, y, ta, i); return; }
    if (ta >= 0 && ta < TK[0]) { S(spr, x - 8, OY + y - 8); artTendrils(x, y, ta, i); return; }
    if (ta >= TK[0] && ta < TK[0] + TK[1]) { ctx.mark(-6.5e7, r, g, b); S(spr, x - 8, OY + y - 8); ctx.mark(0, 255, 255, 255); return; }
    if (core.spikeState(room.t, cfg.COUNTER_OFFSET) === 1) { ctx.mark(-6.5e7, (r + 255) >> 1, (g + 255) >> 1, (b + 255) >> 1); S(spr, x - 9, OY + y - 8); S(spr, x - 7, OY + y - 8); S(spr, x - 8, OY + y - 9); S(spr, x - 8, OY + y - 7); }
    ctx.mark(-7.5e7, r, g, b); S(spr, x - 8, OY + y - 8); ctx.mark(0, 255, 255, 255);
  }
  // c5 sample (C): tendrils crawl in from the creep rim and curl round the piece: 1 px bodies in his dark colour, tips in his colour
  function artTendrils(x, y, ta, i) {
    const TK = cfg.ART.TAKE, g = Math.min(1, ta / (TK[0] * 0.85)), R0 = cfg.ART.CREEP[0], dark = 'rgb(' + Math.round(hisRGB(0) * 0.45) + ',' + Math.round(hisRGB(1) * 0.45) + ',' + Math.round(hisRGB(2) * 0.45) + ')';
    for (let j = 0; j < TK[2]; j++) {
      const a0 = j * 6.2832 / TK[2] + i * 0.7;
      let lx = 0, ly = 0;
      for (let s = 0; s <= 18; s++) {
        const u = s / 18; if (u > g) break;
        const rad = R0 * (1 - u) + 5 * u, a = a0 + Math.sin(u * 3.1416) * 0.9 + u * 1.6;
        lx = Math.round(x + Math.cos(a) * rad); ly = Math.round(y + Math.sin(a) * rad);
        R(lx, OY + ly, 1, 2, dark);
      }
      R(lx, OY + ly, 1, 1, core.ranger.col);
    }
  }
  // c5 sample (B): creep under every corrupted piece (lantern / tesla / turret / laser / saw start, and patches' centres)
  function artCreep(t) {
    const C5 = cfg.ART.CREEP, ta = cfg.FEATURES.corruptTake ? room.t - G.ctAt : 99, grow = ta >= 0 && ta < cfg.ART.TAKE[0] ? Math.max(0.15, ta / cfg.ART.TAKE[0]) : 1;
    const pool = G.corrupt === 'lantern' ? core.lanterns : G.corrupt === 'tesla' ? core.teslas : G.corrupt === 'turret' ? core.turrets : G.corrupt === 'laser' ? core.lasers : null;
    if (!pool) return;
    for (let i = 0; i < pool.length; i++) if (pool[i].on) ctx.creep(pool[i].x, OY + pool[i].y + 2, C5[0] * grow, hisRGB(0), hisRGB(1), hisRGB(2), C5[1]);
  }
  function artLanterns(lp) {""")
open(os.path.join(ROOT, 'builds/e4b/sample_c5.html'), 'w').write(src)
print('sample_c5.html written', len(src))

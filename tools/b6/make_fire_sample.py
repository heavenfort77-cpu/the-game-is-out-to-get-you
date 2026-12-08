# b6 (owner 2026-12-08 07:49 "fix both before it goes in: tongues the full height, and flames that spill a few pixels past the edge and
# fade, so there's no straight cut"): SAMPLE builds/e4b/sample_b6.html = index.html + FEATURES.fireLook (+ motes: embers off the front).
# The fire is a branch of the batch shader (FSB, b5); this adds three shared uniforms (frontL, frontR, look) and, with fireLook on:
#   front column: no edge thinning, a tall tongue term (full height); the front quad reaches SPILL px past its column and the flames fade
#   out over those px (no straight cut); columns behind the front burn down to char with embers (as in the b3 sample).
# usage: python3 tools/b6/make_fire_sample.py
G = '/home/claude/the-game-is-out-to-get-you/builds/e4b/'
s = open(G + 'index.html').read()
def once(a, b):
    global s
    assert s.count(a) == 1, 'not once: ' + a[:90]
    s = s.replace(a, b)
once("    FOOT: [16, 5, 0.6]\n", """    FOOT: [16, 5, 0.6],
    // b6 SAMPLE (owner 2026-12-08 07:49): fire look: spill past the front column px; embers off the front: count, life s
    FIRE_SPILL: 8,
    EMBERS: [16, 1.6],
""")
once("  FEATURES: { lightPool: true,", "  // b6 SAMPLE switches: fireLook (the reworked fire), embers (motes off the fire front)\n  FEATURES: { fireLook: true, embers: true, lightPool: true,")
# shader: three uniforms and the look in the fire branch
once("uniform float time;\\nuniform float top;\\nuniform float bottom;\\nin vec2 vUv;", "uniform float time;\\nuniform float top;\\nuniform float bottom;\\nuniform float frontL;\\nuniform float frontR;\\nuniform float look;\\nuniform float spill;\\nin vec2 vUv;")
once("    '    float f = n * 0.95 + base * 0.62 - 0.32 - vCol.g * lx * 0.45 - step(reach + 0.04, hy);\\n' +\n    '    if (f < 0.5) discard;\\n' +\n",
     "    '    float dist = vCol.b > 0.5 ? p.x - frontR : frontL - p.x;\\n' +\n"
     "    '    float front = look * vCol.g * (1.0 - clamp((dist - 12.0) / 10.0, 0.0, 1.0)), age = look * clamp((dist - 16.0) / 48.0, 0.0, 1.0);\\n' +\n"
     "    '    float tongue = front * 0.55 * (vn(vec2(p.x * 0.28 + 3.0, (p.y + time * 110.0) * 0.032)) - 0.42);\\n' +\n"
     "    '    float sp = look * clamp((4.0 - dist) / (spill + 2.0), 0.0, 1.0);\\n' +\n"
     "    '    float f = n * 0.95 + base * 0.62 - 0.32 - vCol.g * lx * 0.45 * (1.0 - 0.6 * look) - step(reach + 0.04, hy) + tongue * (1.0 - sp) - age * 0.4 - sp * 1.6;\\n' +\n"
     "    '    if (f < 0.5) { if (age > 0.15) { float e = h21(p + floor(time * 6.0) * 17.0); if (e > 0.992) { outColor = vec4(1.0, 0.604, 0.235, 1.0); return; } outColor = vec4(0.07, 0.04, 0.05, 0.55 * age); return; } discard; }\\n' +\n")
once("    const fireU = { time: { value: 0 }, top: { value: 0 }, bottom: { value: H } };",
     "    const fireU = { time: { value: 0 }, top: { value: 0 }, bottom: { value: H }, frontL: { value: 0 }, frontR: { value: 0 }, look: { value: 0 }, spill: { value: 8 } };")
for old in ["uniforms: { map: { value: white }, bufH: { value: bufHv }, time: fireU.time, top: fireU.top, bottom: fireU.bottom },",
            "uniforms: { map: { value: map }, bufH: { value: 1 }, time: fireU.time, top: fireU.top, bottom: fireU.bottom },"]:
    once(old, old.replace("bottom: fireU.bottom },", "bottom: fireU.bottom, frontL: fireU.frontL, frontR: fireU.frontR, look: fireU.look, spill: fireU.spill },"))
once("      fireTime: function (t, top, bottom) { fireU.time.value = t; fireU.top.value = top; fireU.bottom.value = bottom; }",
     "      fireTime: function (t, top, bottom, fl, fr2, look, spill) { fireU.time.value = t; fireU.top.value = top; fireU.bottom.value = bottom; fireU.frontL.value = fl || 0; fireU.frontR.value = fr2 || 0; fireU.look.value = look ? 1 : 0; fireU.spill.value = spill || 8; }")
# shell: fronts and the look into the shader; the front quads reach FIRE_SPILL past their column
once("    if (gl) ctx.fireTime(Math.floor(t * cfg.ART.FIRE_FPS) / cfg.ART.FIRE_FPS, OY, H);",
     "    const look = cfg.FEATURES.fireLook, SP = look ? cfg.ART.FIRE_SPILL : 0;\n"
     "    if (gl) ctx.fireTime(Math.floor(t * cfg.ART.FIRE_FPS) / cfg.ART.FIRE_FPS, OY, H, fc >= 0 ? (fc + 1) * T : T, core.fire2Col(t) * T, look, cfg.ART.FIRE_SPILL);")
once("      if (sb === 2) { ctx.fire(f2 * T, OY, T, H - OY, 1, 1, 1); ctx.fire((f2 + 1) * T, OY, (cfg.COLS - 2 - f2) * T, H - OY, 1, 0, 1); }",
     "      if (sb === 2) { ctx.fire(f2 * T - SP, OY, T + SP, H - OY, 1, 1, 1); ctx.fire((f2 + 1) * T, OY, (cfg.COLS - 2 - f2) * T, H - OY, 1, 0, 1); }")
once("      if (fc >= 0) { if (fc > 0) ctx.fire(0, OY, fc * T, H - OY, 1, 0, 0); ctx.fire(fc * T, OY, T, H - OY, 1, 1, 0); }",
     "      if (fc >= 0) { if (fc > 0) ctx.fire(0, OY, fc * T, H - OY, 1, 0, 0); ctx.fire(fc * T, OY, Math.min(T + SP, W - fc * T), H - OY, 1, 1, 0); }")
# embers off the bonfire front (stateless), drawn after the light pool so they glow over the darkness
once("    if (cfg.FEATURES.lightPool) litDraw(t);\n  }\n",
     "    if (cfg.FEATURES.lightPool) litDraw(t);\n    if (cfg.FEATURES.embers) artEmbers(t);\n  }\n"
     "  // b6 sample: embers off the bonfire front: position from time and index (no state), bright to dark red as they rise and drift\n"
     "  function artEmbers(t) {\n    if (!room.fire) return;\n    const E2 = cfg.ART.EMBERS, fc = core.fireCol(t), fx = fc >= 0 ? (fc + 1) * T : T, span = H - OY;\n"
     "    for (let i = 0; i < E2[0]; i++) {\n      const ph = (t / E2[1] + i * 0.618) % 1, by = ((i * 2654435761) >>> 0) % span;\n"
     "      const x = fx - 4 + ph * 20 + Math.sin(t * 3 + i) * 3, y = OY + by - ph * 28;\n"
     "      if (y < OY || ph > 0.9) continue;\n      R(x | 0, y | 0, 1, 1, ph < 0.3 ? '#ffd56a' : (ph < 0.65 ? '#ff9a3c' : '#a8281a'));\n    }\n  }\n")
open(G + 'sample_b6.html', 'w').write(s)
print('sample_b6.html written', len(s))

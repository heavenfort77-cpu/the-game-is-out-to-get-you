# b3 (owner 2026-12-07 22:01 "do point 5-8", 22:04 "7" = rework the fire look): SAMPLE build only, nothing here is in index.html.
# builds/e4b/sample_b3.html = index.html + seven looks, each behind a FEATURES switch (on in the sample), values in CONFIG.ART:
#   placePop (placing a piece: white outline burst + dust), corruptGlitch (corrupted pieces slice and colour-split now and then),
#   wallFace (a darker front face under every wall top, baked into the room layer), killPunch (the room zooms in a little on a kill),
#   motes (embers off the fire front, dust in lantern light), chamberGrade (one tint per chamber pair, cold to warm), fireLook (shader:
#   flame tongues at the front, burnt columns burn down to embers and char).
# usage: python3 tools/b3/make_sample.py
import re
G = '/home/claude/the-game-is-out-to-get-you/builds/e4b/'
s = open(G + 'index.html').read()
def once(a, b):
    global s
    assert s.count(a) == 1, 'not once: ' + a[:90]
    s = s.replace(a, b)

# ---- CONFIG ----
once("    FOOT: [16, 5, 0.6]\n", """    FOOT: [16, 5, 0.6],
    // b3 SAMPLES (owner 2026-12-07 22:01, not approved): placement pop: seconds, dust pixels, outline growth px
    POP: [0.24, 6, 3],
    // b3: corruption glitch: period s, glitch time s, slices, colour split px
    GLITCH: [1.3, 0.14, 3, 2],
    // b3: wall face under a wall top: height px, face colour, mortar colour, contact shadow colour
    FACE: [4, '#2b2338', '#1d1727', '#110d17'],
    // b3: kill punch-in: seconds, peak zoom
    PUNCH: [0.16, 1.05],
    // b3: motes: embers off the fire front, dust per lit lantern, ember life s, dust alpha
    MOTES: [16, 8, 1.6, 0.35],
    // b3: chamber grade: tint alpha, then colours for chambers 1-2, 3-4 (midway boss), 5-6, 7-8 (throne)
    GRADE: [0.09, '#5a78c8', '#7a6ec8', '#c85a78', '#dc5032'],
""")
once("  FEATURES: { lightPool: true,", "  // b3 SAMPLE switches (owner 2026-12-07 22:01): placePop corruptGlitch wallFace killPunch motes chamberGrade fireLook\n  FEATURES: { placePop: true, corruptGlitch: true, wallFace: true, killPunch: true, motes: true, chamberGrade: true, fireLook: true, lightPool: true,")
# ---- kill punch: where a kill happened (room time) ----
once("    choice: 0, brutal: false, pact: 0,", "    punchAt: -9, punchX: 0, punchY: 0,\n    choice: 0, brutal: false, pact: 0,")
once("    e.on = false; if (e.guard) room.guards--; G.stats.kills++;\n", "    e.on = false; if (e.guard) room.guards--; G.stats.kills++;\n    if (cfg.FEATURES.killPunch && G.state === 'room') { G.punchAt = room.t; G.punchX = e.x; G.punchY = e.y; }\n")
# ---- GLX: a view (zoom about a point) for the punch-in; positions only (Canvas2D uses setTransform) ----
once("    let fs = '', fr = 0, fg = 0, fb = 0, fa = 255, ga = 1, sc = 1;\n", "    let fs = '', fr = 0, fg = 0, fb = 0, fa = 255, ga = 1, sc = 1;\n    // b3: view zoom (X = x * vz + vx, logical px), 1 / 0 / 0 = none\n    let vz = 1, vx = 0, vy = 0;\n")
once("    function fillQuad(x, y, w, h) {\n      if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }\n", "    function fillQuad(x, y, w, h) {\n      if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }\n      if (vz !== 1) { x = x * vz + vx; y = y * vz + vy; w *= vz; h *= vz; }\n")
once("        if (dw < 0) { dx += dw; dw = -dw; } if (dh < 0) { dy += dh; dh = -dh; }\n        if (!(sw > 0 && sh > 0 && dw > 0 && dh > 0)) return;\n",
     "        if (dw < 0) { dx += dw; dw = -dw; } if (dh < 0) { dy += dh; dh = -dh; }\n        if (vz !== 1) { dx = dx * vz + vx; dy = dy * vz + vy; dw *= vz; dh *= vz; }\n        if (!(sw > 0 && sh > 0 && dw > 0 && dh > 0)) return;\n")
once("      begin: function () { n = 0; runs = 0; curT = null; },", "      begin: function () { n = 0; runs = 0; curT = null; },\n      // b3: zoom about (cx, cy) for the following draws (1 = none)\n      view: function (z, cx, cy) { vz = z; vx = cx * (1 - z); vy = cy * (1 - z); },")
# ---- fire look: two fronts and the look switch into the shader ----
once("'precision highp float;\\nuniform float time;\\nuniform float top;\\nuniform float bottom;\\n", "'precision highp float;\\nuniform float time;\\nuniform float top;\\nuniform float bottom;\\nuniform float frontL;\\nuniform float frontR;\\nuniform float look;\\n")
once("  float f = n * 0.95 + base * 0.62 - 0.32 - vCol.g * lx * 0.45 - step(reach + 0.04, hy);\\n' +\n    '  if (f < 0.5) discard;\\n' +\n",
     "  float dist = vCol.b > 0.5 ? p.x - frontR : frontL - p.x, age = look * clamp((dist - 16.0) / 48.0, 0.0, 1.0);\\n' +\n"
     "    '  float tongue = look * step(0.0, dist) * (1.0 - clamp(dist / 16.0, 0.0, 1.0)) * 0.42 * vn(vec2(p.x * 0.22 + 3.0, (p.y + time * 95.0) * 0.045));\\n' +\n"
     "    '  float f = n * 0.95 + base * 0.62 - 0.32 - vCol.g * lx * 0.45 * (1.0 - 0.7 * look) - step(reach + 0.04, hy) + tongue - age * 0.4;\\n' +\n"
     "    '  if (f < 0.5) { if (age > 0.15) { float e = h21(p + floor(time * 6.0) * 17.0); if (e > 0.992) { outColor = vec4(1.0, 0.604, 0.235, 1.0); return; } outColor = vec4(0.07, 0.04, 0.05, 0.55 * age); return; } discard; }\\n' +\n")
assert "fireTime: function (t, top, bottom) {" in s
once("      fireTime: function (t, top, bottom) { fireMat.uniforms.time.value = t; fireMat.uniforms.top.value = top; fireMat.uniforms.bottom.value = bottom; }",
     "      fireTime: function (t, top, bottom, fl, fr2, look) { fireMat.uniforms.time.value = t; fireMat.uniforms.top.value = top; fireMat.uniforms.bottom.value = bottom; fireMat.uniforms.frontL.value = fl || 0; fireMat.uniforms.frontR.value = fr2 || 0; fireMat.uniforms.look.value = look ? 1 : 0; }")
# the fire material's uniforms: add the three new ones where time / top / bottom are declared
m = re.search(r"uniforms: \{ time: \{ value: 0 \}, top: \{ value: 0 \}, bottom: \{ value: [^}]*\} \}", s)
assert m, 'fire uniforms'
s = s[:m.start()] + m.group(0)[:-2] + ", frontL: { value: 0 }, frontR: { value: 0 }, look: { value: 0 } }" + s[m.end():]
once("    if (gl) ctx.fireTime(Math.floor(t * cfg.ART.FIRE_FPS) / cfg.ART.FIRE_FPS, OY, H);",
     "    if (gl) ctx.fireTime(Math.floor(t * cfg.ART.FIRE_FPS) / cfg.ART.FIRE_FPS, OY, H, fc >= 0 ? (fc + 1) * T : T, core.fire2Col(t) * T, cfg.FEATURES.fireLook);")
# ---- shell: one-time colours (outside the per-frame code) ----
once("  let spkFl = null, spkW = 0, spkH = 0;\n", "  let spkFl = null, spkW = 0, spkH = 0;\n  // b3 sample: popping piece (build screen), view zoom helper state\n  let popAt = -9, popC = 0, popR = 0, popRad = 0, popNp = 0, popRoom = -1;\n")
# ---- wall face: baked into the room layer under each wall top ----
once("      else drawFloorTile(c, r, f, x, y);\n    }\n  }\n",
     "      else { drawFloorTile(c, r, f, x, y); if (cfg.FEATURES.wallFace && isWallArt(c, r - 1)) wallFace(x, y); }\n    }\n  }\n"
     "  // b3 sample: the front face of the wall above (3/4 view depth): a darker brick band, mortar joints, a contact shadow line\n"
     "  function wallFace(x, y) {\n    const F2 = cfg.ART.FACE, h = F2[0];\n"
     "    octx.fillStyle = F2[1]; octx.fillRect(x, y, T, h);\n    octx.fillStyle = F2[2]; octx.fillRect(x + ((x / T) % 2 ? 3 : 11), y, 1, h - 1); octx.fillRect(x, y + (h >> 1), T, 1);\n"
     "    octx.fillStyle = F2[3]; octx.fillRect(x, y + h, T, 1);\n    octx.fillStyle = C.bg;\n  }\n")
# ---- room: punch-in around the room drawing, grade + motes + glitch after the light pool ----
once("    ctx.drawImage(off, 0, OY); drawCount++;\n    if (art.on) drawRoomArt(alpha); else drawRoomBoxes(alpha);\n",
     "    let punched = false;\n    if (cfg.FEATURES.killPunch && art.on) { const P = cfg.ART.PUNCH, a = room.t - G.punchAt; if (a >= 0 && a < P[0]) { setView(1 + (P[1] - 1) * Math.sin(Math.PI * a / P[0]), G.punchX, OY + G.punchY); punched = true; } }\n"
     "    ctx.drawImage(off, 0, OY); drawCount++;\n    if (art.on) drawRoomArt(alpha); else drawRoomBoxes(alpha);\n    if (punched) setView(1, 0, 0);\n")
once("    if (cfg.FEATURES.lightPool) litDraw(t);\n  }\n",
     "    if (cfg.FEATURES.corruptGlitch && G.corrupt) artGlitch(t);\n    if (cfg.FEATURES.lightPool) litDraw(t);\n    if (cfg.FEATURES.motes) artMotes(t);\n    if (cfg.FEATURES.chamberGrade) { ctx.globalAlpha = cfg.ART.GRADE[0]; R(0, OY, W, H - OY, cfg.ART.GRADE[1 + Math.min(3, G.ci >> 1)]); ctx.globalAlpha = 1; }\n  }\n"
     "  // b3 sample: zoom the following draws about (cx, cy) (GL: GLX view; Canvas2D: the transform)\n"
     "  function setView(z, cx, cy) { if (ctx.view) ctx.view(z, cx, cy); else ctx.setTransform(k * z, 0, 0, k * z, k * cx * (1 - z), k * cy * (1 - z)); }\n"
     "  // b3 sample: embers off the bonfire front (stateless: position from time and index), dust drifting in each lit lantern's light\n"
     "  function artMotes(t) {\n    const M = cfg.ART.MOTES;\n"
     "    if (room.fire) {\n      const fc = core.fireCol(t), fx = fc >= 0 ? (fc + 1) * T : T, span = H - OY;\n"
     "      for (let i = 0; i < M[0]; i++) {\n        const ph = (t / M[2] + i * 0.618) % 1, by = ((i * 2654435761) >>> 0) % span;\n"
     "        const x = fx - 4 + ph * 20 + Math.sin(t * 3 + i) * 3, y = OY + by - ph * 28;\n"
     "        if (y < OY || ph > 0.9) continue;\n        R(x | 0, y | 0, 1, 1, ph < 0.3 ? '#ffd56a' : (ph < 0.65 ? '#ff9a3c' : '#a8281a'));\n      }\n    }\n"
     "    const lan = core.lanterns; ctx.globalAlpha = M[3];\n"
     "    for (let j = 0; j < lan.length; j++) { if (!lan[j].on) continue; const o = lan[j];\n"
     "      for (let i = 0; i < M[1]; i++) { const a = i * 2.4 + t * 0.35, rr = 8 + ((i * 7) % 5) * 5, x = o.x + Math.cos(a) * rr, y = OY + o.y + Math.sin(a) * rr * 0.7 - ((t * 5 + i * 3) % 10);\n"
     "        R(x | 0, y | 0, 1, 1, '#e8dcc0'); } }\n    ctx.globalAlpha = 1;\n  }\n"
     "  // b3 sample: a corrupted piece glitches now and then: a few rows slide sideways in magenta / cyan for GLITCH[1] s every GLITCH[0] s\n"
     "  function artGlitch(t) {\n    const Gl = cfg.ART.GLITCH, ph = t % Gl[0];\n    if (ph >= Gl[1]) return;\n"
     "    const stp = (t * 30) | 0, ty2 = G.corrupt, pool = ty2 === 'lantern' ? core.lanterns : ty2 === 'tesla' ? core.teslas : ty2 === 'turret' ? core.turrets : ty2 === 'laser' ? core.lasers : ty2 === 'saw' ? core.saws : null;\n"
     "    if (pool) for (let i = 0; i < pool.length; i++) if (pool[i].on) glitchAt(pool[i].x - 8, OY + pool[i].y - 10, 16, 18, stp + i);\n"
     "    const fl = ty2 === 'spike' ? F.SPA : ty2 === 'tar' ? F.TAR : ty2 === 'glyph' ? F.GLYPH : 0;\n"
     "    if (fl) { const map = core.map, list = core.hazList, n = room.hazCount; for (let i = 0; i < n; i++) { const idx = list[i]; if (map[idx] & fl) glitchAt((idx % cfg.COLS) * T, OY + ((idx / cfg.COLS) | 0) * T, T, T, stp + idx); } }\n  }\n"
     "  function glitchAt(x, y, w, h, seed) {\n    const Gl = cfg.ART.GLITCH;\n"
     "    for (let s2 = 0; s2 < Gl[2]; s2++) { const yy = y + ((seed * 7 + s2 * 5) % h), off = ((seed + s2) % 3 - 1) * Gl[3];\n"
     "      ctx.globalAlpha = 0.75; R(x + off, yy, w, 1, '#ff2e9a'); R(x - off, yy + 1, w, 1, '#2ee8ff'); }\n    ctx.globalAlpha = 1;\n  }\n")
# ---- build: placement pop ----
once("    if (uiS.on) { drawBuildUi(); if (G.tut >= 0) drawTut(); return; }\n", "    if (uiS.on) { drawBuildUi(); if (cfg.FEATURES.placePop) artPop(); if (G.tut >= 0) drawTut(); return; }\n")
once("  function lerp(a, b, t) { return a + (b - a) * t; }\n",
     "  // b3 sample: a piece just placed pops: a white outline grows out of its footprint and fades, a white flash on it, dust flies out\n"
     "  function artPop() {\n    const L = core.layouts[G.buildRoom], now = performance.now() / 1000, P = cfg.ART.POP, BTL = cfg.BUILD_TILE;\n"
     "    if (popRoom !== G.buildRoom) { popRoom = G.buildRoom; popNp = L.np; }\n"
     "    else if (L.np > popNp) { const p = L.pieces[L.np - 1]; popAt = now; popC = p.c; popR = p.r; popRad = p.type === 'spike' || p.type === 'tar' || p.type === 'glyph' ? 1 : 0; }\n"
     "    popNp = L.np;\n    const a = (now - popAt) / P[0];\n    if (a < 0 || a >= 1) return;\n    dirty = true;\n"
     "    const x = core.ui.grid.ox + (popC - popRad) * BTL, y = core.ui.grid.oy + (popR - popRad) * BTL, w = (2 * popRad + 1) * BTL, g = Math.round(a * P[2]);\n"
     "    ctx.globalAlpha = 0.45 * (1 - a) * (1 - a); R(x, y, w, w, '#ffffff');\n"
     "    ctx.globalAlpha = 1 - a; R(x - g, y - g, w + 2 * g, 1, '#ffffff'); R(x - g, y + w + g - 1, w + 2 * g, 1, '#ffffff'); R(x - g, y - g, 1, w + 2 * g, '#ffffff'); R(x + w + g - 1, y - g, 1, w + 2 * g, '#ffffff');\n"
     "    for (let i = 0; i < P[1]; i++) { const ang = i * 1.0472 + 0.5, d = w / 2 + 2 + a * 8; R((x + w / 2 + Math.cos(ang) * d) | 0, (y + w / 2 + Math.sin(ang) * d) | 0, 1, 1, '#d8cbb0'); }\n"
     "    ctx.globalAlpha = 1;\n  }\n"
     "  function lerp(a, b, t) { return a + (b - a) * t; }\n")
s = s.replace('<title>', '<title>SAMPLE b3 - ', 1) if '<title>' in s else s
open(G + 'sample_b3.html', 'w').write(s)
print('sample_b3.html written', len(s))

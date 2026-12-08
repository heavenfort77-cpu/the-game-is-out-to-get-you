# b7 (owner 2026-12-08 09:19 "placement pop, corruption glitch, wall faces, kill punch-in (or a white flash instead), chamber tint. i need
# visual"): SAMPLE builds/e4b/sample_b7.html = index.html (b5) + six looks, each a FEATURES switch (on in the sample), values in CONFIG.ART:
#   placePop, corruptGlitch, wallFace, killPunch (zoom), killFlash (white silhouette of the dying monster), chamberGrade.
# Nothing here is in index.html. usage: python3 tools/b7/make_looks_sample.py
G = '/home/claude/the-game-is-out-to-get-you/builds/e4b/'
s = open(G + 'index.html').read()
def once(a, b):
    global s
    assert s.count(a) == 1, 'not once: ' + a[:90]
    s = s.replace(a, b)

once("    FOOT: [16, 5, 0.6]\n", """    FOOT: [16, 5, 0.6],
    // b7 SAMPLES (owner 2026-12-08 09:19, not approved): placement pop: seconds, dust pixels, outline growth px
    POP: [0.24, 6, 3],
    // b7: corruption glitch: period s, glitch time s, slices, colour split px
    GLITCH: [1.3, 0.14, 3, 2],
    // b7: wall face under a wall top: height px, face colour, mortar colour, contact shadow colour
    FACE: [4, '#2b2338', '#1d1727', '#110d17'],
    // b7: kill punch-in: seconds, peak zoom
    PUNCH: [0.16, 1.05],
    // b7: kill flash: seconds the dying monster shows as a white silhouette
    KFLASH: 0.1,
    // b7: chamber grade: tint alpha, then colours for chambers 1-2, 3-4 (midway boss), 5-6, 7-8 (throne)
    GRADE: [0.09, '#5a78c8', '#7a6ec8', '#c85a78', '#dc5032'],
""")
once("  FEATURES: { lightPool: true,", "  // b7 SAMPLE switches (owner 2026-12-08 09:19): placePop corruptGlitch wallFace killPunch killFlash chamberGrade\n  FEATURES: { placePop: true, corruptGlitch: true, wallFace: true, killPunch: true, killFlash: true, chamberGrade: true, lightPool: true,")
# where and when a kill happened (room time), which enemy slot
once("    choice: 0, brutal: false, pact: 0,", "    punchAt: -9, punchX: 0, punchY: 0, kfAt: -9, kfI: -1,\n    choice: 0, brutal: false, pact: 0,")
once("    e.on = false; if (e.guard) room.guards--; G.stats.kills++;\n",
     "    e.on = false; if (e.guard) room.guards--; G.stats.kills++;\n    if (G.state === 'room') { G.punchAt = room.t; G.punchX = e.x; G.punchY = e.y; G.kfAt = room.t; G.kfI = enemies.indexOf(e); }\n")
# GLX: view zoom (punch-in) and the white silhouette mode (kill flash: batch shader branch)
once("    let fs = '', fr = 0, fg = 0, fb = 0, fa = 255, ga = 1, sc = 1;\n", "    let fs = '', fr = 0, fg = 0, fb = 0, fa = 255, ga = 1, sc = 1;\n    // b7: view zoom (X = x * vz + vx, logical px), 1 / 0 / 0 = none; white silhouette mode for the following image draws\n    let vz = 1, vx = 0, vy = 0, whiteOn = false;\n")
once("    function fillQuad(x, y, w, h) {\n      if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }\n", "    function fillQuad(x, y, w, h) {\n      if (w < 0) { x += w; w = -w; } if (h < 0) { y += h; h = -h; }\n      if (vz !== 1) { x = x * vz + vx; y = y * vz + vy; w *= vz; h *= vz; }\n")
once("        if (dw < 0) { dx += dw; dw = -dw; } if (dh < 0) { dy += dh; dh = -dh; }\n        if (!(sw > 0 && sh > 0 && dw > 0 && dh > 0)) return;\n",
     "        if (dw < 0) { dx += dw; dw = -dw; } if (dh < 0) { dy += dh; dh = -dh; }\n        if (vz !== 1) { dx = dx * vz + vx; dy = dy * vz + vy; dw *= vz; dh *= vz; }\n        if (!(sw > 0 && sh > 0 && dw > 0 && dh > 0)) return;\n")
once("      begin: function () { n = 0; runs = 0; curT = null; },", "      begin: function () { n = 0; runs = 0; curT = null; },\n      // b7 samples: zoom about (cx, cy) for the following draws (1 = none); image draws as white silhouettes while on\n      view: function (z, cx, cy) { vz = z; vx = cx * (1 - z); vy = cy * (1 - z); },\n      silhouette: function (on) { whiteOn = on; },")
once("      for (let i = 0; i < 16; i += 4) { Cc[o + i] = r; Cc[o + i + 1] = g; Cc[o + i + 2] = b; Cc[o + i + 3] = a; Rc[o + i] = rx0;",
     "      for (let i = 0; i < 16; i += 4) { Cc[o + i] = r; Cc[o + i + 1] = g; Cc[o + i + 2] = b; Cc[o + i + 3] = a; Rc[o + i] = whiteOn ? -5e7 : rx0;")
once("    '  if (vRc.x < -2e7) { vec2 p", "    '  if (vRc.x < -4e7) { outColor = vec4(1.0, 1.0, 1.0, texture(map, vUv).a * vCol.a); return; }\\n' +\n    '  if (vRc.x < -2e7) { vec2 p")
# shell state for the samples (outside per-frame code)
once("  let spkFl = null, spkW = 0, spkH = 0;\n", "  let spkFl = null, spkW = 0, spkH = 0;\n  // b7 samples: popping piece (build screen); each enemy slot's last drawn figure frame (kill flash: sx, sy, w, h, x, y)\n  let popAt = -9, popC = 0, popR = 0, popRad = 0, popNp = 0, popRoom = -1;\n  const kfLast = new Float32Array(256 * 6);\n")
# wall face baked into the room layer
once("      else drawFloorTile(c, r, f, x, y);\n    }\n  }\n",
     "      else { drawFloorTile(c, r, f, x, y); if (cfg.FEATURES.wallFace && isWallArt(c, r - 1)) wallFace(x, y); }\n    }\n  }\n"
     "  // b7 sample: the front face of the wall above (3/4 view depth): a darker brick band, mortar joints, a contact shadow line\n"
     "  function wallFace(x, y) {\n    const F2 = cfg.ART.FACE, h = F2[0];\n"
     "    octx.fillStyle = F2[1]; octx.fillRect(x, y, T, h);\n    octx.fillStyle = F2[2]; octx.fillRect(x + ((x / T) % 2 ? 3 : 11), y, 1, h - 1); octx.fillRect(x, y + (h >> 1), T, 1);\n"
     "    octx.fillStyle = F2[3]; octx.fillRect(x, y + h, T, 1);\n    octx.fillStyle = C.bg;\n  }\n")
# each figure's frame remembered by slot (for the kill flash)
once("    blit(IMG_FIG, (FIG_DIR[d8] * 7 + walkFrame(dx, dy, t, i)) * cw, figY0[m] + row * ch, cw, ch, x - cw / 2, feet - figGround[m]);\n",
     "    blit(IMG_FIG, (FIG_DIR[d8] * 7 + walkFrame(dx, dy, t, i)) * cw, figY0[m] + row * ch, cw, ch, x - cw / 2, feet - figGround[m]);\n"
     "    if (i < 256) { const o = i * 6; kfLast[o] = (FIG_DIR[d8] * 7 + walkFrame(dx, dy, t, i)) * cw; kfLast[o + 1] = figY0[m] + row * ch; kfLast[o + 2] = cw; kfLast[o + 3] = ch; kfLast[o + 4] = x - cw / 2; kfLast[o + 5] = feet - figGround[m]; }\n")
# room: punch-in around the room drawing; flash, glitch, grade after the light pool
once("    ctx.drawImage(off, 0, OY); drawCount++;\n    if (art.on) drawRoomArt(alpha); else drawRoomBoxes(alpha);\n",
     "    let punched = false;\n    if (cfg.FEATURES.killPunch && art.on) { const P = cfg.ART.PUNCH, a = room.t - G.punchAt; if (a >= 0 && a < P[0]) { setView(1 + (P[1] - 1) * Math.sin(Math.PI * a / P[0]), G.punchX, OY + G.punchY); punched = true; } }\n"
     "    ctx.drawImage(off, 0, OY); drawCount++;\n    if (art.on) drawRoomArt(alpha); else drawRoomBoxes(alpha);\n    if (punched) setView(1, 0, 0);\n")
once("    if (cfg.FEATURES.lightPool) litDraw(t);\n  }\n",
     "    if (cfg.FEATURES.corruptGlitch && G.corrupt) artGlitch(t);\n    if (cfg.FEATURES.lightPool) litDraw(t);\n"
     "    if (cfg.FEATURES.killFlash && ctx.silhouette && G.kfI >= 0 && G.kfI < 256 && room.t - G.kfAt >= 0 && room.t - G.kfAt < cfg.ART.KFLASH) { const o = G.kfI * 6; ctx.silhouette(true); blit(IMG_FIG, kfLast[o], kfLast[o + 1], kfLast[o + 2], kfLast[o + 3], kfLast[o + 4], kfLast[o + 5]); ctx.silhouette(false); }\n"
     "    if (cfg.FEATURES.chamberGrade) { ctx.globalAlpha = cfg.ART.GRADE[0]; R(0, OY, W, H - OY, cfg.ART.GRADE[1 + Math.min(3, G.ci >> 1)]); ctx.globalAlpha = 1; }\n  }\n"
     "  // b7 sample: zoom the following draws about (cx, cy) (GL: GLX view; Canvas2D: the transform)\n"
     "  function setView(z, cx, cy) { if (ctx.view) ctx.view(z, cx, cy); else ctx.setTransform(k * z, 0, 0, k * z, k * cx * (1 - z), k * cy * (1 - z)); }\n"
     "  // b7 sample: a corrupted piece glitches now and then: a few rows slide sideways in magenta / cyan for GLITCH[1] s every GLITCH[0] s\n"
     "  function artGlitch(t) {\n    const Gl = cfg.ART.GLITCH, ph = t % Gl[0];\n    if (ph >= Gl[1]) return;\n"
     "    const stp = (t * 30) | 0, ty2 = G.corrupt, pool = ty2 === 'lantern' ? core.lanterns : ty2 === 'tesla' ? core.teslas : ty2 === 'turret' ? core.turrets : ty2 === 'laser' ? core.lasers : ty2 === 'saw' ? core.saws : null;\n"
     "    if (pool) for (let i = 0; i < pool.length; i++) if (pool[i].on) glitchAt(pool[i].x - 8, OY + pool[i].y - 10, 16, 18, stp + i);\n"
     "    const fl = ty2 === 'spike' ? F.SPA : ty2 === 'tar' ? F.TAR : ty2 === 'glyph' ? F.GLYPH : 0;\n"
     "    if (fl) { const map = core.map, list = core.hazList, n = room.hazCount; for (let i = 0; i < n; i++) { const idx = list[i]; if (map[idx] & fl) glitchAt((idx % cfg.COLS) * T, OY + ((idx / cfg.COLS) | 0) * T, T, T, stp + idx); } }\n  }\n"
     "  function glitchAt(x, y, w, h, seed) {\n    const Gl = cfg.ART.GLITCH;\n"
     "    for (let s2 = 0; s2 < Gl[2]; s2++) { const yy = y + ((seed * 7 + s2 * 5) % h), off = ((seed + s2) % 3 - 1) * Gl[3];\n"
     "      ctx.globalAlpha = 0.75; R(x + off, yy, w, 1, '#ff2e9a'); R(x - off, yy + 1, w, 1, '#2ee8ff'); }\n    ctx.globalAlpha = 1;\n  }\n")
# build: placement pop
once("    if (uiS.on) { drawBuildUi(); if (G.tut >= 0) drawTut(); return; }\n", "    if (uiS.on) { drawBuildUi(); if (cfg.FEATURES.placePop) artPop(); if (G.tut >= 0) drawTut(); return; }\n")
once("  function lerp(a, b, t) { return a + (b - a) * t; }\n",
     "  // b7 sample: a piece just placed pops: a white flash on it, a white outline grows out of its footprint and fades, dust flies out\n"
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
open(G + 'sample_b7.html', 'w').write(s)
print('sample_b7.html written', len(s))

# J3 probe (probe only, never shipped): on a tools/j3/mkstamp.py copy, also stamps each uiRefresh slice and its flush / upload
# per game-loop frame into window.__SL (8 pairs of id, ms per frame, indexed by window.__FN). Ids: 10/11 room part 0/1 (option B
# builds: 50 + part, 30 = a band's raster, 31 = the upload), 12 HUD,
# 13 tutorial box, 20-22 build parts 0-2, 24 preview, 25 card; inside them: 30/31 room part flush / upload, 40-42 build part
# raster, 43 HUD uploads. tools/j3/stamp_run.js prints them when present.
# usage: python3 tools/j3/mkslice.py builds/e4b/stamp_<sha8>.html builds/e4b/slice_<sha8>.html
import sys
s = open(sys.argv[1]).read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:80])
    s = s.replace(a, b)
rep('window.__FS = new Float64Array(', 'window.__SL = new Float64Array(16 * 30000); window.__sl = function (id, ms) { const o = window.__FN * 16; for (let k = 0; k < 16; k += 2) if (!window.__SL[o + k]) { window.__SL[o + k] = id; window.__SL[o + k + 1] = ms; return; } };\nwindow.__FS = new Float64Array(')
T = 'const qs_ = performance.now(); '
E = lambda i: ' window.__sl(%d, performance.now() - qs_);' % i
# room parts: ids 10 + part (2 parts, up to 2396c771 / 6ccbb4b7) or 50 + part (J3 option B: UI.ROOM_BANDS bands + upload)
RB = 'UI.ROOM_BANDS' in s
rep('if (sliceOut()) return true; buildRoomPart(roomPart); refreshed = true; }', 'if (sliceOut()) return true; { const rp_ = roomPart; ' + T + 'buildRoomPart(roomPart); window.__sl(' + ('50' if RB else '10') + ' + rp_, performance.now() - qs_); } refreshed = true; }')
rep('if (sliceOut()) return true; refreshHud(); refreshed = true; }', 'if (sliceOut()) return true; { ' + T + 'refreshHud();' + E(12) + ' } refreshed = true; }')
rep('if (sliceOut()) return true; tutRender(G.tut); ctx.upload(tutCan); refreshed = true; }', 'if (sliceOut()) return true; { ' + T + 'tutRender(G.tut); ctx.upload(tutCan);' + E(13) + ' } refreshed = true; }')
rep('if (sliceOut()) return true; refreshBuildUi(uiS.bPart++); refreshed = true; }', 'if (sliceOut()) return true; { const bp_ = uiS.bPart; ' + T + 'refreshBuildUi(uiS.bPart++); window.__sl(20 + bp_, performance.now() - qs_); } refreshed = true; }')
rep('if (sliceOut()) return true; refreshPreviewUi(); ctx.upload(', 'if (sliceOut()) return true; { ' + T + 'refreshPreviewUi(); window.__sl(24, performance.now() - qs_); } ctx.upload(')
rep('if (sliceOut()) return true; refreshCardUi(); ctx.upload(uiCard); refreshed = true; }', 'if (sliceOut()) return true; { ' + T + 'refreshCardUi(); ctx.upload(uiCard);' + E(25) + ' } refreshed = true; }')
if RB:
    rep('      rasterNow(off);\n    } else layerUp(off);\n', '      { ' + T + 'rasterNow(off); window.__sl(30, performance.now() - qs_); }\n    } else { ' + T + 'layerUp(off); window.__sl(31, performance.now() - qs_); }\n')
else:
    rep('    if (i === 1) layerUp(off); else rasterNow(off);\n', '    { ' + T + 'if (i === 1) layerUp(off); else rasterNow(off); window.__sl(30 + i, performance.now() - qs_); }\n')
rep('      if (gk !== gridKey) { gridKey = gk; uiGridDraw(L); rasterNow(uiGrid); }', '      if (gk !== gridKey) { gridKey = gk; uiGridDraw(L); { ' + T + 'rasterNow(uiGrid);' + E(40) + ' } }')
rep('    if (part === 2) { uiPanel(g); uiS.ver = uiS.bVer; rasterNow(uiB); return; }', '    if (part === 2) { uiPanel(g); uiS.ver = uiS.bVer; { ' + T + 'rasterNow(uiB);' + E(42) + ' } return; }')
rep('    g.drawImage(uiGrid, 0, 0);\n    rasterNow(uiB);\n', '    g.drawImage(uiGrid, 0, 0);\n    { ' + T + 'rasterNow(uiB);' + E(41) + ' }\n')
rep('    if (uiS.on) { refreshHudUi(); layerUp(uiH); ctx.upload(uiBan); }', '    if (uiS.on) { refreshHudUi(); { ' + T + 'layerUp(uiH); ctx.upload(uiBan);' + E(43) + ' } }')
open(sys.argv[2], 'w').write(s)
print('ok')

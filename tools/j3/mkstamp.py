# J3 probe copy (probe only, never shipped): per game-loop frame, preallocated stamps of each part of frame():
# key (fe.mode*2 + build), then ms of: pre (to readMove), fe (feStart/feBegin/feStep), upd (core steps), aud (music, sfx),
# prep (uiPrep inside uiSync), sync (rest of uiSync: refreshes), draw (render), warm (title warm-up), rest; then the last
# uiPrepJob index run in the frame (-1 none) and a drew flag.
# usage: python3 tools/j3/mkstamp.py builds/e4b/index.html builds/e4b/stamp_<sha8>.html
import sys
s = open(sys.argv[1]).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:80]
    s = s.replace(a, b)
W = 18
rep('\n/*CORE-START*/', '\nwindow.__FS = new Float64Array(%d * 30000); window.__FN = 0; window.__PJ = -1; window.__PT = 0; window.__RB = 0; window.__RF = 0; window.__UP = 0; window.__UW = 0; window.__UH = 0;\n/*CORE-START*/' % W)
rep('      readMove();\n', '      readMove();\n      const q1 = performance.now();\n')
rep('      if (fe.go) { fe.go = false; input.confirm = true; }\n', '      if (fe.go) { fe.go = false; input.confirm = true; }\n      const q2 = performance.now();\n')
rep('      if (steps >= 600) acc = 0;\n', '      if (steps >= 600) acc = 0;\n      const q3 = performance.now();\n')
rep('      sfxPump();\n      const hold = uiSync(dt), after', '      sfxPump();\n      const q4 = performance.now(); window.__PT = 0; window.__PJ = -1;\n      const hold = uiSync(dt), after')
rep('      holdN = hold ? holdN + 1 : 0;\n', '      holdN = hold ? holdN + 1 : 0;\n      const q5 = performance.now(); let qd = 0;\n')
rep('        capS.prevDrew = true; capS.work = performance.now() - t0;\n      }\n', '        capS.prevDrew = true; capS.work = performance.now() - t0; qd = 1;\n      }\n      const q6 = performance.now();\n')
rep("      if (sc.state === 'files' || sc.state === 'prep') scTick();\n", "      const q7 = performance.now();\n      if (sc.state === 'files' || sc.state === 'prep') scTick();\n")
rep("      if (sc.state === 'ready' && core.scn.seen !== sc.seenSaved) scSaveSeen();\n    } catch",
    "      if (sc.state === 'ready' && core.scn.seen !== sc.seenSaved) scSaveSeen();\n"
    "      { const FS = window.__FS, n = window.__FN; if (n < 30000) { const o = n * %d, q8 = performance.now(), pt = window.__PT;\n"
    "        FS[o] = fe.mode * 2 + (G.state === 'build' ? 1 : 0); FS[o + 1] = q1 - t0; FS[o + 2] = q2 - q1; FS[o + 3] = q3 - q2; FS[o + 4] = q4 - q3;\n"
    "        FS[o + 5] = pt; FS[o + 6] = q5 - q4 - pt; FS[o + 7] = q6 - q5; FS[o + 8] = q7 - q6; FS[o + 9] = q8 - q7; FS[o + 10] = window.__PJ; FS[o + 11] = qd; FS[o + 12] = q8 - t0; FS[o + 13] = window.__RB; FS[o + 14] = window.__RF; FS[o + 15] = window.__UP; FS[o + 16] = window.__UW; FS[o + 17] = window.__UH; window.__RB = window.__RF = window.__UP = window.__UW = window.__UH = 0;\n"
    "        window.__FN = n + 1; } }\n    } catch" % W)
if "    if (s === 'title') uiPrep();\n" in s:
    rep("    if (s === 'title') uiPrep();\n", "    if (s === 'title') { const p0 = performance.now(); uiPrep(); window.__PT = performance.now() - p0; }\n")
else:
    # J3 build: prep in idle time (prepKick) or in the frame (uiPrep); the stamp times the in-frame part
    rep("    if (s === 'title') { if (prepIdleOn()) prepKick(); else uiPrep(); }\n", "    if (s === 'title') { const p0 = performance.now(); if (prepIdleOn()) prepKick(); else uiPrep(); window.__PT = performance.now() - p0; }\n")
s = s.replace('      const r = uiPrepJob(prepI);\n', '      window.__PJ = prepI;\n      const r = uiPrepJob(prepI);\n')
rep('    renderBody(alpha); ctx.flush();\n  }', '    const r0 = performance.now(); renderBody(alpha); const r1 = performance.now(); ctx.flush(); window.__RB = r1 - r0; window.__RF = performance.now() - r1;\n  }')
rep('      if (d.v !== v) {\n        d.v = v;\n', '      if (d.v !== v) {\n        d.v = v; window.__UP += w * h / 1000; window.__UW = w; window.__UH = h;\n')
# W = 16: [13] renderBody ms, [14] ctx.flush ms (three.js render + uploads), [15] kpx of sources re-paged in descOf this frame
open(sys.argv[2], 'w').write(s)
print('ok')

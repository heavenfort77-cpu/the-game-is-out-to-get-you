# P6 copy of tools/probe_gate/mklite.py: first anchor is the core start line itself (a comment now sits above it)
# probe-only, allocation-free: frame start/end/screen into a preallocated Float64Array; a trace stamp only when the screen changes.
import sys
s = open(sys.argv[1]).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)
rep('\n/*CORE-START*/', '\nwindow.__FB = new Float64Array(3 * 20000); window.__FN = 0; window.__FK = -1;\n/*CORE-START*/')
rep('      const t0 = performance.now();\n      frameT0 = t0;', '      const t0 = performance.now();\n      frameT0 = t0;')
rep("      if (sc.state === 'ready' && core.scn.seen !== sc.seenSaved) scSaveSeen();\n",
    "      if (sc.state === 'ready' && core.scn.seen !== sc.seenSaved) scSaveSeen();\n      { const FB = window.__FB, n = window.__FN; if (n < 20000) { const k = fe.mode * 2 + (G.state === 'build' ? 1 : 0); FB[n * 3] = t0; FB[n * 3 + 1] = performance.now(); FB[n * 3 + 2] = k; window.__FN = n + 1; if (k !== window.__FK) { window.__FK = k; console.timeStamp('K' + n); } } }\n")
open(sys.argv[2], 'w').write(s); print('ok')

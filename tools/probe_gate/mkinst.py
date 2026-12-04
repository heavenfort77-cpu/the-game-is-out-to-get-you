# probe-only: instrumented copy of a build (frame-part marks + per-function ms + warm job ids). usage: python3 mkinst.py <src> <dst>
import sys, json
s = open(sys.argv[1]).read()
def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)
rep('<script>\n/*CORE-START*/', '<script>window.__PM = new Float64Array(8);\n/*CORE-START*/')
rep('      const t0 = performance.now();\n      frameT0 = t0;', '      if (window.__A) { window.__A.fill(0); window.__J.length = 0; }\n      const t0 = performance.now(); const PM = window.__PM; PM[0] = t0; if (window.__TS) console.timeStamp(\'F\' + (window.__R ? window.__R.length : 0));\n      frameT0 = t0;')
rep('      if (fe.go) { fe.go = false; input.confirm = true; }\n', '      if (fe.go) { fe.go = false; input.confirm = true; }\n      PM[1] = performance.now();\n')
rep('      if (steps >= 600) acc = 0;\n', '      if (steps >= 600) acc = 0;\n      PM[2] = performance.now();\n')
rep('      sfxPump();\n      const hold = uiSync(dt), after = refreshed || holdN > 0;\n', '      sfxPump();\n      PM[3] = performance.now();\n      const hold = uiSync(dt), after = refreshed || holdN > 0;\n      PM[4] = performance.now(); PM[5] = PM[4];\n')
rep('        render(acc / cfg.STEP);\n        if (after)', '        render(acc / cfg.STEP);\n        PM[5] = performance.now();\n        if (after)')
rep("      if (sc.state === 'ready' && core.scn.seen !== sc.seenSaved) scSaveSeen();\n", "      if (sc.state === 'ready' && core.scn.seen !== sc.seenSaved) scSaveSeen();\n      PM[6] = performance.now();\n      { const R = window.__R || (window.__R = []); if (R.length < 6000) R.push([fe.mode + '/' + (G.state === 'build' ? 1 : 0), PM[6] - PM[0], PM[1] - PM[0], PM[2] - PM[1], PM[3] - PM[2], PM[4] - PM[3], PM[5] - PM[4], PM[6] - PM[5], Array.from(window.__A), window.__J.join(' '), performance.now() - (window.__last || PM[0])]); window.__last = PM[0]; }\n")
names = ['feBegin','feStep','feDraw','feEnter','uiPrep','uiPrepJob','refreshBuildUi','buildRoomPart','refreshHud','rasterNow','render','refreshPreviewUi','tutRender','feCompose','sfxPump','musTick','resize','uiSlab','uiMiniGrid']
w = '  const __A = window.__A = new Float64Array(%d), __AN = window.__AN = %s; window.__J = [];\n' % (len(names), json.dumps(names))
for i, n in enumerate(names):
    if n == 'uiPrepJob':
        w += '  { const o = uiPrepJob; uiPrepJob = function (a, b, c) { const t = performance.now(); const r = o(a, b, c); const d = performance.now() - t; __A[%d] += d; window.__J.push(\'j\' + a + \':\' + d.toFixed(2)); return r; }; }\n' % i
    else:
        w += '  { const o = %s; %s = function (a, b, c, d, e, f, g, h) { const t = performance.now(); const r = o(a, b, c, d, e, f, g, h); __A[%d] += performance.now() - t; return r; }; }\n' % (n, n, i)
i = s.rindex('  /*END-FRAME*/\n') + len('  /*END-FRAME*/\n'); s = s[:i] + w + s[i:]
open(sys.argv[2], 'w').write(s)
print('ok', sys.argv[2])
# slab detail: per uiSlab call -> [w, h, fills, fill ms, colour ms, total ms]
a = """  function uiSlab(g, x0, y0, w, h, rim, face) {
    for (let y = 0; y < h; y++) {
      let run = 0, col = slabCol(0, y, w, h, rim, face);
      for (let x = 1; x <= w; x++) {
        const c = x < w ? slabCol(x, y, w, h, rim, face) : '#end';
        if (c !== col) { if (col) uiR(g, x0 + run, y0 + y, x - run, 1, col); run = x; col = c; }
      }
    }
  }"""
b = """  function uiSlab(g, x0, y0, w, h, rim, face) {
    const T0 = performance.now(); let nF = 0, tF = 0, tC = 0;
    for (let y = 0; y < h; y++) {
      let q = performance.now();
      let run = 0, col = slabCol(0, y, w, h, rim, face);
      for (let x = 1; x <= w; x++) {
        const c = x < w ? slabCol(x, y, w, h, rim, face) : '#end';
        if (c !== col) { if (col) { const q2 = performance.now(); tC += q2 - q; uiR(g, x0 + run, y0 + y, x - run, 1, col); nF++; q = performance.now(); tF += q - q2; } run = x; col = c; }
      }
      tC += performance.now() - q;
    }
    (window.__SL || (window.__SL = [])).push([w, h, nF, +tF.toFixed(3), +tC.toFixed(3), +(performance.now() - T0).toFixed(3), window.__game ? window.__game.fe().mode : -1]);
  }"""
if s.count(a) == 1: s = s.replace(a, b)
open(sys.argv[2], 'w').write(s)
print('slab detail on')

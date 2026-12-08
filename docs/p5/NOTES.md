# P5 cycle 3 allocation (2026-12-08): cause narrowed, NOT fixed (no game change)

Goal from the handoff: name the lines that allocate in updatePlayer / updateRoom / heroMoves and remove them (5 runs <= 0.6 KB/s).

Measured (tools/p5/alloc_node.js, node 22, same V8 sampling heap profiler, cycle 3 throne fight, fixed STEP):
- Core allocation per game second varies run to run on the same code: 4.02, 1.10, 3.62, 2.75 KB/s; the top functions change
  between runs (lanternR 1.49 in one run, 0 in the next; moveBox / spawnOk>abs / covered in others). Stable in every run:
  killEnemy 0.31, updateBossSides 0.19-0.29, updateTraps 0.18-0.23, playerHazards 0.08, updatePlayer 0.06-0.08, heroMoves 0.05-0.07.
- killEnemy in a hot loop (2e4 calls after 3e4 warm-up): 0 bytes per call. Optimized code does not allocate there.
- Micro-check (/tmp/ctxslot.js, recorded here): a double written to a closure let, an object field or a Float64Array every call:
  0 bytes once optimized. So the usual suspects (boxed doubles in context slots / fields) are not it in optimized code.
- Deopt trace in the window (node --trace-deopt): 1 deopt (updateEnemies, insufficient type feedback for generic named access).

Reading: the bytes come from game functions running UNOPTIMIZED (interpreter / baseline box every double): cold functions called a
few times a second (killEnemy, spawn and burst paths) and code after a deopt. In Chrome, heap sampling charges an optimized function's
inlined callees to the outer function, which is why the gate names updateRoom / updatePlayer / heroMoves. That fits the 0.3-1.1
noise band on unchanged code (JIT timing, not a code path that grows). Not proven in Chrome itself: node's tiering timing differs.

Not done: no line was removed (none is named; rule 28 / "no cause, no fix"). Next step if wanted: the cycle 3 probe in Chrome with
--js-flags=--trace-deopt,--trace-opt captured per run, to name the deopts and the never-optimized functions inside the 20 s window,
then either warm those paths in the title warm-up (warmStep) or split rare branches out of hot functions. Each is a game change.

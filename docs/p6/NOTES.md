# P6 E4c2 entry gate (2026-12-08): profile, one cause removed, gate flake not solved

Profiles (366c23ea): tools/probe_gate/trace4.js on a lite instrumented copy (tools/p6/mklite2.py; the old mklite.py anchor moved),
20 runs: docs/p6/trace4_lite_366c23ea_x20.txt. CPU profile tools/probe_gate/slow.js 12 runs: docs/p6/slow_366c23ea_x12.txt.
Over-4 ms frames inside the gate's window (first 3 frames, longer until the first draw) fall in these groups:
1. Menu entry (3/0) f1: three.js re-uploading feCan in render (~2 ms on SwiftShader). REMOVED in 08645499 (game commit, P6 game).
2. Splash entry (2/0) f2-f3: the title prep jobs (uiPrepJob > refreshBuildUi / uiPanel / uiText, ~1.7 ms) run in splash frames. Open.
3. Room entry (0/0) f1: buildRoomPart + rasterNow (~1.2-2.3 ms) in the entry frame. Open.
4. Main thread off a core: wall 4.4-14 ms against CPU 2-4 ms while Maglev / Turbofan background threads run (2-core VM); plus
   FinalizeMaglevConcurrentCompilation ~1 ms on the main thread. Not removable in game code; earlier gate3 control page shows the same.
5. Rare big frames: 0/0 f1 31 ms (CPU 30.6, one of 20 traced runs), build entry 0/1 23.5 ms (one of 30 gate2 runs). Not profiled yet.
Gate-level rate: gate2.js x15 per build in both orders: the build run second is worse either way (order effect larger than any change),
so the over-4 rate is not proven better. A fair A/B needs interleaved runs (alternate builds per run), not in gate2.js today.

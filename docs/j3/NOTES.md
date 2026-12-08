# J3 entry timing (2026-12-08): splash and room-entry causes, batch 1

Build before: 0864549994c5 (game_before_j3.html, untracked). Batch 1 game: 2396c7713e2f. Probes in tools/j3, logs here.

## Probes (tools only)
- tools/j3/mkstamp.py + stamp_run.js: per game-loop frame, preallocated stamps of each part of frame() (prep, layer slices, render body,
  GL flush, uploads) for the gate flow; prints entry frames over a limit with their parts.
- tools/j3/optlog.js: Chrome --trace-opt / --trace-deopt with the page's screen changes as markers; functions V8 optimised per phase.
- tools/probe_gate/slow.js (CPU profile) and trace4.js on tools/p6/mklite2.py copies, as in P6.
- tools/j3/control.js: no-game control page (step c).

## Causes / removed by / proof
a. Splash entry (2/0). cause: stamp_08645499_x25 + stamp3: every splash entry frame over 2.4 ms was a title prep job inside the frame
   (job 45 build grid, 47 / 48 build screen parts), 1.4-6.9 ms; fair control: 12 of 16 over-4 entries were the splash.
   removed by: FEATURES.prepIdle: with requestIdleCallback the prep (floor rows, jobs) runs in idle periods while UI.PREP_IDLE_MS (8) is
   left, a heavy job ends the period; Safari keeps the in-frame path. proof: stamp_c7149fc9 (prepIdle + runWarm build; the commit message also names 2396c771, no stamp run was made on it): splash entry median 0.1 ms, no
   splash entry frame over 2.5 ms in 25 runs; fair A/B splash median worst 2.40 -> 0.60 ms, Mann-Whitney p < 0.001.
b. Room entry (0/0) first drawn frame: body 0.8-2.2 + flush 1.0-3.0 ms against 0.2 + 0.4 in later room frames (stamp2_08645499).
   1st guess, tested and NOT the cause alone: meshes 13-27 drawn by three.js for the first time there (title / build drew <= 13 runs).
   FEATURES.runWarm draws every batch mesh once under the loading screen (maxRuns 32 before the room); first room frame unchanged
   (stamp_c7149fc9: 2.5-4.6 ms in 3 of 25). Kept: it removes three's first-use setup from the room frame at no visible cost.
   cause found by optlog (c7149fc9): in the room's first 1.2 s V8 optimised 77 functions, most of them three.js's per-mesh render path
   (renderBufferDirect, setTest, getAttributes, getNormalMatrix, ...), called once per run: ~27 runs a room frame, 1-3 before; the over-4
   first room frames held BytecodeBudgetInterrupt 3.2 ms / FlushInstructionCache 3.0 ms (trace4_lite_c7149fc9_x15).
   removed by: FEATURES.renderWarm: on title screens, in idle time after the existing room draw warm, the room art is drawn and rendered
   into a 1 x 1 target (GLX flushWarm, padded to GC.RUNS - 2 runs) UI.ROOM_RENDER_WARM (40) times. proof: optlog room phase 77 -> 35
   functions, the render core no longer among them (left: game room-art and logic functions, three's p wrong-map deopt x4).
## Gate rate (fair tool, ABBA, one browser): docs/j3/fair_08645499_vs_2396c771_x30.txt
- old 14 of 30 runs with an entry >= 4 ms, new 2 of 30, Fisher p 0.001. Median worst per entry old / new: splash 2.40 / 0.60 (p < 0.001),
  build 2.60 / 2.30 (p 0.009), room 2.50 / 2.30 (p 0.155, not proven), menu 0.60 / 0.50, intro 0.50 / 0.50.
- Rates move with machine state between tool runs (same old build: 8 of 25 in the J2 control, 1 of 25 in an earlier 25-pair run, 14 of 30
  here): compare builds only inside one fair run.
## Standalone on 2396c771
- E4c2 x20: 19 of 20 (one entry gate fail, worst 5.10 ms; the runner kept only the FAIL line: which entry not logged).
  docs/j3/e4c2_x20_2396c771.txt. E4d: run 1 of the x20 batch 12 of 14 (ending, entry gate and windows; details not kept), one more
  run 14 of 14; batch stopped (more game changes coming). Both gates were already flaky on 08645499 (P6: E4d ending 4.60 ms in the suite).
## c. Control with no game (tools/j3/control.js, docs/j3/control_nogame_30s.txt)
- A page with no game, each frame a fixed CPU load, 30 s per case: 1.5 ms of CPU -> over 4 ms 3.3 per 1000 (cpu only), 7.8 per 1000
  (+ one WebGL clear); 2.5 ms of CPU -> 25.0 / 27.2 per 1000; worst 12-24 ms. So the 2-core VM alone stretches light frames past 4 ms:
  cause c is real AND it scales with the frame's own CPU time. A gated frame of ~2.5 ms fails about 1 time in 40 with no game fault;
  ~1.5 ms about 1 in 150-300.
## Next cause (not started): layer slices at entry
- Build entry (0/1) frames f2-f4: refreshBuildUi parts 2.3-3.0 ms each (stamp_2396c771); room entry (0/0) f1-f3: buildRoomPart +
  rasterNow 1.2-2.3 ms, refreshHud. With the control's rates these slices are what still fails E4c2 / E4d. To reach 20 of 20 each gated
  frame must be near 1.5 ms CPU. Options: (A) make the slices cheaper, no behaviour change (the CPU profile: uiPanel / uiText /
  uiTextLine glyph blits ~60% of a build part, rasterNow ~30%; idea: cache static text lines as strips); (B) more, smaller slices = the
  entry's first picture 1-2 vsyncs later (17-33 ms): owner decision (F2 note). Do A first, measure with the fair tool, then ask about B.
## d. Rare long frames: not caught yet. Tool ready: tools/probe_gate/trace4.js LIM=15 on a mklite2 copy, 40+ runs.

# J3 batch 2 (2026-12-09): option A, entry slices cheaper, no look change. Game 6ccbb4b7e770 (commit 70dd183, branch j3)
Logs in docs/j3b. Tools (commit 636273c): tools/j3/mkslice.py (on a mkstamp copy: each uiRefresh slice id + ms per frame, and its
raster / upload), stamp_run.js NOWAIT=1 (E4c2's flow: the climb starts in the build entry's first frame), tools/j3/same_px.js (old vs new,
28 images: build layer per shape / pieces / tools / message / rooms, room layer, HUD, card, 6 main-canvas screens), tools/flake/run_check.sh
(any check x N, keeps the FAIL detail line).
## Causes / removed by / proof
- cause: slice_2396c771_x10: the build entry held 5 frames of slices: her box (tutRender + upload) 1.6-1.8 ms, grid layer 1.8-3.7 ms
  (~300 tile blits + raster 0.8-2.2), tabs / header 0.9-3.6, panel 1.7-2.6 (glyph blits, 2 per glyph).
- removed by: FEATURES.textCache (each (colour, text) drawn once into its own strip canvas, then one blit; UI.TEXT_CACHE_MAX 600),
  gridCache (each room shape's grid background drawn in title idle time; the grid layer blits it, then marks / exit / pieces),
  tutBoxWarm (her first build line rendered + uploaded in title idle time).
  First try of textCache = one 1024 x 512 atlas: room HUD slice 3.7-7.6 ms (slice_6e23c7b4_atlas_try_x10): writing a new cell into an
  atlas that a layer still held a snapshot of copied the whole atlas. One canvas per strip removed that (HUD slice median 1.2 = before).
- proof: slice_6ccbb4b7_x10: build entry frames >= 1.8 ms 30 -> 9 (10 runs each), median 1.8 -> 1.3 ms, entry frames >= 4 ms 2 -> 0;
  slice_6ccbb4b7_x30_min3: build entry never >= 3 ms in 30 runs. same_px_6ccbb4b7: 28 of 28 images equal vs 2396c771; control mutant
  (strip shadow at +2) 27 of 28 differ (same_px_mutant_shadow.txt).
## Gate results on 6ccbb4b7
- fair x30 vs 2396c771 (fair_2396c771_vs_6ccbb4b7_x30): build entry median worst 2.50 -> 1.80 ms (Mann-Whitney p < 0.001); runs with an
  entry >= 4 ms 2 of 30 -> 5 of 30 (Fisher p 0.42 = within noise). New's five: room 4.3, 4.9; build 5.2, 12.1; splash 5.5.
- E4c2 x20 (e4c2_x20_6ccbb4b7): 16 of 20. All 4 fails are the ROOM entry (0/0: 4.50, 4.40, 11.60, 4.00 ms, 5 frames); E4c2 enters the room
  one frame after the build (its 0/1 entry is 1 frame), so the room entry is what E4c2 gates last. 2396c771 x20 was 19 of 20 (entry not logged).
- Room entry slices are unchanged by batch 2 (NOWAIT x12 each, medians old / new: room part 0 1.5 / 1.4, part 1 1.4 / 1.4, HUD 1.2 / 1.2,
  her box 0.9 / 0.9 ms); first drawn room frame body ~1.0 + flush 0.8-3.0 ms (steady room frames 0.2 + 0.5).
## What 20 of 20 needs on this VM (control c, docs/j3/control_nogame_30s.txt)
- A no-game page fails 4 ms on 3-8 per 1000 frames of 1.5 ms CPU and 25 per 1000 of 2.5 ms. The room entry gates ~5 frames of 1-3 ms:
  about 2-10 % of runs fail with no fault of ours, so 20 of 20 comes 13-60 % of the time even if every gated frame were 1.5 ms.
  Remaining options: (B) room layer in more, smaller slices (first room picture 1-2 vsyncs later: owner decision); first-draw room
  frame cause (body 1.0 vs 0.2 steady, not traced); cause d (rare 11-12 ms frames: build 12.1 in fair, room 11.6 in E4c2) untraced.

# J3 option B (owner 2026-12-09 picked "Option B: smaller slices"). Game 1a3d52cc34ce (commit 65e442e, branch j3)
- cause: mkslice on 6ccbb4b7 (slice2 split, docs/j3b): every E4c2 x20 fail was the room entry; room part 0 1.3 ms = rows 0.5 + raster 0.8,
  part 1 1.2 ms = rows 0.2 + raster 0.5 + upload 0.5; HUD 1.0 (drawing 0.7, uploads 0.2), her box 0.7.
- removed by: the room layer in UI.ROOM_BANDS (4) row bands, each drawn + rastered in its own slice, then the upload alone; HOLD_MAX 5 -> 8
  (room entry now: logic frame, 4 bands, upload, HUD, box). Same draws in the same order.
- proof: NOWAIT x12 slice medians: band 0 1.1 (floor base + rows), bands 1-3 0.6, upload 0.6 ms; slices pack 2 per frame under
  UI.SLICE_START_MS, so the room entry frames are 1.1-1.6 ms and the first picture is still on entry frame 5 (no later than before).
  same_px_1a3d52cc: 28 of 28 equal vs 2396c771.
- E4c2 x20 (e4c2_x20_1a3d52cc): 19 of 20; the fail: room entry 6.60 ms. stamp NOWAIT x60 (slice_nowait_1a3d52cc_x60_min3): room entry
  frames median 1.3 ms; over 3 ms twice in 60 runs: HUD slice 4.4 ms once (median 1.3), first room draw flush 2.2; intro flush 4.1 once.
  These are single long frames in ~1 ms work (cause d family / VM), not a slice's own cost.
- E4d x20 (e4d_x20_1a3d52cc): 20 of 20. run.js not rerun on 1a3d52cc (6ccbb4b7: 91/92, balance only; option B touches no core code).
- J3 done-when on 1a3d52cc: fair rate vs 08645499 holds (batch 1: 14 of 30 -> 2 of 30, p 0.001); E4d 20 of 20; E4c2 19 of 20 (NOT 20).

# T1 batch 3: hit tint (2026-12-09)

Game index.html 04ff1cf36c0f (commits b06ba6c + a4ecd4b), tests 90e56a3. Backup builds/e4b/game_before_t1c.html (= a682c7bf, untracked).

## What changed (owner 2026-12-09 T1 decision: "Hit tint (tiles where the picked trap would hit his path) replaces the fits-here tint")
- FEATURES.hitTint. core.hitMap(L, tool, out): fitMap's tiles where the trap, placed, counts as hitting him under the threat rule (his
  route after the placement, or a gate tile, LEGAL_GATES; turret / laser / saw in any facing, as aimTurret turns them; a placement that
  would block him lights nothing). Pillar keeps fitMap (hits nothing). Same tint colour UI.FIT. Worked out with the preview (event time:
  grid, tool, room, budget). The next-step arrow's floor tile now comes from the hit tiles.
- Cost: a solid trap (turret, laser, lantern, tesla) searches the route again only on a route tile (off the route the path stays the
  same; checked against real taps on every tile). Warm call median 0.08, p95 0.30, worst 0.91 ms (run.js). Warmed in the title JIT
  warm-up, one tool per step (spike, turret, lantern).
- cause / removed by / proof (in the batch): first version warmed three cold hitMap calls in one step and searched the route on every
  solid-trap tile -> suite on 167acc33 E4c0b title warm-up callback 4.80 ms -> on-route search only + one tool per step -> e4c0b
  standalone 6 of 7 PASS (warm-up worst 0.10-1.50 ms in all 7; the one FAIL's part not captured).

## Proof
- run.js 97/98 (run_04ff1cf3.txt): 1 = balance (owner-accepted). New: T1 hit tint (168 tool x shape cases equal to real taps; Pillar =
  fitMap; Remove / spent none; warm p95 gate 2 ms) and its mutants 3 of 3 caught; FAILs on game_before_t1c.
- browser.js 167/168 (browser_04ff1cf3.txt). New T1 hit tint drawn check PASS (tinted tiles = hitMap: spike 51 of 54 fitting, turret
  58 of 69, lantern 58 of 69). The 1 = E4b2 pixelfx blocked-atlas run "slashes 0" (J1's class); tools/j1/e4b2_x10.js on 04ff1cf3: 10/10.
  NOT PROVEN either way. Earlier suite on 167acc33 (browser_167acc33.txt): 166/168, render audit "uiF[i] over" once (standalone 2/2 PASS)
  and the E4c0b warm-up (fixed above).
- Playtest zip "The Game Is Out To Get You playtest (04ff1cf3).zip" (41 files): served nested play_check 8 of 8 ok, 23 requests 200,
  0 errors; journey new: barks + scene 0; returning: no bark, scene 0; 0 errors.

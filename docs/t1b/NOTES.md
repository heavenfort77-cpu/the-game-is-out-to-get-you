# T1 batch 2: next-step arrow, barks, text v2 (2026-12-09)

Game index.html a682c7bf19af (commit 322addc), tests 4d80fe9. Backup builds/e4b/game_before_t1b.html (= a5ca6b68, untracked).

## What changed (owner decisions 2026-12-09, Project PANEL_TUTORIAL_TEXT / PANEL_PULSE, grill "so build")
- FEATURES.nextArrow, CONFIG ARROW (BOB_PX 3, BOB_S 0.8, COL #ffd75e, EDGE, GAP 1). Core arrowNow / arrowStep set G.arrow (ARR_TILE,
  ARR_TAB + G.arrowRoom, ARR_TEST, ARR_STEP, ARR_LOCK); shell drawArrow = one blit per build frame, redraw key rkn[20] (kind, tab, bob px).
  * Cycle 1 with the build part due (new player): Room 1 floor tile (Room 1 tab when another room shows) > TEST ON HERO > the > stepper
    (skipped when a second room was already opened) > LOCK & ARM (right after the next room: tut8 "Done? ..." carries it).
  * Other builds (cycles 2+, returning players): the tab of the room new this cycle until opened (cycles 2 and 3), else LOCK & ARM once
    nothing is left (jam2 lockNudge). Never both.
  * Arrow tile: a route tile where the picked trap fits (fitShow map; route only when nothing fits), clear of her bark box, nearest the
    grid's middle column; worked out with the preview (event time). Sprite made at UI load, uploaded in the title warm-up.
  * jam1 unopened-tab pulse and jam2 LOCK pulse off with the arrow (rest of roomNudge kept). TEST ON HERO gold only on the arrow's step,
    else a live stone button.
- Barks (FEATURES.tutorial): bark(i) on events, barkStep shows one for TUT.BARK_SHOW 5 s; a waiting one replaces it after TUT.NEXT_MIN
  2.5 s (lowest line first). Never hold game time. Build: tut1 build start, tut3 first trap, tut2 second trap, tut4 first red ghost,
  tut5 cruelty past half, tut6 first beat flash after a trap (shell), tut7 arrow on TEST, tut8 arrow on LOCK. Climb (cycle 1): tut9
  chamber 1, tut10 monster / shot within TUT.NEAR 64 px, tut11 a trap tile near and ahead, tut12 fire lit, tut13 door open; tut14 the
  guard line (any cycle, once). Parts: bit 1 at the lock, bit 2 when cycle 1 ends (or all climb barks shown), bit 4 guard line.
  Box tap = input.hush (bark goes, nothing placed); Enter is never hers (asks LOCK & ARM). Build barks: no target frame, box at
  TUT.BOX_LOW. Chamber barks keep the caps / stick / disc / fire / exit frames. TUT.SAFE now covers only the first TUT.MIN_SHOW 1.2 s of
  a chamber bark (a whole-bark shield would make "Keep moving" toothless).
- Text v2 in TEXT (24 lines). Changed from the approved wording, said to the owner: tut4 "that trap" (was "it"), tut12 "Fire doesn't
  care" (was "It"), tut13 "Miss the beat" (was "Miss it"), msgTurnHint "turn the aim" (was "turn it"): owner rule it1 (no "it" in player
  text, run.js check). Strip fit (2 lines of 154 px): Remove line "Take a trap back. Cruelty back.", msgNoFitGlyph "Glyphs need 3x3 open
  floor. ...", msgRemoveHint "That trap hurts nobody. Tap Remove: Cruelty back." msgFixRed "Red traps block his path. Move them, or tap
  Remove." (bug fixed: LOCK & ARM refuses only a blocked path).
- FEATURES.clickWords: the first mouse pointer (down or move) turns Tap / tap into Click / click in TEXT once; her lines re-wrapped;
  the intro tap line is redrawn at the next feEnter (a repaint at the swap was never shown: render audit). Touch keeps Tap.

## Proof
- run.js 95/96 (docs/t1b/run_a682c7bf.txt): the 1 = balance targets (owner-accepted, numbers unchanged: good 2.7, mid 1.2, weak 0.1).
  New: T1 arrow (order, detour, returning, cycle 2 new tab, cycle 4, switch off), T1 barks (events, once each, chamber time runs, Enter,
  cycle 2 none, parts), T1 mutants 3 of 3 caught. Both new checks FAIL on game_before_t1b.
- browser.js 167/167 (docs/t1b/browser_a682c7bf.txt). First run on the same game 166/167 (browser_a682c7bf_run1.txt): E4b2 HUD label
  read the HUD after a fixed 3 frames (room entry sliced over up to HOLD_MAX vsyncs since J3) -> waits for the room's HUD label (3 s
  cap), assertion unchanged (test only, commit 4d80fe9). Entry gates: E4c2 worst 1.70 ms, E4d 1.20 / 1.10 ms, E4c0b item 7 worst 2.51 ms.
- Playtest zip "The Game Is Out To Get You playtest (a682c7bf).zip" (41 files, 45 entries): served nested play_check 9 ok, 23 requests
  200, 0 errors; journey new: barks 0, 2, 5, 6 on the build, 8, 13, 9, 11 in chamber 1, scene 0; returning: no bark, scene 0; 0 errors.

## Open
- Not built (own batches): hit tint (replaces fitShow), betrayal -> Hero taunt barks, VFX passes, fresh-player test.
- c1 desktop "corrupted laser warns" intermittent (pre-existing, passed both runs here).
- Owner to see: the 4 "it" rewordings and 3 strip cuts above; LOCK arrow right after the next room in cycle 1 (not after spending).

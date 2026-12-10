# hook1: the panel's five visual faults (owner 2026-12-10 20:53, the list sent back = do them)

Branch `hook1` off `rangers` (9bf0be6). Not merged. Each fix has its own switch in CONFIG.FEATURES.

| # | Fault | Switch | What it is now |
|---|---|---|---|
| 1 | Her powers look like his traps | hersLook | Cause: artPowers drew A_SPK / A_TUR / A_SAW / A_BUL, the trap sprites. Now the trap's own pixels on a violet ramp with her pale rim (CROWD.RIM), a ring on the floor under her turret and skeleton. Code: artHers, artPal |
| 2 | The betrayal is text on black | turnScene | The line plays over HER build screen: it twitches in the ranger's colour, his glove rips her traps out, each lands elsewhere and becomes two, the room tabs double, x2, the black closes on the door. Values: CONFIG.SCENE.TURN (5.4 s; a tap ends it). Code: scTurn |
| 3 | The rangers' moves are boxes | moveArt | Wave (Red's is fire), its tell, lightning marks / bolts / lash, water jets, thorns and their sprouts, flower, hearts as sprites. Yellow's marks now GROW to the size that hurts (they shrank to half of it) |
| 4 | Cards are lists on black | cardArt | Take one back: three standing cards over the chamber just climbed, left / right pick too. Death and boss-retry cards: where she died, 2x, with what killed her. Needs room: a long card (cycle 2+ tally) keeps its plain top |
| 5 | Walls blend into floors, all rooms alike | roomArt | Near walls lifted per room (ART.WALL_LIFT), six floors and wall dressings by room built: crypt (the approved floor, unchanged), ossuary, cistern, foundry, cellar, chapel |

Art: art/hook1/hook_px.py -> tools/hook1/bake_hook.py -> builds/e4b/assets/hook_atlas.png (512 x 462) and the "hk" index. A new file in the zip.
Checks: tests/hook1_browser_checks.js (5), in browser.js part 2.

## Checked, game 0ad23b1396d3
- run.js 120/121: balance only (boss restarts per run 0.31 / 0.24, target 1), as before the batch.
- browser.js part 1 104/105, part 2 130/130 (the 5 new checks are in it). The one: E4c2 entry gate 5.40 ms (limit 4). Run alone, alternating with
  the build before (75b80178): now 2.4, 1.9, 2.3, 2.9 (4 of 4 pass); before 4.1, 2.5, 2.2, 2.4 (3 of 4). The check swings on both builds; why, NOT PROVEN.
- Real GPU, perf-gpu run 63: throne fight 58.7-60 fps, p95 18.1-19.1 ms, at most 324 draws. One 233 ms frame (phone, macos-latest); the empty
  reference page in the same run had one of 234 ms.
- Wall against floor, near wall tiles on screen, chambers 1, 3, 5, 7: 1.60, 1.78, 1.71, 1.50 to 1 (before, measured over all wall tiles: 1.07-1.12).
- Checks changed on purpose: cmp_copy.js spawnOff knows the five new switches (it pins the FEATURES line).
- Not run: real phone, a human player. Pictures: hook1_before_after_1.png, _2.png.

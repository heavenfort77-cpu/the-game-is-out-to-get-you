# Rangers batch (owner 2026-12-10 15:24 "do it and add variety each ranger should be unique")

Branch `rangers`, game aaa916e42d96. Not merged; the upload zips stay b00b6514 until the owner says so.

## What
1. **Take one back** (switch `reclaim`, values `CONFIG.RECLAIM`): the approved prototype in the real game, all twelve traps. Rules and powers: docs/GDD.md.
2. **Five fights** (switch `rangerFights`, values `CONFIG.RF`): docs/GDD.md.
3. No guest: the midway boss and the throne are the cycle's own ranger (owner 17:20 "blue should be blue. pink should not pop in"; the guest was removed).
4. **The throne is hard again** (found while removing the guest: in 24 bot climbs he hit her once in 12 throne fights, and a dungeon with no traps won as
   often as a full one): on his throne a ranger has 1.7x HP and 1.4x pace, he speeds up in a long fight (a weak slash means a long fight), and her
   taken-back powers do half damage to rangers. Tells are not shortened. CONFIG.RF: THRONE_HP, THRONE_PACE, BORED, POWER.
Code: search `rg` in index.html (config, text, state, "rg: take one back", "rg reclaim", "Blue, the Tide" to "Pink, the Idol", "rg: the rangers' own moves" in the shell).

## Measured
- Bots, cycle 1, 216 seeds, clears per 12: good 5.5 / mid 2.1 / weak 1.3 (before the batch 1.9 / 1.1 / 0.2): inside the owner's targets (4-8 / 2-6 / 0-2).
  Still under target in the same check: boss restarts per run (0.24-0.31, target 1).
- Open: building nothing wins nearly as often as a full dungeon in cycle 1 (24 seeds: good 6 against 7) and more often in cycles 3-4 (8 against 4-5).
- Real GPU, perf-gpu run 62 (game 0a66354d), Red's throne with six powers: 58.4-60 fps, p95 17.7-18.9 ms, up to 327 draws. Worst frames 20-234 ms; the empty reference pages
  in the same run had 30-141 ms, our own frame code at most 22.7 ms: cause of the rest NOT PROVEN.
- The draw batch used to send all 1024 quads to the GPU each frame; now only the used ones (and starts at 2048).

## Checks changed on purpose
- run.js: the six blocks about the old shared fight (OLDFIGHT) run with the three switches off; tests/rg_checks.js checks the new game.
- c2_checks: the Smite belongs to Red and Pink now; checked with rangerFights off. t1d: reclaim off.
- browser.js "heaviest scene", ci/perf_gpu.js: Red's throne with six powers. perf_gate_checks: the Tide with four powers (what a first climb gives); the
  6 s of settling play at 4x so every move has run before the window (cause: first calls of move code counted as allocation; the old game with Red
  measured 1.34 KB/s in the same window).
- bot.js sees waves, marks, the lash and thorns.

## Open
- Real phone, a human player: not run. The owner decides: merge, new zips.

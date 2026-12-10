# fp1: the fresh-player list and the owner's two (2026-12-10)

Owner 2026-12-10 07:19: the 8 fresh-player complaints quoted back, plus "characters often stack on top of each other" and "sometimes a
click did nothing even with free space". All 10 fixed on branch vfx1, game 8add94bebbbb (in code and tests the batch is called "f1").
Each fix has a FEATURES switch; tests/f1_checks.js runs each one on and off (off must fail).

| # | Complaint | Cause | Removed by | Proof |
|---|---|---|---|---|
| 1 | Arrow says LOCK & ARM too early | the arrow only asked for rooms 1-2 | arrowAll: every room trapped and half the Cruelty spent first; the card no longer scolds past half | T1 arrow (run.js, e4d) |
| 2, 3 | Talk box covers the map, eats clicks | box at y 120 over floor and buttons | barkLow: her line in the pattern strip | f1 browser: 0 px outside the strip, a tap under the old box places |
| 4 | "Remember where traps hit" | the text is wrong, traps move | new line 6 and banner | texts |
| 5 | "Every slot filled?" at 2 of 8; "+1" | the texts | new noFill, greed line | texts |
| 6 | Chamber 2 looks like room 1 | the remix keeps the room's shape | remixFlip: the room upside down, banner says so | f1 remixFlip, 12 chambers |
| 7 | Dying replays build, card, scene | restart = new build + lock + scene | riseAgain: RISE AGAIN (chamber 1, same dungeon) / REBUILD (no scene) | f1 riseAgain, 6 seeds x 2 |
| 8 | Death score barely changes | it never counted chambers | deathScore: share of the climb | 818 < 1636 < 2455 < 3273 |
| 9 | Characters stack | nothing keeps them apart | crowd: eased apart (R 16, 100 px/s), drawn back to front, her pale rim when near | overlap 16.3% of fight time -> 0.6% (tools/f1/crowd_probe.js) |
| 10 | A click does nothing | 33% of free tiles refused a 3x3 trap, 84% the Glyph; phones placed one tile above the finger | tapFit: snaps to the nearest fit, a quick touch places where it lands, a refusal shows a cross and its reason | accepted taps 86.4% -> 95.7%; Spikes / Tar in an empty room 100% of 1794 |

Balance, 432 seeds (two sets of 216): before good 2.2 / mid 0.95 clears per 12, after good 2.05 / mid 0.75. Inside the spread between the
two seed sets (good 2.7 and 1.7 before). The owner-accepted balance check still fails, as before.

Suite on GitHub: .github/workflows/f1_suite.yml (push to vfx1 touching the game or tests): run.js, browser.js PART=1, PART=2 as three jobs;
logs on branch ci-out, suite/<run number>/. The runner draws about 25 fps (no graphics chip).

## Results on 8add94bebbbb
- run.js 104 of 105 (balance only, owner-accepted), on this machine and on GitHub (suite runs 1-3).
- browser.js in two parts on this machine: part 1 105 of 105, part 2 112 of 113; the one failure, c1 "a corrupted laser warns", is a test
  fault: 2 of 4 standalone runs read an old picture (it counted loop frames while the shell held a draw). It now counts drawn frames: 8 of 8.
- Real GPU (perf-gpu run 55, macos-latest and macos-15): throne fight with the bot 56.7-60 fps, p95 17.7-18.9 ms, against a blank
  reference page at 58.4-60 fps. Worst frame 22-51 ms, and one 379 ms (phone size, macos-latest; that machine's own reference hit 183 ms).
  Run 54's "heaviest" rows are void: ci/perf_gpu.js held the wrong hearts field, so a death card was timed. Fixed in 5cf328e.
- Keys in an itch-style iframe: Chromium, Firefox, WebKit 6 of 6 (keys job).
- The browser suite does not finish on GitHub's Linux runners: about 25 fps there, so checks that wait on seconds fail (4 found, 3 fixed).
  Run browser.js on the session machine with PART=1 and PART=2 (about 20 and 13 minutes).
- Not run: a real phone.

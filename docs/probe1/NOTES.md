# probe1 (owner 2026-12-11 "probe and find it": the 530 ms frame, browser.js on CI)

Branch `probe1` off main (ed3eb4c). Test and CI tools only: the game file is unchanged (7ca630cafbd9). Not merged.

## 1. The 530 ms frame (perf-gpu 67, phone, plain chamber, macos-latest): not the game
- Older runs already had it, on macos-latest only: plain chamber 222-433 ms in runs 64-69, throne 200-559 ms; macos-15 never over 96 ms (7 runs).
- ci/perf_gpu.js now logs every frame over 100 ms with the 14 frames before it: WebGL uploads, compiles, links, sounds started, JS heap,
  game state (runs 68, 69). Before every long frame (433.7, 433.6, 229, 199, 130 ms): no upload, no compile, no sound, no heap drop, game
  frame() 0.3-2 ms. Nothing of ours ran.
- Control added: plain WebGL at the game's backing size, 64 quads moved every frame, no game, no three.js. Run 71 macos-latest: 566.7 ms on
  it (phone), while the game in the same job had at most 60 ms. Cause: that runner's virtual GPU stalls. Proof: perf-gpu 71.

## 2. browser.js on CI (iframe-keys workflow)
Causes, each removed:
- cause: sharp missing on the runner (63: Cannot find module) / removed by: npm i sharp@0.35.4 / proof: run 64 on.
- cause: both halves in one 45 min job (62 cancelled at 45 min) / removed by: two jobs, PART=1 and PART=2, each on its own runner, TRACE on.
- cause: a crash lost every result and the job stayed green (60, 61, 63: 0 checks) / removed by: browser.js prints the checks run so far on a
  crash and exits 2; the jobs now fail on a failure. run.js failures other than balance turn the suite job red.
- cause: wall-clock waits too short for the slower runner (e4c0 lock window: keys 0.5 s after it opened, under CARD_MIN of game time; 15
  quick clicks overflowed the game's 8-tap queue) / removed by: tests/wait_util.js (enterUntil, frames, choiceReady), every Enter-until loop
  and those waits now on game frames or the window's own minimum / proof: CI 68 part 1 105/105 (and 66).
Open, CI only (local 135/135): run 68 part 2 131/135: b2 light pool (far floor 34.7, needs <= 34.56), b5 GPU light map vs Canvas2D (0.90%,
needs <= 0.5%), E4c0 auto frame cap (fast after 9.0 s on a CPU-only runner), c5 "glyph none" (known). Cause NOT proven: the runner's
software renderer or Chrome version differs from this session's. No check loosened.

## Checked
- Local: browser.js PART=1 105/105 on the probe1 tests. CI iframe-keys 68: keys 6/6, run.js 124/125 (balance), browser part 1 105/105,
  part 2 131/135 (above). Real GPU: perf-gpu 68, 69, 71.

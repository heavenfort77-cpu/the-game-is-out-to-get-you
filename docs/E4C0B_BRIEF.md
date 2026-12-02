# E4c0b brief: one cause, item 7 (core setup frame)
Goal: make the E4c0 item 7 gate pass, without loosening it. The gate: worst frame callback under 4 ms on this runner on the first build frame and on every room entry (plain, remix, boss1, boss2).
Now: core startBuild / setupRoom alone take 4.5-7.6 ms on that frame; drawing is 3.7-4.1 ms. The game file is /home/claude/work/e4b/thronefall.html (sha 309ca6a8; backup game_before_E4c0b.html made). See "## E4c0 writer" in /home/claude/work/E4_LOG.md.

Order: profile first, then fix.
1. Profile startBuild and setupRoom on those frames with the CPU profiler (CDP Profiler or performance marks). Name the top functions and their ms: room bag draws, remix relocation search, path or distance fields, pools, counters, sprite lists, and so on. Write the cause with the trace line in the log.
2. Remove the cost: make the work smaller first (cache what never changes per cycle, avoid repeated searches or allocations). Where work remains, spread it into time slices on the static card or title frames that come before that room or build screen. Each slice stays under budget and the result is ready before the room starts. Never just move it whole into one other frame; that frame's worst callback is gated too.
3. Game logic must not change. The det check (identical state after 7200 steps), run.js bot sweeps and balance.js (216 seeds) must give identical results to before. Run balance.js before and after, and diff the outputs.

Rules (owner's, non-negotiable):
- Edit in place. Re-read the spot first, delete the replaced logic in the same edit, and never rebuild the file from memory.
- CONFIG values each get a comment line above them; never put a comment mid-line where code follows.
- Nothing allocates in /*FRAME*/ regions.
- Never loosen a check.
- Log each fix as "cause / removed by / proof".
- For anything made cached or kept, list what the rebuild used to reset and reset each one explicitly. Prove it with N visits plus a new run in the same page.
- Run heavy jobs under `flock /home/claude/heavy.lock`.

Gates:
- run.js all pass, plus the static ratchet against game_before_E4c0b.html (no new FAIL or WARN).
- browser.js all pass.
- balance.js identical to before.
- The item 7 gate passes. Add it to tests as a check if it isn't one yet, and report its measured worst-callback numbers.

Report under 15 lines. Log under "## E4c0b writer". Copy the result to index.html. Don't push or publish.

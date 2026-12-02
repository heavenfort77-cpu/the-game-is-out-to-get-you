# E4c0 brief: frame cost, warm-up, no-rebuild (one batch, one writer)
Goal: implement the fix list in /home/claude/work/E4C0_AUDIT.md (read lines 155-235 for items 1-9, plus the side finding) in /home/claude/work/e4b/thronefall.html (sha 80a6664b; backup game_before_E4c0.html made). Copy the result to index.html. Don't publish or push.

Owner decisions, 2026-12-02. Put a dated comment above each CONFIG value.
- Item 8, frame rate: "Auto 30 when slow".
  - Logic steps every vsync. Draw only every 2nd vsync while the measured p95 frame time stays over 20 ms for 2 s; go back to 60 when it stays under 14 ms for 4 s.
  - Desktop stays at 60.
  - Read the touch stick every vsync.
  - CONFIG switch FRAMECAP: 'auto' | 30 | 60. Tests lock it.
- Item 9, canvas: "2x + pixel font cards". The backing-store scale k is capped at 2 (CONFIG).
  - Title text and every card (betrayal, test result, death, victory, ending, pact, rotate, pause) draw with the existing Ark pixel font atlas, the same as the HUD.
  - Every TEXT line must fit its card. Measure each with the label-fit check and wrap where needed. TEXT wording is unchanged.
- Items 1-7: all in. Item 10: not in.
- Side finding, phone bug: TEST ON HERO only reacts in its bottom 12 px on touch, because liftY (about L2983) lifts every touch below the grid top. Fix: lift only inside the grid rect, and never over buttons.
  - Check: a touch tap at the centre of TEST ON HERO and of LOCK & ARM works (browser.js, touch emulation).

Rules (owner's, non-negotiable):
- Edit in place. Re-read the spot first, delete the replaced logic in the same edit, and never rebuild the file from memory.
- CONFIG values each get a comment line above them; never put a comment mid-line where code follows.
- Nothing allocates in /*FRAME*/ regions.
- Every player-facing string comes from TEXT keys.
- Never loosen a check. Fix a check only where the game changed on purpose, and say which.
- Every fix is logged as "cause: <audit line or measure> / removed by: <change> / proof: <check>", and ships with its check in this batch.
- Cached layers become stale when something changes. For each layer, list what invalidates it and prove it, so a cache never shows an old frame:
  - room change, piece placed or erased, rotate, hover, HUD value change;
  - pause and unpause, resize and orientation change;
  - quality and frame cap change;
  - context lost and restored;
  - new run in the same page;
  - the font or atlas failing to load (fallback path).
  Prove each with N visits plus a new run in the same page.
- Warm-up must be proven to have run: a read-only hook lists each image's first main-canvas draw frame. No-op warm-ups don't count.
- Spread heavy work (time slices); never just move it to another single frame.
- The UI-off and fallback path must stay pixel-identical to game_before_E4b.html where E4b's check requires it. If item 9 or the font change would break that, report it instead of changing the check.
- Run heavy jobs under `flock /home/claude/heavy.lock`, one at a time.

Gates before reporting:
- run.js: all pass, plus a static ratchet against game_before_E4c0.html with no new FAIL or WARN.
- browser.js: all pass.
- Add a det check: game state after 7200 steps is identical with FRAMECAP 60 and 30.
- Add a journey measure: reuse or copy /tmp/e4c0/journey.js into tests/ and report ms/s per window. Run the same journey on game_before_E4c0.html in the same run as the baseline, and run the baseline twice to get the noise band. Report the before, after and noise table.
- Pixel diff at play size: rooms and build at k=2 against k=4, downscaled. Sprites and tiles must be identical; list any differences.
- Shots from the final file: a card in the pixel font (desktop and phone), the build screen, a room, and the phone TEST tap.

Report in under 20 lines: pass counts, sha, the ms/s table, and shot paths. Log under "## E4c0 writer" in /home/claude/work/E4_LOG.md.

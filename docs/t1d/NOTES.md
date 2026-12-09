# T1 batch 4: betrayal lines -> Hero taunt barks; chamber 1 ring (2026-12-09)

Owner decision (2026-12-09, NEXT_SESSION "Betrayal: scene only; fill / greed / learned / imp lines move to Hero taunt barks in the climb.
Chamber 1: pulse ring on the first glowing tile + bark"). Backup builds/e4b/game_before_t1d.html (= 04ff1cf3, untracked).
Game commits cf2bff7 + c612e5c (index.html c2b696f7c1c6); checks 20b1882 + ac1d49d.

## What changed
- FEATURES.taunts. At the lock (tauntMake, event time) the card's learned / imps / greed / corruption / fill lines become the Hero's
  taunt lines (G.tauntTx, 12 slots, his words without the card's quote marks). Each fires where it applies: learned and no-fill in
  chamber 1; a room's fill (only the pieces he put in that room) in that room's plain chamber; greed in the first remix chamber (the
  counters); corruption line + what it does now in the takeover chamber; imps when one of her Imps is first within TUT.NEAR.
  Same bark engine as hers (one up at a time, 5 s, never holds game time; her tutorial lines go first). A taunt counts as seen when it
  shows. No damage shield for taunts (TUT.SAFE stays on her teaching lines only).
- Box: same box, name tag = ranger name in his HUD colour (UI.NAME_COL). Same 2-line / 380 px fit.
- Scene only: with the ambush scene on, the climb starts as the scene ends (no card). Without the scene the card keeps the story lines.
- Corruption lines were not in the owner's list (fill / greed / learned / imps); they went to taunts too, since the card is gone
  ("scene only"). Assumed; owner to see.
- FEATURES.ring1: cycle 1 chamber 1, when tut11 ("Press DASH ...") fires on a trap tile near and ahead, a ring sits on that tile while
  the line is up, with an outer ring during the beat's warning window (pulses with the glow). TUT.RING_COL #ff6a4a (warm red, apart
  from her pale-yellow key flash), RING_W 2, RING_OUT 3. Colour is a guess: owner to approve (samples t1d_ring_off / t1d_ring_warn.png).
- cause / removed by / proof: first suite run on e6a89dcd: page error "tutRender getContext null" (tutCan made only in feStart, so a
  page without the front end had no box once taunts showed with the tutorial off) and E4c0 warm-up late "canvas 416x64" -> tutPrep at
  UI load (as arrPrep) and the bark box in warmMain -> c1, c5, t1d_browser, e4d standalone pass; final suite below.
- The FEATURES line was split over lines in cf2bff7, so cmp_copy spawnOff's replace stopped matching (silently: hitTint / nextArrow /
  clickWords / roomStep stayed on in "switch off" pixel comparisons). Line restored; spawnOff now switches taunts / ring1 off too and
  throws if the FEATURES line changes again.

## Checks
- New: t1d_checks.js (run.js): card keeps only the story; taunts made without quotes; per-room fill; learned / no-fill / fill / greed /
  corruption / imps shown in their chambers; no game-time hold; no shield; tutorial first; ring on the tut11 trap, gone after chamber 1;
  switch off = old card. 5 mutants caught. FAILs on game_before_t1d.
- New: t1d_browser_checks.js: no card after the ambush (real page, Enter); longest text of every taunt kind fits (wrapped lines give the
  text back, <= 380 px; a 4x imp line mutant FAILs); his colour in the name tag. FAILs on game_before_t1d; card-after-scene mutant FAILs.
- Changed on purpose (game changed): run.js rangers / learning / imps / meta / first-card / c1 read card + taunts (said(), unq());
  t1b mutant pattern follows the new chamber step line; browser.js cycle 6 card: learned + greed + 5 fill taunts said; e4d ambush and
  first-view: the climb follows the scene; c1 / c5 hush taunts as they already hushed her lines (the box covered measured pieces).

## Proof (final, c2b696f7)
- run.js 99/100 (run_c2b696f7.txt): the 1 = balance (owner-accepted; numbers equal to 04ff1cf3). New: T1 batch 4 taunts PASS, mutants 5 of 5.
- browser.js: run 1 RUNNER ERROR "waitForFunction: Timeout 10000ms" (browser_c2b696f7_run1.txt; where not located: no trace). Run 2 with
  TRACE (browser_c2b696f7_run2.txt) 168/169. The 1 = "E4b UI: build screen draws with the UI on ... 12 draws per frame": the check reads
  stats.rects at a fixed 300 ms after the change. Probe (t1d tools rects_probe.js, 40 frames per run, 3 runs each): after the change the
  build screen settles to 1 blit at frame 23-27 on c2b696f7 and 23-26 on game_before_t1d (04ff1cf3); 300 ms is inside that window on
  both. Not caused by this batch (same on the old build); the check waits on the clock, not a condition. NOT fixed here (check change =
  owner's call). First run on e6a89dcd (browser_e6a89dcd_run1.txt) 161/169: causes fixed above.
- Standalone on c2b696f7: c1 1/1, c5 6/6, e4d 14/14, t1d_browser 1/1.
- Playtest zip "The Game Is Out To Get You playtest (c2b696f7).zip" (42 files: index.html + every tracked file in assets, music, lib):
  served nested play_check 8 ok, 23 requests 200, 0 errors; journey new: scene 0 -> room (no card), tut9, tut13, imps taunt, tut12,
  room 1 fill taunt, 0 errors; returning: fill taunt, imps taunt, 0 errors.
- Samples at play size: t1d_taunt_box.png, t1d_ring_off.png, t1d_ring_warn.png (ring colour waits on the owner).

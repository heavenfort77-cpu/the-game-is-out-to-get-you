# arrow1 (2026-12-13, branch twist1, game 3f1398c8965a, back-up builds/e4b/game_before_arrow1.html)
Owner 2026-12-13 15:10 "open in new session then continue" (taken as yes to both items offered 14:58). Testers: Darius256, Ghost522.

## 1. arrowSpend: the arrow points at what clears it
- cause: index.html arrowNow(): every room trapped and cruelty < budget * LOCK_SEND_AT (0.5) returned ARR_STEP (the ">" button);
  pressing ">" spends nothing, so the arrow never moved.
- removed by: in that state, if the open room can take one more trap on his path (spendTile: a slot left and a free buildable route
  tile), the arrow is ARR_TILE in that room with the label "Spend {r} more" (TEXT.arrowSpend) drawn over it; ">" only when the open
  room takes no more. The half-budget rule is unchanged. Shell: arrTile skips taken tiles and falls back to any free route tile.
- proof: instruction audit (skill game-instruction-audit), literal player, before 49a4936f -> after 3f1398c8: LOOP x12 -> 0,
  UNSAID x2250 -> 0, extra traps to move the arrow 6 -> 0, notes 30 -> 28. tests/arrow1_checks.js 3/3 (each fails with the switch off).
- probe: 50,658 free route tiles over 6 seeds x 6 room shapes: 0 where no trap type fits (so the tile arrow never points at a dead tile).

## 2. cruelLeft: the header counts down
- "C1  Cruelty 12/60" -> "C1  Cruelty left: 48". Only the build header's text; G.cruelty stays the points spent; the bar, the room
  tabs n/8, the lock card ("Cruelty spent: {u} of {b}", "Unspent") and the climb HUD are unchanged.
- found by the check: with 6 room tabs the long form ran under ">" (C12 BRUTAL: from x 268, ">" ends 275). Fixed in the game: where
  the long form does not fit, the header uses TEXT.cruelLeftTight "Cruelty: {r}" (C12 BRUTAL now from x 286). OWNER SEES THIS: the
  short form is a look choice made to keep the countdown; say if another wording is wanted.
- the E4a fallback drawing (font atlas blocked) uses the long form unmeasured: not checked.

## Checks (all on 3f1398c8965a, local)
- run.js 132 of 133 (balance targets only, the known failure). arrow1_checks 3/3. arrow1_browser 4/4 (phone 844x422 dpr2, desktop
  1248x624). gh1_browser 4/4. twist1_checks 8/8. Persona run: exposures.json identical to 49a4936f (the climb is untouched).
- changed on purpose (the game changed): gh1 arrowWhy check and gh1_browser label check now run with arrowSpend off (the label on ">");
  t1b "T1 arrow" expects a path tile under half the budget, and the stepper with arrowSpend off.
- NOT run: real GPU, real phone, a human, the CI suite on this commit (dispatched after the push; see docs/NEXT_SESSION.md).

## Samples (play size, before over after): docs/arrow1/sample_desktop.png, sample_phone.png

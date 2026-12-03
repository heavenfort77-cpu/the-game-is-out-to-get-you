# Panel review: release build 0ca67688 (itch.io zip), 2026-12-03 08:25-08:45

How this was judged: the release zip unzipped and served over http like itch. Chrome via Playwright, under flock.
- Desktop: 1280x720, keyboard and mouse, from the title screen through the intro, build (pieces placed by real taps), ambush and betrayal card, then a real-time climb.
- Phone: 844x390 landscape (touch, isMobile, DPR 3), then portrait 390x844.
- 0 page errors in every run.

Method limits: the climb was driven by a script, not a skilled human. It pressed arrows along the distance field, hunted guards and pressed E near enemies. Not covered: human play, a real phone, real-GPU fps, the audio mix, and browser.js on this exact build (its last run was 6284ed17, before the lantern change).

## Verdict: SHIP WITH NOTES

## Blockers
None found.

## Majors
- **M1 First betrayal card says the same thing twice, the first time falsely.** On cycle 1 with the budget filled (60/60), the card shows two lines:
  - "I watched your last climb. Packing extra:" Inverted Phase Spikes +4
  - "Greedy, aren't we? Your cruelty taught me:" Inverted Phase Spikes +4

  There has been no climb yet. Cause: `lockBuild` adds the greed marbles to `learnBag` before `learnedLine()` reads it (index.html ~1486-1489), so the greed marbles are also reported as learned. Seen in 2 of 2 desktop runs (p03_betrayal_card.png). Greed also hits its cap of 4 on the very first lock for anyone who fills the budget (GREED_STEP 15 x 4 = 60).
- **M2 Balance after option A and lantern cost 3** (run.js, 216 seeds): good bot 2.6 clears per 12 (accepted miss), mid 1.9 (target 2-6, new miss), mid boss restarts 0.63 (target at least 1, new miss). Lanterns are still the top killer: the scripted climb died to 3 lantern hits in chamber 1.
- **M3 Red checks, not a game fault:** combos (glyph+any 0/3) and fuzz 27/40. The good bot stands still next to a glyph while cursed. Proof: the same room with input pushed right moves Kaymuse over the glyph tile to x 395 in 2 s, so the game is fine and the stall is in bot.js. Not player-facing, but the suite stays red until bot.js is fixed.

## Minors
- m1 The desktop tutorial prompt says "Click". Enter also advances it, by design, but the prompt doesn't say so. E advances only the slash step (also by design).
- m2 Portrait phone: "Turn your phone sideways" is about 7 CSS px tall on a 390 px screen (p13_phone_portrait.png).
- m3 The first-time tutorial box covers the build grid rows (p01) and the top rows of chamber 1 (p12). It's first-run only and the clock is held while it shows.
- m4 One death-card screenshot was all black (p05_death_card_1.png). It was taken the moment the state became 'card', so it may be the fade-in. Not proven. run.js 9u (the death card check) passes.

## Panel voices
- Fresh player: the menu, intro line and build screen read clearly. "Four rooms. Four chances for the Hero to trip on something I paid for." sets the tone at once.
- Critic: the snark lands. The first card repeating its point (M1) is the one place the writing looks broken.
- Phone player: the stick, DASH and SLASH are in reach in landscape, and the menu works by tap. Music state was 'loaded', not yet unlocked before the first tap, as designed.

## Shots
/home/claude/release/panel (machine-local): p01-p06 desktop, p10-p13 phone.

# twist1 (branch `twist1` off main 6d9a305, 2026-12-13). Game d8835e362e40 -> 49a4936f9590. NOT merged.

Owner 2026-12-13 14:00: find online how players fail at onboarding, run them as bots, say where the game loses them.
Owner 14:13: "b. and d. and c." (hold the plain twist sentence; fewer lessons in chamber 1; SLASH before the locked-door line, repeated).
Findings before the change: Project claude/TWIST1_PERSONA_RUN_2026-12-13.md. Tool: tools/twist1/persona_run.js
(`node tools/twist1/persona_run.js $PWD/builds/e4b/index.html <out>`, 8 s). Raw runs: PERSONA_before_d8835e36.md, PERSONA_after_49a4936f.md.

## The three fixes (each its own switch in CONFIG.FEATURES, values in CONFIG.TWIST, only for a new player's first climb: G.tutNew)
| fix | cause (run) | removed by | proof |
|---|---|---|---|
| B twistHold | "The Hero moved your traps. Same room, new places." up 2.2 s beside tut9 (persona before, seeds 21-23) | the banner stays HOLD_MIN 4.5 s and until she walked 48 px, HOLD_MAX 9 s; the strip waits behind it (only SLASH or the fire line may show) | twist1_checks B on / off |
| C slashFirst | "Kill the monsters" before "Press SLASH" in 2 of 3 seeds; SLASH shown once; no-slash bot never leaves chamber 1-2 | guards lock the door: SLASH, then the locked-door line, then the rest; until her first slash the SLASH line returns SLASH_EVERY 6 s after it left | twist1_checks C on / off |
| D lessLessons | chamber 1: 8-12 texts, 90-122 words, two up at once 13.3 of 13.5 s | chamber 1 strip: walk, slash, guards, fire, door only. DASH (and its ring) from chamber 2; no taunt and no first-sight banner in chamber 1; later chambers 1 taunt and 1 first-sight banner each (not all in chamber 2: that only moved the flood, tried and rejected); tutorial lines keep C1_MIN 4.2 s; a tutorial line cut by the chamber change is due again; the fire line jumps the queue | twist1_checks D on / off / cut line |
Game time never stops (owner 2026-12-09). The "Guards first. Then the door." banner is kept (owner 2026-12-03 00:50); a first try that dropped it was reverted.

## Measured, same bots and seeds (21 mid, 22 weak, 23 mid)
| | before d8835e36 | after 49a4936f |
|---|---|---|
| chamber 1 texts in first 15 s | 12 / 8 / 12 | 5 / 3 / 6 |
| words | 121 / 90 / 122 | 54 / 33 / 64 |
| two texts up at once | 13.3 / 8.5 / 13.5 s | 2.2 / 4.3 / 3.9 s |
| twist banner up | 2.2 s | 5.3 / 4.7 / 4.6 s |
| texts per chamber, seed 21 (banner+strip) | c1 6+6, c2 3+3, c3 1+0, c4 2+1 | c1 2+3, c2 3+3, c3 2+3, c4 3+3 |
| bots retake the throne | 3 of 3 | 3 of 3 |
| instruction audit notes | 32 | 30 |
Model (11 player types, not humans), "these are my traps" lands in chamber 1: new-to-games and second-language reader never -> 2 of 3 seeds;
phone chamber 2 -> chamber 1 in 2 of 3; one-at-a-time, jam rater, story fan 3 of 3 in both. Worse in the model: the glosser (chamber 1-2 ->
4-5, it used to catch a sneer that now comes later) and the tower-defence veteran (7-9 s -> chamber 3, the sidekick banners it counted come later).
Reads-nothing: never, before and after (no text can reach it). Seed 22 (weak bot): the banner is up 4.7 s but only 2.2 s of it calm.
Not changed by this: a bot with slash removed is still stuck in chamber 1-2 (a line cannot make a bot slash; check C proves the line returns).
One no-dash run (seed 23) now stops at chamber 9 where it finished before; the normal bots finish 3 of 3.
Correction to the first report: "the guard line lands for nobody" left out the banner "Guards first. Then the door."; with it counted,
5 of 11 types got it in chamber 1 before the change.

## Checks on 49a4936f9590
- tests/twist1_checks.js 8 of 8 (each fix off -> its mark fails; a returning player gets none of it).
- tests/run.js 129 of 130 (balance targets: the known failure). tests/e4e1_checks.js (browser, local) 9 of 9.
- Checks changed because the game changed on purpose: t1b (chamber 1 opens with the held banner alone, tut9 must still show),
  t1d (ring in chamber 2 with DASH, none in chamber 1, gone in chamber 3), e4e1 (first strip line may be SLASH, fire or the guard line),
  cmp_copy F0 (three new switches).
- NOT run yet: browser.js PART=1 / PART=2 (CI suite dispatched on the branch, see the handoff for the run), real GPU, real phone, a human.

## Open, owner decides
- "Walk to the door" now comes after SLASH and the guard line when guards lock the door; it may not show if chamber 1 is cleared fast.
- The locked-door line can still show after the guards died (old audit note, 32 times in the bot runs).
- Build screen notes unchanged (two MIXED, the arrow label needs the browser pass).
- Readers who skip all text: needs a signal that is not text. Not designed.

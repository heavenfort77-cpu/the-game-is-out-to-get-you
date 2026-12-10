# fix1 (owner 2026-12-10 22:52 "do it"): turret, spike line, the toolkit's adapter, two blind testers

Branch `fix1` off main (804f7f2). Game ccf905ead64c. Switches petSide, spikeWarn.

## Fixes
- Turret on her head. Cause: hook1's turret picture is 32 px wide at the old 16 px picture's place, drawn after her, right over her when she faces up or
  down. Removed by: drawn behind everybody, 20 px to her side (CONFIG.RECLAIM.PET_AT). Shots always left from her, so play is the same. Proof:
  tests/fix1_browser_checks.js (0% of her covered with the turret right on top; switch off 59%).
- "His spikes glow, then stab. Cross right after they drop. Plagiarism, even in murder." The first chamber with the Hero's off-beat spikes opens with
  that line, before any other, for its full 5 s, once. Proof: tests/fix1_checks.js (25 of 30 climbs, always before the first stab; switch off fails).
- Check corrected: the betrayal card check counted every line behind the fill lines as a fill; it now stops at KAY0 (still exactly 5 rooms).

## Blind testers (two fresh AI players, pictures and keys only)
How: playtest/adapter.js speaks contract 0.2 of github.com/quantumwhisker/playtesting-toolkit. Its own launcher cannot sign in here, so two subagents
played through its player commands. A subagent can see the Project's notes (told to ignore them): less blind than the toolkit's own testers.
- Both died in chamber 2 of 8 (a skeleton's bone; an Imp). Scores 6 and 4 of 10. Both named the twist as the best moment. Neither died to the off-beat
  spikes; both saw the new line.
- Both, unprompted: "which one is me?" at the start of the climb. The picture agrees: a near-black cloak on a near-black floor.
- Click slashes the way she faces, not at the mouse (onDown: input.slash). True in the code. The project rule asks for PC conventions.
- The impatient one would have closed the tab at the opening, and again when stuck in chamber 1.
- Not the game: "hearts at 0 but I kept moving" (log: one heart left), "did not answer" (an unknown key name), RISE AGAIN needing clicks (OVER_MIN 1.2 s,
  on purpose). Not proven: a first click that did nothing, dead turret blocking a corridor, catching on wall corners (their steps are 10-25 frames).

## Checked, game ccf905ead64c
- run.js 122/123 (balance only, as before: 5.5 / 2.1 / 1.3 clears per 12).
- browser.js part 1 105/105 (second run; the first, with the testers playing on the same machine, was 103: the card check above and E4c2's entry gate at
  4.00 ms, limit under 4). Part 2 130/132: the same card check (old copy; passes in part 1 now) and c5 "glyph none" (known: the seeded room had no glyph
  tile; run alone it passes).
- Real GPU, perf-gpu run 65: throne fight 59.5-60 fps, at most 374 draws (macos-latest). The macos-15 job never got a machine.
- Not run: real phone, a human player.

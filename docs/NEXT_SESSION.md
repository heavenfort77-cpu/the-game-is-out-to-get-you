# NEXT SESSION: The Game Is Out To Get You (handover 2026-12-03 07:45 UTC+8)

## Where things are
- Repo: github.com/heavenfort77-cpu/the-game-is-out-to-get-you (private). The WIP game is builds/e4b/index.html = thronefall.html, sha256 8ddbdcd9f4b9 (single-route shapes, pillar rule, hunt fixes, owner knobs). Full running log: docs/E4_LOG.md (read its last 40 lines first).
- Last fully checked build: 23d31cc6 (run.js 58/61, browser.js 68/82). 8ddbdcd9 is not checked yet.
- Live artifact a9d86773 is the old build. The test artifact 03774054 is on 22ef729e (SFX build). Neither has the new shapes.
- Panel report: /home/claude/panel3/PANEL_FINAL.md (machine-local; the repo has the earlier panel docs).

## Owner decisions (2026-12-03, all binding)
- The cruelty budget stays 60 total: BUDGET_PER_ROOM 15.
- Hearts stay 3. HUD: Dash label x 38, meter x 64, width 40.
- Test on Hero is 1.8 hits per room against the target of 4: leave it and ship with the miss noted. Neither the check nor TEST_TIME is changed.
- Rooms have a single route. Island, Keyhole, Hourglass and Split are gone. Pillars may not wall in part of a room ("Pillars, not prison walls. Leave a gap.").
- Keys: E = slash, Space = dash, keyboard and mouse only. Music plays at about -24 LUFS.

## Blocking decision for the owner
With budget 15 and 3 hearts, no setting of the free knobs meets the good-bot target of 4-8 clears per 12. Closest results (72 seeds, full build):
- A: FIRE_DELAY 30, FIRE_COL_TIME 8, FIRE2_DELAY 90, orbs 1.0, sidekicks 0/0 gives good 2.3, with the player's pieces causing 72% of hits.
- B: FIRE_DELAY 20, FIRE_COL_TIME 5, FIRE2_DELAY 60, orbs 0.5, sidekicks 1/1 gives good 1.8 (74%).

The top killer is now the player's own lanterns, then the fire. Options for the owner:
1. Pick A or B and accept a lower good-bot target.
2. Loosen one fixed knob.
3. Lower lantern damage or tells (this is a new knob, so the owner must approve it).

The CONFIG currently holds FIRE_DELAY 10, FIRE_COL_TIME 3.4 and FIRE2_DELAY 40 from the old 5-heart retune. Their comments cite numbers that no longer apply; rewrite them when the values are set.

## Open work, in order
1. Owner picks the balance option above. Set the values in CONFIG, with comments that give the owner and the date.
2. Finish sfx_checks: the reference-room fixture, plus a wait of FIRE_DELAY + FIRE_COL_TIME + 1 s for fireTick.
3. One full round under flock on the final file: run.js, browser.js, balance.js and the e4* checks. The new test helpers have not run yet:
   - tests/cmp_copy.js, which compares the switch-off views against the old build with the new shapes;
   - the reference-room fixture in the mouse, betrayal, phone, E4d tutorial and E4e1 red-piece checks.
4. Classify every FAIL as either game wrong or check out of date, and never loosen a check. Real game bugs seen on 23d31cc6:
   - the pause bar label is 1 px over;
   - a HUD label is 1 px over (may be gone with 3 hearts);
   - the guard banner "Dash" is 54..76 against its slot of 54..75;
   - the build lines box;
   - the SFX events deflect, laser, tesla, fireTick, place and turn did not fire;
   - 3 plays on 3 strike beats.

   Core fails: combos (glyph+any 0/3, vine 1/3) and fuzz 32/40, with the good bot slow on Spiral and Switchback.
5. Push, real-GPU CI (perf.yml, results on the ci-out branch), fairness tells of at least 0.4 s.
6. Panel judges the final build.
7. Release: cover, 3-5 screenshots from the exact build, credits, publish to the live artifact a9d86773, update the test artifact.
8. Update the project GDD (E key, shapes, pillar rule, SFX, front end, the knobs above).

## Rules that bit this project
- Heavy jobs run under `flock /home/claude/heavy.lock` with a timeout. Run `node --check` after every script edit.
- Every frame region allows no allocation, DOM work or audio nodes. putImageData, getImageData and typed .set need a `// KEYED:` comment.
- Commits use heavenfort77-cpu and the noreply address. Scan for secrets before every push.
- Back up as game_before_<batch>.html before each batch (/home/claude/work/e4b/).

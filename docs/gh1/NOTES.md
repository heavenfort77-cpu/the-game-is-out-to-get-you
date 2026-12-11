# gh1: Ghost522's feedback (owner 2026-12-11 13:22 "do all fix"), branch gh1 off main f21845c, NOT merged

Game d8835e362e40 (commit 05f5aaa), checks commit 9dce57a. Feedback and triage: docs/feedback/GHOST522_2026-12-11.md,
Project claude/FEEDBACK_GHOST522_2026-12-11.md; instruction audit: Project claude/INSTR_AUDIT_2026-12-11.md.

| # | Fix | Switch / value | Cause / removed by |
|---|-----|----------------|--------------------|
| 2 | Arrow on ">" with every room trapped shows "18 more Cruelty"; "Traps cost Cruelty" queues with the first trap | FEATURES.arrowWhy, TEXT.arrowMore | cause: arrowNow (arrowAll) waits for LOCK_SEND_AT of the budget, said nowhere; tut5 fired only above half / removed by: G.arrowMore + label under the arrow; barkBuild bark(4) at n >= 1 |
| 3 | Drag from a turret / laser / saw aims it; right click turns it back; tap unchanged | FEATURES.dragAim, core.aimAt, TEXT.msgAimHint | cause: only tap = +90 deg / removed by: onDown/onUp drag on the press tile, right click |
| 4 | Health orb in the heart's reds (sample: gh1_orb_sample.png, sent to the owner) | FEATURES.redOrb, CONFIG.ORB_RED | approved purple frames copied once into their own canvas with the colours swapped; atlas untouched. Owner approves the look |
| 5 | Her own Skeleton / Wraith / Imp hits slow her to 0.55 for 0.9 s | FEATURES.monCC, CONFIG.MON_CC | Ghost522: monsters die without impact |
| 6 | Ranger body contact hurts (not while he rests) | FEATURES.bossTouch, CONFIG.BOSS_TOUCH: OFF, owner decides | Blue's gap is meant to be safe where he surfs (tip "Stand where he surfs"); on, it took bot clears 10 -> 4 of 24 (full, good) and cheap 11 -> 0 |
| 7 | Floor falls every 1.2 s (was 0.8) | CRUMBLE_EVERY | Ghost522: "the rate is too fast" |

Checks (local, game d8835e36): run.js 129/130 (balance only, same numbers as main: good 5.5 clears); tests/gh1_checks.js 5/5 (each fails with
its switch off; bossTouch turned on by its check); tests/gh1_browser.js 4/4 (drag phone + desktop, label drawn 14689 px, orb red 249 px /
purple 0, before build purple 249). Static per-frame gate pass. Instruction audit on gh1: arrow LOOP and UNSAID notes gone, "Traps cost
Cruelty" shown (was never). Bot climbs (tools/judge1/climbs.js 24 seeds, local): gh1 with bossTouch off = main within noise.
CI on 9dce57a: suite run 48723256616 (suite/6 on ci-out): run.js 129/130 (balance only), browser part 1 105/105, part 2 RUNNER ERROR
(timeout in e4c0_checks.js:51, the same on b00b6514 in suite/5: the runner, known). Local on d8835e36: browser.js PART=1 105/105,
PART=2 135/135. Real GPU run 72 (perf-gpu 48723384924, perf/72-*): throne fight 57.9-60 fps both VMs, 0 FAIL lines; one 258 ms frame
(phone, macos-latest) beside a 383 ms frame on the blank reference page of the same VM.
Not run: real phone, a human player, blind testers.

Owner decides: bossTouch (on as built / off / walk-only with a bot that keeps its distance); the red orb's look; merge gh1.
Not in this batch (instruction audit list): chamber 1 lines 2.5 s apart, taunts cut by taunts, the guard line shown after the guards died.

## Minions vs traps (owner 2026-12-11 14:52: "better for minion not to be hurt by trap? most minion are destroyed by trap")
tools/gh1/minion_fair.js, game d8835e36, cycle 1, full build with Skeleton/Wraith/Summoner/Drone, bots good/mid/weak, 24 seeds each.
- Traps kill 12-13% of everything that dies in the climb, mostly Imps and the Hero's Herders/Grabbers. Her own Skeletons, Wraiths,
  Summoners and Drones die to her blade (good: skeleton 6.7 per climb by her, under 1.4 by traps).
- Her monsters land 0.0-0.3 hits per climb, against 5.9-7.5 hits from everything else. Their tells: Skeleton 0.5 s, Wraith 0.5 s, Imp
  0.45 s (all >= 0.4 s, fair); no hit of any cause under 0.4 s.
- Trap-immune minions (hurtEnemy refused): minion hits 0.1-0.2 per climb, clears good 12 -> 10, mid 5 -> 7, weak 5 -> 4 (noise at 24 seeds).
- Double HP (SKEL_HP 6, WRAITH_HP 4): minion hits 0.0-0.3, clears 12 / 6 / 3. Neither change makes them matter.
- So monCC (gh1) has little to act on: it slows her only after a hit, and the bots are almost never hit by a minion.
- Limit: the bots see every windup exactly and step out; they are a floor test. Why humans are not hit is not shown here: it needs a
  human recording of chamber fights, or a bot that reacts like a new player.
- Owner 15:01 "cause minion walk into trap to chase player": tracked per minion of hers (Skeleton, Wraith, Summoner, Drone, Imp), 24 seeds.
  As built: 10-13% ever take a trap hit, 12-13% die to traps, 68-71% to her blade or powers, 17-20% left behind; only 11-15% ever come
  within 24 px of her (Skeleton reach 26). Control with monAvoid and monWait off: 16-17% trap-hit, 24-28% die to traps, 8-10% reach her.
  So walking into traps happens, but the avoidance already halves it; most never reach her because she kills them first (bots).

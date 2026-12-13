# START HERE (handoff 2026-12-14 00:30, cards1 batch C)
Branch `why1` (head after this commit), game sha256 44408fa33446 (commit 5d35112). Not merged, no CI run, no zips. Backups:
builds/e4b/game_before_cards1.html (before A/B), game_before_cards2.html (before C). Zips must also carry assets/scene/cards1_props.png.

## cards1 batch C (owner 2026-12-13 22:35 "yes" to the three art samples): every card on the plan is now played
- assets/scene/cards1_props.png (FE.PROPS_I, optional): keep table, take table, 8 pact tiles; sources art/approved/cards1_2026-12-13.
- Keep: the map table art replaces the box (KEEP.TABLE 64 x 30, centre MAP_X).
- Take: she sits on the throne; her offered traps on the map table below it (picked one lifted); three plaques; 1-3, up/down, Enter,
  taps as on the card. Pact: she walks the floor; stopping on a tile signs / unsigns it (walking over changes nothing); 1-4, tile taps,
  Enter, SEAL plaque; out right seals. Caption names the tile she stands on. Screenshots docs/cards1/shots/c1-c3.
- The label-fit hook measures what the stages draw (137 labels, 0 over).

## Checks on 44408fa33446 (local)
run.js 132/133 (balance targets, pre-existing); cards1 16/16; keep1 6/6; gate1 7/7; twist1 8/8; voice1 12/12; hook1 5/5; arrow1, you1
pass; browser1 100/105; browser2 136/139; screenshots no page errors.
- Pre-existing (fail on the backup too): T1 barks, E4d tutorial safety x2, E4e1 chamber barks, ret1 desktop.
- perf1 phone phase 3 allocation 1.08 KB/s in browser1 (limit 1); rerun standalone: this build 0.59 desktop / 0.36 phone, the backup
  0.86 / 0.43. Reads near the limit vary; not proven to be ours.
- heaviest scene: lanterns 7 (needs >= 8) in browser2, 6 in an earlier run, >= 8 in two others. Guess, not proven: the scene setup runs
  startBuild at cycle 2, which (keep1) restores last cycle's dungeon, so fewer tiles are free for lanterns.
- c5 A swap per kind: glyph under 12 in browser2 runs (11, none); 50 standalone on this build and the backup. Not proven.

# (earlier) START HERE (handoff 2026-12-13 22:20, cards1 session)
Branch `why1`, one writer of builds/e4b/index.html. Game sha256 65e7161bee81 (commit 37d6b8a); checks and docs up to the head commit.
NOT merged to main or twist1, no CI run, no zips. Commits as heavenfort77-cpu + noreply. Backup: builds/e4b/game_before_cards1.html.

## cards1 built (owner 20:55 "follow what panel say"): docs/cards1/PLAN.md, screenshots docs/cards1/shots (tools/cards1_shots.js)
- Batch A, FEATURES.inPlace: Lock confirm, Test confirm, test result = a gold-rimmed message box over the build screen (CONFIG.PLACE).
- Batch B, FEATURES.cardScenes: death, boss retry, rise again, continue = throne room, she climbs out of the grate; a choice is walked
  (left onto the grate = RISE AGAIN / CONTINUE, out right = GIVE UP / NEW RUN). Victory, pact result, ending score = she sits on the
  throne, caption left of it. GO ON / END HERE = out left / back to the throne. CONFIG.STAGE. Keys, buttons, taps, Enter unchanged.
- FEATURES.fleeBanner: the mid boss's flee line is a banner in his chamber for FLEE.T 2.6 s (nothing hurts her), then the next chamber.
- No change needed: no-fill, betrayal lines, card queue (never shown with scenes + taunts on; proof in PLAN.md, check A4).
- Card logic unchanged (state, cardNext, choiceKind, goNext). Every switch off = the old card.

## Waiting for the owner
- Art samples (art/cards1/samples.py, art/cards1/out): map table (keep), map table with offered pieces (take), 4 pact floor tiles.
  Pact and take stay cards until approved; keep's table stays the box prototype until approved.
- Not built: the mid boss visibly running off (he vanishes as before; the hero figure draws only while hero.on).

## Checks on 65e7161bee81 (local, this machine has /usr/bin/google-chrome)
run.js 132/133; browser1 101/105; browser2 136/139; cards1 12/12, keep1 6/6, gate1 7/7, twist1 8/8, voice1 12/12, hook1 5/5 (after
its check was moved), arrow1, you1 pass; screenshots no page errors; perf1 desktop + phone pass; render audit pass.
- Fail on the backup too (pre-existing, not cards1): balance targets (mid 0.24, weak 0.13 boss restarts); T1 barks; E4d tutorial
  safety x2 (chamber 1 is the gate now); E4e1 chamber barks (0 held of 0, same); ret1 desktop (expects build after cycle 1, keep3
  opens the keep scene).
- c5 A swap per kind: failed once inside browser2 ("glyph none"), passed standalone 6/6 on this build and the backup. Cause not proven.
- tests/cmp_copy.js was stopping browser.js on why1 ("the FEATURES line changed", why1 put switches first): fixed in 5bdb21d.

# (earlier) START HERE (handoff 2026-12-13 21:00, owner 20:55 "follow what panel say. move to new session to build")
The voice1/why1 session hands over. The next session is the ONE writer of builds/e4b/index.html, on branch `why1` (off twist1 e11f6fb).
why1 head b5cbdb4, game sha256 36e0a2e07c4f. NOT merged to main or twist1, no CI run on why1, no zips. Commits as heavenfort77-cpu + noreply.

## The job for the new session: cards to scenes, batches A and B (plan: claude/CARDS_TO_SCENES_PLAN_2026-12-13.md, Project doc)
- Owner 20:55 accepted the panel: lock confirm, test confirm, test result and no-fill stay on the build screen as in-place messages
  (no dark card, no scene) = batch A. Every other card becomes a scene = batch B (death, rise/continue, mid boss fled, victory and
  GO ON / END HERE, cycle card, betrayal leftover lines, card queue, pact, take, ending).
- Pact and take need one art sample each at play size, approved before they go in. The keep map table (box prototype) needs its
  sample too.
- Pattern to copy: keep3 (b5cbdb4): G.state 'keep', updateKeep / drawKeep, FEATURES.keepScene switch (off = old card), CONFIG.KEEP,
  wantDraw returns true for the live state (missing that froze the picture), STATE_IX entry, bot.js and run.js passKeep walk it.
- Hour one = plan per the rules: read the plan doc, audit every card's tests (grep showCard in core: 16 spots), premortem, then 1-2 batches.

## Built today on why1 (all local checks; owner decisions in the commit messages and CONFIG comments)
- voice1: Kaymuse voice (24 lines, Piper en_GB-cori-high + en_US-john-medium for the Hero, both public domain; itch AI disclosure due),
  singBuildOnly, bladeFed ON. Docs: claude/VOICE1_PLAN_2026-12-13.md, PANEL_WHY_2026-12-13.md.
- gate1-3: a new player's first climb starts outside: she rolls out of the title tower and walks up the bridge (side sheet approved
  19:02, sources art/approved/kaymuse_side_2026-12-13). Doc: claude/GATE1_2026-12-13.md.
- Mid boss HP 32 -> 24 (owner 19:03). Doc: claude/MIDBOSS_HP_2026-12-13.md.
- keep1-3: from cycle 2 last cycle's dungeon comes back; she chooses in the throne room (map table left = BUILD, walk out right = same
  dungeon, the Hero fills the new room). Doc: claude/KEEP1_2026-12-13.md.
- Judge: claude/PANEL_JUDGE_2026-12-13.md (persona model: WHY/WHAT/HOW 11/11 with voice + gate; throne trivial; chamber 2 remix top killer).

## Checks on b5cbdb4 (local): run.js 132/133, keep1 6/6, voice1 12/12, gate1 7/7, e4c2 12/12
- run.js FAIL balance targets: boss restarts per run mid 0.22, weak 0.13 (target >= 1). Pre-existing: fails on 6aff89e (before the
  HP cut) with 0.31/0.25, and on twist1 CI suites 7-9. Owner has not decided whether the target stands. Never loosen it.
- Zips must include voice/ and assets/scene/kaymuse_side.png (e4c2 lists them).

## Open, owner decides (do not nag)
Teach the Hero's counters before chamber 2; cruel-vs-cheap trade (keeping the dungeon compounds it); dark Kaymuse outline outside;
CI run on why1; merge order (twist1, arrow1, why1); the CI items listed below from suite 9.

# NEXT SESSION: The Game Is Out To Get You (handoff 2026-12-13 16:10, branch `twist1`: twist1 + arrow1 built, both wait for the owner's merge word)

## START HERE: `arrow1` BUILT on branch `twist1`, game 3f1398c8965a (main still d8835e362e40). Waits for the owner: look + merge
Notes with causes, numbers and what was changed on purpose: docs/arrow1/NOTES.md. Switches: arrowSpend, cruelLeft. Back-up game_before_arrow1.html.
- arrowSpend: under half the budget with every room trapped, the arrow is on a free path tile of the open room with "Spend 18 more";
  ">" only when that room takes no more. Audit literal player: LOOP x12 -> 0, UNSAID x2250 -> 0, extra traps 6 -> 0.
- cruelLeft: header "Cruelty left: 48" (counts down). With 6 room tabs the short form "Cruelty: {r}" (TEXT.cruelLeftTight) is used:
  the long form ran under ">" (found by tests/arrow1_browser.js). Owner has the samples (docs/arrow1/sample_*.png); no answer yet.
- Checks local on 3f1398c8: run.js 132/133 (balance, known), arrow1_checks 3/3, arrow1_browser 4/4, gh1_browser 4/4, twist1_checks 8/8.
- CI suite 8 (run 49082177865, commit b90bc2f, game 3f1398c8, ci-out suite/8/): run 132/133 (balance, known); browser1 101/105;
  browser2 135/139. Every FAIL line, with what is known:
  1. "T1 barks: chamber 1 opens with tut9" (both suites 7 and 8): twist1 leftover, the game changed on purpose (twistHold). FIXED in
     the check (tests/e4d_checks.js: held banner at the open, waits on the game for tut9 + caps flash); local e4d_checks 14/14.
  2. "desktop: mouse places pieces and a pillar" + 3. "LOCK & ARM opens a confirm window" (3 follows from 2: one trap short). In both
     jobs of suite 8, not in suite 7. Local control, the check's own clicks with no wait between them, 3 runs each: game_before_arrow1
     fails 2 of 3, the arrow1 game 3 of 3; with 150 ms between clicks both pass. So a tool or tile click is lost when clicks arrive
     faster than frames, on the old build too. CAUSE NOT NAMED (the tap queue holds 8; where the click is lost is not found). Open item.
  4. "E4c0 render on change" (browser1 only; browser2 of the same commit passes): the live-room clause, 10 draws / 7 frames in 1 s.
     Same code, two VMs, two results: not proven.
  5. "E4c0 frame cap" (browser2; also failed in suite 4, passed in suite 7): not proven.
  6. "b5 GPU light map = Canvas2D light pool" 0.919% px (suite 7: 0.881%, suite 4: 0.894%; local 0.15-0.18% passes): on CI it fails
     on commits before twist1 too; cause not proven (Project claude/CI_SUITE7_TWIST1_2026-12-13.md has the local numbers).
- Suite 9 dispatched after the e4d check commit: read ci-out suite/9/ FIRST. No game change between suite 8 and 9 (game 3f1398c8).
- NOT run: real GPU, real phone, a human.
- Owner decides: the look of both (samples sent 2026-12-13); merge twist1 + arrow1 (then zips in the same reply).

## `twist1` (same branch, built 2026-12-13): game 49a4936f9590, commit 116e116. main still d8835e362e40
Full notes with causes, numbers and what got worse: docs/twist1/NOTES.md. Switches: twistHold, slashFirst, lessLessons (CONFIG.TWIST).
- Checks: twist1_checks 8/8, run.js 129/130 (balance, known), e4e1_checks 9/9 (local browser). Chamber 1: 12/8/12 texts -> 5/3/6,
  two texts at once 13.3 s -> 2.2 s (seed 21), twist banner 2.2 s -> 4.6-5.3 s.
- CI suite run 49078872689 on 116e116 = ci-out suite/7/. run.txt: 129 of 130 (balance targets only, the known failure; the job shows
  "failure" because of it). browser1 / browser2: still running at 15:14, files not there yet. FIRST STEP of the new session: fetch ci-out,
  read suite/7/browser1.txt and browser2.txt, count FAIL lines, compare with the known ones in docs/gh1/NOTES.md, tell the owner.
- NOT run: real GPU, phone, human.
- No zips: nothing merged. On merge: zips in the same reply.
- Owner decides: merge; "Walk to the door" order; the guard line after the guards died; a non-text signal for players who read nothing.
- Back-up: builds/e4b/game_before_twist1.html. A line added to FEATURES goes into tests/cmp_copy.js (done).

## PREVIOUS
### twist1 brief (done) (owner 2026-12-13 13:58 "start in new session")
Goal: a first-time player understands that she now climbs the dungeon she built. Darius256 (itch, 2026-12-13) finished without getting it:
"didn't quite understand the initial stage ... considering the gameplay that follows", "still don't quite understand ... an important game
mechanic introduced at the beginning". The twist itself stays hidden before it happens (owner: screenshots withheld on purpose).
1. Planning first, no code: read the swap scene (FEATURES.turnScene) and chamber 1 as a first-time player; list every moment that says or
   shows "these are your traps" (text, art, sound), how long each is up, and what a player who misses it never learns later.
2. Known cause candidate: chamber 1 stacks four tutorial lines 2.5 s apart (TUT.NEXT_MIN), lines needing 4-6 s get 1.2-2.5 s
   (Project claude/INSTR_AUDIT_2026-12-11.md, fix 3). Not yet proven to be the cause.
3. Run the skill game-instruction-audit (scripts/instr_audit_dungeon.js) before and after; add a misreading player "never learned the
   traps are hers". Options to the owner with a sample before any change to approved art or scenes. Each fix: own switch, own check.
- Feedback log: Project claude/FEEDBACK_DARIUS256_2026-12-13.md (also open: short music loop; refighting Blue after dying; screenshots).
- Uploads: zips of main game d8835e362e40 made and sent 2026-12-13 (itch 44 files, opengame 45; play_check 8/8, 25 requests 200, 0 errors
  each). The owner's earlier upload was 7ca630ca (before gh1, no arrow label). Whether the owner has uploaded d8835e36: ask, do not assume.
- Rule from this mix-up: when a merge fixes a player-facing bug, make and send the zips in the same reply.
- Pushing to main worked on 2026-12-11 for the gh1 fast-forward after the owner's "yes"; otherwise push branches.

## PREVIOUS
### gh1 MERGED to main (2026-12-11)
## START HERE: `gh1` MERGED to main (owner 2026-12-11 15:07 "yes", fast-forward), game d8835e362e40. No new zips yet: itch / OpenGame
## hold the owner's last upload. redOrb on (merged with it); bossTouch stays OFF (no answer yet). Minions vs traps: docs/gh1/NOTES.md, last part.
Ghost522's Discord feedback, owner 13:22 "do all fix". All of it, with checks and causes: docs/gh1/NOTES.md. Switches: arrowWhy, dragAim,
redOrb, monCC (on), bossTouch (built, OFF). CRUMBLE_EVERY 0.8 -> 1.2.
- Checks: run.js 129/130 (balance only, same numbers as main), gh1_checks 5/5, gh1_browser 4/4, browser.js 105/105 + 135/135 (local),
  real GPU run 72 throne 57.9-60 fps. Not run: real phone, a human, blind testers.
- Owner decides: bossTouch (Blue's gap is meant to be safe; on, bot clears 10 -> 4 of 24); new zips for itch / OpenGame.
- Instruction audit skill (game-instruction-audit, Fly Notes format): Project claude/INSTR_AUDIT_2026-12-11.md. Its other fixes wait for the
  owner: chamber 1 lines 2.5 s apart, taunts cut by taunts, the guard line after the guards died.
- Pushing to main is refused from the session; branches push fine.

## PREVIOUS
## START HERE: release pieces for itch + OpenGame made from main (game 7ca630cafbd9), NOT uploaded: the owner uploads
Zips "The Game Is Out To Get You 7ca630ca itch.zip" (43 files) and "... opengame.zip" (44, + opengame.json), 6.8 MB; play_check 9 ok,
25 requests 200, 0 errors each (served from a nested path). Screenshots 01, 02, 03, 08 retaken from this build (release/screenshots);
cover unchanged (release/cover_630x500.png, 630 x 500). Devlog release/DEVLOG_7ca630ca.md (diff c7431ee0 -> 7ca630ca). Upload build on
itch / OpenGame: c7431ee0 until the owner uploads. Branch `probe1` (CI and test tools) still waits for the owner's merge word.

## PREVIOUS: `you1` MERGED to main (owner 2026-12-11 "yes"), game 7ca630cafbd9. No next batch picked yet: ask the owner
Full notes: docs/you1/NOTES.md. itch and OpenGame hold c7431ee0 until the owner uploads. No new zips yet. Done in you1:
1. **Kaymuse stands out: done** (owner picked LIGHT; FEATURES.youLight, CONFIG.YOU_LIGHT): a pool of pale light round her, under every trap.
2. **A click slashes toward the mouse: done** (FEATURES.clickAim). E and touch unchanged.
- Checks: run.js 124/125 (balance, known), browser.js PART=1 105/105, PART=2 135/135. Not run: real phone, a human player, real GPU, blind testers.
- A line added to FEATURES must also go into tests/cmp_copy.js (F0). browser.js: PART=1 and PART=2 one after the other, nothing else running beside it.
- Known failures: run.js balance; c5 "glyph none" now and then; VFX1 tellTop in about 1 room of 110 (main too).
- Owner still to decide, do not nag: the throne is too easy; a cheap dungeon wins more (Project claude/PANEL_JUDGE_2026-12-10.md).

## PREVIOUS: `fix1` MERGED to main (owner 2026-12-11 00:00), game ccf905ead64c. its next batch was `you1`
itch and OpenGame hold c7431ee0 until the owner uploads. No new zips yet.
Two jobs, one batch, branch `you1` off main, each with its own switch in CONFIG.FEATURES:
1. **Kaymuse must stand out.** Both blind testers asked "which one is me?": a near-black cloak on a near-black floor beside bright blue sidekicks.
   Her art is approved: do not replace it. Make a SAMPLE at play size (options side by side, chamber 1 entry, desktop and phone) with the measured
   contrast of her against the floor, before and for each option, and wait for the owner's choice. Her pale rim: CONFIG.CROWD.RIM, FEATURES.youRim;
   the light round her: LIGHT.R_YOU; artPlayer in index.html.
2. **A click slashes toward the mouse.** Now it slashes the way she faces: onDown in index.html, `if (e.pointerType !== 'touch') { input.slash = true`.
   The aim has to reach the logic step (applySlash / inArc use p.fx, p.fy); E and touch stay as they are. Check: every click direction, while walking too,
   hit-stop and the input buffer (inputBuf) included; with the switch off it must fail.
- A line added to FEATURES must also go into tests/cmp_copy.js (F0). browser.js: PART=1 (20 min) and PART=2 (17 min), nothing else running beside it.
- Last checks (ccf905ead64c): docs/fix1/NOTES.md. Known failures: run.js balance; c5 "glyph none" now and then.
- Blind testers again after the batch: playtest/adapter.js; how, in docs/fix1/NOTES.md. Only if the owner asks: they cost usage.
- Owner still to decide, do not nag: the throne is too easy; a cheap dungeon wins more (Project claude/PANEL_JUDGE_2026-12-10.md).

## PREVIOUS: branch `fix1` (off main 804f7f2), game ccf905ead64c, NOT merged
- Her turret beside and behind her (petSide); a line before the Hero's off-beat spikes (spikeWarn); an adapter for the owner's playtesting toolkit
  (playtest/); two blind AI testers played. All of it, with the checks: docs/fix1/NOTES.md.
- Testers' real findings, not touched: they could not tell which figure is Kaymuse; a click slashes where she faces, not at the mouse; both died in chamber 2.
- Owner decides: merge `fix1`, new zips; which of the findings to fix; the throne; mercy wins (Project claude/PANEL_JUDGE_2026-12-10.md).

## PREVIOUS: `hook1` MERGED to main (owner 2026-12-10 22:26, fast-forward, ad96437; game 0ad23b1396d3); itch / OpenGame still c7431ee0 until the owner uploads
- On the merged commit: GitHub run.js 120/121 (balance only), keys in the itch frame 6/6 (Chromium, Firefox, WebKit), real GPU run 64: throne fight 57.8-60 fps.
  browser.js times out on the GitHub runner (known); last full one is the local run in docs/hook1/NOTES.md.
- Panel judged it: Project claude/PANEL_JUDGE_2026-12-10.md. Tools: tools/judge1/climbs.js (MUT='{"KEY":v}', B=full,cheap), tools/judge1/styles.js (play styles).
- Found, NOT fixed: (1) her turret power is drawn over her head: index.html artHers, 32 px sprite at rc.px-16, rc.py-27 (22% of the frames she has it);
  (2) Inverted Spikes = 40 of 95 bot deaths, explained only on the death card; (3) the throne: every bot that got there won, cause = powers + the Cruelty slash;
  (4) a cheap dungeon wins more than a cruel one (87 against 52 of 216).
- No new zips yet: fix (1) first. Owner decides 2-4.

## PREVIOUS: hook1 batch on branch `hook1` (game 0ad23b1396d3), off `rangers`, NOT merged (main = b00b65147dd7, uploads = its zips)
- The panel's five visual faults fixed (owner 2026-12-10 20:53): docs/hook1/NOTES.md. Switches hersLook, turnScene, moveArt, cardArt, roomArt.
- A new asset file for the zips: assets/hook_atlas.png (art/hook1/hook_px.py -> tools/hook1/bake_hook.py).
- A line added to FEATURES must also go into tests/cmp_copy.js (F0), or browser.js stops at once.
- Playable test page (owner only): slug d8bccfb1-8def-49cf-a7ec-92f35d3d5f31.
- Throne too easy: in 216 bot climbs (75b80178) all 57 that reached it won, 52 at the first try. Not touched.
- Owner decides: the look of the five; merge `hook1` (it carries `rangers`) to main and new upload zips.

## PREVIOUS: rangers batch on branch `rangers` (game 75b801784bd4), NOT merged (main = b00b65147dd7, uploads = its zips)
- Take one back in the real game (12 powers), five unique ranger fights: docs/rangers/NOTES.md, docs/GDD.md. Owner 17:20 "blue should be blue. pink
  should not pop in": the guest at the midway boss is removed. The throne made hard again (RF.THRONE_HP, THRONE_PACE, BORED, POWER).
- Switches: reclaim, rangerFights. Values: CONFIG.RECLAIM, CONFIG.RF. Checks: tests/rg_checks.js, tests/rg_browser_checks.js.
- Checks on 75b80178: run.js 120/121 (balance only: boss restarts per run), rg browser checks 2/2. Full browser suite 230/230 on aaa916e4, before
  Pink's new numbers and the theft fix. Real GPU: last run 62, on the version before (0a66354d).
- Playable test page (owner only): claude.ai/artifact/TmJ1LsmDdpZpyL2hU88n9e, slug d8bccfb1-8def-49cf-a7ec-92f35d3d5f31.
- Owner decides: merge `rangers` to main and new upload zips. Not run: real phone, a human player.

## PREVIOUS: fp3 + ship prep DONE, vfx1 MERGED to main (owner 2026-12-10 13:49, fast-forward; game b00b65147dd7); itch / OpenGame still c7431ee0 until the owner uploads
- fp3 (owner 12:27 "have more"): 45 remarks where she died (TEXT.ages: by killer, once, many, old cycle), four kinds of remains by killer
  (CONFIG.AGES.KIND), her tally; deaths a tile apart share a stain. Notes: docs/fp2/NOTES.md, last part.
- Ship prep (owner 12:28): zips "The Game Is Out To Get You (b00b6514) itch.zip" (42 files) and "... opengame.zip" (43), play_check 9 ok,
  24 requests 200, 0 errors each; cover unchanged; screenshots retaken (spoiler-free: 01, 02, 03, 08); devlog release/DEVLOG_b00b6514.md.
  The owner uploads.
- Checks on b00b6514: run.js 109/110 (balance only, owner-accepted), browser.js 105/105 and 122/123: the one (c3) was a check fault (a trap
  stood over the fallen tile), fixed, 5 of 5 since. Real GPU runs 58-60: throne fight 59.4-60 fps. One 160 ms frame of our own in run 59
  (phone, plain chamber), not seen in runs 55, 57, 60 or in 6 local windows of 26 s: cause NOT PROVEN.
- perf.yml jobs sometimes fail on "push results to ci-out" (collision with each other or the suite): dispatch again.

## PREVIOUS: fp2 DONE on branch vfx1 (game 9c3ca75f3f96); main unchanged (c2b696f7, upload c7431ee0)
- What, cause, fix, switches, checks changed on purpose: docs/fp2/NOTES.md. Panel list: Project claude/PANEL_LACKING_2026-12-10.md.
- FINAL, one round on 9c3ca75f: run.js 108/109 (balance only, owner-accepted), browser.js part 1 105/105, part 2 121/121. Real GPU
  (perf-gpu run 57, macos-15 and macos-latest): throne fight 59.9-60 fps against blank pages at 56.7-60 (phase 2 only; the phase 3 pits and
  the revenge scene are not in that run). Run 56 failed: its ci-out push met the suite's; dispatch perf AFTER the suite's route job.
- Part 1 takes about 20 min, part 2 about 17, run.js 3.5. docs/fp2/changes.png = the picture sheet.
- Owner decides: merge vfx1 to main; the heart change (point 1, not picked); the art pass as a whole. Not run: real phone.

## PREVIOUS: fp1 (the owner's 10 complaints) DONE on branch vfx1 (game 8add94bebbbb); main unchanged (c2b696f7, upload c7431ee0)
- What, cause, fix, proof per item and all results: docs/fp1/NOTES.md. Switches: tapFit, barkLow, arrowAll, remixFlip, riseAgain,
  deathScore, crowd. Values: CONFIG.CROWD, REFUSE_T, LIFT_HOLD, TUT.BARK_BUILD. Before-copy: builds/e4b/game_before_f1.html (local only).
- GitHub runners work again and the repo is public. Real GPU: dispatch perf.yml on vfx1 (REST), results on ci-out perf/<run>-<os>/.
  Linux suite: f1_suite.yml; run.js passes there, browser.js is too slow there (docs/fp1/NOTES.md).
- The session machine restarts about every 20 minutes at times: run browser.js as PART=1 and PART=2, detached.
- GameFactory-3A (owner asked 2026-12-10): not for this 2D game; read notes proposed for the pixel-vfx skill.
- Owner decides: merge vfx1 to main; is the new look approved; difficulty (balance check still under its targets).

## BEFORE THAT: art pass A-D DONE on branch vfx1 (game efddda1ad5b2); main unchanged (c2b696f7, upload c7431ee0)
Owner 2026-12-10 04:29 "Finish the art pass in that order ... Team judges each sample and goes on". Not merged to main: the owner has not
been asked yet; the fresh-player list below waits on him.
- A weak spots, B audit items 2-8, C integration (FEATURES.art2, oneStrip; VFX 1-3 on), D fresh-player test: docs/art1/NOTES.md rounds
  12-13, docs/d1/FRESH_PLAYER_2026-12-10.md. Samples docs/art1/round12/01-05.
- FINAL on efddda1a: run.js 99/100 (balance only, owner-accepted), browser.js 177/177 (one run, includes the perf gates desktop + phone,
  base + phase 3: drawImage 150.7 / 151.6 per frame <= 200, allocation and heap inside limits; new tests/art2_checks.js 5/5). Playtest zip
  "The Game Is Out To Get You playtest (efddda1a).zip" (43 files): served nested play_check 8 ok, 24 requests 200, 0 errors; journeys
  new + returning 0 errors; with dungeon2_atlas.png missing the game falls back to boxes and still plays.
- NOT run: real GPU (GitHub Actions refuses jobs: billing), real phone (owner).
- Intermittent, cause not proven: VFX1 tellTop 80% once in 12 runs; c1 desktop "corrupted laser warns" (pre-existing); c5 "glyph none"
  when the seeded room has no glyph tile.
- Pipeline: bash steps in order: traps3d.py, floor3d.py, fx_px.py, room_px.py -> tools/vfx1/klad_touchup.py (floor / --fx / --sheet) ->
  docs/art1/round12 -> tools/art1/bake_dungeon2.py (packs assets/dungeon2_atlas.png, writes "d2" in index.html). Shield Wall:
  art/room/shieldwall.py (input = figures_baked.png from before b3cea22). Icons: art/traps/icons.py (input = ui_atlas.png before b3cea22).
  klad must sit at /home/claude/klad (14 min 10 s detached build). Shots: tools/art1/shot.js, tools/d1/play_server.js.
- Next, owner decides: merge vfx1 to main; the 8 MAJOR items of the fresh-player list (teaching and flow, not art).

## PREVIOUS (2026-12-09 21:15): finish the art pass (owner "open new session finish it", on the 21:13 weak list)
Approved standard and its rules: art/approved/hellfire_turret_2026-12-09/. Branch vfx1 (d2673f4 + this handoff); main unchanged (game
c2b696f7, upload c7431ee0). Taken as this order (one writer, one scope per batch, the team judges each sample and goes on, owner 19:52):

A. Weak spots in the new art (same scripts; rerun gates, numbers, klad check + tools/vfx1/klad_touchup.py after each):
   1. Laser Tripwire "a bit plain" (traps3d.py laser()): more construction (vents / a lens ring / a cable), still 9-13 colours.
   2. Saw: 14.6% isolated (teeth) -> <= 10.9% (fewer, bigger teeth or one tooth tone), run <= 2.3 (saw()).
   3. Tesla Coil: 14 colours -> <= 13 (tesla(): drop one tone, e.g. the steel collar onto iron).
   4. Your back needles: only 4 px above the tile -> 6-8 px (floor3d.py spikes("yours"); keep the front pair 2 px shorter).
   5. His spikes and the risen ring: 10 colours with the plate -> <= 9 (drop one tone; the gates' CAP16 8 per sprite must still pass).
   6. Tar: 3 variants repeat in a small pool -> swells that run across tile edges (seamless) and/or more variants (the game picks
      (hash >>> 10) % 3: more variants change that line, so it goes with the integration batch).
   7. Sparks: 4 x 4 has no room for an outline -> 6 x 6 cell with outline (draw offset s.x - 3 in the integration batch).
B. Audit items 2-8 (docs/art1/NOTES.md audit list), each a sample at play size, panel verdict in NOTES:
   1. Walls: one flat brick texture, as bright far from the path as next to it (the bake was dropped as drawn; owner 16:20: if light
      comes back, wall-base shade + door glow only) -> wall variety and a darkening with distance from the floor drawn into the tiles.
   2. Floor: almost no props -> bones, chains, rubble, cracks around traps (decals in the static room layer, built once).
   3. Shield Wall Sidekicks: a column of blue balls (the weakest thing in play) -> figures in the turret / figures standard.
   4. Exit door: a small flat slab -> frame, depth and its own light (door glow).
   5. Climb top band: taunt box + banner line stack over the room's top rows -> one strip.
   6. Throne room: one floor tile repeated, flat light -> its own floor and light.
C. Integration batch (all new art at once): atlases (traps32 + floor24 + floor16 + fx + the B pieces), draw offsets (standing: feet
   6 px below the tile centre in artTurrets / artLanterns / artLasers / artTeslasSaws; floor: y - 8 in buildRoomPart and artHazards;
   sparks 6 x 6), build-screen icons, the cmp_copy switch-off, a check (sizes, feet row, warn variants), full run.js + browser.js +
   perf gate on the default tier in the heaviest scene, phone run, playtest zip with screenshots from the build; VFX 1-3 with it.
D. Fresh-player test (T1).

Owner decisions 2026-12-09 (art pass): pixel sprites, not 3D models; redo all 8 audit items in order (docs/art1/NOTES.md audit list);
baked light dropped as drawn (if it comes back: wall-base shade + door glow only); slashes, shots, muzzle flashes join item 1; 19:52
"ask yourself": the team (panel) judges each sample and goes on, the owner is not asked per sample; 20:02 turret round 7 = the standard.

Done: floor traps rounds 8-10 (docs/art1/NOTES.md "Round 10" / "9" / "8"; art/traps/floor3d.py; klad touch-up tools/vfx1/klad_touchup.py
(owner 21:06 "let klad touch up"): klad 10 of 115 sprites with majors left, all designed lines or embers; sprites docs/art1/round10,
which replace rounds 8-9): 8 kinds, all states, gates PASS, raised pieces in the turret's isolated / run range, klad 39 of 115 sprites with majors to
look at. Owner 21:00 asked "this standard?"; 21:01 "do it" on the five fixes (fire, glyph, tar, active gust pad, his shards). Cells are 16 x 24 drawn at tile y - 8 (integration must move the bases
in buildRoomPart's layerSpr calls and the state draws in artHazards by -8, and register the new atlases).

Done too: slashes, shots, muzzle flashes, sparks (round 11: art/traps/fx_px.py; atlas docs/art1/round11/fx.png + fx.json, same cells and
keys as today's tiles_c entries; klad 4 of 70 with majors, all meant strays).

Next, in order (one writer; samples at phone size and desktop; panel verdict in docs/art1/NOTES.md each round):
1. Integration batch: atlases (traps32 + floor24 + floor16), draw offsets (standing: feet 6 px below the tile centre in artTurrets /
   artLanterns / artLasers / artTeslasSaws; floor: y - 8), build-screen icons, the cmp_copy switch-off, a check (sprite sizes, feet row,
   warn variants), full run.js + browser.js + perf gate, playtest zip; then VFX 1-3 (tellTop, throwFx, retakeFx) with it or judged first.
2. Items 2-8: walls, floor props, Shield Wall, exit door, climb text strip, throne room floor. Then the fresh-player test (T1).

Tools (session-only, rebuild): klad 1.0.2 (main b844912): git clone --depth 1 https://github.com/klad-app/klad, then
CARGO_TARGET_DIR=target/linux setsid nohup cargo build --release -p klad-cli (16 min 47 s on 2026-12-09, detached); check only
(tools/vfx1/floor_klad_check.sh <floor3d out>; touch-up tools/vfx1/klad_touchup.py [--fx] <in> <out>). Effects: python3
art/traps/fx_px.py <out>; sample python3 tools/vfx1/fx_sample.py <fx dir> <png> 4. Blender: python3 -m venv ~/bpyenv && ~/bpyenv/bin/pip install bpy==5.3.1 (not needed by
the pixel route). Floor traps: python3 art/traps/floor3d.py <out>; composite: python3 tools/vfx1/floor_sample.py <out> 3.

## PREVIOUS: art pass round 8 floor traps (2026-12-09 20:2x-21:xx): see docs/art1/NOTES.md "Round 8"

## PREVIOUS: art pass round 7 (all standing traps at the 32 rung; owner 19:52 "ask yourself": the team judges and goes on)
Samples docs/art1/round7; notes docs/art1/NOTES.md "Round 7". Next: floor traps, then slashes / shots / muzzle flashes. Branch vfx1; main unchanged (c2b696f7).

## PREVIOUS: art pass round 3 (style study + turret at the 32 rung) on branch vfx1 318163d, WAITING for owner approval
Owner 15:3x: pixel sprites (not 3D models); redo all 8 audit items in order, each sampled and approved before the next.
- docs/art1/NOTES.md "Round 3"; art/style_study/Dungeon-Tilt20-Study.md; art/traps/traps3d.py; samples docs/art1/round3.
- Tools built this session: klad 1.0.2 at /home/claude/tools/klad (target/linux/release/klad, pixel art on main), Blender bpy 5.3.1
  in ~/bpyenv. Both are session-only: rebuild next session (klad 17 min detached).
- Still waiting: VFX 1-3 samples, round 2 traps / bake samples (superseded for turrets by round 3).
- After turret approval: the other 11 trap kinds the same way, the spike plate at the 16 rung, then items 2-8.

## PREVIOUS: art pass 1 samples (trap redraw, baked light) + VFX 1-3 samples on branch vfx1 (game 7cfb9b9f), WAITING for owner
Owner 2026-12-09 14:58 "do it and what else look cheap": art pass runs now, ahead of the fresh-player test. Main unchanged (c2b696f7).
- Art notes: docs/art1/NOTES.md (audit list of 8, trap sprites art/traps/traps_px.py, bake ART.BAKE). bakeLight OFF: 20-30 ms bake must
  move to idle / lock time before it is on. Trap sprites only in a patched copy (atlases unchanged in the game).
- VFX notes: docs/vfx1/NOTES.md (tellTop, throwFx, retakeFx on; samples sent 14:5x, no verdict yet).
- run.js 99/100 on 7cfb9b9f (balance only); browser.js not run (after approval, once).
- Next after approval: trap redraw for the other 10 kinds, bake moved off the entry frame + its check, retake via bake lights, then
  browser.js, merge, playtest zip; then the fresh-player test.

## PREVIOUS: T1 VFX passes 1-3 samples on branch vfx1 (33972ccc), WAITING for owner approval; then browser.js, merge, playtest zip
Main unchanged (c2b696f7). Branch vfx1: FEATURES.tellTop (tells drawn after the light pool / embers / grade), throwFx (ambush throw
afterimages, trapdoor leaves + dust, pit gulp, shut thud), retakeFx (return scene ring, torch flare, embers). Notes: docs/vfx1/NOTES.md.
- Cause pass 1: decoration cut warn contrast to 42-46%; with tellTop 96-97%, same draws per frame.
- Checks: vfx1_browser_checks 3/3 (0/3 on game_before_vfx1), run.js 99/100 (balance only, numbers unchanged), perf gate 24/24.
  Full browser.js NOT run yet (after approval, once, on the final values).
- Open as before: E4b UI draws-per-frame clock read; browser.js runner error once; E4b2 pixelfx blocked-atlas slash; E4c0b; ring colour.
- T1 remaining after VFX: fresh-player test.

## PREVIOUS: T1 batch 4 (Hero taunts + chamber 1 ring) DONE on main; next = VFX passes (tells above decoration, betrayal throw / pit fall, throne retake), then fresh-player test
Game index.html c2b696f7c1c6 (commits cf2bff7, c612e5c; checks 20b1882, ac1d49d). Writer slot FREE. Notes and logs: docs/t1d/NOTES.md.
- FEATURES.taunts: betrayal card's learned / imps / greed / corruption / fill lines -> the Hero's taunt barks (his name tag, his colour),
  each in the chamber it applies to; scene only (the climb starts as the ambush ends). Corruption lines moved too (assumed: owner to see).
- FEATURES.ring1: cycle 1 chamber 1 ring on the trap tile that fires tut11, outer ring on the beat's warning. TUT.RING_COL #ff6a4a is a
  guess: owner to approve (samples docs/t1d/t1d_ring_*.png).
- Fixes found by the suite: bark box made at UI load and warmed on the title; FEATURES line kept on one line (cmp_copy spawnOff matched
  nothing while it was split; it now throws if that line changes).
- FINAL on c2b696f7: run.js 99/100 (balance only), browser.js 168/169 (run 2; run 1 runner error, not located): the 1 = E4b UI draws per
  frame read at a fixed 300 ms; old build settles at the same frame (probe), not this batch; check waits on the clock (owner's call).
  Playtest zip (c2b696f7): served play_check 8 ok, 23 x 200, 0 errors; journeys new + returning 0 errors.
- T1 remaining: VFX passes, fresh-player test.

## PREVIOUS START HERE: T1 batch 3 (hit tint) DONE on main; next = T1 batch 4 (betrayal lines -> Hero taunt barks), then VFX passes, fresh player
main = this commit. Game index.html 04ff1cf36c0f (commits b06ba6c + a4ecd4b; tests 90e56a3). Writer slot FREE. Backup game_before_t1c.html
(= a682c7bf, untracked). Notes, causes and logs: docs/t1c/NOTES.md.
- FEATURES.hitTint: the build tint shows only where the picked trap would hit his path (core.hitMap = a real tap's ok on every tile);
  Pillar keeps the fit tint. The arrow's tile comes from it.
- FINAL on 04ff1cf3: run.js 97/98 (balance only), browser.js 167/168: the 1 = E4b2 pixelfx blocked-atlas "slashes 0" (standalone
  tools/j1/e4b2_x10.js 10/10; NOT PROVEN). Playtest zip "(04ff1cf3)" sent: play_check 8/8, 23 x 200, 0 errors; journeys new + returning ok.
- Open: E4b2 pixelfx blocked-atlas slash (suite only, again); render audit "uiF[i] over" once on 167acc33 (2/2 standalone pass); E4c0b
  one unexplained FAIL in 7 standalone; c1 desktop corrupted laser warns (pre-existing).
- T1 remaining: betrayal -> Hero taunt barks (fill / greed / learned / imp lines move to climb barks; chamber 1 pulse ring on the first
  glowing tile + bark), VFX passes (tells above decoration, betrayal throw / pit fall, throne retake), fresh-player test.

## PREVIOUS START HERE (2026-12-09 ~12:xx, T1 batch 2)
## START HERE: T1 batch 2 (arrow + barks + text v2) DONE on main; next = T1 batch 3 (hit tint), then betrayal taunts, VFX, fresh player
main = this commit. Game index.html a682c7bf19af (commit 322addc; tests 4d80fe9). Writer slot FREE. Backup game_before_t1b.html (= a5ca6b68,
untracked). Notes, causes and logs: docs/t1b/NOTES.md.
- Built (owner 2026-12-09 decisions): FEATURES.nextArrow (one bobbing arrow; cycle 1 new player tile > TEST > > > LOCK; later builds new-room
  tab else LOCK when nothing is left; jam1 / jam2 pulses off; TEST gold only on its step), barks (events, 5 s, never hold game time; box tap
  hushes; Enter never hers; TUT.SAFE = first 1.2 s of a chamber bark), text v2, FEATURES.clickWords (Tap -> Click after a mouse), msgFixRed.
- Said to the owner, not yet seen by him: 4 lines lose an "it" (it1 rule), 3 strip lines cut to fit 2 x 154 px (NOTES lists them); cycle 1
  arrow goes to LOCK right after the next room.
- FINAL on a682c7bf: run.js 95/96 (balance only, owner-accepted), browser.js 167/167 (first run 166/167: E4b2 HUD label read after a fixed
  3 frames -> waits on the label, test only). Playtest zip "The Game Is Out To Get You playtest (a682c7bf).zip" (41 files): served nested
  play_check 9 ok, 23 requests 200, 0 errors; journey new barks + scene 0, returning none + scene 0. No ship zip (upload build c7431ee0).
- T1 remaining: hit tint (replaces fitShow), betrayal -> Hero taunt barks, VFX passes (tells, betrayal throw / pit fall, throne retake),
  fresh-player test (owner: basic English, no help; time to first trap, TEST pressed, LOCK reached, first death cause).

## PREVIOUS START HERE (2026-12-09 ~09:3x, T1 batch 1)
## T1 batch 1 (room stepper) DONE on main; next = T1 batch 2 (next-step arrow + jam1/jam2 change), then the rest of T1
main = this commit. Game index.html a5ca6b68c666 (commit 235c3a4; tests 38bf03a). Writer slot FREE. Backup game_before_rs1.html (= 1a3d52cc, untracked).
- Owner 2026-12-09 grill (08:0x-08:21, "so build"): players "don't know what's left", "just want next/prev", "players don't read".
  Room stepper = FEATURES.roomStep: steady stone < > flanking the room tabs (never gold, never bobbing), wraps round (owner: "they may not
  build full room"), keys Q / R. Inside T1. Panel claude/PANEL_ROOMSTEP_2026-12-09.md; glossary "Room stepper" (Project claude/GLOSSARY.md).
- Confirmed by "so build" (my recommendations 1-3): (1) < > alone carry "what's left"; the bobbing arrow does NOT point at untouched rooms;
  (2) cycle 1 "next room" step: the bobbing arrow points at >, not the room 2 tab; (3) the jam1 every-unopened-tab pulse stops in the first
  build too (arrow on > covers it). (2) and (3) are NOT built: they go with the arrow (T1 batch 2); dropping the pulse before the arrow
  exists would leave new players no cue.
- Layout: < x 2, tabs from x 28; > right after the last tab; 24 px (45 CSS px on 844x390). 6 rooms: tabs 36 px, gap 1 (UI.TAB_W6 / TAB_GAP6),
  gem low right beside n/8: at 40 + 3 the > sat under the BRUTAL header (header from x 291 on C6, 281 worst case C10+; > now ends at 275).
- FINAL on a5ca6b68: run.js 92/93 (balance only, owner-accepted; docs/rs1/run_a5ca6b68.txt), browser.js 166/167 (docs/rs1/browser_a5ca6b68.txt).
  The 1 = c1 desktop "corrupted laser warns" (his warn px 0). Pre-existing intermittent, not rs1: standalone on game_before_rs1 (1a3d52cc)
  FAIL 1 of 2, on a5ca6b68 FAIL 1 of 3 (+ the suite run). Cause not named (open, next round: profile the warn step, rule 28).
  New checks: rs1_checks.js (run.js; FAILs on 1a3d52cc and on a no-wrap mutant), rs1_browser_checks.js (browser.js 5/5).
- Playtest zip "The Game Is Out To Get You playtest (a5ca6b68).zip" (41 files): served nested play_check 8/8, 23 requests 200, 0 errors;
  journey new: tut lines + scene 0, returning: no tut, scene 0, 0 errors (docs/rs1). No FIELD TEST zip made this batch (owner 08:01 objected
  to a test build being sent as if to ship; the field-data ask is dropped until the owner picks a way). No ship zip: upload build still c7431ee0.
- T1 remaining (as queued below): arrow (bobbing, one at a time; cycle 1 tile > TEST > > (stepper) > LOCK; later builds new-room tab until
  opened else LOCK), steady highlights, text v2 barks, Tap/Click, hit tint, msgFixRed bug, betrayal -> Hero taunt barks, VFX passes,
  fresh-player test.

## T1 BATCH 2 BRIEF (owner 2026-12-09 09:06 "go and if too large do handover": planning done, handed over before coding)
Scope decided while planning: the arrow cannot ship alone. In cycle 1 the current tutorial (E4d) already points with flashing target
frames (shell tutRect(i) ~index.html 8689: i 0 tabs, 1 categories, 2 route, 3 red piece, 4 cruelty bar, 5 pattern strip, 6 TEST, 7 LOCK)
and its lines wait for a tap (core tutBuild ~3063: next on tap or tutVal change; TUT_BUILD 8, TUT_N 13 at ~2117; room lines hold game
time in tutRoom). Adding the bobbing arrow on top = two pointers at once (breaks "one arrow, means nothing else"). So batch 2 = the
build-screen teaching rework in ONE batch (same scope: what points and what talks on the build screen):
 1. Next-step arrow (FEATURES switch, CONFIG bob amplitude / period / colour with owner-date comments), one at a time, redrawn only when
    its target changes. Cycle 1: Room 1 floor tile > TEST ON HERO > stepper > > LOCK & ARM. Later builds: a room tab new this cycle until
    opened, else LOCK & ARM once nothing is left to place (G.lockNudge rule ~1707). Never both.
 2. jam1 every-unopened-tab pulse OFF in all builds (owner confirmed 3 via "so build"); jam2 LOCK pulse replaced by the arrow
    (uiPhasePaint ~5828-5829). Keep the rest of roomNudge (full room -> next room, n/8, msgSpent).
 3. Tutorial build lines -> barks (text v2, Project claude/PANEL_TUTORIAL_TEXT_2026-12-09.md, 24 lines APPROVED 2026-12-09): fired by the
    events in that doc's "fires" column, never hold game time, no target frames (the arrow points instead). Room lines tut9-14 (climb)
    also stop holding time (owner: "Lines are barks ... never hold game time"); check with the owner only if a room line loses its tell.
 4. Tap -> Click after a mouse is used (all "Tap ..." strings, list in the panel doc QA note); player text says "trap" for every piece.
 5. Steady highlights: selected tab / tool steady; TEST ON HERO not gold unless it is the arrow's step.
 6. msgFixRed bug: says "Red pieces hit nothing" but LOCK & ARM refuses only a blocked path (LEGAL_ANY, buildOk = pathOk): v2 text.
 Not in batch 2 (own batches after): hit tint (replaces fitShow), betrayal -> Hero taunt barks, VFX passes, fresh-player test.
Tests tied to the tutorial (grep .tut / tut() / tutDone / tutOn): e4d_checks (line fit E4d, tutorial flow), kid_checks, touch_checks,
ui_checks, audit1_checks, render_audit_journey, run.js, journey_probe (release/opengame) and ~20 more that switch the tutorial off.
Game changed on purpose -> update those flows (never loosen assertions); new checks: at most one arrow per frame, arrow order per cycle,
no tutorial line holds game time, every v2 line fits her box (2 lines of TU.TEXT_W), Click after mouse, pulse gone, mutants FAIL.
Readiness before coding: read tutBuild / tutRoom / tutRect / tutVal and the E4d check (e4d_checks.js) first; premortem: returning
player (tut skipped), new run in same page, phone touch (Tap stays), Canvas2D fallback, entry perf gates E4c2 / E4d (new arrow layer must
not add work to entry frames).
Then: run.js + browser.js once on the final commit, playtest zip + served play_check + journey new / returning (journey_probe reads tut
lines: update it for barks), handoff, push.

## PREVIOUS START HERE (2026-12-09 08:xx, J3 done)

## START HERE: J3 DONE (owner 2026-12-09 "Close J3 on this"), merged; next = T1 (queued below), then J4
main = this commit. Game index.html 1a3d52cc34ce (J3 batch 1 + batch 2 + option B; merge 9267a32). Branch j3 merged (keep or delete).
Writer slot FREE.
- FINAL on 1a3d52cc (tests 419c763): run.js 91/92 (balance only, owner-accepted; docs/j3final/run_1a3d52cc.txt, game commit 9267a32,
  run.js files unchanged since), browser.js 162/162 (docs/j3final/browser_1a3d52cc.txt). First suite run was 160/162 (run1 log):
  fx1 desktop read the held card picture after a fixed 3 frames (also 2 of 12 on 08645499) -> waits for a drawn frame; render audit
  flagged glxRun2 (batch 1 texel) -> by-design list. Both test-only, assertions unchanged (commit 419c763).
- J3 gates: E4c2 x20 19 of 20 (one room entry 6.6 ms), E4d x20 20 of 20; owner accepted that as done (2026-12-09).
- Zips from 1a3d52cc SENT (replace the 08645499 ones): "The Game Is Out To Get You FIELD TEST (1a3d52cc).zip" (tools/field/check.js
  15/15) and "... playtest (1a3d52cc).zip" (45 entries = 41 files; served nested: play_check 8/8, 23 requests 200, 0 errors; journey new:
  tut 0-13 + scene 0; returning: no tut, scene 0). Logs docs/j3final. Still WAITING from before: the owner uploads the FIELD TEST zip to a
  DRAFT itch page and pastes the perf panel's Copy text back (first real-phone data).
- Open (not jobs yet): rare single long frames (cause d, e.g. room 6.6 ms in E4c2, HUD slice 4.4 ms once in 60 probe runs).
- Untracked on this VM only: builds/e4b/game_before_j3.html (= 08645499), game_before_j3b (= 2396c771), game_before_j3c (= 6ccbb4b7),
  fairA/B, stamp_* / slice_* probe copies.

## PREVIOUS START HERE (2026-12-09 06:2x, option B)
## (06:2x) J3 option B done on branch j3; E4c2 19 of 20, E4d 20 of 20; owner asked whether that closes J3
main = this handoff commit (game index.html 0864549994c5 unchanged on main). Branch `j3`: game 1a3d52cc34ce (commit 65e442e) = batch 1 +
batch 2 (option A: textCache, gridCache, tutBoxWarm) + option B (owner 2026-12-09 "Option B: smaller slices": room layer in
UI.ROOM_BANDS 4 bands + its own upload slice, HOLD_MAX 5 -> 8). Notes docs/j3/NOTES.md (batch 2 + option B sections), logs docs/j3b.
- Entry frames now: build entry median 1.3 ms (was 1.8), room entry frames 1.1-1.6 ms (parts were 1.2-2.9), first room picture still on
  entry frame 5. same_px 28 of 28 equal vs 2396c771 on both game commits.
- Gates on 1a3d52cc: E4c2 x20 19 of 20 (the fail: room entry 6.60 ms, a single long frame); E4d x20 20 of 20. Earlier: 6ccbb4b7 E4c2 16/20
  (all room entry), 2396c771 19/20. stamp x60: room entry over 3 ms twice (HUD slice 4.4 once, first draw flush 2.2).
- Owner asked (2026-12-09 ~06:2x): close J3 on this (merge j3, run.js + browser.js once, FIELD TEST + playtest zips), or keep tracing
  the rare long frames (cause d: trace4.js LIM=15 on a mklite2 copy, 40+ runs; HUD slice canvas creation at the room entry is a suspect).
- Untracked on this VM only: builds/e4b/game_before_j3b.html (= 2396c771), game_before_j3c.html (= 6ccbb4b7), fairA/B, stamp_* / slice_*.
- Rule that bit (batch 2): a cache atlas written to at run time while a layer still holds a snapshot of it copies the whole atlas
  (1024 x 512: HUD slice 1.2 -> 3.7-7.6 ms). Run-time caches: one small canvas per entry, or fill only in idle time.
- Owner decision logged: 2026-12-09 J3 option B (smaller slices; first picture may come 1-2 vsyncs later), CONFIG comment at HOLD_MAX.

## PREVIOUS START HERE (2026-12-09 02:3x, batch 2)
## (02:3x) J3 batch 2 done on branch j3 (option A); J3 done-when NOT met; owner asked about the room entry (option B)
main = this handoff commit (game index.html 0864549994c5 unchanged on main). Branch `j3` = batch 1 + batch 2: game 6ccbb4b7e770
(commit 70dd183), tools 636273c, notes + logs in docs/j3/NOTES.md (batch 2 section) and docs/j3b/. Writer slot FREE.
- Batch 2 (option A, no look change): FEATURES.textCache (one strip canvas per UI text line, UI.TEXT_CACHE_MAX 600), gridCache (each
  room shape's grid background drawn in title idle time), tutBoxWarm (her first build line drawn + uploaded in title idle time).
  Build entry: frames >= 1.8 ms 30 -> 9 per 10 runs, median 1.8 -> 1.3 ms; fair x30 vs 2396c771 build median worst 2.50 -> 1.80 ms
  (p < 0.001). same_px 28 of 28 images equal (mutant 27 differ). run.js 91/92 (balance only, owner-accepted). browser.js NOT run.
- Gates on 6ccbb4b7: E4c2 x20 16 of 20, all 4 fails = the ROOM entry (0/0, 4.0-11.6 ms; E4c2 enters the room one frame after the
  build). E4d x10 10 of 10 (2396c771 also 10 of 10). Fair any-entry over-4 2 of 30 (old) vs 5 of 30 (new), p 0.42 = noise.
- Room entry slices unchanged by batch 2 (medians: room part 0 1.5, part 1 1.4, HUD 1.2, her box 0.9 ms); first drawn room frame body
  ~1.0 + flush 0.8-3.0 ms. Control c says ~5 gated frames of 1-3 ms fail 2-10 % of runs with no game fault, so 20 of 20 is noise-
  limited even after option A. Owner asked (2026-12-09 02:3x): option B for the room entry, or other. Do not start B before the answer.
- Open, not started: first-draw room frame cause (body 1.0 vs 0.2 steady); cause d (rare 11-12 ms frames: build 12.1 in fair, room 11.6
  in E4c2); trace4.js LIM=15 on a mklite2 copy, 40+ runs.
- When J3's done-when holds: merge j3, run.js + browser.js once on the final commit, FIELD TEST + playtest zips. Then T1 (queued below).
- Untracked on this VM only: builds/e4b/game_before_j3b.html (= 2396c771), fairA/B, stamp_* / slice_* probe copies.
- Rule that bit (batch 2): a cache atlas written to at run time while a layer still holds a snapshot of it copies the whole atlas
  (1024 x 512: HUD slice 1.2 -> 3.7-7.6 ms). Run-time caches: one small canvas per entry, or fill only in idle time.

## PREVIOUS START HERE (2026-12-08 23:0x)
## START HERE: J1 + J2 DONE, J3 HALF (batch 1 on branch j3), J4 NOT STARTED
main = this commit, game index.html 0864549994c5 (unchanged on main). Branch `j3` = main's tools + batch 1 game 2396c7713e2f + docs/j3.
Writer slot FREE. Do not stop after one cause: a job is done when its "Done when" holds (lines below, unchanged).
- J1 DONE 055b13b: E4b2 waits on slashId / dashCd + 2 drawn frames (assertion unchanged); tools/j1/e4b2_x10.js 10/10 on 08645499,
  mutant with slashes disabled 0/2 (docs/j1).
- J2 DONE f80bae5 + 2078f91: tools/j2/fair_gate.js A B N (ABBA, one browser; Fisher p on the over-4 rate, Mann-Whitney p per entry).
  Same build as A and B: 8 of 25 vs 8 of 25, p 1.000 (docs/j2). Rates swing with machine state between tool runs (same old build 1, 8
  and 14 of 25-30): compare builds only inside one fair run.
- J3 batch 1 (branch j3 466e23a, game commit 4d476ed, NOT on main: E4c2 / E4d not 20/20, full suites and zips not run). Causes / proofs in docs/j3/NOTES.md:
  a. splash: title prep jobs in splash frames -> FEATURES.prepIdle (requestIdleCallback, UI.PREP_IDLE_MS 8). Splash median worst
     2.40 -> 0.60 ms (p < 0.001).
  b. room: three.js per-mesh render path optimised in the first room frames (optlog 77 functions) -> FEATURES.runWarm +
     renderWarm (UI.ROOM_RENDER_WARM 40, offscreen 1 x 1 renders in title idle time). Room phase 77 -> 35 functions.
  Fair: over-4 runs 14 of 30 -> 2 of 30 (Fisher p 0.001) = J3's first done-when part holds. E4c2 standalone 19 of 20 on 2396c771.
  c. DONE (measurement): no-game control (tools/j3/control.js): 1.5 ms CPU frames go over 4 ms 3-8 per 1000, 2.5 ms frames 25-27 per
     1000 on this VM. So gated frames must be near 1.5 ms CPU to pass 20 of 20.
  NEXT (J3 continues on branch j3): the entry layer slices (build: refreshBuildUi parts 2.3-3.0 ms; room: buildRoomPart + rasterNow,
  refreshHud). Option A first (no behaviour change): make them cheaper (profile: glyph blits uiPanel / uiText ~60%, rasterNow ~30%; e.g.
  cache static text lines as strips), measure with fair_gate.js against 2396c771, then E4c2 + E4d x20 (log FAIL detail lines: the
  flake runner drops them, add `grep -A3 '^FAIL'`). Option B (more, smaller slices: first picture 1-2 vsyncs later) is an owner
  decision: ask with numbers. d (rare 23-31 ms frames): trace4.js LIM=15, 40+ runs on a tools/p6/mklite2.py copy.
  When J3's done-when holds: merge j3, run.js + browser.js once on the final commit, FIELD TEST + playtest zips (tools/field,
  play_check, journey_probe new + returning).
- J4 not started. tools/j3/optlog.js is the --trace-opt / --trace-deopt tool it asks for (markers per screen; add a cycle-3 flow).
Untracked on this VM only (not needed): builds/e4b/game_before_j3.html (= 08645499 index.html), fairA/B, stamp_*, lite_* copies.

## QUEUED AFTER J3 (owner 2026-12-09 00:50 "get and approve"): T1 build-screen teaching and text (same file as J3: starts after j3 merges)
Owner decisions 2026-12-09 (Project docs: claude/PANEL_TUTORIAL_TEXT_2026-12-09.md, claude/PANEL_PULSE_2026-12-09.md, claude/GLOSSARY.md):
- Text v2 APPROVED (24 lines: tut1-14 + build hints): plain instruction first, then her joke; lines stay in her box over the grid.
- "Tap" shows as "Click" after a mouse is used; every placed piece is a "trap" in player text.
- Lines are barks: fired by events, never hold game time (event list in the panel doc).
- Next-step arrow (bobbing, one at a time). Cycle 1 order: Room 1 tile > TEST ON HERO > next room > LOCK & ARM. Later builds (panel
  verdict, accepted): arrow on a room tab new this cycle until opened, else LOCK & ARM once nothing is left; never both; the
  every-unopened-tab pulse (jam1) stops after the first build.
- Selected tabs / tools: steady highlight only; TEST ON HERO not gold unless it is the next step.
- Hit tint (tiles where the picked trap would hit his path) replaces the "fits here" tint (teach1 fitShow).
- Betrayal: scene only; fill / greed / learned / imp lines move to Hero taunt barks in the climb. Chamber 1: pulse ring on the first
  glowing tile + bark. VFX passes in order: tells above decoration, betrayal throw / pit fall, throne retake.
- Bug to fix in T1: msgFixRed says "Red pieces hit nothing" but LOCK & ARM refuses only a blocked path (LEGAL_ANY, buildOk = pathOk).
- Proof of "a player understands": T1 build, then a fresh player who never saw the game (owner: ideally basic English) plays with no help;
  record time to first trap, TEST pressed or not, LOCK reached, cause of first death. Plus checks: every line fits her box (E4d, new text),
  at most one arrow, arrow order per cycle.

## THE FOUR JOBS AS PINNED (19:5x handoff)
J1 E4b2 pixelfx check waits on wall clock (check fix, game unchanged since the check was written)
   tests/ui_checks.js phoneSlash(): two pg.waitForTimeout(250) after the SLASH and DASH taps (lines ~258 / 260); the blocked-atlas run
   sometimes counts 0 slashes. Wait on a game condition instead (player.slashId > id0 after the SLASH tap; dash state after the DASH
   tap), assertion unchanged. Done when: E4b2 standalone 10/10 on 0864549994c5 and a mutant with slashes disabled FAILs.
J2 Fair A/B gate tool
   tools/probe_gate/gate2.js runs all of build A then all of B; the build run second is worse either way (docs/p6/gate2_*: 1 vs 5 of 15,
   reversed 1 vs 4 of 15). New tool: alternate A, B per run, same browser restart policy; report over-4 rate per entry key per build.
   Done when: the same build as A and B gives equal rates within noise (that is the noise band), then use it for J3.
J3 E4c2 / E4d entry gate (flaky ~1 in 15; suite 4.40 ms E4c2, 4.60 ms E4d ending on 08645499). Named causes (docs/p6/NOTES.md):
   a. splash entry (2/0) f2-f3: title prep jobs uiPrepJob > refreshBuildUi / uiPanel / uiText ~1.7 ms in splash frames;
   b. room entry (0/0) f1: buildRoomPart + rasterNow ~1.2-2.3 ms in the entry frame;
   c. main thread off a core while Maglev / Turbofan threads run (2-core VM) + FinalizeMaglevConcurrentCompilation ~1 ms: prove with
      a control page (no game) before calling it the machine (rule: our code until proven);
   d. rare frames 0/0 f1 31 ms (CPU 30.6) and build entry 0/1 23.5 ms: trace until caught (trace4.js on tools/p6/mklite2.py copy).
   Fix a and b by making the work smaller or slicing it (never just moving it into another gated frame). Game change: new sha, run.js +
   browser.js once on the final commit, new FIELD TEST + playtest zips (tools/field, play_check, journey_probe new + returning).
   Done when: J2 tool shows a lower over-4 rate than 0864549994c5 beyond the noise band, and E4c2 + E4d standalone 20/20.
J4 P5 cycle 3 allocation (0.3-1.1 KB/s, gate 1): docs/p5/NOTES.md. Run tools/probe_a1/perf_cycle3_probe.js with Chrome
   --js-flags=--trace-opt,--trace-deopt (capture renderer stdout) to name functions unoptimized or deoptimized in the 20 s window; fix
   (warm those paths in the title warm-up, split rare branches out of hot functions). Done when: 5 runs all <= 0.6 KB/s, static scan passes.
Rules that bit today: never wrap browser.js in `timeout` (it voided a run); grep a new function name before adding it (feKey clash
froze the menu); run browser.js in the background and wait for its "exit code" line.

## PREVIOUS HANDOFF (P6 session)
# NEXT SESSION: The Game Is Out To Get You (handoff 2026-12-08 ~21:xx UTC+8, P6 done)

## START HERE
main = this commit. Game index.html 0864549994c5 (P6 menu upload fix on top of 366c23ea). Writer slot FREE.
- P6 DONE as far as one cause: the menu entry re-uploaded the whole menu canvas inside its first frame (~2 ms on SwiftShader).
  Now composed at load (uploaded under the loading screen) and re-uploaded only when what it shows changes (feShowKey). New check
  tests/p6_checks.js in browser.js (menu entry 0 uploads, 366c23ea: 1; torch / selection still repaint). docs/p6/NOTES.md lists the
  other over-4 ms entry causes, still open: splash title-prep jobs, room entry layer, main thread off a core, two rare 23-31 ms frames.
  Gate-level over-4 rate NOT proven better: gate2.js runs builds in sequence and the second build is always worse (order effect);
  a fair A/B needs builds alternated per run.
- FINAL on 0864549994c5: run.js 91/92 (balance only). browser.js 160/162 (docs/p6/browser_08645499.txt): E4c2 entry gate 4.40 ms and
  E4d ending first frames 4.60 ms (E4d standalone 3/3 pass on both builds: same flake class). E4b2 pixelfx passed this time.
- Zips from 0864549994c5 SENT (replace the 366c23ea ones): FIELD TEST (check.js 15/15) and playtest (play_check 8/8, 23 requests 200,
  0 errors; journey new: tut + scene 0; returning: no tut, scene 0). WAITING: owner uploads the FIELD TEST zip to a DRAFT itch page and
  pastes the perf panel's Copy text back (first real-phone data).
- Rule that bit (P6): a new shell function named feKey silently lost to the keyboard handler feKey declared later (function hoisting):
  the menu froze, no error. Grep a new function name before adding it (the static check does not catch duplicate declarations).
- Untracked in this clone: game_before_p6 / c5 / gate1 / it1.html.

## PREVIOUS HANDOFF (P1-P5 session)
# NEXT SESSION: The Game Is Out To Get You (handoff 2026-12-08 ~19:xx UTC+8, P-jobs session)

## START HERE (P1-P6 session done; owner 16:10 "do those that can be pin down")
main = this commit. Game index.html 366c23ea4499 (= inbuf merged + CONFIG comments for the 12:39 decisions). Writer slot FREE.
- P1 DONE: inbuf rebased + merged (5aeccc4 game, 9d0d9f9 tests, 3163f86 comments). run.js 91/92 (balance only) docs/inbuf/run_366c23ea.txt.
  REPORTED: with the buffer the good bot clears 2.7 per 12 (vs 2.3 on d9e37ba1, 216 seeds). browser.js ONE run on 366c23ea with the
  P3 + P4 test changes: 158/160 (docs/inbuf/browser_366c23ea.txt). The 2 = known open items: E4c2 entry gate 4.10 ms (P6) and E4b2
  pixelfx blocked-atlas run "slashes 0" (pre-existing since c4: that check waits 250 ms wall clock = a check fix, not done).
  perf1 phase 3 and E4b3 banner passed.
- P2 DONE: "The Game Is Out To Get You FIELD TEST (366c23ea).zip" (tools/field/check.js 15/15) and "... playtest (366c23ea).zip" (45 files;
  served nested: play_check 8/8, 23 requests 200, 0 errors; journey new: tut lines + scene 0; returning: no tut, scene 0; logs docs/inbuf).
  Sent to the owner. WAITING: owner uploads the field zip to a DRAFT itch page and pastes the perf panel Copy text (first real-phone data).
- P3 DONE (6c29a46, tests only): cause = the bot, not the game (a hole-free path existed; holes are not walls). Bot timed cracks as holes and
  chased by straight line. Fixed in tests/bot.js; gate phase 3 x10: slashes > 0 in 20 of 20; frozen-bot mutation FAILs. run.js balance
  with the new bot: good 2.7, mid 1.2, weak 0.1; good restarts 1.39. Tools tools/p3 (PERF_PH / PERF_BOT env in perf_gate_checks.js).
- P4 DONE (3a446e4, tests only): the game never DRAWS an empty banner (probe 0 of 10 drawn frames empty); the entry slicing holds 2-4
  frames (on purpose) and the check read after a fixed 3 rafs. Check now waits for the first drawn frame; 5/5 standalone; blank-banner
  mutant FAILs. (The previous handoff called it a game bug; the probe says otherwise: docs/p4.)
- P5 NOT FIXED: no allocating line exists to remove: bytes come from unoptimized game code (killEnemy 0 B/call once optimized); the
  sampler charges inlined callees to updateRoom etc. docs/p5/NOTES.md has the next step (Chrome deopt / opt trace in the window).
- P6 NOT STARTED (time went to P3-P5 + the suite). Recipe unchanged below.
- Untracked backups restored in this clone: game_before_c5 / gate1 / it1.html (not committed).

## PREVIOUS HANDOFF (side session, 16:1x)
# NEXT SESSION: The Game Is Out To Get You (handoff 2026-12-08 16:1x UTC+8, side session; c5 writer handed over 15:01)

## START HERE: PINNED-DOWN JOBS (owner 16:10 "handover. new session to do those that can be pin down"; 12:52 "out is out ... make what we have correct, polish and improve")
main = e4ce9ed (game index.html d9e37ba10087). Writer slot FREE. Branch `inbuf` = 2 commits on b671e99 (game 2aa0f2b, tests ff6d452).
Owner decisions today (logged, do not reopen): c4 difficulty kept, no retune; friendly fire kept (her shots hurt her minions); corruption
look "mixed" A+B+C (in the game); input buffer YES 0.12 s (on `inbuf`); release/upload is not the goal now ("out is out").
Do these in order, one writer, one scope per batch; each ends with cause / removed by / proof and a push.

P1 Merge `inbuf` (+ the pending CONFIG comments) -- ready, no decision left
   git checkout inbuf && git rebase origin/main (trial rebase onto 69a3ede was clean: index.html 2d6cbb98, inbuf check PASS).
   In the same game commit add the PENDING comments for the 12:39 decisions beside MON_WAIT_LOOK / FEATURES.monWait ("keep, no retune",
   friendly fire "don't touch"). Then run.js + browser.js ONCE on that commit (browser.js in the background, wait for "exit"), push main.
   Done when: inbuf check PASS, run.js 91/92 (balance only) and browser.js 159/160 or better (only known fails), logs in docs/inbuf/.
   REPORT to owner (measured, not a decision): with the buffer the good bot cleared 2.7 per 12 (206f951e) vs 2.3 on d9e37ba1 (c5 final,
   same 216 seeds; d9e37ba1 vs 206f951e differ only by the buffer + c5's dither fix) -> confirm on the merged commit and say it once.
P2 Field zip + playtest zip from the merged main -- tools exist
   tools/field/make.sh OUT && node tools/field/check.js OUT (15/15 on b646b568), zip "The Game Is Out To Get You FIELD TEST (<sha8>).zip".
   Playtest zip as before (play_check 8/8 + journey_probe new + returning on the served zip). Send both; owner uploads the field one to a
   DRAFT itch page and pastes the perf panel's Copy text back (that is the first real-phone data: rule 30).
P3 perf1 phase 3 "bot slashing 0 times" -- pre-existing flake, cause not named yet
   Seen: final suites 240e2ea (phone), 206f951e (desktop), d9e37ba1 (phone); standalone 2 of 6 on eac76567 and 1 of 6 on 206f951e
   (docs/side_2026-12-08/perf_phase3_ab.txt). Fails come with 60 holes, passes mostly 59 (one 60-hole pass with 15 slashes).
   Step 1 probe (tools only): 10+ phase-3 runs logging hole tiles, bot path target and her position when slashing stays 0; answer: does
   the bot plan through holes, or does the hole layout cut every path to him? Step 2: if the bot is blind to holes, teach tests/bot.js
   (rule: bots must be told) in its own test commit; if a player could also be cut off from him, that is a GAME bug -> owner first.
   Done when: 10 of 10 standalone with slashes > 0, and the check still FAILs on a mutation (bot frozen).
P4 Room banner drawn empty for one frame -- game wrong (rule 18: fix the game, not the check)
   E4b3 banner (M1) phone failed once on b671e99; probe: first frame after entry has an empty banner text on both builds (old 3 of 5,
   new 4 of 5), text there by frame 2. Find where the banner text is set vs the entry's first draw; set it before that draw.
   Done when: probe 0 of 10 empty first frames, E4b3 5/5 standalone, a new check that FAILs on d9e37ba1.
P5 Per-frame allocation in game code at cycle 3 -- rule 24
   tools/probe_a1/perf_cycle3_probe.js run 1 on d9e37ba1: desktop 3-ring 1.02 KB/s (gate 1), sites updatePlayer / updateRoom / heroMoves;
   run 2 0.32-0.59; noise band 0.3-1.1 since b4. Use the probe's allocation sampling to name the lines that allocate in those three
   functions; remove them (no new objects per step). Done when: 5 runs all <= 0.6 KB/s and the static per-frame scan still passes.
P6 E4c2 entry gate 1 of 20 over 4 ms (4.90 ms on b646b568; 19 runs 1.70-3.00; docs/side_2026-12-08/e4c2_x20_b646b568.txt)
   Rule 28: profile the over-4 ms entries first (tools/probe_gate, tools/flake/run_e4c2.sh 20 runs). Fix only with a named cause.

NOT for the new session to start (owner decision or owner action; ask once, do not build):
- Build sha shown in the credits (side session recommended; no answer). Save version key + migration (tgiootgy.cont is JSON, no
  version). Switch retirement (58 FEATURES switches, all true: structural, after the owner says). Live page check needs the itch URL
  (tools/live/which_build.js). Firefox / WebKit, real GPU, fresh human player: not runnable on this VM.
Side session files: tools/live/which_build.js, tools/field/{perf_overlay.js,make.sh,check.js}, tools/flake/run_e4c2.sh,
docs/side_2026-12-08/NOTES.md (+ logs). Project claude/GLOSSARY.md: build / upload / live build, lab / field data, flake rate, switch,
input buffer, friendly fire.

## PREVIOUS HANDOFF (c5 writer): The Game Is Out To Get You (handoff 2026-12-08 ~15:30 UTC+8, c5 writer)

## START HERE (2026-12-08 c5 writer HANDED OVER ~15:xx UTC+8; owner 12:39: corruption "mixed", difficulty "smarter with no retune", friendly fire "don't touch")
main = this handoff commit (game index.html sha d9e37ba10087 from 69a3ede; tests bd8bbf4). c5 is DONE; the writer slot is free: the `inbuf` branch may merge now
(recipe in docs/side_2026-12-08/NOTES.md: rebase on main, run.js + browser.js once on the rebased commit, push).
Owner decisions 12:39 (logged): c4 difficulty kept with no retune (balance check stays failing as the owner-accepted target); friendly fire
left as is; corruption look = A + B + C together.
- c5 DONE (9016d7a + 69a3ede game, b671e99 tests, bd8bbf4 test fix). FEATURES corruptSwap / corruptCreep / corruptTake, ART.CREEP [22, 0.38],
  ART.TAKE [0.8, 0.1, 5, 0.5]. Port script tools/c5/port_c5.py (applied once to game_before_c5.html = 240e2ea's index.html; it is the diff).
  * What is corrupted is read from the rules' own marks: lantern k > LANTERN_R, tesla r > TESLA_R, turret / saw spd > 1, laser both, spike
    tile SPA+SPB, tar / glyph tiles (redrawn over the baked layer, list rebuilt on room.version), monsters e.cor (set in placeTrap, reset in
    spawnEnemy). Creep centres corX / corY / room.corN recorded in placeTrap (not monsters: they walk).
  * Takeover once per corruption: G.ctDone reset where G.corrupt is set; setupRoom sets G.ctRoom = chamber, G.ctAt = TAKE[3] s in the
    first chamber holding corrupted pieces; a retry sets G.ctRoom -1 (no replay).
  * Changed from the sample (said here; owner has not seen these): swap rule = every coloured pixel except gold / yellow / orange (warn tells
    keep), not violets only (violet-only moved tesla 0, laser 4, spike 0, skeleton 0 px); tar takes his ramp on every pixel (dark olive has
    no colour); monsters keep a 1 px outline in his colour all the time (bone has nothing to swap), lightened on his beat's warn.
  * Perf: colour parsed only when the ranger changes (corColour, outside /*FRAME*/); per frame no strings. Creep dither = arithmetic
    Bayer, cause / proof in 69a3ede: the const float[16] table pushed E4c2 splash entries to 5.0-9.4 ms (4 of 4 runs); arithmetic 2 of 10,
    build before c5 1 of 10.
  * tests/c5_checks.js (browser.js): 6/6 on d9e37ba1, 0/6 on game_before_c5. Colour checks c1 c2 c3 fx1 fire2 pass with c5 on (no switch-off
    needed).
- Test fix bd8bbf4: ui_checks E4b2 pixelfx phone run sets G.tutOn = false before the climb (front end loading first turned the tutorial on
  and its line held game time: suite aborted 2 of 2 on d9e37ba1; standalone 4 of 4 on both builds).
- FINAL on d9e37ba1: run.js 90/91 (docs/c5/run_final_d9e37ba1.txt) (the 1 = balance targets, owner-accepted: good 2.3, mid 1.0, weak 0.1 clears per 12, good restarts 1.64,
  same as c4). browser.js 159/160 (docs/c5/browser_final_d9e37ba1.txt): the 1 = perf1 phone phase 3
  "bot slashing 0 times" (pre-existing: side session 2 of 6 on eac76567, docs/side_2026-12-08/perf_phase3_ab.txt). E4c2 entry gate 3.40 ms,
  E4c0b item 7 3.46 ms, c5 6/6, 0 page errors.
  Cycle 3 perf probe (tools/probe_a1/perf_cycle3_probe.js, corrupt = lantern, c5 drawing live): run 1 23/24 (desktop 3-ring allocation
  1.02 KB/s, sites updatePlayer / updateRoom / heroMoves, not c5 code), run 2 24/24 (0.32-0.59); build before c5 24/24 (0.34-0.62).
  Same 0.3-1.1 noise band as b4's open item.
- Sent to the owner: per-scene PNGs (top before c5, bottom now) docs/c5/port/*.png from tools/c5/capture_port.js + assemble_port.py; playable
  zip "The Game Is Out To Get You playtest (d9e37ba1).zip" (44 files; served: play_check 8/8 ok, 23 requests 200,
  0 errors; journey_probe new: tutorial lines + scene 0, returning: no tutorial, scene 0, 0 errors) (not for upload until the owner says; upload build is still c7431ee0).
- PENDING with the next game change (a comment alone would change the sha and the zip): CONFIG comments for the 12:39 decisions beside
  MON_WAIT_LOOK / FEATURES.monWait ("keep, no retune") and the corruption switches already carry their date.
- OPEN (from this round): E4b3 banner (M1) phone failed once in the suite on b671e99: the first frame after entry has an empty banner text
  on both builds (probe: old 3 of 5, new 4 of 5 first frames; text there by frame 2); the check reads after 3 rafs. Not changed.

## EARLIER TODAY (2026-12-08 10:08 owner: corruption glitch "look cheap ... /reframe /pixel-vfx", "the rest is ok", "minion still walk into trap too much", then "after these are done handover")
main = 0435e51 (game index.html = 240e2ea). Another Claude session also pushed to main today (36656c9, docs only): fetch before pushing.
- b8 DONE (c2fe340 game, eeff6c9 tests): approved looks in the game, each a FEATURES switch: fireLook + embers (sample_b6), placePop
  (G.popT, game time, set in placeAt), wallFace (static bake), killFlash (white silhouette: GLX silhouette(), FSB branch vRc.x < -4e7,
  kfLast per enemy slot copied at the kill via G.kfSeq; killEnemy exported as a test hook), chamberGrade. NOT ported: killPunch zoom
  (owner picked the flash), corruptGlitch (rejected). tests/b8_checks.js 5/5 new, 0/5 on 52c8eea3. Colour checks (c1 c2 c3 fx1 fire2)
  and cmp_copy spawnOff switch the new looks off (game changed on purpose).
- c4 DONE (adc444a + 240e2ea game, 8d742ad + 2be731e tests): FEATURES.monWait, CONFIG MON_WAIT_LOOK 0.45. cause (tools/c4/minion_traps.js):
  ~80% of steps onto trap tiles were the chase path with NO trap-free route (lantern/tesla discs, rails, spike rows), so MON_AVOID cannot
  route round; timing was never looked at. removed by: hazSoon(c, r) = monsterHazards' hit rules (+ tesla discharge) sampled 0.45 s ahead,
  cached per tile per monster step (hzTick); steer() waits at the edge or steps off a tile about to be hit. proof: trap hits per
  monster-minute (24 seeds, good bot, shots excluded) cycle 1 7.38 -> 2.77, cycle 3 8.86 -> 2.83 (docs/c4). tests/c4_checks.js in run.js:
  staged spike column 0 hits (control 3), bot play 2.56 <= 4.0 (old 6.47).
  OPEN (owner decision): balance moved harder (216 seeds, cycle 1): good clears 2.7 -> 2.3 per 12, mid 1.1 -> 1.0, weak 0.2 -> 0.1;
  good restarts 1.32 -> 1.64. Already below the accepted target before; asked the owner whether to keep or compensate.
  OPEN (finding, not changed): ~30% of hits on minions are now friendly fire from her own shots (drone 116, fireball 45, bone 27 of 460 in 24
  seeds); not "walking into traps"; owner decision if it should stop.
- Final suite on 240e2ea: run.js 90/91 (balance, above). browser.js 152/154 (docs/c4/browser_c4_final.txt):
  * E4b2 pixelfx: blocked-atlas run counted 0 slashes after a 250 ms wall-clock wait. Same tap alone (tools/b8/phone_slash.js) 6/6 slashes
    on old and new builds, normal and blocked. NOT PROVEN either way; the check waits on wall clock (pre-existing).
  * perf1 phone phase 3: bot slashing 0 times (60 holes: the floor fell so the bot never reached him; probe comment documents the same with
    free dice). Standalone perf gate on 240e2ea: 24/24 (slashes 12-22, allocation 0.53-0.92 KB/s). NOT PROVEN.
  * Earlier run (b8 code): E4c0 render on change failed once (live room 26 frames / 22 draws); standalone 6/6 on both builds at 60/60.
  Next session: one more full browser.js on main; if a fail repeats, profile it (rule: our code until proven otherwise).
- c5 SAMPLE sent (0435e51, NOT in index.html): builds/e4b/sample_c5.html from tools/c5/make_corrupt_sample.py (regenerate after any
  index.html change), capture tools/c5/capture_corrupt.js, visuals docs/c5 (per scene, top now / bottom new + 2 mp4). Switches:
  corruptSwap (A: violets -> his ranger ramp in FSB branch < -7e7 via GLX mark(); outline in his colour lightened, branch < -6e7, during
  his counter beat's warn), corruptCreep (B: GLX creep() quad, FSB branch < -8e7, Bayer 4x4 + vn noise edge), corruptTake (C: tendrils via
  R() for 0.8 s from G.ctAt, then 0.1 s flash). Only lanterns are wired in the sample (corruptSpr in artLanterns; artCreep covers
  lantern/tesla/turret/laser pools). Port notes: tendrils build a colour string per call (sample only: precompute), set G.ctAt at the first
  room where G.corrupt applies, wire corruptSpr into tesla/turret/laser/saw draws and spike/tar/glyph patches, monsters (hp kind) via figure
  blits. Reframe terms sent to the owner: palette swap, creep, dissolve, ordered dithering, colour cycling, status effect, wisps, glitch art.
  WAITING: owner's pick of A / B / C.
- Still open from before: live upload showed an older build; no new zips since c7431ee0 (release waits on the owner).


## 2026-12-08 11:2x (side session, no game change): owner "ok but glyph should not be cut." + "handover"
- That side session resent the OLD gfx1 sample (sample_gfx1.html on c7431ee0, before b1-b8) as 3 before/after PNGs + a playable zip.
  The cut glyph the owner saw there = Curse Glyph cut by walls, already fixed on main in b1 (a73ef1a: needs 3x3 open floor, not in
  PATCH_WALL_TYPES). Nothing to do unless the owner sees it cut on the current build. Samples: send small per-scene PNGs
  (top now / bottom new) + a playable zip; one big sheet did not show on the owner's phone.

## 2026-12-08 07:47-08:5x owner: "constant rebuild is a waste", "change the renderer to keep it at 1 with the same pixels", 07:49 fire fixes
- b5 DONE, index.html 52c8eea3 (main): light pool map on the GPU (GLX lightMap / lightCut / lightHole / lightTint / lightDraw: render
  target, darkness cleared premultiplied, holes multiplied out = destination-out, warm tint source-over in the map, laid on premultiplied;
  same program; made + used once in the title warm-up, lightWarm). Canvas2D path kept for the Canvas2D build, the test mirror and the
  litCanvas test hook. Fire = branch of the batch shader (FSB, FIRE_RC rect marker), own material + compile gone (one program).
  lib/three.min.js rebuilt r187 + WebGLRenderTarget, ZeroFactor (lib/three_entry.js; esbuild --legal-comments=none; +92 bytes).
  tests/b5_checks.js: same frame GPU vs canvas 0.13% px > 2 levels; 0 repaints walking (canvas control 10-11); FAILs on 1643d738 0/2.
  Cycle 3 gate x3: 24/24 each, 0.26-0.97 KB/s (docs/b5). fire2 x3: +0 / +1 / +0 calls. run.js 88/89, browser.js 149/149.
- b6 SAMPLE sent 08:5x (builds/e4b/sample_b6.html, tools/b6, docs/b6 clip + zoom): fireLook v2 (full-height tongues, 8 px spill with
  a fade, char + embers behind) + embers. Waiting on the owner's yes, then port with checks.
- Still waiting: owner picks for the b3 looks (pop, glitch, wall faces, punch-in or white flash, chamber tint). Live upload issue open.

## 2026-12-07 22:01 -> 12-08 01:xx owner "do point2 point4. point 5-8" (+ 22:03 glyph, 22:04 "7" = fire look rework)
Builds: b1 b7d9ebe9 -> b2 9b17e9dc (+ litVersion hook) -> b4 1643d738 (index.html, main). Upload build still c7431ee0 (owner's 14:53 recording
showed an OLDER build live: Erase / "Nothing to erase there." -> owner to check which zip is the playable upload). No new zips made.
- b1 DONE: death card guard OVER_MIN 1.2 s (cause: a death switches to the card and touches / E still coming become its tap after
  CARD_MIN 0.4; owner recording 0.45 s; tests/b1_checks.js FAILs on c7431ee0 at 0.42 s). Curse Glyph not in PATCH_WALL_TYPES (owner
  22:03; run.js b1 check: old 503 of 673 cut, new 0 of 170). Loading screen first frame 24-30 -> 0.5-0.6 ms CPU: compileAsync + first
  use in the link-done timer task (GetProgramiv 7-9 ms gone from frames), FE_LOAD solid rect not flat (1664x832 paint + upload gone);
  tools/b1/load_trace.js. Test fixes (game changed on purpose): passCard / two death-card dismissals wait OVER_MIN; kid1 waits on the
  guard (was 600 ms wall clock).
- b2 DONE: gfx1 light pool + foot shadow in the game (owner approved 22:01). Setup outside per-frame code, canvases in the title
  warm-up, no string per repaint. tests/b2_checks.js (FAILs on b1 build 0/3). Colour checks fire2 fx1 c1 c2 c3 + spawnOff comparisons
  run with lightPool / footShadow off. Foot shadow is hidden under Kaymuse's robe (16 px, as approved); shows under Hero / imps.
  Frame cost walking (tools/b2/light_cost.js): median 0.2 -> 0.5-0.6 ms, p95 0.4-0.5 -> 1.1-1.2 ms. docs/b2/NOTES.md.
- b3 SAMPLE sent 00:0x, NOT in index.html: builds/e4b/sample_b3.html (tools/b3/make_sample.py, capture.js, assemble.sh; docs/b3 sheet +
  clips). Seven switches: placePop corruptGlitch wallFace killPunch motes chamberGrade fireLook. Owner picks pending. My notes sent:
  punch-in shimmers on pixel art (suggest a white kill flash instead); fire tongues weaker than wanted. The sample's pop runs on
  performance.now (port: game time) and its GLX view zoom is sample-only.
- b4: manaCorruption + heroNewMoves ON by default (owner "do point 8"). Cycle 3 balance (docs/b4/balance_cycle3.txt): clears same
  (good 1/12), reached boss1 good 6 -> 10, mid 4 -> 1, weak 4 -> 1.
- OPEN (perf, owner decision): cycle 3 throne perf gate (tools/probe_a1/perf_cycle3_probe.js) game-code allocation is near the 1 KB/s
  gate with the light pool: desktop 1.06 (FAIL) once, 0.42 next run on the same code; noise band 0.3-1.1. b1 build (no light pool)
  0.14-0.50. Sites: three's texture upload path (R / Lf / a) and the version-bump wrapper (f.apply(arguments)): the darkness canvas is
  repainted + re-uploaded whenever she moves (her light hole is in it). A direct texSubImage2D re-upload + arguments-free wrapper was
  tried and REVERTED (no gain beyond noise: 0.26-1.26). Real fix candidates (look change -> owner): her light hole on a 4 px grid
  (fewer repaints) or her light not cut into the pool.
- OPEN: fire2 "draw calls <= sprite fire + 1" intermittent, pre-existing (b1 build too): the shader fire splits the sprite batch, +2
  when a sprite follows it. Owner: accept +2, or GLX merges non-overlapping sprite quads into the earlier run.
- Fire look (owner 22:02 asked my view): reply sent with stills from c7431ee0; "do 7" NOT taken as approval of the current look.
- FINAL on b4 1643d738 (one run, docs/b4/run_final_1643d738.txt, browser_final_1643d738.txt): run.js 88/89 (the accepted balance
  target), browser.js 146/147: E4c2 entry gate worst 4.00 ms (splash frame 5: wall 4.00, task CPU 2.46). Standalone E4c2 x4: b2 build
  2.2-3.5 ms (0 of 4 over), b4 2.1-2.6 + one 7.7 (1 of 4); older log: about 6 of 70 over. NOT PROVEN either way whether b4 (content on)
  adds to it; tools/b1/load_trace.js (MINMS=1.5 MAXF=40, desktop) shows the same early-frame shape on both builds. Next: 20+ standalone
  runs per build to separate it, then profile the over-4 ms entries (rule 28) before any change.
- Loading screen worst early frame (E4C2 CPU, reported): c7431ee0 50.2 ms JS -> b1..b4 10.4-19.6 ms.
- Not made tonight: zips / release (upload build still c7431ee0; live page showed an older build). Real phone, real GPU: not run.

## 2026-12-07 15:xx gameplay1 (owner 14:54 gameplay video for Shorts / TikTok / YouTube): release/gameplay1/README.md
- Vertical 36.5 s + YouTube 2:22 sent. Footage = owner's phone recording + build montage captured from c7431ee0.
- OPEN: the owner's 14:53 recording is an OLDER build (Erase, "Nothing to erase there."): the page he played does not serve c7431ee0.
  Told him to check which zip is the playable upload on itch / OpenGame. Not confirmed yet.

## 2026-12-07 07:38 ship (owner "ship it"): release = index.html c7431ee0a4fd, nothing in the game changed
- Zips rebuilt from c7431ee0 (index.html + assets + music + lib/three.min.js + three_LICENSE.txt; OpenGame adds opengame.json):
  "The Game Is Out To Get You (c7431ee0).zip" 41 files, "... opengame.zip" 42 files, 5.7 MB each. Sent to the owner with shots 01-03 + cover.
- play_check.js on both served zips (/games/tgiootgy/ and /html/play/): all 8 steps ok, 23 requests 200, 0 page errors.
- Owner uploaded (08:1x) to itch + OpenGame (replaces da877907). After upload: upload build = c7431ee0. gfx1 sample is NOT in it.
- 08:17 owner: no tutorial / betrayal scene in his play. Cause found: his saved progress from earlier uploads (tgiootgy.tut / .scenes on
  the same site) = returning player: tutorial skipped by design, seen scene skips to caption on one tap. Owner 08:32 "ok. it fine" = keep as is.
  Proof on the served zip (release/opengame/journey_probe.js): new player tut 0-7, scene 0 12.7 s, tut 8-12; returning: no tut, scene 0; 0 errors.
- Rule that bit: play_check.js switches the tutorial off and stops at chamber 1. Before handing over a release zip, also run
  journey_probe.js (new + returning) on the served zip: tutorial lines and the betrayal scene must show.

## 2026-12-07 f1 + gfx1 (owner 06:08 picks graphics 1-4 + F1-F3): index.html c7431ee0a4fd (main), upload build still da877907
- F1 DONE (game change): title warm-up textures. Cause: one split source's pages uploaded together in one title frame (11.6-20.8 ms).
  Removed by: GLX upPage/upLeft (one page per call); warmMain draws a source only once its pages are up; moving screens: one page per
  idle period (upIdle, UI.UP_IDLE_MS 8); front end's dark loading screen (fe 'painted') or no requestIdleCallback: page slices of
  UI.WARM_SLICE_MS. Hook texWarm() (read-only). Proof + every variant measured: docs/f1/NOTES.md (filling idle periods dropped frames
  6 of 8; one page everywhere held the splash to 1.3-1.5 s). Splash 0.59-0.70 s (old 0.53-0.63).
- Test change (own commit): E4c0 warm-up check starts its journey when texWarm() is 0 (was a fixed 400 ms); assertion unchanged.
- Final on c7431ee0: run.js 87/88 (owner-accepted balance), browser.js 140/140 (docs/f1/). Zips itch + opengame (41 / 42 files) from
  c7431ee0: play_check all ok, 23 requests 200, 0 errors; served zip: GL desktop + phone, three.min.js blocked -> Canvas2D, 0 errors;
  release/screenshots 01-07 retaken (0 errors). NOT uploaded.
- F2 NOT started: on this VM the entry gate passed 6/6 on bd041fec and 7/7 on F1 today (the a1 9.5 / 16.9 ms entries did not repeat), so
  nothing fails to fix. Splitting the build / room layers further adds held vsyncs (taps and entries show later): owner decision.
- F3 not started (no removal known). Still open: the loading screen's first frame (flat canvas 1664x832, 26-41 ms; first frame of the page).
- gfx1 SAMPLE (owner approval needed, nothing in index.html): builds/e4b/sample_gfx1.html = F1 build + switches lightPool, footShadow
  + ART.LIGHT / ART.FOOT. Light pool: cached darkness canvas, banded holes at lanterns, teslas, fire front, Kaymuse; repainted on light
  move / flicker step (8 Hz); one quad, same on Canvas2D. Foot shadow: baked pixel ellipse under Kaymuse and grounded figures (not wraiths).
  Sheet docs/gfx1/gfx1_light_sample_sheet.png (rows chamber 1 t4, t24, throne; off | on), zoom docs/gfx1/gfx1_foot_shadow_zoom.png.
  Script tools/gfx1/sample.js (places 2 lanterns + 1 tesla: the bare rooms have none). Not measured yet: perf gate with it on, upload
  per repaint while Kaymuse moves (repaints every frame she moves a pixel). Items 3 (placement pop) and 4 (corruption glitch): after
  the owner's word on this sample.

## 2026-12-07 session (owner 05:28 "approve." + A, B, C): index.html still bd041feca2ca, nothing in the game changed
- Approved (owner 05:28): msgLockEmpty, msgRemoveHint wording and the fireShader look. CONFIG comment beside them goes in with the
  next game change (a comment alone would change the sha and the zips).
- A (title warm-up stutter) MEASURED, NOT FIXED, waiting on owner pick. Baseline bd041fec (docs/a1/):
  * E4c0b standalone 3 of 6 FAIL (e4c0b_x6): warm part once (worst callback 5.4 ms WALL at warm step 42), room entries twice
    (plain 2 9.5 ms CPU, boss1 2 16.9 ms CPU). So the gate fails mostly on ENTRIES, not on the title warm-up.
  * Title uploads (title_probe): frames 6-17 ms on the title (one split source's pages upload together: 1024x1024 + 768x1024 +
    1024x600 + 768x600 = 12.3-14.8 ms in one frame; 1664x832 flat canvas 2 pages 9.4-13.4 ms in the first frame). In 16 runs they all
    fell BEFORE the warm-up window (warm step 0), so they are a real title stutter but not what the gate catches.
  * Entry frames over ~3.5 ms CPU (trace probe tools/probe_a1/c0b_trace.js, tagged by entry): Canvas2D layer painting in the frame
    (samples in the Canvas2D patch line 4094: uiGridDraw, uiPanel, refreshBuildUi, buildRoomLayerArt) 15-32 samples, plus V8 Maglev
    concurrent-compile finalize run on the main thread inside the frame (V8.FinalizeMaglevConcurrentCompilation 0.5-4.7 ms), MinorGC 1-2 ms.
  * Fix list (not started): F1 title page uploads in idle callbacks, one page per idle period (cause proven); F2 entry Canvas2D layer
    work cut to smaller slices (cause proven, slice sizes not chosen); F3 Maglev finalize in entry frames: no removal known yet.
  * Note: the warm part is gated on WALL time, the entries on CPU time (check header says the limit is CPU). Not changed (rule 18).
- B (content switches) DONE as measurement + playtest zip, index.html unchanged: playtest copy = index.html with manaCorruption and
  heroNewMoves true (sha bcf5d7491618, not committed: one-line diff). Both start at cycle 3 (CORRUPT_FROM 3, SMITE_FROM 3; Fan Red only).
  * balance.js ONLY=full 12 seeds (docs/b1/balance_c1-3.txt): cycles 1-2 identical both builds. Cycle 3 shipped vs content-on: good
    1 vs 1 clears, reached boss1 6 vs 10; mid 0 vs 0, reached boss1 4 vs 1; weak 0 vs 0, reached boss1 4 vs 1; hero's own kills 39% vs 56%.
  * Perf gate on the copy: cycle 1 24/24 (content not active there); probe at cycle 3 (tools/probe_a1/perf_cycle3_probe.js: corrupt =
    lantern, Smite fired 32-53 steps) 24/24, alloc <= 0.33 KB/s, drawImage <= 148.7.
  * Zip "The Game Is Out To Get You content-on playtest (bcf5d749).zip" (46 files), served play_check all ok, 23 requests 200, 0 errors.
    Sent to the owner. Not for upload.
- C (similar games review): docs/design/similar_games_2026-12-07.md (Project copy claude/design/similar_games_2026-12-07.md). Nothing built.

## QUEUE (owner 2026-12-06 18:15 "ok. go"): 1. 3js3 (DONE) 2. teach1 (DONE) 3. fire1 + fire2 (DONE). Queue empty, one after another (all change index.html)
- teach1 (owner 18:05-18:15): new players lock an empty build (tutorial lines move on with any tap, tutBuild ~line 2851; LOCK & ARM is live
  with 0 pieces; one more tap on SEND HIM IN locks). Build: switch lockGuard (first build, tutorial on: LOCK & ARM grey until room 1 has a
  piece; a tap on it shows one new Kaymuse line, draft "An empty room. He'd send me a thank-you card. Pick a piece."), switch fitShow
  (picked piece: the tiles where it fits light up, every build; drawn as quads, redrawn only when the piece or grid changes), Erase -> Remove
  (tool name 'Remove'; owner "get rid of" "Any tool but Erase." and "Nothing to erase there."), Remove hint the first time a placed piece
  turns red (draft "Wrong spot? Remove takes it back. Full refund."). No tutorial text edits. Draft lines need owner approval.
- fire1 (owner 18:08): the chasing fire's warning is the ember strip (76 px of 16x192, 2.5%, blinking 12 Hz) = "yellow dotted line, lame";
  fire starts 30 s in, 8 s per column (26 columns). Pick: FIRE_DELAY 10, FIRE_COL_TIME 5 (balance.js full build 12 seeds: good 7 clears
  = same as now; 5/3 -> 5, 3/1.7 -> 2). Look: real flames rising in the warning column + a bonfire at the left edge from second 0;
  sample at play size first (replaces the ember strip art: tell the owner).

## fire1 + fire2 DONE (2026-12-06 21:3x-22:3x): index.html bd041feca2ca (main), upload build still da877907
- fire1 (owner 18:08, look approved 21:5x): FIRE_DELAY 30 -> 10, FIRE_COL_TIME 8 -> 5 (bots: same clears both ways, fire share 0-4%);
  fireRise: the bonfire smoulders in column 0 from the start (ART.FIRE_SMOULDER 0.25 of the height, full at ignition), the warning is
  flames rising in the next column over FIRE_WARN (was the blinking ember strip). Canvas2D (no WebGL2) draws this with the sprites.
- fire2 (owner 21:5x "since on 3js use particles or shader for fire, without affecting frame rate"): fireShader on three.js: FS_FIRE
  (value noise on the game pixel grid, scrolled at game time stepped at FIRE_FPS, the fire sprites' 4 colours, discard below), one fire
  material compiled at load and used once under the title (warmMain 1x1 quad), fire quads marked by a 1x1 page (ctx.fire / fireTime);
  burnt columns full height, leading edge thins, smoulder / warning cut at the reached height; the pincer too. Mirrored test frames keep
  the sprites. Owner has the shader sample sheet; no word-for-word approval of the shader look yet (it is on).
- Causes fixed on the way: fire program first used in the first room (E4c2 room entry 3.6-6.3 ms; 8-10 without the load compile) ->
  used once under the title (2.7-3.2 ms, 4 of 4); resize wrote bufH on a mesh holding the fire material (TypeError) -> batch material.
- Final on bd041fec: run.js 87/88 (the owner-accepted balance targets: good 2.7, mid 1.1), browser.js 140/140 (docs/fire1/), incl. new
  fire2 check (FAILs on 03cba0b2), E4c2 entry worst 2.10 ms, E4c0b worst 2.56 ms. Zips (itch + opengame) from bd041fec, play_check all ok,
  0 errors; served zip: three.js desktop + phone, three.min.js blocked -> Canvas2D, 0 errors; screenshots 01-07 retaken. NOT uploaded.
- Not measured: real GPU fps of the shader (no real GPU here; rule 25), real phone. Draw calls with the shader fire = sprite fire's.

## teach1 DONE (2026-12-06 19:4x-21:xx): index.html 03cba0b2996d (main), switches lockGuard, fitShow, removeHint, patchWalls all ON
- lockGuard: a run's first build with the tutorial on: LOCK & ARM grey until room 1 has a piece; a tap / Enter says msgLockEmpty (draft
  "Room 1 is empty. He'd thank me. Place a piece first."). fitShow: core.fitMap, tint UI.FIT on every tile the picked piece would place
  on (worked out when grid / tool / room / budget change). Erase -> Remove; "Any tool but Erase." and "Nothing to erase there." gone (an
  empty Remove tap buzzes, '-' code). removeHint: first unaimed piece placed where it threatens nothing: msgRemoveHint (draft "That one
  hurts nobody. Remove gives a full refund."). Owner has the sample sheet; drafts not yet approved word for word.
- Owner 20:0x: "3 x 3 allow to cover hero path" -> patchWalls on; asked for a retune: "No retune"; 20:31 "you kept saying it is hard but i
  play it is manageable". Tutorial line 4 rewritten (owner "change"): "Red ghost: that piece walls off his path. No path, no pain."
- Final on 03cba0b2: run.js 87/88 (docs/teach1/run_03cba0b2.txt): the 1 = balance targets (216 seeds good 2.8, mid 1.1 clears per 12 vs
  4-8 / 2-6), ACCEPTED by the owner after his own play (20:31), check left unchanged. browser.js 138/139 (docs/teach1/browser_03cba0b2.txt):
  the 1 = E4c0b warm-up part (worst callback 11.7 ms at warm step 2: the open title-upload item below); every entry passed (worst 3.02 ms).
- Test changes (game changed on purpose; no assertion loosened): comparisons swap the teach1 copy and switch teach1 + patchWalls off
  (cmp_copy.js); E4d tut4 line and lock guard off for the ambush gate (as ask is); vine check: free walk on plain floor (vine now on tar).
- Release pieces from 03cba0b2, NOT uploaded: zips (itch + opengame), play_check all ok 0 errors, screenshots 01-07 retaken.
- Rule that bit: run.js loads only the core, so a shell syntax error (uiFit declared twice) passed run.js 88/88; load the page once
  (or node --check the extracted script) before the browser suite.

## 3js3 DONE (2026-12-06 18:15-19:4x): entry gates on the three.js build: index.html 23360094b87b
- Final run on one commit (23360094): run.js 84/84 (docs/3js3/run_23360094.txt), browser.js 139/139, 0 page errors
  (docs/3js3/browser_23360094_run2.txt): E4c2 entry worst 2.10 ms, E4c0b item 7 worst 3.36 ms, warm-up gap 16.7 ms.
- Causes / removed by / proof (commits 35ce445, e575143, next):
  1. Fresh layers (room layer, HUD, banner, tutorial box, build phase, card) uploaded in the first draw frame, 0.6-1.5 ms / GLX upload(img)
     in the refresh slice that finishes the layer (layerUp) / E4c2 entry 2.7-3.8 ms standalone 6 of 6 (old build 5.1-10.6, 3 of 3 FAIL).
  2. First calls compiled inside the first room's draw frame (V8.CompileCode 2.9-3.5 ms, trace in tools/probe_3js3/e4c0b_probe.js) /
     Chrome compile hint //# allFunctionsCalledOnLoad on the game script + a thrown-away room-art draw in idle time after the core warm-up
     (roomWarm hook, new check E4c0b 3js3, FAILs on 7d85b3d3) / plain 1 2.0-2.6 ms in 9 of 9 standalone runs (was 3.7-8.7).
- Credits: line 3 "Sprite Fusion by Hugo Duprez (MIT); three.js r187 (MIT)" (281 px of 320).
- Release pieces from 23360094, made, NOT uploaded (upload build still da877907): "The Game Is Out To Get You (23360094).zip" (41 files)
  and "... opengame.zip" (42 files, + opengame.json), 5.7 MB each. play_check.js from /games/tgiootgy/: all steps ok, 23 requests 200,
  0 errors. Served zip: three.js on desktop + phone, three.min.js blocked -> Canvas2D, 0 errors. release/screenshots 01-07 retaken from the
  served zip, 0 errors.
- OPEN (found in 3js3, next round, not fixed): E4c0b warm-up part fails about 1 run in 3 standalone (worst callback 11-17 ms, gap 33-67 ms).
  Cause (probe tools/probe_3js3/title.js): title-frame texture uploads overlap the core warm-up: warmMain's slices run 6-18 ms (one source's
  pages upload together, 1792x1024 figures 6-8 ms; uploads at render are not sliced) and the loading screen's flat canvas (1664x832, 2 pages)
  re-uploads 3x at 13-16 ms. Fix idea: page uploads in idle callbacks, one page per idle period; front end waits only for its own textures.
  It passed in the final run above. Not run: real GPU, real phone, Firefox / WebKit.

## 3js2 (2026-12-06 14:0x-17:xx, owner pick (a) phone compositor 14:1x; "push it", "complete it" 15:0x): three.js build is index.html
- index.html = three.js build 7d85b3d33e28 (bytes of index_3js0.html, no game change in 3js2); canvas build kept as game_before_3js2.html
  (86b015cd). Upload build on itch / OpenGame still da877907 until the owner uploads.
- Final run on one commit (test code as pushed): run.js 84/84; browser.js 136/138, 0 page errors (docs/3js2/browser_gl_7d85b3d3_run5.txt).
  The 2 fails = OPEN, entry-time gates on the GL build, limit 4 ms: E4c2 build entry 6.10 ms (failed 3 of 4 suite runs: 5.9-7.3 ms; canvas
  build about 6 of 70) and E4c0b first plain room entry CPU 5.7 ms on frame 5 (4.16 / pass / 5.7 over the runs). Cause not profiled. Suspect
  (a guess): layer textures uploaded on the entry frames. Fix = game change (new sha, full rerun, new zips): profile first (rule 28).
- Test changes (no assertion loosened; each cause / removed by / proof in the commit messages 66e0f2d, a210646, 97f0bce, next):
  E4c0 phone scenes = GL drawn px == Canvas2D path of the same file (gated) + Canvas2D screen == old (as before); mutation FAILs.
  Frame cap (a) pumps in 300-frame slices (one 14400-frame task killed the GPU process; later pages silently ran Canvas2D in 3js1).
  Frame cap (b) auto runs in its own browser after the suite browser closes (ladder docs/3js2/crowd_live.js: 7 other live pages = WebGL
  presented at 20-30 Hz on this software GPU, cap p95 33-50 ms; alone 0.7 ms). E4e2 strike edges and plays in one window. perf1 dice pinned.
- Release pieces from the exact build (7d85b3d3), made, NOT uploaded: itch zip + OpenGame zip (index.html, lib/three.min.js + licence,
  assets, music; OpenGame also opengame.json; 46 files, 5.7 MB); play_check.js from a nested path: all steps ok, 23 requests all 200,
  0 errors; served zip draws with three.js on desktop and phone viewport, three.min.js blocked -> Canvas2D fallback, 0 errors;
  release/screenshots 01-07 retaken from the served zip (0 errors). ITCH_PAGE.md credits name three.js r187 (MIT).
- NOT done: in-game credits line for three.js (game change); real phone, real GPU, Firefox / WebKit; owner has not played the
  86b015cd content (fx1, ret1, tune2) that this build contains.
- Rules that bit (3js2): a suite check that pumps thousands of GL frames in one task can kill the GPU process, and the game then falls
  back to Canvas2D without an error: assert the backend (glx.isGL) wherever GL is the thing under test. Real-time frame measurements run
  with no other live page open. Requiring a test file that runs on load starts it: use node --check.

## 3js1 DONE (2026-12-06 11:3x-15:xx, owner "three.js" = approach approved; ring-dot edges left soft = default): checks ported to GL
- Build builds/e4b/index_3js0.html sha 7d85b3d33e28 (upload build still da877907; index.html 86b015cd unchanged).
- Plan change (said 11:3x): GLX already draws every screen, so no per-screen rewrite batches; 3js1 = the whole browser suite on GL with
  assertions unchanged + a same-frame mirror diff of the whole journey.
- Test harness tests/gl_harness.js (first line of all 26 files that launch Chrome): --allow-file-access-from-files + window.__GLX_FILE_OK
  (GL on file: pages) + __GLX_PRESERVE (drawing buffer kept; main canvas getContext('2d') returns a GL reader; calls echoed on a 1x1
  Canvas2D with id 'c' so prototype hooks see them). Harmless on Canvas2D builds.
- Game fixes (cause / removed by / proof):
  1. Title warm-up uploaded 31 textures in one frame (102.9 ms) and its time set drawEst -> build taps shown 3 loop frames late (tune2 FAIL)
     / uploads sliced by UI.WARM_SLICE_MS 4, big images cropped to pages by createImageBitmap at load (ctx.prepare; figures_baked copy was
     40.9-44.3 ms, logo strip 25.9-27.2 ms), warm-up frames kept out of drawEst / title frames <= 13 ms, tap visible in 2 loop frames = canvas.
  2. three.js draws Math.random 52x while loading, before the game took its dice seed -> pinned tests rolled other rooms (E4c0 boss1
     39528 px, plain room) / window.__gameSeed taken in a script before three loads / E4c0 desktop 12 scenes 0 px.
  3. Fallback modes (art or UI off or failed: system-font text) could not match Canvas2D text / drawn flat on a real Canvas2D (glxFlat)
     and uploaded as one texture / E4a art off, E4b UI off, font-blocked title: 0 px.
- Test fixes (no assertion changed): staged copies get lib/ (they fell back to Canvas2D + 3 missing-file errors); E4c0 room scenes freeze
  game time (3 or 4 logic steps by wall clock in either build); E4c0 warm-up flow and tune2 wait on CARD_MIN / a drawn frame instead of
  fixed waits (both flaky on the canvas build too, 1 run in 3); render audit ALLOW + glxWhite/glxPage/glxText/glxFlat (backend textures,
  never blitted); perf gate also counts three.min.js allocation (tightened).
- Results: GL browser.js 137/138 on 7d85b3d3 (tune2 check changed after: 4/4 standalone on both builds); run.js 84/84; journey diff 44/44
  (front end, intro, build, cards, ambush + ending cutscenes 0 px; rooms <= 2 levels except lantern ring-dot edges 0.3-0.4% px, max 23);
  3js0 sample 33/33 (draw calls <= 13, frame JS med 0.4-0.5 / p95 0.9-1.2 ms, alloc <= 0.27 KB/s, heap <= 32 KB).
  Canvas build browser.js 136/138 with the new tests: tune2 (fixed since) and render audit "uiB over" (intermittent, passes 2/2 alone).
- The 1 GL fail, owner decision: E4c0 phone scenes 9565 px = Chrome composites a WebGL canvas with another pixel phase than a 2D canvas at
  the phone's non-integer scale (2.81x). Control docs/3js1/compositor_control.html (same pixels, no game): desktop 0 px, phone 6748 px.
  Options: (a) keep, E4c0 phone scenes compare canvas pixels (the drawing) + report the compositor control; (b) integer CSS scale on
  screens where it fits (letterbox, smaller picture on phones).
- Open: render audit intermittent on canvas (cause not named); E4c2 entry gate intermittent (4.50 ms once on GL, 2.90 next run).
- Next (3js2, after the owner's phone pick): promote index_3js0 to index.html, full suite both runs on one commit, release (OpenGame, itch zip,
  screenshots from the exact build).

## 3js0 DONE, awaiting owner approval (2026-12-06 11:0x-11:5x): one-scene sample, the throne fight in three.js
- Sample builds/e4b/index_3js0.html sha 4c00afea190d (= 86b015cd + lib/three.min.js + GLX block + 5 shell edits); upload build still da877907.
- How: the shell already draws everything through one ctx (drawImage, fillRect, rect+fill, globalAlpha, one setTransform). GLX (block after
  the SFX block) takes that ctx's place: quads in one dynamic buffer, one three.js mesh + draw call per run of quads sharing a texture page,
  RawShaderMaterial (one program), OrthographicCamera 416 x 208 y-down, NearestFilter, NoColorSpace. Cached layer canvases re-upload only
  when drawn into (Canvas2D prototype calls bump canvas.__glxV). Sources > 1024 px split into 1024 pages (figures_baked, sprites, fx), never
  shrunk. CONFIG.GL: ON, PAGE 1024, QUADS 1024, RUNS 32, RECT_AA true, MIRROR false. Falls back to Canvas2D without THREE / WebGL2 and on file:
  (WebGL refuses file: PNGs as cross-origin; itch / OpenGame serve http). three.js r187 tree-shaken (lib/three_entry.js), 539 KB, 134 KB gz, MIT.
- Measured (tests/3js0_sample.js, http server inside; docs/3js0/): 32/32 + 5/5 (context lost/restored mid-fight), run.js 84/84.
  Same-frame diff vs a Canvas2D mirror of the same calls: build screen 0 px; throne fight mean 0.22-0.32% px differ, > 2 levels 0.09-0.15%,
  worst frame 0.5%, max 57 levels: all on lantern / tesla ring-dot edges (fractional rects; Canvas2D anti-aliases them; RECT_AA shades
  coverage in the shader; with it off: max 164, 0.6% px). Draw calls max 14 / frame (budget 500), quads <= 392, triangles <= 784.
  Frame JS med 0.6 / p95 1.1-1.3 / worst 3.3-9.8 ms vs canvas 0.4-0.5 / 1.1-2.9 / 2.5-5.0 (software GPU, CPU side only: rule 25).
  Alloc game file 0.05-0.27 KB/s (gate 1), three.min.js 0-0.19 KB/s; GL memory 47/45/1 flat; heap growth 10.6-15.3 KB / 30 s (gate 32).
- NOT run: real GPU fps (Actions billing), real phone, Firefox / WebKit, browser.js on the sample (16 pixel-reading files read a 2D canvas:
  port per screen group, never loosened), cutscenes / front end / cards measured (they draw through the same ctx; only build + throne diffed).
- Owner decides: approve the approach; ring-dot edges RECT_AA (closest to canvas, default) or hard pixel edges; then batches per screen group.

## NEXT: Three.js port (owner 2026-12-06 10:54 "open new session convert to Three.js")
- Brief: docs/THREEJS_PORT.md (Project: claude/THREEJS_PORT.md). First batch = ONE scene sample (throne fight), owner approves before
  any wider port. Reason: OpenGame's Engine filter has no Canvas / Custom option; Three.js is 76% of jam entries.

## tune2 (2026-12-06 09:xx-11:xx, owner: "Message + 3x3 outline", "Phase 3 on now, soften rest")
- Build 86b015cd3dcb: refused 3x3 tap names the 3x3 rule + grey 3x3 frame 0.6 s; phase 3 ON (HP 12); Smite 7 s from 3, Fan Red only,
  corruption x1.2 / x1.15 (those three switches still OFF). Perf gate also runs phase 3. run.js 84/84, browser.js 138/138.
- Softer content: cycle 3 still good 2.7 vs 3.9 (Smite + Corruption both at 3). Owner to decide next step. Playtest zip (86b015cd) sent.

## tune1 panel (2026-12-06 07:4x-09:0x): docs/panel/PANEL_TUNE_2026-12-06.md
- Build f3f5e080a2d3 (knobs, defaults unchanged; scene line "Pesky Rangers."). run.js 83/83. browser.js NOT yet run on it.
- Panel verdicts (owner to pick): spikes = no walls; clear message + grey 3x3 outline on a refused tap. Content = phase 3 on with HP 12;
  Smite / Fan / Corruption held for a softer pass (Smite 7 s from cycle 3, Fan Red only, corruption x1.2 / x1.15), then measure.

## ret1 (2026-12-06 00:56-02:xx, owner: Kaymuse back on her throne after each ranger, before the next build)
- Build 04fdcdedea81: 'return' scene (her throne, two lines, 6.3 s) over the victory card. run.js 83/83, browser.js 124/124.
- Playtest zip "(04fdcded).zip" sent (has fx1 too). Release still da877907 until the owner approves fx1 + ret1; then retake shots.

## fit1 + bot2 (2026-12-06 00:xx-02:xx, owner: "Patch may touch walls", "Teach bots, then measure")
- Build 3d330ec2bb67 (main pushed). FEATURES.patchWalls built but OFF: with it on, spikes place on 673/897 empty tiles (was 170) but balance
  FAILs (good 2.9, mid 1.2 clears; boss restarts mid 0.73, weak 0.45). Owner must pick a retune before it goes on.
- bot2: bots see cracks / holes / Smite / corrupted pieces. Content switches on: good 3.7 clears (< 4), mid 2.7, weak 0.2: only good misses.
- run.js 82/82; browser.js 121/123 (two VM timing gates, docs/E4_LOG.md "fit1 + bot2").

## c1 + c2 + c3 content (2026-12-05 22:0x-2026-12-06 00:xx, owner picks: corruption = most-spent type; Smite + Fan; phase 3 = Throne crumbles)
- Builds: c1 8ad30910 (Mana Corruption), c2 449212d1 (Hero Smite + Fan throw), c3 b77501694f06 (throne phase 3 crumbles). All three
  behind FEATURES switches, ALL OFF by default (manaCorruption, heroNewMoves, phase3): the shipped game plays as 2b1d5fa1 (fx1).
  run.js 81/81, browser.js TRACE 122/123 on b7750169 (the 1 = E4c0b warm gap 33.3 ms, the open item below). Details and kinds: docs/E4_LOG.md "c1", "c2", "c3".
- Before a switch goes on by default: owner plays it (needs a build with it on); perf gate with switches on (Red throne, phase 3: the
  current gate holds his HP and never reaches phase 3); a bot balance sweep past cycle 1.
- Content switches all on: balance FAILs (good 3.0, mid 1.4 clears; docs/E4_LOG.md "player report"). Next: teach tests/bot.js cracks /
  holes, re-measure, then owner picks a retune (e.g. phase 3 from cycle 2). No content-on build handed over.
- Player report (owner 23:10): spike taps refused on 81% of empty tiles ("Doesn't fit"); options asked, nothing changed.
- Open (pre-existing, shown on 8ad30910 control 2 of 3): E4c0b item 7 title warm-up "worst frame gap" (wall, limit 25 ms) fails at 33 ms
  intermittently on this 2-vCPU VM; frame callback 0.2 ms. Same class as gate3. Check unchanged.

## fx1 + gate4 (2026-12-05 20:5x-21:35, owner picks: effects hit-stop + trap fire flash; content phase 3 + Mana Corruption + Hero new moves; gate kept + CPU line)
- Build 2b1d5fa1f7e1 (main dc52dd6+): hit-stop and trap fire flash, each behind a switch, values in CONFIG. run.js 78/78, browser.js 120/120.
  Playtest zip "(2b1d5fa1).zip" + flash sample sent for OWNER APPROVAL (look + feel); not for upload until approved (then retake shots).
- gate4: browser.js prints "E4C2 CPU (reported, not gated)" per screen. Gate unchanged.
- Content: design notes docs/design/content1.md (phase 3 "He becomes you", Mana Corruption traits, Smite + Fan throw) sent for
  approval. Nothing built. Order once approved: Mana Corruption -> Hero new moves -> phase 3.
- Saws get no flash (never fire); said to owner.

## fix2 + gate3 (2026-12-05 17:18-18:4x, owner picks: "fix it, new build", headroom "1, 2 and 3", grid red line, E4c2 stalls)
- Build da8779075c05 (main 3d2e169+): 0 x 0 window keeps the last layout (no NaN stick); strip mini grid draws turret/laser/saw lines in
  UI.RAY. run.js 77/77, browser.js TRACE 119/119 (fix2_checks.js 2/2 new, 0/2 old). Zip "The Game Is Out To Get You (da877907).zip"
  sent to the owner; served-zip shots retaken (0 errors), blocked-asset runs 3/3. Owner: upload it to itch + OpenGame (replaces 7aa3004e).
- Boss measured (perf1 gate in the same suite): boss2 drawImage 151/frame of 200, alloc 0.37 KB/s; frame JS worst 2.2-5.0 ms (perf1 audit).
- gate3: E4c2 slow entry frames are the main thread off a core (wall 4.8-5.9 ms, game CPU 0.55-1.86 ms) while V8 background optimisers
  run on the 2-core box. docs/E4_LOG.md "gate3". Gate unchanged; owner decides whether to add a CPU-time gate beside it.
- Headroom: owner chose effects AND content (after the boss measure). Design note with options asked 18:4x; nothing built yet.

## fix1 (2026-12-05, owner "do it"): perf1 crash cause found and removed; test tools only, index.html unchanged (7aa3004e6601)
- Cause: tests/bot.js tryAttack divided by d = 0 when a shot sat exactly on her -> NaN input -> NaN player -> NaN aimed shot ->
  drawImage(undefined) at index.html 6170. Fixed (|| 1); chain proven by tools/probe_fix1 (exact perf1 trace reproduced). Details
  docs/E4_LOG.md "fix1".
- run.js 77/77 (new fix1 check + finite invariant in every bot run; old bot FAILs it). browser.js 117/117 with TRACE (E4d tutorial-safety
  check race fixed: time frozen between its two parts). All standalone test defaults now index.html.
- Owner decision open: real players reach NaN input only if the viewport is ever 0 x 0 (pointer math divides by cssScale). Guarding resize
  is a game change (new sha + rezip). Not done.

## perf1 (2026-12-05, owner 09:53 audit + 10:18 apply): test tools only, index.html unchanged (7aa3004e6601). Crash item: fixed in fix1
- run.js 76/76 (tighter static scan + perf1 mutation check). New tests/perf_gate_checks.js in browser.js (boss2 real play, desktop +
  phone: alloc <= 1 KB/s, 0 save/restore/text/shadow/gradient, drawImage <= 200, heap objects <= 32 KB / 30 s, pools fixed): 12/12.
- browser.js: run 1 116/117, run 2 (TRACE) 117/117. OPEN, intermittent crash: one page error in run 1, drawImage of an undefined
  sprite from the shot draw (index.html 6170, dir8 of a non-finite velocity?). Cause not found; details docs/E4_LOG.md "perf1".
  Run browser.js with TRACE=1: page errors now print with their time between the traced steps.
- Audit report and probe: claude.ai Project claude/PERF_AUDIT_2026-12-05.md, claude/tools/perf_probe.js.

## Start here
- Repo main = see git log (pushed). Build builds/e4b/index.html sha 23360094b87b (3js3, three.js; was 86b015cd3dcb (ret1, phase 3 on; corruption, Hero moves, patchWalls off; da877907 is the upload build,
  2b1d5fa1 the fx1 playtest). run.js 84/84, browser.js 138/138 on index.html (tune2; run both with NO argument now: they default to index.html and print its sha;
  builds/e4b/thronefall.html is a stale untracked copy, never test it).
- Local runs: NODE_PATH=/opt/npm-tools/node_modules PW=/opt/npm-tools/node_modules/playwright. browser.js takes ~20 min: run it in the
  background and wait for its "exit" line (a 10 min foreground call times out). One heavy job at a time (2 cores).
- Backups are untracked: recover before comparison checks: game_before_gate1.html = `git show 78eb566~1:builds/e4b/index.html`,
  game_before_it1.html = `git show 7d4db3f~1:builds/e4b/index.html`.

## Done by the owner (owner 2026-12-05 00:24: "these were done")
1. Played 7aa3004e and uploaded it to itch (Orientation Landscape). 2. OpenGame drop (release/opengame/). 3. Trailer
   (release/trailer) and YouTube Short (release/short). 4. Direction for the spare size and frame time: owner says done; the chosen
   direction was not told to this session, so ask before starting any of it.

## Measured headroom (21:54, docs/E4_LOG.md "play-time measurement", release/opengame/measure.js)
- Game JS per frame: median 0.03-0.09 ms, worst 2.2-4.1 ms; 60 fps held in build, Test on Hero, chamber 1. Chamber trace: renderer
  main thread 19.6% busy, GPU-process compositor 12.7% (software raster). NOT measured: later chambers, the boss (heaviest),
  real GPU (GitHub Actions refused on billing), real phone. Measure the boss before spending headroom on effects.

## Open
- E4c2 entry gate: over 4 ms in about 6 of 70 standalone runs (was 8 of 10); last full suite worst 2.20 ms. Residual = main-thread
  stalls (V8 code install, first-call compiles, scheduler); control page shows 7.5-8.3 ms stalls with no game. Probes now in
  tools/probe_gate/ (gate2.js = the check's flow; mkinst.py/mklite.py make instrumented copies; v8log.js + v8parse.py; ctl.js control).
- Real phone, real GPU, Firefox/WebKit: not run.

## HISTORY below (older batches). Where it disagrees with the sections above, the sections above are current.
- it1 DONE (owner 08:51): aimed-piece preview in its own line colour (FEATURES.rayPreview); no "it" in any player text (28 strings).
  run.js 75/75, browser.js 105/105 on index.html 7aa3004e. Tests default to index.html now (thronefall.html is stale: never test it).
  Project GDD copy still quotes 3 old strings (repo docs/GDD.md is current).
## Open: E4c2 entry gate still over 4 ms in about 6 of 70 standalone runs (was 8 of 10): main-thread stalls (V8 code install, first-call
##   compiles, scheduler); control page shows 7.5-8.3 ms stalls with no game. See docs/E4_LOG.md "gate1". Real phone, real GPU, Firefox/WebKit not run.
- gate1 DONE (owner 01:54): causes (a)-(f) in docs/E4_LOG.md "gate1"; run.js 74/74. Its reported browser.js 104/104 tested the stale
  thronefall.html (no argument): see the it1 correction; first real browser run on gate1 code = it1's.
  Probes (outside the repo): /home/claude/probe/gate (gate2.js, slow.js, entries2.js + mkinst.py, trace3/4.js + mklite.py, v8log.js + v8parse.py, ctl.js).
- audit2 DONE (owner 23:32): trap-aware minions (MON_AVOID 8, FEATURES.monAvoid) and slash knockback (SLASH_KB 22 px / 0.14 s, FEATURES.slashKb).
  Build d0ef05d014f4: run.js 72/72, browser.js 104/104. See docs/E4_LOG.md "audit2". Zip "The Game Is Out To Get You (d0ef05d0).zip" sent.
- audit1 DONE (owner 23:27 "16 issue, fix them"; "follow theme and player not to know the twist"): build 07febd111513, see docs/E4_LOG.md
  "audit1". run.js 71/71 (/tmp/run_final2.log), browser.js 103/104 (/tmp/br7.log); the 1 FAIL = E4c2 entry gate, first frames of entry
  0/0 at 4.70 ms (limit 4) in the full run only; standalone 3.2/3.3 ms new vs 3.5/3.5 old; it already failed before audit1 (8.0 ms once).
  Open: find what the 0/0 entry does in its first frames under load (profile first, rule 28).
- (superseded by d0ef05d0) Release zip "The Game Is Out To Get You (07febd11).zip" sent to the owner; screenshots in release/screenshots
  from the served zip (0 page errors); itch page: only 01-03 (spoiler-free); controls text made twist-safe. Owner uploads.
- Checks now run the SHIPPED settings by default (run.js freshCfg; browser.js GAME = real build). Old-rule / one-card configs only where a
  check reads them (named oldRuleCfg / oneCardCfg in run.js). Build-screen input is checked through real pointer events (tests/audit1_checks.js).

## State
- (before audit1) main = 361e0be (+ release commit): build builds/e4b/index.html sha 4440e2464edd (turn1 on top of kid1). run.js 70/70 + browser.js 94/95 on this build
  (the one: E4c2 entry gate 8.0 ms once on the splash; 3 reruns 3.3/2.9/3.7 ms pass). Earlier 3e03fa5a: 163/163.
  (this session machine, Chrome). browser.js runs its older flows on a copy with the kid1 switches off; kid_checks.js, iframe and touch checks use the real build.
- Release zip "The Game Is Out To Get You (4440e246).zip" (replaces 3e03fa5a) (index.html, assets, music) sent to the owner; screenshots in release/screenshots from the served zip
  (0 page errors; blocked ui/figures atlas fall back; itch iframe keys 2/2). Owner uploads to itch.
- GitHub Actions refused since 14:21 (billing on the private repo); public dawnpunk push refused (safety). Firefox/WebKit, real-GPU perf, real phone: not run.
- Local runs: NODE_PATH=/opt/npm-tools/node_modules PW=/opt/npm-tools/node_modules/playwright; run.js, browser.js, ci/build_jam.js <game> <out> 2.

## turn1 (owner video 21:52) in this build
- A tap on a turret/laser/saw turns it with any tool but Erase (help line); phone keeps the finger tile on it; a full room moves on only for a tap on an empty tile.

## kid1 (owner 18:13) in this build
- 3 s safe start (cycle 1 chamber 1); ranger badge on Grabbers/Herders; first-sight name banners (Shield Wall, Grabber, Herder, Imps, Holy Bonfire);
  betrayal card in up to 3 short cards (same lines); cycle-1 death card: killed by + tip + score; rising again restores the locked build.
  Switches: FEATURES safeStart sideTag seenBanner splitCards plainDeath keepBuild; SAFE_START 3.

## Done on wip-ask1 (owner 2026-12-03)
- keys1: canvas/window focus on click and load (itch iframe). ask1: confirm window on LOCK & ARM (Enter too) and TEST ON HERO.
- Touch taps on a piece the tool acts on stay on the finger tile (laser turn veered off). path1: route always shown, no gate marks,
  any trap allowed unless it blocks the route (red ghost first); climb relocation keeps the threat rule.
- ask2: both window buttons lit; arrow over Kaymuse at chamber start (youMark); font digits 0 6 9 edited (original in art/font).
- jam1: full room -> next tap moves to the next room; unopened tabs pulse; tabs show n/8; lock default SEND HIM IN from half the budget.
- jam2: LOCK & ARM pulses when nothing is left to place; msgSpent.

## Open
1. Owner: approve the kid1 look (cards, banner, badge, death card screens sent 18:5x).
2. Kid review: the dull 10 s Test on Hero is left as is (owner 18:13 did not pick a test change); chamber-1 tutorial still 6 lines (owner kept it).
3. Firefox/WebKit iframe key check on the new build, real-GPU perf, real phone: need CI.
4. itch upload of the 4440e246 zip (owner).

## Owner decisions 2026-12-03 (binding)
- Budget 60, hearts 3, BOSS_TRIES 8, fire option A, sidekicks 2/3, ORB_CHANCE 0.2, lantern cost 3, BEAT 2.4.
- Continue (12:21-12:23): only after a retaken throne; costs a quarter of banked cruelty points; saved on the device. Switch FEATURES.cont, CONT_PENALTY 0.25.
- itch page must not give away the betrayal.
- 14:28 confirm windows on LOCK & ARM / TEST ON HERO. 14:42 show only the hero path; only blocking it is refused (red); no other marks.
- 15:34 both window buttons lit; arrow over Kaymuse; font 0/6/9 legible. 16:05 lock default by spending (half), full room -> next room,
  pulse unopened tabs. 16:5x LOCK & ARM pulses when nothing is left to place.
- Earlier detail: E4f build 48bc7758 had 149/149 (run.js 64 + browser.js 85); docs/E4_LOG.md, docs/panel/PANEL_SCORE_cdbcff9b.md, GDD in the Project.

## Rules that bit
- Name the file under test: a suite run without an argument once tested a stale copy (gate1). Defaults now point at index.html.
- Cards and windows ignore input until CARD_MIN: tests wait on G.cardT >= cfg.CARD_MIN, not on a timer.
- Commit and push at the end of every batch; nothing lives only in a session clone or /tmp.
- Recover game_before_*.html from git before comparison checks. A new check must FAIL, not throw, on the old build.
- Background jobs die when a reply ends: run long checks under AskUserQuestion or wait in the foreground.
- Do not edit index.html or tests while browser.js runs (it loads modules and the game mid-run).
- Bots must be told what pulses/flashes, or they report jams the player would not have.
- Bot math gets the same zero guards as game math: a bot NaN reaches the page as a game crash (fix1). Every bot run checks finite state.
- A check that switches time back on between two steps lets real frames run in between: keep time frozen across the steps (fix1).
- Hit-stop holds room time while update() steps pass: scripts that count room steps call holdOut(core); bots skip ticks in the hold (fx1).

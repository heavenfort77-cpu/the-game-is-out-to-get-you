# AUDIT REPORT: do the checks test what is supposed to happen? (2026-12-03, brief docs/AUDIT_BRIEF.md)

Build audited: builds/e4b/index.html sha 4440e2464edd (main 6f1db09). Report only: no game or check file was changed.
Intent sources used (brief order): docs/NEXT_SESSION.md, Project GDD.md, docs/E4_LOG.md, index.html TEXT and CONFIG comments, owner words.
"Probe" = a read-only script in docs/audit/ run on the shipped build in Chrome 158 (phone 844x390 touch dpr 3, desktop 1248x624 mouse/keys).
Checks were read, not re-run (last results: run.js 70/70, browser.js 94/95, per NEXT_SESSION).

## 0. Headline

Confirmed defects on the shipped build (each against written intent; neither is caught by any check):
- **F1 (the tap issue again).** With Turret, Laser or Saw picked, your own aimed piece of ANOTHER type turns by itself:
  desktop: every mouse-over turns it one step (probe hov.js: turret dir 1 -> 2,3,0 over 3 hovers with Laser or Saw picked);
  phone: one tap turns it 2 steps (hov2.js: Laser on turret, Saw on laser, Turret on saw: 2 steps; same type or Skeleton: 1 step).
  Cause: index.html l.4436 uiGhostDir reads the ghost's facing by calling core.placeAt on the hovered tile; since turn1 (21:52)
  placeAt turns any aimed piece under any tool but Erase (l.1466), so drawing the ghost turns the piece. Intent: NEXT_SESSION turn1
  "A tap on a turret/laser/saw turns it" (one tap, one turn). Missed by: ui_checks:91 (ghost facing only on empty tiles),
  touch_checks (Laser on a laser = same type, returns early; Skeleton = not aimed, no ghost facing), run.js turn1 (core only, no ghost).
- **F2.** The Lantern button says "Lantern 2"; the game charges 3. TEXT.tools.lantern l.827 vs CONFIG.CRUELTY.lantern 3 (l.174);
  owner decision 2026-12-03 "lantern cost 3" (NEXT_SESSION). No check compares shown costs with CONFIG.CRUELTY (all other 11 match).

Systemic findings (why the tap issue keeps coming back):
- **S1. Most checks do not run the shipped settings.** Every run.js check that creates a game uses freshCfg (l.40): LEGAL_ANY off and
  the six kid1 switches off; only path1 (#66) and kid1 (#69) turn them back on. browser.js runs its main flows on a copy with kid1 off
  (l.12-13). Some browser checks switch LEGAL_ANY off to test red pieces the shipped game can no longer make (ui_checks:410, the e4d
  tutorial run behind e4d:223-230, e4e1:253 in part).
- **S2. Build input is tested below the layer where it breaks.** run.js taps call core.queueTap at exact tile centres: no touch lift,
  no keepFinger, no ghost/preview, no pointer events. F1 lives in the ghost drawing; F3-F5 and F9-F10 live in the pointer handlers.
- **S3. Each check covers the one case its batch changed.** turn1: 2 of 13 tools, turret only. touch_checks: one laser, Laser and
  Skeleton tools. jam1: empty-tile taps only. path1: the red ghost on a blocking tile, not "green everywhere else".
- **S4. The jam bots (ci/build_jam.js) count "stuck", not "did what I meant".** A wrong outcome (a piece placed under her text box,
  a turret turned twice) counts as progress, so this class of bug can never show up there.

## A. Per check

Columns: what the code asserts | intent source | aligned (yes / no / partly / unknown / n-a = technical) | what the player can do that it does not try.
"legacy" = run with LEGAL_ANY off and kid1 off (S1). Titles that claim more than the code are marked **TITLE**.

### run.js (70)
| # | check | asserts (code) | intent | aligned | not tried |
|---|---|---|---|---|---|
| 1 | static per-frame scan | regex over /\*FRAME\*/ regions: no new/[]/{}/alloc calls/DOM/audio nodes/closures/strings; >= 3 regions | owner rule 24 | yes | per-frame code outside the FRAME markers is not scanned |
| 2 | static keyed rebuilds | putImageData/getImageData/.set( in FRAME regions has a KEYED: comment within 3 lines | owner 2026-12-02 22:37 (E4_LOG l.195-197) | yes | a comment with the wrong key (rates: rebuild_checks) |
| 3 | text keys exist | every TEXT./text. key referenced exists; damage and learning names exist | Part 3 code rule "missing key fails a test" | yes | does not check that shown values are right (F2: "Lantern 2"); dynamic keys TEXT[G.buildMsg] not resolved |
| 4 | invariants in sweep | 18 bot runs (3 skills x 6 seeds, hearts refilled): tells >= 0.4 s, safe windows >= 0.5 s, hearts in range, not in wall, exit/guards, pools fixed, cruelty = placed <= budget, 2-8 pieces + layoutOk at lock | Part 3 fairness; GDD "every hit has a tell of at least 0.4 s" | yes (legacy) | shipped settings; human input (bot drives the core) |
| 5 | journey good bot | good bot reaches cycle 2 build in >= 5 of 6 | GDD Loop | yes (legacy) | shipped settings |
| 6 | chamber order | plain,remix x2, boss1, plain,remix x2, boss2 | GDD Loop 3-5 | yes | |
| 7 | combos | 12 pieces x 9 counters: good bot clears 2 of 3 seeds, hearts refilled | GDD counters; Part 3 "challenges match" | yes (legacy) | hearts are refilled, so "solvable", not "fair" |
| 8 | fuzz legal dungeons | 20 random builds: path, every piece threatens the route (red erased first), safe window | old build rule (superseded owner 14:42) | partly | builds with idle pieces, which the shipped rule allows |
| 9 | fuzz clear >= 90% | good bot clears plain+remix in 90% of the fuzz rooms | GDD | partly (same set as #8) | same |
| 10-13 | build variants | spikes only / skeletons only / turrets+pillars / skip build: good bot reaches cycle 2 in 2 of 3 | GDD | yes (legacy) | |
| 14 | hero fill tops up | empty dungeon: every room 2 legal Hero pieces, cruelty 0, card shown | GDD Hidden Hero fill | yes | |
| 15 | hero fill not mentioned | regex /fill/ absent from TEXT.help, taunt, title2, title2b only | GDD "silently topped up... revealed on the betrayal card" | **no / TITLE** | the LOCK & ARM window shows lockFill "The Hero fills those his way" (l.887) before Lock; help/taunt are not on the shipped screen (Q13) |
| 16 | hero fill 1->2, 2->none | room counts after lock | GDD | yes | |
| 17 | build rules | doorway msgArea, wall msgWall, a red turret blocks Lock, skeleton legal near route, budget at 10/room, live budget 60, msgSpent, erase refund, 8 cap msgFull, 4 pillars msgPillars | owner budget 60 (07:36); GDD 8/4; red rule superseded 14:42 | partly | red/legality parts test the removed rule; all via placeAt, no taps |
| 18 | laser across a gate legal | threat rule with LEGAL_GATES | owner 2026-12-02 00:20; CONFIG l.410 says the climb keeps the threat rule | yes (climb) | |
| 19 | weighted counters | 4 spike grids -> ispike about 5/9 | GDD counters, ADR 0001 | yes | |
| 20 | midway boss position | 4/5/6 rooms | GDD 4 | yes | |
| 21 | chamber death card | overYours card | GDD death card | yes (legacy: full card; shipped cycle 1 = plain card, kid1 #69) | |
| 22 | game over tap restarts | input.confirm (Enter) -> cycle 1 build | GDD | yes / **TITLE** (no tap is sent) | a tap; keepBuild (off here) |
| 23 | boss death restarts | at the door, full hearts, 1 death logged | GDD | yes | |
| 24 | fire tell | burns at FIRE_DELAY + FIRE_COL_TIME, tell >= 0.4 | GDD fire; option A | yes | |
| 25 | curse glyph | cursed, next hit 2 hearts, slash lifts | GDD | yes | |
| 26 | room shapes chokepoints | different shapes per cycle, >= 2 gates <= 3 wide, <= 3 tiles from floor | owner 2026-12-01 22:23 | yes | |
| 27 | mutation chokepoint | old Hall/Island/Split fail | same | yes | |
| 28 | build screen gate marks | core markGates groups = chokepoint count | owner 14:42 "gate marks are clutter: off" (CONFIG BUILD_GATES false) | **no / TITLE** | the marks are not drawn in the shipped game; what is drawn is not checked |
| 29 | one route per room | 0 loops, 0 islands, square <= 3 | owner 01:12 | yes | |
| 30 | mutation one-route | removed shapes fail | owner 01:12 | yes | |
| 31 | pillar rule | walling pillar -> msgWallIn; free pillar accepted (placeAt) | owner 01:12 | yes | taps |
| 32 | pop-up >= 3 tiles | moved >= MOVE_MIN, legal, none dropped | CONFIG MOVE_MIN owner 2026-12-01 21:29; GDD | yes | |
| 33 | pop-up on path | >= 70% on route | GDD "preferring your path" | unknown (70% is the test's number) | |
| 34 | crusader | 2 blocks break shield | GDD | yes | |
| 35 | Test on Hero | dummy walks, >= 1 hit, card count, same build back | GDD Test on Hero | yes | the window (ask1 #65); stopping early (Q11) |
| 36 | hazards hurt monsters | every hazard hurts, about 0.6 s | GDD | yes | |
| 37 | hazard kills count | guard burned, exit opens, orb | GDD | yes | |
| 38-39 | map flags + mutation | 16-bit round trip | none (technical) | n-a | |
| 40 | rangers | order, colours, card lines | GDD Story; panel m5 | yes (legacy cards) | split cards (kid1 #69) |
| 41-42 | learning | credit rules, bag 2:1:1:2:1, cap 4; real launch/shove | GDD Learning | yes | |
| 43 | ending | GO ON / END HERE by 1/2, arrows, Enter, tap; off-button tap keeps the card | GDD 6 | yes | Space / E |
| 44 | brutal | cycle 6 values, new run restores | GDD 8 | yes | |
| 45-47 | sidekicks | bag, presence, wall/grabber/herder behaviour; heavy dungeons passable; switch off | GDD; owner 09:35 2/3 | yes | |
| 48 | imps | hidden while building, revealed, counts, tells | GDD | yes | |
| 49 | signature traps | own trap only, shapes, tells, safe window | GDD (owner 2026-12-01 21:20) | yes | |
| 50 | boss fights with rangers | colours, sidekicks, signature; good bot wins | GDD | yes | |
| 51 | bosses 7c | 3 hearts +1 at door, arena pieces, double dash | GDD; owner 07:37 hearts 3 | yes | |
| 52 | chambers 7c | tempo, exit on the beat, pincer | GDD | yes | |
| 53 | meta greed + pact | greed marbles, pact card, reveal, new run clears | GDD | yes | |
| 54 | Red strongest | HP and dashes | GDD | yes | |
| 55 | death card 8a | tips, lines, tally | GDD death card | yes (legacy full card) | |
| 56 | pause stops time | room clock and shots frozen | owner rule 26 | yes | pause button tap; resume by tap / Esc (TEXT.paused) |
| 57-58 | mutation monitors | 0.2 s tell caught; no safe window caught | Part 3 "mutation-test the monitor" | yes | |
| 59 | first betrayal greed line | no false "last climb" line | panel M1, owner 08:38 | yes | |
| 60 | boss tries / bone / weak blade | BOSS_TRIES deaths end the run; lines | owner 10:30-10:48 | yes | the value 8 itself (uses CONFIG) |
| 61 | E4b3 build messages | wall/doorway messages on all shapes (placeAt); msgFixRed contains "turn"; red turret -> Lock/Test off | panel M2/M3/m1 (owner-delegated 13:37) | partly | msgFixRed and red pieces cannot happen in the shipped game (LEGAL_ANY) |
| 62 | balance targets | 216 seeds via balance.js within the GDD bands | owner 2026-12-01 22:50 | yes | |
| 63 | E4e1 safe spawns | 0 spawns on hazard tiles | owner 00:42 | yes | |
| 64 | continue | throne point, cost, NEW RUN, title resume, malformed saves, switch | owner 12:21-12:23 | yes | |
| 65 | ask1 | lock tap -> window on KEEP BUILDING, lines; Enter back; Esc back; Enter opens it; 1+Enter locks; Test tap -> START; Enter tests; switch off | owner 14:28 | yes | TEST window Esc/BACK; Space/E on windows; taps outside buttons; phone |
| 66 | path1 | idle spike ok, Lock/Test open; blocking pillar/turret ghost red + refused; no red tutorial piece; climb pieces threaten | owner 14:42 | partly | "only flash red if it blocks route": ghost is also red on full room, budget, wall, occupied (Q6) |
| 67 | jam1 | full room: empty-tile tap -> next room + msgNextRoom; all full -> msgAllFull; roomSeen; lock default at half | owner 16:05 | yes | taps on pieces/pillars (msgFull even when all full, Q7); red ghost (Q6); phone lift |
| 68 | jam2 | lockNudge and msgSpent / msgBudget (placeAt) | owner 16:5x | yes | the pulse is drawn |
| 69 | kid1 | safe start, split cards, banner, plain death card, rebuild | owner 18:13 | yes | |
| 70 | turn1 | core tap: Skeleton picked turns a turret 1 step; full room + Spike picked turns it, no jump; empty tile moves on; Erase removes | owner video 21:52 | partly / **TITLE** ("whatever tool": 2 of 13 tried) | Laser/Saw/Turret/Pillar picked; lasers and saws; the ghost (F1) |

### browser.js own checks (19)
| check | asserts | intent | aligned | not tried |
|---|---|---|---|---|
| desktop mouse places pieces + pillar | mouse at tile centres on a legacy copy | GDD Controls | yes | right click (Q10); press here, release there (Q9); hover over own aimed piece (F1) |
| desktop LOCK window | KEEP BUILDING; Enter back; 1+Enter locks | owner 14:28/16:05 | yes | |
| D moves / P pauses | x grows / room clock frozen | owner 23:12 | yes | resume by P, Esc, tap |
| desktop flow 8x | bot plays to cycle 2, no errors | GDD | yes (legacy copy) | |
| heaviest scene draws, heap | < 400 draws; heap < 256 KB | owner 24/32 | yes (software GPU, counts only) | real GPU (not run) |
| E4a art heavy / atlases / figures | loaded, sprites drawn | E4 plan | yes | |
| E4a switch off = old pixels; atlas blocked | pixel equality; fallback playable | Part 3 QA | n-a / yes | |
| betrayal card fit (cycle 6) | lines < 410 px, inside | E4b3 m5 | yes (legacy, splitCards off) | |
| phone 2 tars per room | taps 18 px below tile centre land on it | CONFIG TOUCH_LIFT | yes | |
| phone lock, card, SLASH, DASH | discs fire | GDD | yes | |
| phone 44 CSS px | hard-coded sizes x scale | Part 3 "44 px targets" | yes (constants, not drawn layout; ui_checks:153 uses the hook) | |
| portrait | pauses, asks to turn | GDD landscape | yes | |
| Red END HERE tap | end card | GDD 6 | yes | |
| no page errors | none in any run | QA | yes | |

### Modules required by browser.js (76)
| module | checks | what they assert, in short | notes |
|---|---|---|---|
| ui_checks | 11 | UI build draw 1/frame; preview = markThreat and ghost facing on **empty** tiles; switch-off pixels; 44 px by hook; font/UI atlas blocked -> old screen; 0 semi-transparent px; pixelfx; HUD labels fit; banner row; red Test slab (LEGAL_ANY off); heaviest < 400 | preview check misses F1; red Test check tests a removed rule |
| e4c0_checks (via ui_checks) | 8 | render on change; same pixels as before E4c0; no stale cache (40 edits, hover...); warm-up; frame cap equal state; card fit; phone centre taps on TEST / LOCK open windows and first button works; font blocked | aligned (owner perf rules, E4c0 lead) |
| keys_checks | 1 | room edges: Space dash, E slash, J nothing, Shift/K dash, click slash, Esc pause; card Space/Enter confirm | owner 23:12 / 23:41; edges only, not effects; no build-screen keys |
| e4c2_checks | 12 | new player keyboard path; returning skip < 1.5 s; options volume saved; music dB; menu redraws; credits fit; climb music/pause/hidden; entry gate; phone front end taps; storage blocked; missing files; sub-path music | aligned; desktop **mouse** through the menu not tried; the one FAIL of 94/95 is its entry gate (8.0 ms once, NEXT_SESSION) |
| e4d_checks | 14 | tutorial text verbatim + fit; each line flashes its target; a line moves on with its action or tap/Enter, Enter never locks (desktop); chamber holds time; no heart lost; TUT.SAFE on/off; red line skipped + phone stick/SLASH flash; returning skip; ambush map, scripts, skip; ending; entry gate | **TITLE**: "J" in the title, the code presses E (owner 23:41); no phone build-line run; a tap on her box (F3) not tried |
| e4e1_checks | 9 | Test on Hero has no climb HUD; guard banner and line; returning player; MIN_SHOW; her box clears the target and the tabs; pause bar names Esc and P (text only); THE END one prompt; http 0 failures | the box sits over the grid by design: F3 |
| sfx_checks | 6 | every sound plays; quiet room silent; one strike per beat; only BufferSources; paused silent; effects volume saved | aligned (audio rules) |
| render_audit / rebuild | 1 / 1 | no canvas repainted unseen; rebuild rates at or under content rate | owner 22:37 | |
| cont_checks | 3 | keyboard resume paid/free/NEW RUN; phone NEW RUN tap; malformed save, buttons drawn | owner 12:21-12:23 | |
| iframe_checks | 2 | keys reach the game after one click (Chromium); Enter leaves the title | keys1 (tester 2026-12-03) | Firefox/WebKit only in ci/iframe_keys.js (CI refused, not run on 4440e246) |
| touch_checks | 4 | phone: laser + Skeleton turns it; laser + Laser turns it; Erase removes (laser); empty floor places one tile up | ask1 14:31, turn1 21:52 | **TITLE** "a piece with Erase" (laser only); turret/saw, other tools, full room, wall above, non-aimed pieces (Q4) untried |
| kid_checks | 3 | shipped settings on phone: split cards, safe start, banner, plain death card, rebuild | owner 18:13 | |
| e4c0b_checks | 1 | worst frame < LIMIT on build and room entries | perf rules | |

### ci/
- build_jam.js: no pass/fail; reports jams (6+ actions with no progress). Cannot see wrong outcomes (S4).
- iframe_keys.js: gates B (5/5 keys after a click) and C (Enter leaves the title) on Chromium, Firefox, WebKit. Needs CI (refused since 14:21).

## B. Build screen input matrix (shipped settings)
States not split out behave the same (code read: buildTap l.1544, placeAt l.1456, hover l.1567, liftY l.5422, keepFinger l.5431, update l.2593).

| target / state | phone touch | desktop mouse / keys | written intent | covered by |
|---|---|---|---|---|
| empty floor, room not full | places one tile above the finger (ghost there) | places on the tile | GDD Controls; CONFIG TOUCH_LIFT | touch_checks, browser desktop, run.js (core) |
| empty floor, top row | finger on row 1 or row 2 both place on row 1 (probe P5) | on the tile | E4c0 lead decision (E4_LOG l.104), not owner | none: Q14 |
| empty floor, lifted tile is wall | stays on the finger tile | n-a | ask1 code comment (lead) | none |
| wall / doorway | msgWall / msgArea | same | panel M3 | run.js #61 (core) |
| 3x3 piece touching a wall or doorway | "Something is already there." on an empty room (probe p1, x 120-240) | same | none | none: Q8 |
| own turret/laser/saw, same tool | turns 1 step | turns 1 step | turn1 | touch_checks, run.js #70 |
| own aimed piece, another aimed tool | **turns 2 steps per tap** | **turns on every hover** | turn1 (one tap, one turn) | none: F1 |
| own aimed piece, Pillar or a non-aimed tool | turns 1 step (probe P3) | turns 1 step | turn1 "any tool but Erase" | Skeleton only (touch, run.js) |
| own non-aimed piece (Skeleton...), any tool but Erase | acts on the tile ABOVE: "That's a wall." or a piece placed above (probe P2b) | msgOccupied / msgFull | none for taps on own non-aimed pieces | none: Q4 |
| own piece, Erase | removes it (finger tile) | removes it | GDD erase | touch_checks (laser only) |
| pillar, Erase / other tool | removes / msgOccupied or msgFull | same | GDD | run.js #17 (core) |
| any piece, room full | aimed: turns; others: msgFull | same | turn1 | run.js #70 (turret) |
| empty floor, room full | ghost **red**, tap moves to next room (probe P6) | same | jam1 16:05; path1 14:42 "only flash red if it blocks route" | run.js #67 (core, no ghost): Q6 |
| piece/pillar, every room full | msgFull "Tap another Room up top" (probe P7) | same | jam1 says msgAllFull | none: Q7 |
| empty floor, cruelty spent | msgSpent | same | jam2 | run.js #68 (core) |
| room tab / category / tool buttons | switch (no lift) | switch | GDD Controls | browser desktop + phone, e4d (tab) |
| keys 1-4 / 5 / 6 / 7-9 | n-a | tool in category / Pillar / Erase / category (probe D4) | GDD Controls | key 8 only (e4d): gap |
| Esc, P, Space, E on build | n-a | nothing (probe D4) | GDD: P/Esc pause in the climb only | none (consistent) |
| Enter | n-a | opens LOCK window; while her line is up only moves her on | owner 14:28; E4d | run.js #65, e4d |
| LOCK & ARM / TEST ON HERO | opens window (no lift) | opens window | owner 14:28 | e4c0 phone, browser desktop, #65 |
| press on one thing, release on another | (lift follows finger) | action happens where released: LOCK->floor places a piece, floor->LOCK opens window (D1, D2) | none | none: Q9 |
| right click | n-a | places a piece; browser menu not suppressed (D3) | none | none: Q10 |
| touch cancelled by the phone | places a piece like a lift-off (p4.js) | n-a | none | none: Q5 |
| her line up (lines 1-8), tap on her box | moves her on AND acts under the box: Skeleton placed at 14,7 on line 1 (p1.js) | same (msgWall/msgArea there) | E4_PLAN: "advances on tap / Enter, or when the player does the thing" (team assumption told to owner 11:28) | none: Q3 |
| her line up, tap elsewhere | does its job and moves her on | same; Enter only moves her on | same | e4d (desktop only) |
| her line 4 (red frame) | never shows (no red pieces since 14:42) | same | owner 14:42 | run.js #66 |
| window open: buttons / outside / Enter / Space / E / 1,2 / arrows / Esc,P | tap button acts; outside nothing | Enter/Space/E confirm the lit choice (Space locks at half spent, D6b); 1/2/arrows pick; Esc/P = back | owner 14:28, 16:05, 23:12 (Space confirms on cards) | #65: Enter, Esc, 1 (lock); Space/E, TEST-window Esc untested |
| Test on Hero running | tap ends it | click/Enter/Space/E end it; Esc/P/digits nothing (D5) | none ("You come back here after.") | none: Q11 |

## C. Climb, cards, front end, continue (short)
- Climb keys and touch: covered as edges (keys_checks) and by D/P/SLASH/DASH taps (browser). Not tried: pause button tap, resume by tap/Esc,
  phone disc taps while her chamber line is up (all taps go to her line, l.5456), safe start on phone beyond one hurt() call.
- Cards and windows: ending, pact and continue covered (run.js #43 #53 #64, cont_checks). Not tried: Space/E on choice cards, arrows on the lock window.
- Front end: keyboard and phone covered (e4c2). Desktop mouse through splash/menu: no check.

## D. Written intent that no check tests
1. Lantern costs 3 (owner 2026-12-03) but the button says 2 (F2).
2. youMark arrow over Kaymuse (owner 15:34); both window buttons lit (15:34); font digits 0/6/9 (15:34): nothing checks the drawing.
3. Unopened tab pulse and "n/8" on tabs (16:05); LOCK & ARM pulse (16:5x): only the flags (roomSeen, lockNudge) are checked.
4. kid1 ranger badge on Grabbers/Herders (sideTag): no check.
5. Owner 14:42 "show only the hero path": route always drawn, no gate marks; no check of what is drawn (#28 checks the opposite).
6. TEXT.help "Tap: place. Tap turret/laser/saw: turn." is drawn only on the fallback build screen (l.5697, when the font/UI atlas fails);
   the shipped screen has no line about turning (TEXT l.824 comment: panel 2026-12-02 13:37 kept help off). turn1 cites it as intent (Q12).
7. TEXT.paused "(tap, P or Esc to resume)": only the text is checked (e4e1:262), not that tap/Esc resume.
8. msgFull "Tap another Room up top": shown even when every room is full (Q7).
9. Owner values pinned by a check: budget 60, hearts 3, CONT_PENALTY 0.25 (via fixed numbers). Not pinned: BOSS_TRIES 8, ORB_CHANCE 0.2,
   BEAT 2.4, sidekicks 2/3, lantern 3 (checks read CONFIG, so a changed value still passes).
10. "itch page must not give away the betrayal" (owner 2026-12-03): no check of the store text.
11. GDD is older than the code: Controls (Slash J/Space, "Enter locks"), gate marks, red pieces, shape list, "Soul Lantern 2",
    turning "when tapped again" (Q15).

## E. Questions for the owner
1. Build: with Laser, Saw or Turret picked, your own aimed piece of another type turns when the mouse passes over it, and turns 2 steps per phone tap. May I fix it so a hover never turns and one tap turns one step?
2. Build: Lantern button shows 2, the game charges 3 (your decision). Change the button to 3?
3. Build, her tutorial line up: a tap on her text box also acts on what is under it (it placed a Skeleton). Should a tap on her box only move her on?
4. Build, phone: a tap on your own Skeleton/Tar/Spikes/other non-aimed piece acts one tile above it (can say "That's a wall"). Should it act on the tapped piece's tile?
5. Build, phone: when the phone cancels a touch (edge swipe, notification pull), a piece is placed. Should a cancelled touch do nothing?
6. Build, full room: the ghost on empty floor is red but the tap moves you to the next room. Your 14:42 words: "only flash red on trap if it block route". Which cases should show red: only blocking, or also full room, over budget, wall, occupied, Erase on empty floor?
7. Build, every room full: a tap on a piece or pillar says "Full! 8 pieces max. Tap another Room up top." Say "Every room is full. Time to LOCK & ARM." there too?
8. Build, empty room: Spikes/Tar/Glyph next to a wall or doorway says "Something is already there." Want a different line?
9. Build, desktop: press on LOCK & ARM and release on the grid places a piece; press on the grid and release on LOCK & ARM opens the window. Should press and release have to be on the same thing?
10. Build, desktop right click: places a piece and opens the browser menu. Should right click do nothing?
11. Test on Hero running: tap, click, Enter, Space, E stop it; Esc and P do nothing; nothing on screen says how to stop. Is that what you want?
12. Build: the shipped screen has no line saying how to turn turrets/lasers/saws (the help line shows only when the art fails to load). Show one? Where?
13. LOCK & ARM window: "Under 2 pieces: Room 1, 2. The Hero fills those his way." The GDD says the fill is secret until the betrayal card. Keep the line?
14. Build, phone top row: a finger on row 1 or row 2 both place on row 1 (lead decision). OK?
15. GDD: update its Controls and Build sections to your decisions of 2026-12-02/03 (E slash, Space dash, Enter opens the window, no gate marks, no red pieces, 7 new shapes, Lantern 3, any tool turns)?
16. Checks: switch run.js and browser.js to the shipped settings by default and keep the old-rule runs only where you still want them (they test red pieces you removed at 14:42)?

## Probes (docs/audit/, read-only, run on index.html 4440e2464edd)
NODE_PATH=/opt/npm-tools/node_modules PW=/opt/npm-tools/node_modules/playwright node docs/audit/<probe> builds/e4b/index.html
- probe.js: P2-P7 phone, D1-D6 desktop (its P1 tutorial step crashes under __noFrontEnd: her lines are prepared only by the front end; use p1.js).
- p1.js (BX=x TOOL=t): her box tap, phone and desktop, front end on over http. p4.js: pointercancel. hov.js: desktop hover. hov2.js: phone single tap per tool.

# fp2: the panel's points 2, 3, 6, 7, 8 and no build after a death (2026-12-10)

Owner 2026-12-10 10:28 "agree" (samples 2, 6, 7 approved; 3 and 8 as described), 10:29 "if fail, should not go back to building".
Branch vfx1, game 9c3ca75f3f96. Each item has a FEATURES switch; tests/fp2_checks.js (logic) and tests/fp2_browser_checks.js (pictures)
run each on and off (off must fail). Picture sheet: changes.png.

| Item | Cause | Removed by | Switch |
|---|---|---|---|
| Bug: throne holes drawn over Kaymuse and the Hero (vfx1 only) | tellTop moved crumbleTiles into the tell pass, after the characters | holes in the floor pass (pitHoles), cracks stay with the tells | pits |
| 7 black squares | a plain rect per fallen tile; warning outline #07050a on a dark floor | slab edge, pit, embers; amber cracks (ART.PIT) | pits |
| 6 too dark | LIGHT.DARK_A 0.38 over dark tiles | DARK_A 0.2, R_YOU 46, each floor tile lifted as it is laid (ART.LIFT), her rim always | brightRooms, youRim |
| 2 revenge told, not shown | the win scene began with her seated | script 'retake' in ambush_scripts.json (steps kayat, kaysit, throw; effects cutslash, window); suit and name = the beaten ranger | revenge |
| 3 Cruelty = slash hidden | no line said so before a lost boss | her line on the first slash that lands in cycle 1; "Slash x2.1" in the info box from cycle 2 | cruelBark |
| 8 cycle 2 feels the same | nothing remembers her | a stain where she died (last 8, until the title) and her line as she passes | ages |
| death led to the build screen | REBUILD and CONTINUE opened it | RISE AGAIN = chamber 1, same dungeon, any cycle; GIVE UP = title | noRebuild |

Point 5 (the climb doesn't build) was withdrawn: survivor bias (claude/PANEL_LACKING_2026-12-10.md in the Project).

Assumed, owner to say if wrong: RISE AGAIN past a retaken throne still costs a quarter of the cruelty points (owner 2026-12-03). After a page
reload the dungeon is not saved, so the title's CONTINUE still opens that cycle's build.

Checks changed because the game changed on purpose: continue, learning, brutal (the new run is GIVE UP, then Enter on the title), f1 riseAgain
(REBUILD is noRebuild's off state), kid1, f1 rim, c3 (pits, amber), ret1 and VFX3 (the 'retake' scene), b2 / VFX1 / ART2 (the lighter room).

## Results on 9c3ca75f3f96, one round
- run.js 108 of 109 (balance only: good 1.9 / mid 1.1 / weak 0.2 wins per 12, the same as before the batch). browser.js part 1 105 of 105,
  part 2 121 of 121. Before that round: part 1 104 of 105 (E4c2 entry gate 4.9 ms once; 3 reruns 1.8-2.5 ms, the old build 2.0-3.3) and
  part 2 115 of 121 (2 game faults fixed: the lift also lit the wall face and the gate's glow; 4 checks brought up to the new look).
- Real GPU (perf-gpu run 57): throne fight 59.9-60 fps, p95 17.7-18.9 ms, worst 21-59 ms; blank pages 56.7-60 fps. Phase 3 and the revenge
  scene are not in that run.
- Not run: a real phone.

# fp3: more where she died (owner 2026-12-10 12:27 "have more"), game b00b65147dd7
- 45 remarks (TEXT.ages): what killed her first, then once / {n} deaths / an earlier cycle; none twice until all are said; one per stained
  chamber per visit. No game random number is drawn, so the climb plays the same (balance identical).
- Remains by killer: blood and horn / scorch and cape scrap / burnt ring and tiara / curse and fang; more from the 2nd and 3rd death; a tally.

# T1 VFX passes 1-3 (2026-12-09): samples on branch vfx1, waiting for owner approval

Plan line (NEXT_SESSION, approved T1 order): "VFX passes in order: tells above decoration, betrayal throw / pit fall, throne retake".
No written spec existed beyond those names; the team's reading is below (owner to confirm on the samples).
Game builds/e4b/index.html 33972ccc83b6 on branch vfx1 (main still c2b696f7). Backup builds/e4b/game_before_vfx1.html (= c2b696f7, untracked).

## Pass 1: tells above decoration (FEATURES.tellTop)
- Cause (probe tools/vfx1/tells_probe.js + tell_contrast.py, chamber 1, spike grid injected, clock frozen in beat A's warning): the
  decoration layers drawn after every tell in drawRoomArt (light pool DARK_A 0.38, embers, chamber grade 9%) cut the warn dots' contrast
  to 42-46% of undecorated (runs p0, p2, p3).
- Removed by: a tell pass after the grade. tellPh 1 = main pass skips warn states, 2 = tell pass draws only them: spike A/B warn (incl.
  corrupted), ring warn, jet / rod / riptide / gust warn, turret wind-up sprite, laser warn line, tesla charge ring, Skeleton and Herder
  aim marks, his dash line, Smite frame, cracking tiles. Strikes, figures and pieces stay under the decoration (look unchanged).
- Proof: 96-97% of undecorated contrast kept (p3: 7.58 bare / 3.22 under / 7.25 above); draws per frame equal (47 = 47, 38 = 38).
- Side effect (owner to see): a warn tile is now drawn over a figure standing on it (the dots show on her feet).

## Pass 2: betrayal throw / pit fall (FEATURES.throwFx), every ambush script
- Throw (slide / arc only, not float / wander / walk / jump): 2 afterimages 0.12 s apart (near = her frame, far = dark silhouette, both
  every other pixel); dust puff where the throw starts.
- Trapdoor: leaves swing to the hinges over 0.17 s with a rim of dust; the pit "gulps" (dark dotted ring out over the floor) as she sinks
  past the lip; it shuts with a 1 px thud (one 1/12 s picture) and dust on the lip.
- Pixels go into the scene buffer inside scPaint (repainted only on the 12 fps key): no per-frame cost. Values: CONFIG.SCENE.FX_*.

## Pass 3: throne retake (FEATURES.retakeFx), the 'return' scene
- Crimson ring out from the throne (white > crimson > dithered dark, 0.8 s), the 4 torches flare 4 rows taller (1.4 s), 16 embers rise
  off the dais (one every 0.14 s, 2.2 s life).

## Checks
- New tests/vfx1_browser_checks.js (in browser.js): VFX1 contrast >= 90% with the switch, < 70% without, same draws; VFX2 / VFX3 frame
  pixels differ in each effect's region at its time and not elsewhere. On 33972ccc: 3 of 3. On game_before_vfx1: 0 of 3.
- tests/cmp_copy.js spawnOff switches tellTop / throwFx / retakeFx off (FEATURES line start updated; throws if it changes again).
- run.js on 33972ccc: 99/100 (the 1 = balance, owner-accepted; numbers equal to c2b696f7). perf gate standalone 24/24.
- NOT run yet: full browser.js (waits for the owner's approval so it runs once on the final values).

## Samples (play size, desktop 3x)
vfx1_tells_before_after.png (top: today, bottom: tellTop), vfx2_throw_fall_blue.gif, vfx2_throw_fall_yellow.gif (cropped to the dais),
vfx3_throne_retake.gif. Tools: tools/vfx1/scene_frames.js (one PNG per 1/12 s of a scene).

## After approval
Value changes go in CONFIG.SCENE.FX_* only; then browser.js once on the final commit, merge vfx1 to main, playtest zip + play_check +
journeys, handoff.

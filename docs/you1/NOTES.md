# you1 (owner 2026-12-11): Kaymuse's light (owner's pick), a click slashes toward the mouse

Branch `you1` off main (77c23a5). Game 7ca630cafbd9. Merged to main (owner 2026-12-11 "yes"). Switches: youLight, clickAim (both on).

## 1a. Her light, as built (owner picked 1 LIGHT; RIM and TAG removed, their code is in commit be5d974)
CONFIG.YOU_LIGHT. A 58 x 50 px pool of pale light on the floor round her, in every chamber and the throne room, not in Test on Hero.
Changed from the sample, for fairness: the pool lies under every trap. The traps painted into the floor (idle spikes, tar, vines, glyphs, vents) are laid
again over it, the throne's pits and his corruption are drawn after it: what can hurt her looks exactly as without the light (artYouLight, HAZ_LAID).
Tests: tests/you1_browser_checks.js: floor lit 2.14 : 1, her cloak 1.89 : 1 against it (switch off 1.13); 9 of 9 painted traps unchanged (0 of 9 without
the re-laying). Check changed on purpose: fp2 pits finds her own pixels with her light off (the lit floor counted as her), then judges with it on.

## 1b. The sample, docs/you1/sample_you1.png (chamber 1 entry, desktop 1280 x 720 and phone landscape 844 x 390)
Her art is untouched.
Contrast against the floor beside her (WCAG ratio of median luminance; the same on both sizes):

| Look | Cloak : floor | Outline : floor | Pixels of her and her outline at 3:1 or more |
|---|---|---|---|
| Now | 1.20 | 9.3 | 131 (17%) |
| 1 LIGHT (pale light on the floor round her, always) | 1.71 | 4.5 | 91 (12%); the lit floor is 2.1 against the dark floor |
| 2 RIM (pale outline twice as thick, violet line outside, always) | 1.20 | 9.3 | 309 (40%) |
| 3 TAG (gold YOU tag in place of the small red arrow, first 3 s and while her lines hold the game) | 1.20 | 9.3 | 131 (17%); the tag is 5.6 |

A blue sidekick is 2.4 against the same floor. Cause of "which one is me?": her cloak is the floor's colour, only a 1 px outline shows; the arrow over
her is the red of the imps. LIGHT helps the cloak and weakens the outline.
Again (be5d974): tools/you1/cap.js (SEED=23 TUT=1 node tools/you1/cap.js index.html <out> 0 A B C, from builds/e4b), meas.py, sheet.py.

## 2. Click slashes toward the pointer (clickAim)
- onDown (mouse only) gives the core the clicked room point with the press (input.aim, ax, ay). The point stays with the press through hit-stop (G.hsAim)
  and the input buffer (p.aimNext, aimX, aimY). aimSlash, at the step the slash starts, turns it into a direction from where she stands; held for that slash.
- Used by the hit arc, the crusader's push-back, Spikes and Laser powers, her sprite and the slash picture. Standing still she also turns to it; walking she
  keeps walking. A click within 4 px of her (AIM_MIN): the way she faces. A dash still goes the way she faces or walks.
- E, touch and pen: the way she faces, as before; the last press wins.
- tests/you1_checks.js (run.js, 2 checks): 240 presses, 24 directions, standing, walking, early, in hit-stop, charmed, on a live minion; switch off: 186 fail.
  120 E / touch presses the same with the switch on and off. tests/you1_browser_checks.js (browser.js part 2): a real mouse, two window shapes.

## Checked, game 7ca630cafbd9
- run.js 124/125: balance only (known).
- browser.js part 1 105/105, part 2 135/135.
- VFX1 tellTop fails in about 1 room of 110 (its dungeon is random): main's build ccf905ead64c fails in the same room (seed 25) with the same numbers
  (84%), so not this batch. Open.
- Not run: real phone, a human player, real-GPU speed, blind testers.

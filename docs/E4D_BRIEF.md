# E4c-T + E4d brief: tutorial, ambush scenes, ending, all approved last session (one writer, starts after E4c2)
Nothing here is new design. Put the approved content into the game exactly as written. Game file: /home/claude/work/e4b/thronefall.html (back it up as game_before_E4d.html first).

## 1. Tutorial (E4c-T, owner 11:27; lines approved 12:09)
Kaymuse talks to herself. The button or area she names flashes yellow: a heroWarn #fff2a8 frame at 6 Hz, like the other warnings, until she moves on.
- Plays once for a new player; a returning player skips it like the intro (flag in try/catch).
- Each line advances on tap or Enter, or when the player does the thing she asked.
- On desktop, the key she names flashes as a key cap where the touch button would be.
- Every line is a TEXT key, verbatim.
- [flashes] marks what flashes:

Build screen (after her intro line):
1. [room tabs] "Four rooms. Four chances for the Hero to trip on something I paid for."
2. [Kaymuse / Myst / Tech tabs] "Spikes, minions, machines. Pick one. Choice is an illusion, but go on."
3. [the route on the grid] "He walks this line. Put pain on it. Anywhere else is interior decorating."
4. [a red-framed piece] "Red frame: it threatens nothing. Like my last three Heroes."
5. [cruelty bar] "Cruelty has a budget. I'm evil, not made of money."
6. [pattern strip] "The tiles flash where it hurts. Memorise them. Someone will need to."
7. [Test on Hero] "Test it on a dummy Hero. He won't complain. The real one never shuts up."
8. [Lock & Arm] "Lock and Arm. Then he arrives, and everything goes perfectly. Ha."

First chamber:
9. [move stick / WASD] "My own dungeon. Fine. I'll walk."
10. [SLASH] "Slash. Works on minions, projectile and my last shred of dignity."
11. [DASH] "Dash through the worst of it. Gracefully. Mostly."
12. [the bonfire behind her] "The fire doesn't care who built the place. Neither do I. Keep moving."
13. [the exit stairs] "The door opens on the beat. Miss it, wait for the next one. Story of my life."

Line 4 needs a red piece on screen; if there is none, it flashes the legend or skips. Say which.
The first chamber's game time is held while a line is up, so the fire never advances during a tutorial line (fairness).

## 2. Ambush scenes (E4d, approved 10:35 / 10:41 / 10:45 / 10:51)
- **Data:** /home/claude/work/e4b/assets/scene/ambush_scripts.json, made by /home/claude/art9/scene/ambush.py. It holds 13 scripts, cycle_script, self_rotation, captions and config. Read the field names there.
- **Reference:** /home/claude/art9/scene/ambush_player_ref.py holds the approved preview player verbatim (every effect's maths, the motion rules and the draw order). Re-implement it in JS on game time.
  - Step kinds: walk, run, say, effect, hit, slide, arc, float, wander, kaywalk, stand, trap, drop, jump, sit, face, caption, gem, lever, bubble, dazed, kaylook, push, fade, cut, hold.
  - Effects: riptide, charge, lightning, vines, throneVines, shake, flash, jets, jettell, yank, charm.
- **Where they play:** in place of the betrayal card's opening lines, after Lock & Arm, in the throne room (assets/scene/throne_room.png).
- **Sprites:**
  - Kaymuse seated: kaymuse_sit.png.
  - Kaymuse standing and walking: the game's figures.
  - Kaymuse's hit flash: the approved HIT colours, 12 Hz.
  - Ranger: the game's ranger figure, recoloured per suit; multiverse visor colours from MV_VISOR.
  - Seated ranger: assets/scene/ranger_sit.png (being rendered now).
- **Timing:** scripts run on game time in fixed steps. They're skippable after first view, and tap or Enter advances.
- **Cycle mapping:** cycle_script for cycles 1-9; self_rotation[(cycle-10)%3] from cycle 10.
- **After the scene:** the existing betrayal card keeps its learned and greed lines after the scene's caption.

## 3. Ending (E4d)
- Plays the "ending" script when the player declines GO ON after Red. That's her monologue: push-in 1 -> 2x over 20 s, a stepped fade in 8 steps from 11 s, and a cut at 21.8 s mid-word.
- Then the final score card, as today.

## Rules
The same as E4C2_BRIEF.md "## Rules". Also:
- Scene-owned state (dialogue, timers, effects) is cleared in the function that changes scene.
- Redraw-on-change holds outside the animated scene.
- The item 7 gate (entry frames under 4 ms) holds, and gains the ambush and ending entries.

## Checks to add (each must fail cleanly on game_before_E4d.html)
- **Tutorial:**
  - all 13 TEXT keys exist and fit;
  - each line flashes its named target (rect check);
  - it advances on the action;
  - a returning player skips it;
  - the fire doesn't advance while a line is up.
- **Ambush:**
  - each of the 13 scripts plays to its caption with 0 errors, under a time-scale hook;
  - its cycle mapping holds for cycles 1-12;
  - skip works after first view.
- **Ending:** reached by declining GO ON after Red, with the cut and then the score card.
- **Perf:** run.js and browser.js all pass; the static ratchet against game_before_E4d.html; journey windows for the ambush and the ending.
- **Shots:**
  - shots/e4d_tut_build_line3.png;
  - shots/e4d_tut_chamber_slash.png;
  - shots/e4d_ambush_blue_sit.png;
  - shots/e4d_ambush_red_lever.png;
  - shots/e4d_ending_cut.png.

Report under 20 lines, and log under "## E4d writer".

## Notes from E4c2 (lead, 20:45)
- The game is now sha b7d3faf0 (E4c2: splash, menu, intro, music). Back it up as game_before_E4d.html.
- browser.js pages set window.__noFrontEnd (the old title, no music), so the existing checks start the build with Enter as before. New checks that need the front end go in their own file, like tests/e4c2_checks.js (http-served, no flag).
- The ambush plays in G.state 'card' after Lock & Arm (betrayal). Music there: keep the current track (mus.want stays). Add nothing per frame that allocates.
- Hard rule for this batch: write to E4_LOG.md "## E4d writer" at least every 20 minutes with what changed and the last command run. A previous writer went silent for an hour on a hung command: every browser or node command gets a `timeout` (e.g. `timeout 900 node ...`).

# E4c2 brief: V logo splash, start menu, options, credits, intro and music in the game (one writer)
Game file: /home/claude/work/e4b/thronefall.html (sha 005cffc8). A backup is already made: game_before_E4c2.html. Copy the result to index.html. Don't publish or push.
Plan reference: the E4c line of E4_PLAN, quoted below. Everything in it was approved by the owner earlier today.

## What to build (behind CONFIG.FEATURES.menu, default on; switch off = today's title, pixel-identical)
1. **V logo splash before the title.** Approved v2: assets/scene/v_logo_strip.png.
   - 28 frames of 416x208 in 4 columns, each cell 418x210 with a 2 px gutter.
   - Frame times repeat 80/90/80 ms (12 fps average); see /home/claude/art9/logo/approved_v2/logo_build.py around lines 290-310.
   - It plays once per page load and is skippable by any key or tap after the first 0.3 s.
   - The splash is also a warm-up window: the title's needs load and warm while it plays.
   - If the strip fails to load: skip straight to the title, never a blank screen.
2. **Start screen.**
   - assets/scene/tower_bg.png, plus menu_ui.png/.json (title plate, START / OPTIONS / CREDITS idle and hover, torch frames at 8 fps on the hovered button, hint "TAP OR PRESS ENTER").
   - Positions: the rects in menu_ui.json (menu.py CONFIG: plate 14,15 216x66; buttons x 62, y 88, 120x24, gap 5).
   - Mouse hover, arrow keys / W S, Enter and touch all work.
   - Buttons are 45 CSS px on a 390 px phone.
3. **OPTIONS.** A music volume slider (0-100, default 100 = the -24 LUFS level below) and BACK.
   - Saved with localStorage inside try/catch; the game must work when storage throws.
   - Keyboard (left/right) and touch drag. Every text comes from TEXT keys, in the Ark pixel font.
4. **CREDITS.** A text card in the Ark font, from TEXT keys:
   - "Font: Ark Pixel Font by TakWolf (SIL OFL 1.1)".
   - "Effects: pixelfx by Patch (MIT), adapting Sprite Fusion VFX by Hugo Duprez (MIT) and Hollow Crown by rehan-remade (MIT)". Check which pixelfx files were baked: if neither adapted file was used, credit pixelfx only, and say which in the log.
   - "Music: 'Smile for the Spikes' and 'A Hollow Coronation', made by the developer with Google Gemini (Lyria)".
   - "Made by heavenfort77".
   - BACK.
5. **Intro (START, first time).** Drawn live from tower_bg.png, throne_room.png and kaymuse_sit.png using assets/scene/intro.json (steps zoom 14, flash, iris 6, push-in 8, line typing 10, hold).
   - The game runs it on game time (fixed steps), not wall-clock.
   - Nearest sampling, no smoothing; text drawn at 1x over the zoomed picture.
   - Her two lines come from TEXT keys, verbatim: Another Hero. Another "chosen one". How original. / Fine. I'll build him a dungeon so cruel he begs to be un-chosen.
   - Then the build screen. A tap or Enter advances, and a returning player can skip it with any key or tap; an "introSeen" flag is stored in try/catch.
   - Scene state (intro timers, typed chars, queued audio) is cleared in the function that changes scene.
6. **Music.** Web Audio, from music/smile_for_the_spikes.mp3 (build and menus) and music/a_hollow_coronation.mp3 (climb and bosses).
   - **Files:** copy both from /home/claude/work/music/ to /home/claude/work/e4b/music/.
   - **Level:** play at about -24 LUFS. The measured integrated loudness is spikes -11.3 and coronation -10.7, so the gain is -12.7 dB and -13.3 dB (put both in CONFIG with that comment), times the slider value.
   - **Unlock:** audio unlocks on the first tap or key, so the splash or title tap counts. Where navigator.audioSession exists, set its type to 'playback' (iOS silent switch).
   - **Changing tracks:** crossfade 0.8 s on the audio clock (linearRamp / setTargetAtTime on a GainNode, never timers) when the state changes track.
   - **Stopping:** stop or suspend on pause, on a hidden tab and on blur; resume when play resumes.
   - **Loading:** the title waits only for its own art, never for the music. Each file is fetched and decoded after the title is usable, with a cap (CONFIG, e.g. 8 s) and one retry. If it fails: no music, no error, playable.
   - **First use:** if music is not ready yet, start it when it is, without stalling a frame.
   - **Rules:** no audio nodes created per frame; one source per track start is fine.
   - **Pause menu:** gets the music slider as well, if it fits; otherwise say so.
7. **Loading plan.** Write it as a CONFIG comment block:
   - what loads when, for splash, title, build, climb and scenes;
   - every load capped, with a fallback;
   - warm-up of the new images on the real canvas while on the splash or title (the existing warm-up hook must list them).

## Rules (owner's, non-negotiable)
- Edit in place. Re-read each spot first, delete the replaced logic in the same edit, and never rebuild the file from memory.
- CONFIG values each get a comment line above them; never put a comment mid-line where code follows.
- Owner decisions get a date beside their value.
- Nothing allocates in /*FRAME*/ regions; no DOM, string keys or name lookups per frame.
- Redraw only on change still holds: menus and cards are static except the torch flicker, so redraw only when the torch frame changes.
- Logic in fixed steps; pause gives dt 0 and nothing runs while paused.
- Release keys and touches on blur.
- Ignore key repeat and modifier keys in menus.
- Never loosen a check. A new check must fail cleanly on game_before_E4c2.html.
- Every fix is logged as cause / removed by / proof.
- Run heavy jobs under `flock /home/claude/heavy.lock`, one at a time.

## Checks to add (browser.js unless noted)
- **Journey:** splash -> title -> START -> intro -> build screen, by keyboard and by touch (phone 844x390), with 0 page errors.
- **Returning player:** reload with introSeen set; one tap skips the intro and reaches build.
- **Splash and intro skip:** any key or tap after 0.3 s skips the splash; a key mid-intro skips the intro once it has been seen.
- **Options and storage:** the slider changes the master music gain and survives a reload. With localStorage throwing, the game still reaches build.
- **Credits:** every line fits; the label-fit check covers the new texts.
- **Missing files:**
  - music blocked: the game is playable and silent;
  - tower_bg blocked: falls back to the old title, never blank;
  - logo blocked: goes straight to the title.
- **Audio graph:** a hook counts nodes created. Zero new nodes per frame over 10 s of play, and the gains equal CONFIG within 0.1 dB.
- **Pause and hidden:** the music context is suspended or its gain is 0 while paused or hidden.
- **Perf:**
  - redraw-on-change holds on the title (draws only on torch frame changes) and in options and credits;
  - the item 7 gate (entry frames under 4 ms) still passes;
  - add title and intro entry to it.
- **Unchanged:** run.js all pass plus the static ratchet against game_before_E4c2.html; existing browser checks all pass.
- **Shots from the final file:**
  - shots/e4c2_splash.png (mid-reveal);
  - shots/e4c2_title_desktop.png;
  - shots/e4c2_title_phone_844x390.png;
  - shots/e4c2_options.png;
  - shots/e4c2_credits.png;
  - shots/e4c2_intro_line.png.

Report under 20 lines: pass counts, sha, shot paths, the loading plan in 3 lines, and anything not done with its reason. Log under "## E4c2 writer" in /home/claude/work/E4_LOG.md.

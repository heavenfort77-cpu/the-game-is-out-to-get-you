# E4b3 brief: panel fixes (one batch, one writer)
Goal: fix the 5 panel findings below in /home/claude/work/e4b/thronefall.html (sha dfc4e867 now; backup game_before_E4b3.html already made). Then copy it to index.html. Don't publish, and don't push to git; the lead does both.

Rules (owner's, non-negotiable):
- Edit in place. Re-read the exact spot first, delete the replaced logic in the same edit, and never rebuild the file from memory.
- Every string the player sees comes from TEXT keys that exist.
- Values go in CONFIG, with a comment line above each one. Never put a comment mid-line where code follows.
- Nothing allocates in /*FRAME*/ regions.
- Never loosen a check. Fix the game, and fix a check only when the game changed on purpose.
- Every fix is written in the log as "cause: <line> / removed by: <change> / proof: <check name>".
- Each fix ships with a check in the same batch.
- Run heavy jobs under `flock /home/claude/heavy.lock`, one at a time.
- Report under 15 lines: pass counts, sha, shots. Log under "## E4b3 writer" in /home/claude/work/E4_LOG.md.
- Decisions not to reopen: everything from E4a/E4b/E4b2, the pixelfx effects, and the HUD layout.

Fixes (panel decided 2026-12-02; put a dated comment by each CONFIG/TEXT value):
1. **M1 banner hides the spawn.** "The Hero rearranged your room." is an opaque band over logical y 88-114 for 2.2 s on 8 of 10 chambers. It covers Kaymuse's spawn and the door rows while enemies move.
   - Fix: draw the banner where it covers no floor tile, the player or any door. Use the top wall band under the HUD, or the outer wall; measure it. Keep it pixel font, opaque and readable at phone 844x390.
   - Hazards and monsters keep their normal timing.
   - Check (browser.js): in chambers 1 and 2, the banner rect overlaps neither the player sprite rect at spawn nor any walkable tile nor any door rect. It also passes at phone size.
2. **M2 no hint for how to turn a piece.** msgFixRed says "Move or turn them." and nothing explains turning (tapping or clicking the piece again turns turrets, lasers and saws).
   - Fix: change the text, e.g. "...Move them, or tap one again to turn it." Keep it snarky and short. It must fit its slot; measure it with the existing label-fit check.
3. **M3 wrong message on wall tiles.** Clicking a wall tile shows msgArea "Keep the doorways clear."
   - Fix: add a TEXT key for walls, e.g. "That's a wall. Even you can't build in stone." Show msgArea only for door-adjacent tiles.
   - Check (run.js or ui_checks): a wall tap gives the wall key and a doorway tap gives msgArea.
4. **m1 TEST ON HERO looks live while a red piece blocks.** Clicking it does nothing.
   - Fix: grey it out exactly like LOCK & ARM when red pieces exist, or have it show msgFixRed. Pick the one that matches LOCK & ARM.
   - Check: its state and look follow LOCK & ARM.
5. **m5 betrayal card order.** The roll-call line comes before the scene-setting line.
   - Fix: put the story line ("Kaymuse waits on her throne..." / "'Never again,' she swore...") first, then the roll call, keeping the rest in its order.
   - Check: the card's line order.

Run before reporting:
- run.js: all pass, and the static ratchet against game_before_E4b3.html shows no new FAIL or WARN.
- browser.js: all pass.
- Shots from the final file:
  - shots/e4b3_banner_desktop.png and shots/e4b3_banner_phone_844x390.png (chamber 1 at banner time);
  - shots/e4b3_build_red_msg.png;
  - shots/e4b3_betrayal.png.

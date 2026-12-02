# E4b2 brief (writer): real pixelfx effects + panel decisions. Lead, 2026-12-02 13:50.
Read /home/claude/work/E4B_BRIEF.md (rules, files, how to run tests) and the "E4b writer" section of /home/claude/work/E4_LOG.md first. Same game file: /home/claude/work/e4b/thronefall.html (sha 7a3b1768 now; backup game_before_E4b2.html). Same rules: one writer, flock for heavy runs, never loosen a check, new checks fail cleanly on game_before_E4b2.html, every string from TEXT, no per-frame allocations, log under "E4b2 writer".

## 1. Real pixelfx effects (owner 13:37 "run": real renders replace the hand-coded ones)
- Baked atlas (lead, from real pixelfx renders, commit 5294518, MIT; licence text in assets/LICENSE_pixelfx_MIT.txt): assets/fx_pixelfx.png + fx_pixelfx.json, made by tools/bake_pfx.py (PASS, 0 semi-transparent px). Rows: slash = melee/sword-slash in Kaymuse's crimson, 18 frames 91x80, pivot in the json (pivot = the swing origin at the player's feet in pixelfx units, effect drawn facing right); press_slash / press_dash = impacts/hit-spark aimed up, 12 frames 53x61 each, pivot in the json. fps 30 for all.
- Wire: the slash burst = the slash row, played once per slash (p.slashId change), anchored on Kaymuse's feet, mirrored when she faces left (use the 8-dir facing: mirror for W, NW, SW; keep the approved tiles_c slash arc as it is, the burst plays with it). The DASH and SLASH button press flash = press_dash / press_slash, centred on the disc, played once per press. Replace the hand-coded slash burst and button flash; the dash after-image trail stays (pixelfx has no body-free trail; its own rule is to regenerate body-painted effects from the real character, which the current trail already does).
- Add the atlas to the inline index block via bake_atlases.py (extend it to read fx_pixelfx.json), to the loader (fallback: no effect, never an error) and to warm-up.
- Check (extend the effects check or add one): the 3 rows draw at least one frame after a scripted slash and a tap on each button; 0 semi-transparent px in fx_pixelfx.png; fails cleanly on the before file.

## 2-6. Panel decisions (owner 13:37: "panel decide and panel judges"; log them dated as owner-delegated panel decisions beside their CONFIG/TEXT values)
2. HUD: show the cycle as "C<n>" before the chamber label, and a crimson "Brutal" tag when G.brutal; no cruelty in the climb HUD (it cannot change during a climb). Labels built once per change, not per frame.
3. Hero HP bar: only in boss1 and boss2 (where the Hero is in the room); in chambers show the ranger name only.
4. Ranger name colours = the lit tone of each suit (rule the E3 Blue already follows, #8ab4ff): Blue #8ab4ff, Yellow #fff09a, Green #9cf2a8, Pink #ffb3d9, Red #ff8456 (CONFIG, comment above).
5. Build screen taunt and help lines stay off (the intro and tutorial carry her voice).
6. TEXT: pillar pattern "Blocks a tile. Bends his path." (keep); erase pattern "Take a piece back. Full refund."; hudMidBoss "Midway Boss"; hudThrone "Throne Room". Check every label fits its slot with the real Ark widths.

## Finish
Full runs on the final code: run.js (ui on); browser.js (ui on; and on game_before_E4b2.html: new checks fail cleanly). Screenshots from the final build to /home/claude/work/e4b/shots/: phone_slash_pfx_844x390.png (burst + a button flash visible), chamber_hud_c_3x.png (desktop chamber HUD with the cycle label), boss1_hud_3x.png. Copy final to index.html. Final reply under 15 lines with run output lines.

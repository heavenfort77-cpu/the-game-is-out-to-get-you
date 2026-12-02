# E4b brief: build screen and UI (writer agent). Lead: main session. Written 2026-12-02 12:50.

## Goal
Put the approved E3 build-screen and UI design into the playable game, behind a new switch CONFIG.FEATURES.ui. Switch off = the E4a build's drawing, line for line. Scope: build screen (grid, pieces, tabs, tools, cruelty bar, attack-pattern preview + pattern strip, Lock & Arm, Test on Hero), climb HUD, touch stick, DASH/SLASH buttons with pixelfx effects, Ark Pixel Font 10 px. NOT in scope: start menu, intro, music, tutorial, ambush scenes (E4c/E4c-T/E4d).

## Files
- Game to edit (ONE writer: you): /home/claude/work/e4b/thronefall.html (= E4a final, sha 14bcdc25...). Backup: e4b/game_before_E4b.html (never edit). At the end copy the final file to e4b/index.html.
- Tests: e4b/tests/ (run.js 55 checks; browser.js 18 checks, takes an optional game file argument; bot.js, shapes.js, balance.js, figures_scene.js). Run each under `flock /home/claude/heavy.lock`: `cd /home/claude/work/e4b && flock /home/claude/heavy.lock node tests/run.js` and `flock /home/claude/heavy.lock env PW=/opt/npm-tools/node_modules/playwright node tests/browser.js`. Baseline on this exact build (lead, 12:45): run.js 55 of 55; browser.js 18 of 18, heaviest scene 215 draws/frame, heap +74 KB.
- Design reference (approved by the owner as E3, 2026-12-02): /home/claude/art9/ui/build_ui.py (draws the whole build screen and the HUD/touch sample in numpy; every coordinate, colour, icon grid, slab shape, pattern line and gate is there). /home/claude/art9/ui/dump_layout.js dumps a real layout (run it beside a copy of the game as thronefall.html) for running build_ui.py; run build_ui.py yourself to get the reference images (build_ui_3x.png, build_ui_red_3x.png, build_ui_patterns_2x.gif, hud_touch_3x.png) and compare your in-game screenshots with them at the same scale.
- E4a art tools and assets: e4b/tools/ (bake_atlases.py writes the inline index block; extend it for new UI atlases rather than adding a second index block), e4b/assets/.
- Floor palette and hash: /home/claude/art9/floor.py (floor14 in build_ui.py uses it).

## Fonts and effects to fetch
- Ark Pixel Font 10 px proportional (TakWolf, SIL OFL 1.1): github.com/TakWolf/ark-pixel-font, commit 31d78fc, glyph PNGs under assets/glyphs/10/cmap/proportional/0000-007F (file names start with the 4-hex code point). Use a sparse or shallow fetch (GitHub is reachable from the shell). Put the glyphs in /home/claude/art9/fonts/ark10/ (build_ui.py reads them there) and pack them at build time into e4b/assets/font_ark10.png + a width table in the inline index block. Keep the OFL licence text in e4b/assets/ (credits line needed later: Ark Pixel Font by TakWolf, OFL 1.1).
- pixelfx (MIT): load the pixel-vfx skill and follow it. Owner standing instruction for this session: "pixelfx renders may run without asking". Make three effects: a press flash on the DASH and SLASH buttons, a dash afterimage trail behind Kaymuse, a slash burst. Bake them at build time into an atlas, snapped to the game's ramps (her crimson for the slash, the tech teal for the dash, as the E3 buttons), 0 semi-transparent pixels, sized to the game's 416x208 canvas. Keep pixelfx's licence and note the commit used.

## Decisions not to reopen (owner-approved or stated to the owner)
- E3 look as drawn in build_ui.py: 14 px build tiles (owner kept them, 12:40), stone slabs, gold gate corners, route dots only while a piece is red, dashed red frame on red pieces, 13 piece icons 14 px, category tabs "Kaymuse" / "Myst" / "Tech" (owner 10:20: TEXT.cats[0] 'Base' -> 'Kaymuse'), tool rows icon + number + name + gold cost, Lock & Arm crimson when legal and dim when not, Test on Hero in the Hero's gold, cruelty bar, room-tab gem green/red.
- Attack-pattern preview: the exact markThreat tiles of the piece under the ghost (port the game's own function, do not reimplement), dotted frame per tile, bright on the beat and dim between, category colours; pattern strip with the 12 PATTERN_TEXT lines as drafted (owner kept them, 12:40) as TEXT.patterns keys.
- HUD #43 and touch #45 as in hud_touch_3x: hearts, dash meter, ranger name + Hero HP bar in 24 px segments, chamber, pause slab (its touch area padded to at least 44 CSS px), stick ring + gold knob, DASH/SLASH discs.
- Ark Pixel 10 px for the build screen, HUD and buttons. Cards (betrayal, death, pact, ending) keep 8 px monospace UNLESS every card line, measured with the real Ark font, fits the canvas; measure it and report which you did. The existing browser card-width check measures with 8px monospace: if cards switch font, change that check only to measure with the font the game really uses, write why in the check comment, and prove it still fails on an over-long line.
- Placement logic, legality, costs and core.ui rectangles stay in CORE as they are (tests click through core.ui); only the drawing and the rectangle sizes the E3 layout needs change. If a rectangle moves, the tests that click it must still pass unchanged.

## Owner rules that apply (same as E4a)
- CONFIG keys with a comment line above each; owner decisions dated beside the value; every shown string from TEXT keys (run.js check 2).
- Per-frame code inside /*FRAME*/ ... /*END-FRAME*/: no allocations, literals, allocating calls, string building, closures, DOM, lookups (run.js check 1). Text drawn per frame comes from strings built once (cache glyph runs or pre-render labels to an offscreen canvas when they change), never concatenated per frame.
- The build screen is already cached (refreshBuildStrings / build layer): redraw the static parts only on change. Nothing runs while paused.
- Never a comment mid-line where code follows. Edit in place, search inside the target function. CORE block may change only for TEXT keys and CONFIG; say so in the log with the diff.
- Never loosen a check; a new check must fail cleanly on game_before_E4b.html (prove it).
- Heavy jobs one at a time under the flock; no other browsers.

## What to build
1. Tools: font pack, UI atlas (icons, slabs if baked, pixelfx frames), all deterministic, PASS/FAIL output (0 semi-transparent px, every key present).
2. CONFIG.FEATURES.ui (default on), loader with cap and fallback (font or UI atlas missing -> E4a drawing, never blank).
3. Build screen, HUD, touch controls, pixelfx effects, as above.
4. New browser checks (keep all 18): build screen draws with ui on, no errors; ui off == game_before_E4b.html pixels on the build screen and in a chamber (Math.random pinned, as E4a did); pattern preview tiles == markThreat tiles for at least turret, lantern, saw, spike (read from a hook); every touch target >= 44 CSS px on the 844x390 phone (including the padded pause area); font or UI atlas blocked -> fallback, playable; effects atlas 0 semi-transparent pixels; heaviest scene draws per frame stay under 400 with ui on.
5. Full runs on the final code: run.js (ui on, ui off), browser.js (ui on, ui off, and on game_before_E4b.html: new checks fail cleanly), static scan. Screenshots from the final build: build screen with a ghost and pattern (1248x624), build screen with a red piece, a chamber HUD on desktop, the phone layout 844x390 with stick and buttons, a frame of the slash burst and dash trail -> /home/claude/work/e4b/shots/. Side-by-side of your build screen and build_ui_3x.png at the same scale.

## Report and log
Append to /home/claude/work/E4_LOG.md under "E4b writer": state, files changed, CORE diff, open items with causes, run results with their output lines. Final reply under 15 lines: run.js N of N (on/off), browser.js N of N (on/off/before), new checks, draws per frame, card font decision, pixelfx commit, screenshot paths, anything skipped with its reason. Do not publish; the lead publishes.

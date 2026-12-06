# E4 log

## E4a writer
- 2026-12-02 start. Game: /home/claude/work/e4a/thronefall.html (2675 lines, sha 5841e632..). Backup game_before_E4a.html untouched. Baselines: base_run.log 55 of 55, base_browser.log 13 of 13 (EXIT 0, maxDrawsPerFrame 224).
- Plan: tools/bake_atlases.py (floor pack, ranger warn/flash rows, figure variants when atlas lands, inline index block between /*ART-INDEX-START*/../*ART-INDEX-END*/), CONFIG.FEATURES.art + CONFIG.ART + CONFIG.HIT_FX, loader with cap, art drawing in buildRoomLayer/drawRoom, new browser checks.
- HIT_FX timing source: hit age = CONFIG.HIT_IFRAMES - player.inv (inv is set only by hurt() in room state), so no CORE field needed.
- 12:xx bake: `python3 tools/bake_atlases.py --html thronefall.html` -> "RESULT PASS keys=271 pngs=7 fails=0" (figures_atlas missing -> fig: null). New files: assets/floor_atlas.png, assets/sprites_fx.png (ranger warn/flash rows, ASSUMPTION ramps in tool CONFIG, needs owner look). Deterministic: md5 of both PNGs unchanged on a re-run.
- Code: CONFIG.ART, CONFIG.HIT_FX, FEATURES.art (CORE diff = CONFIG lines only). Shell: art loader (cap 4 s, 1 retry per file, fallback), id tables, buildRoomLayer -> buildRoomLayerBoxes (old, verbatim) / buildRoomLayerArt; drawRoom -> drawRoomBoxes (old, verbatim) / drawRoomArt; drawEnemyBox = old enemy branch verbatim (also the per-model figure fallback). Hook __game.art(), stats.spr.
- Floor hash: JS port == floor.py variant_at over 26x12 (cmp equal, 24 cracks).
- Frame-region scan (run.js check-1 patterns, ad hoc): clean. tools/shots.js -> shots/chamber_art_3x.png, boss1_art_3x.png, throne_art_3x.png; INFO art loaded, throne spr 83 rects 122, errors 0.
- browser.js: optional game-file argument; 4 new E4a checks (art loads + draws chamber/boss1/throne; switch off == game_before_E4a.html pixels with Math.random pinned + art-on control; one atlas blocked -> fallback + playable; heaviest scene with art under 400 draws + heap). Control first: unpinned before-vs-before differed (game seeds dice from Math.random), pinned before-vs-before identical.
- Runs: browser.js (art on) "17 of 17 browser checks pass" maxDrawsPerFrame 224; browser.js game_before_E4a.html "13 of 17" (4 new FAIL cleanly, no runner error); run.js (art on) "55 of 55 checks pass".
- Added warmArt(): every atlas drawn once into a 1 px canvas at load (an earlier art-on run had one 50 ms worst frame vs 16.8 baseline; cause not proven, software GPU).
- 12:09 owner approved Kaymuse's red hit frames (check_hit_3x.png): build_sprites_atlas.py CONFIG comment updated; atlas pixels unchanged.

## E4a writer 2
- 2026-12-02 resume. Read brief + resume note + "E4a writer". Start state: thronefall.html sha 2fb278d9.. (3163 lines); figures_atlas.png 832x864, 677 keys (11 models x 8 x 7 + wraith-faded 56 + cage0..4). Figure code already present (buildFigureTables, artEnemies, figModel, figVariant, drawFigure); index block already carried "fig" from an earlier bake.
- Bake re-run from the real atlas: `python3 tools/bake_atlases.py --html thronefall.html` -> "RESULT PASS  keys=271  pngs=8  fails=0", index block unchanged; figures_baked.png 1792x1624 md5 5ead9eb1.. identical before/after and on a 2nd run (deterministic). Every warn/flash/r0..r3 row differs from base (e.g. skeleton warn 11782 px, charm r0 6949 px).
- Code (thronefall.html, CORE md5 2398f943.. unchanged): stats.fig = figure sprites drawn per frame (figCount, numeric only); Grabber hold cage moved to artCages() after artPlayer so the bars sit over Kaymuse (was drawn under her). Mapping checked against drawEnemyBox: skeleton/herder/crusader/imp warn st===1, summoner/drone warn by tm, charm 12 Hz swell, wall by beat phase, flash first, Sidekicks r0..r3 by ranger (Red = base), wraith-faded when st===1 with the old alpha, crusader_broken, imp hop -3 px.
- Tests: tests/figures_scene.js (shared scene: every model + warn/flash/faded/broken + Grabber cage, clock stopped); browser.js check 18 "figures drawn ... figure sprites = guards on, no boxes"; tools/shots.js adds figures_art_3x.png and prints COUNTS.
- Runs: run.js art on "55 of 55 checks pass" (EXIT 0, /tmp/w2_run_on.log); browser.js art on "18 of 18 browser checks pass" maxDrawsPerFrame 216, heap 50 KB, figure check "figure sprites 22 = guards on 22" (/tmp/w2_browser_on.log).
- Before build: `browser.js game_before_E4a.html` -> "13 of 18 browser checks pass" (EXIT 1, no RUNNER ERROR): the 5 E4a checks FAIL cleanly (figure check detail {"art":null,"on":22,...}).
- Art off (scratch copy /home/claude/work/e4a_off, FEATURES art: false): run.js "55 of 55 checks pass"; browser.js "13 of 18" = all 13 original pass, the 5 E4a art checks fail by design (they need art on; the switch-off pixel check is in the art-on run). maxDrawsPerFrame 232.
- Static: run.js "PASS static: no allocation/DOM/audio/lookup in per-frame or per-event code (3 regions)"; game-code-clean ratchet: 0 new FAILs vs writer-2 start; vs game_before_E4a only "drawRoomBoxes is 126 lines" = old drawRoom (182 lines, already FAIL) renamed verbatim and shortened.
- Shots from final build (sha 14bcdc25..): tools/shots.js COUNTS "plain fig 3 spr 26 rects 41 | boss1 fig 5 spr 25 rects 49 | boss2 fig 4 spr 79 rects 102 | plain fig 22 spr 35 rects 51", errors 0. shots/chamber_art_3x.png, boss1_art_3x.png, throne_art_3x.png, figures_art_3x.png.
- index.html = thronefall.html (sha 14bcdc25.. both). E4a writer 2 done. Open: ranger warn/flash ramps in sprites_fx.png still an ASSUMPTION for the owner.

## E4b writer
- 2026-12-02 start. Read E4B_BRIEF.md, E4a writer sections. Skills loaded: pixel-vfx, game-code-clean, game-perf-from-day-one. Start: e4b/thronefall.html sha 14bcdc25.. 3177 lines (== game_before_E4b.html).
- Fetch: Ark Pixel Font master = 31d78fc99f891a8136495ca5880773b70faadf2f (blobless sparse fetch, dir "0000-007F Basic Latin", 95 glyphs, 16 px tall cells) -> /home/claude/art9/fonts/ark10/, LICENSE-OFL -> e4b/assets/ark_pixel_font_OFL.txt and art9/fonts/ark10_OFL.txt.
- E3 reference rendered: /tmp/e4b_ref/out (dump_layout.js + build_ui.py: "PASS", build_ui_3x.png, build_ui_red_3x.png, hud_touch_3x.png).
- pixelfx: `git clone --depth 1` OK (commit 5294518ce7c72e48b6100a744596e0acf57f2826, MIT). Running its node tools was DENIED by this session's auto-mode permission check (owner's standing instruction needs restating in this session). Not worked around: the three effects are drawn by my own code in tools/bake_ui.py, adapted from reading pixelfx source (impacts/hit-spark.js rays/diamond/sparks; core/act.js after-images), credited MIT.
- tools/bake_ui.py (new): font_ark10.png 515x16 (95 glyphs), ui_atlas.png 256x132 (59 keys; E3 helpers exec'd from build_ui.py source so pixels are the approved ones), fx_atlas.png 384x1280 (burst 8 dirs x 7, ghosts 3 levels x 8 dirs x 7, press 2 x 6), "RESULT PASS ui_keys=59 pngs=3 fails=0", 10 colours = crimson+teal ramps only; md5 identical on a 2nd run.
- tools/bake_atlases.py extended: imports bake_ui, writes index "ui" in the same ART-INDEX block. `python3 tools/bake_atlases.py --html thronefall.html` -> "RESULT PASS keys=330 pngs=8 fails=0"; E4a PNGs byte-identical to e4a/assets.
- Code (thronefall.html): CORE diff = TEXT (cats[0] 'Base'->'Kaymuse' owner 10:20; patterns{12 E3 lines + pillar/erase E4b drafts}; hudDash, hudMidBoss, hudThrone) + CONFIG (UI block, FEATURES.ui true). Shell: E4b UI section before resize() (loader cap 4 s, 1 retry/file, fallback; tinted font rows via source-in; uiSlab/uiText ports of build_ui slab/text; refreshBuildUi = build_ui.screen() static parts; refreshPreviewUi = pattern tiles (port of core markThreat) + ghost + strip mini grid, 2 beat states; refreshHudUi; uiHook). FRAME: uiSync (logic phase in frame()), fxSample, drawBuildUi (2 draws), drawRoomUi, drawTouchUi, fxGhosts, fxBurst. Hooks into E4a code: drawBuild/drawRoom early branch when uiS.on, fxGhosts before artPlayer, artHero HP bar skipped when ui on (in HUD), refreshHud calls refreshHudUi, onDown stores press time, __game.ui.
- Ghost facing for a new turret/laser/saw: core.placeAt then core.placeAt('erase') (aimTurret's choice, layout restored), on an own piece the next facing (a tap turns it).
- Touch discs moved from E3 (310/360,160) to (332/382,176): same pair, 50 px apart, so the old phone check's tap points still land inside (brief: tests that click must pass unchanged).
- tools/shots_ui.js (new): first shots, "ERRORS 0".
- tests/ui_checks.js (new, required by browser.js; 7 checks), tests/game_before_E4a.html (copy of e4a/ fixture; browser.js now looks in tests/ when the game folder has none), browser.js E4a switch-off check: turns art AND ui off (E4b added the ui switch; comment in the check). browser.js ui on: "25 of 25 browser checks pass" (maxDrawsPerFrame 222, heap 47 KB, worst frame 83.3 ms once; isolated probe 2x ui on + 2x ui off, throne 20 s: 0 frames > 30 ms, not reproduced).
- run.js ui on: "55 of 55 checks pass" incl. "PASS static: ... (3 regions)".
- Card font: tests/card_font_measure.js (bots good/mid/weak x 4 seeds): "card lines seen 67, widest 403 px, over 410 px: 0". Not every composed line enumerated -> cards keep 8 px monospace (brief rule); card-width check unchanged.
- Side-by-side: tools/side_by_side.js on art9 layout.json (same shape + pieces, facings equal) -> shots/side_by_side_build_3x.png; 1x diff vs build_ui_3x.png = 28 px of 86528, all in the ghost corners (game: spot not legal -> red; E3 sample forced green).
- Ratchet (game-code-clean check-static.cjs, /tmp/e4b_kit): new FAILs vs game_before_E4b.html = none, new WARNs = none (uiPieces nesting 5 fixed by uiRayDots). No code-then-comment lines (0 before, 0 after).
- CORE diff (diff of CORE blocks, before vs final): 440a441-485 CONFIG.UI + FEATURES comment, 445c491 FEATURES line (+ ui: true), 472c518-529 TEXT (cats[0] Kaymuse, patterns, hudDash, hudMidBoss, hudThrone). Nothing else in CORE.
- Final code sha 7a3b1768bfe83409.. (thronefall.html = index.html). Final runs: run.js ui on "55 of 55 checks pass" EXIT 0 (/tmp/e4b_fin_run_on.log); run.js ui off (/tmp/e4b_offdir) "55 of 55 checks pass" EXIT 0; browser.js ui on "25 of 25 browser checks pass" EXIT 0, PERF maxDrawsPerFrame 224, heap 70 KB, worst 16.8 ms, E4b heavy "(224 / 223)"; browser.js ui off "19 of 25" = all 18 old + alpha check pass, the 6 E4b checks that need the UI on fail by design; browser.js game_before_E4b.html "18 of 25" EXIT 1, all 7 new checks FAIL cleanly, 0 RUNNER ERROR.
- browser.js change after the first off run: the E4a switch-off finder also handles 'art: true, ui: false }' (ui-off builds); final on/off/before runs are after it.
- Shots (final build, tools/shots_ui.js "ERRORS 0"): shots/build_ui_ghost_3x.png (spikes ghost, legal), build_ui_ghost_turret_3x.png, build_ui_ghost_lantern_3x.png (pattern preview), build_ui_red_3x.png, chamber_hud_3x.png, throne_hud_3x.png, phone_build_844x390.png, phone_stick_844x390.png (held stick), phone_dash_844x390.png (after-images + DASH press flash), phone_slash_844x390.png (slash burst + SLASH press flash), side_by_side_build_3x.png (28 px differ at 1x, ghost corners only).
- Licences in e4b/assets: ark_pixel_font_OFL.txt; pixelfx_LICENSE.txt + pixelfx_NOTICE.md (MIT, commit 5294518). Credits lines needed later: "Ark Pixel Font by TakWolf, SIL OFL 1.1"; "Effects adapted from pixelfx by Patch (MIT), incl. work by Hugo Duprez (MIT)".
- Open items: (1) pixelfx node tools blocked by this session's permission check -> effects are my own code after pixelfx's designs; real pixelfx renders need the owner's standing instruction restated in a session. (2) E3 HUD has no Cycle/Brutal or Cruelty label (dropped as drawn); Hero bar shows full when no Hero is in the room (my reading). (3) Ranger name colours for Yellow..Red are ASSUMPTION (Blue from E3). (4) Touch discs at (332/382,176), E3 had (310/360,160): moved so the old phone tap points still hit. (5) Build screen has no taunt/help line (E3); TEXT.patterns.pillar/erase and hudMidBoss/hudThrone are new drafts for the owner; build messages show wrapped in red in the strip. (6) Cards keep 8 px monospace (sample widest 403 px, not exhaustive), so cards and UI use different fonts. (7) First ui-on suite run had one 83.3 ms frame in the 20 s throne window; final run 16.8 ms, probe 2 on + 2 off 0 frames > 30 ms: not reproduced, cause unknown (software GPU).
- E4b writer done. Not published.

## E4b2 writer
- 2026-12-02 start. Read E4B2_BRIEF.md, E4B_BRIEF.md, "E4b writer". Skills loaded: game-code-clean, game-perf-from-day-one. Start: thronefall.html sha 7a3b1768.. 3707 lines (== game_before_E4b2.html == index.html). Assets given: fx_pixelfx.png/json (slash 18x 91x80 pivot 26,77; press_slash/press_dash 12x 53x61 pivot 40,64; fps 30).
- Backups: /tmp/bake_ui_before_E4b2.py, /tmp/bake_atlases_before_E4b2.py, /tmp/ui_checks_before_E4b2.js, /tmp/shots_ui_before_E4b2.js, /tmp/e4b2_assets_before/ (fx_atlas, ui_atlas, font). Asset md5 list /tmp/assets_md5_before_E4b2.txt.
- Bake: bake_ui.py drops the hand-drawn slash burst + press flash (functions, CONFIG keys, atlas rows); fx_atlas.png = after-images only, 224x768 (was 384x1280), ghost pixels identical to the old ghost block (numpy compare True). bake_atlases.py: pfx_entry() reads fx_pixelfx.json/png into ui.pfx (row, field, bounds, empty-frame and alpha checks). `python3 tools/bake_atlases.py --html thronefall.html` -> "RESULT PASS keys=330 pngs=8 fails=0"; NOTE "pfx slash: 18 frames 91x80, pivot [26, 77], 17 frames hold pixels" (frame 0 is blank in the render), press_slash / press_dash 12 of 12. Only fx_atlas.png changed md5; 2nd run same md5 (deterministic).
- Code (thronefall.html): CORE diff = TEXT (help/taunt comment; patterns.erase 'Take a piece back. Full refund.'; hudMidBoss 'Midway Boss'; hudThrone 'Throne Room'; new hudCycle 'C', hudBrutal 'Brutal'; panel decisions dated 2026-12-02 13:37) + CONFIG.UI (DASH_LABEL_X 38, DASH_X 74->64, BRUTAL_X 109, BRUTAL_COL #c0283a, NAME_X 150->141, BAR_X 206->209, BAR_W 120->96 (4 x 24 px segments), HUD_GAP 2, NAME_COL = suit lit tones, FX_FPS/BURST_AHEAD removed, PFX_MIRROR). Layout cause: 'C99 Midway Boss' is 81 px Ark; E3's 120 px bar + name at 150 left 65 px, so the left group moved 10 px left (3 hearts end at x 32) and the bar lost one segment. Needs the panel's look.
- Shell: loadPfx/onPfxLoad (own cap and one retry; fallback = no effect; mirrored slash row built once at load into pfxS.can; warmed by one draw), fxBurst(alpha) (pivot on her interpolated feet, mirrored row for W/NW/SW), press flash in drawTouchUi (pivot on the disc centre), drawHeroBarUi only when uiS.bar (boss1/boss2), refreshHudUi builds C<n> label + Brutal tag once per change, uiRoomLabel, uiFit (hook time), hook fields pfx/hud/fit. Build-screen top line uses TEXT.hudCycle instead of a literal 'C'.
- Latent bug fixed (found while wiring): effect times are room.t stamps; a new room restarts room.t, so an old burst / flash / after-image would replay when the new room's clock passed the old stamp. cause: fxS.bt/fxP/fxG kept across rooms / removed by: fxClear() when room.t goes back (fxSample) / proof: check E4b2 pixelfx + run below.
- Static: run.js "PASS static: no allocation/DOM/audio/lookup in per-frame or per-event code (3 regions)", "55 of 55 checks pass" EXIT 0 (/tmp/e4b2_run1.log). Ratchet check-static.cjs vs game_before_E4b2.html: new FAILs none, new WARNs none. No code-after-comment lines.
- tests/ui_checks.js: 2 new checks (E4b2 pixelfx; E4b2 HUD and labels, canvas pixels at 3x + uiFit 25 labels). browser.js ui on: "27 of 27 browser checks pass" EXIT 0, PERF maxDrawsPerFrame 216, heap 39 KB, worst 16.8 ms (/tmp/e4b2_br1.log); "PASS E4b2 pixelfx: ... (frames 34 / 23 / 17); fx_pixelfx.png 1638x202 semi 0"; "PASS E4b2 HUD and labels: ... 25 labels measured, 0 over their slot".
- browser.js game_before_E4b2.html: "25 of 27 browser checks pass" EXIT 1, 0 RUNNER ERROR; the 2 new checks FAIL cleanly ("frames 0 / 0 / 0; fx_pixelfx.png missing", "no fit hook") (/tmp/e4b2_br_before.log). Note: the before build reads the rebaked fx_atlas.png with its old offsets, so its after-images would draw wrong; it is a test fixture only.
- Mutation (temp copy /tmp/e4b2_mut.AVeI: Hero bar forced on, Brutal tag never drawn): "26 of 27", "FAIL E4b2 HUD and labels" detail chamber bar 2511 px, boss2 brutal 0 px -> the check catches both.
- Mirror probe (/tmp/e4b2_mirror_probe.js, /tmp/e4b2_mirror_EW.png): burst facing E and W mirror about the same feet pivot; errors 0.
- Shots (tools/shots_ui.js, final build, "ERRORS 0"): shots/chamber_hud_c_3x.png (mid "C1 Chamber 1/8", no bar), shots/boss1_hud_3x.png (script sets cycle 6 + brutal: Brutal tag + 4-segment bar + "C6 Midway Boss"), shots/phone_slash_pfx_844x390.png (burst + SLASH press flash, pfx drawn [15,15,37]). Other E4b shots were re-taken from this build too.
- index.html = thronefall.html. Not run this batch: ui-off run.js / browser.js (not asked in the E4b2 brief; the ui-off path is untouched apart from CONFIG/TEXT keys it does not read).
- Open for the panel: HUD layout shift (left group -10 px, Hero bar 4 segments, name at 141) forced by "C99 Midway Boss"; Brutal tag sits between the dash bar and the name (reads "Brutal Blue Ranger"); press-flash pivot = disc centre puts the spark star about 16 px above the centre (render pivot is the impact point below the star). E4b2 writer done. Not published.

## Panel E4b (2026-12-02, build dfc4e867) - lead
Verdict SHIP WITH NOTES, 0 blockers. Report /home/claude/panel/PANEL_E4b.md, shots /home/claude/panel/shots/ (51).
Lead checked: g01 shot shows banner y~88-114 over the spawn row, Kaymuse not visible; TEXT keys msgArea (l.558), msgFixRed (l.565), moved (l.573) as cited.
Panel decides (owner 13:37 "panel decide and panel judges"): fix M1 banner, M2 turn hint, M3 wall message, m1 Test on Hero state, m5 betrayal line order in E4b3. Deferred to the E4e polish list: m2 Shield Wall readability, m3 boss particles/throne busy, m4 card font, m6 phone corners.
Earlier "banner kept" decision reversed by panel on the measured hidden spawn.

## E4b3 writer
- 2026-12-02 start: thronefall.html sha dfc4e867 (== game_before_E4b3.html). Test backups: /tmp/run_before_E4b3.js, /tmp/browser_before_E4b3.js, /tmp/ui_checks_before_E4b3.js. End: thronefall.html = index.html sha 80a6664b, 3845 lines.
- M1 cause: drawRoomUi drew uiBan at OY + 72 (logical y 88..113, 26 px) over spawn row 5-6 and the doors / removed by: CONFIG.UI BANNER_Y 16, BANNER_H 16, BANNER_TEXT_Y -1 (top wall row 0 under the HUD; band covers the HUD's gold underline while it shows); uiBand takes a text-top arg (pause band unchanged: default = old centring) / proof: browser "E4b3 banner (M1)" (chambers 1 and 2, desktop 1248x624 and phone 844x390: 0 floor tiles, 0 of 4 door rects, Kaymuse rect [8,89,32,32] clear, gold line + text pixels at y 16, text 18.8 CSS px on phone); mutant BANNER_Y 88 -> FAIL (67 floor tiles, 4 doors, youHit).
- M2 cause: TEXT.msgFixRed 'Move or turn them.' never says how / removed by: 'Red pieces hit nothing. Move them, or tap again to turn.' (panel's longer wording wrapped to 3 lines; strip holds 2 x 154 px) / proof: uiFit now measures every TEXT msg* key through the strip's own wrap (uiWrap, shared with uiStripText) and every banner line; "E4b2 HUD and labels" 67 labels, 0 over (it caught the 3-line draft: "msgFixRed 3 lines, widest 148 slot 2 x 154").
- M3 cause: placeAt returned msgArea for every unbuildable tile / removed by: wallAt() (outer wall or shape mask) -> new TEXT.msgWall "That's a wall. Even you can't build in stone."; msgArea only for the doorway columns (c 1-2, 23-24) / proof: run.js "E4b3 build messages and Test state" (7 shapes, 277 wall taps msgWall, 140 doorway taps msgArea, floor never either); "build rules" now expects msgWall at (8,3).
- m1 cause: TEST ON HERO slab always drawn lit (UI.GOLD / TEST_FACE / TXT_TEST) / removed by: G.testOk = layoutOk(shown room), set in recalcCruelty and on a room-tab tap; slab uses Lock & Arm's off look (IDLE_RIM, STONE, TXT_NUM) when false; a click already showed msgFixRed (before build too) / proof: browser "E4b3 Test on Hero (m1)" (canvas pixels 3x: red -> both dim, click msgFixRed, state build; fixed -> both lit) + run.js E4b3 check; mutant (lit slab kept) -> FAIL.
- m5 cause: buildChambers did lines.unshift(roll call) / removed by: splice(1) for the roll call, rollAgain at 2; story line first / proof: run.js "rangers" (line 0 story, 1 roll call, Hero line next, all 11 cards) and browser "betrayal card" (story first, Blue roll call second).
- Runs (final file 80a6664b): run.js "56 of 56 checks pass" EXIT 0 (/tmp/e4b3_run2.log), static FRAME check PASS; ratchet check-static.cjs vs game_before_E4b3.html: no new FAIL or WARN (same 11 / 10). browser.js "29 of 29 browser checks pass" EXIT 0 (/tmp/e4b3_br2.log), PERF maxDrawsPerFrame 216. Before build: browser 26 of 29 (3 new/changed checks fail cleanly), run.js NOBAL fails build rules, rangers, E4b3 (/tmp/e4b3_run_before.log).
- Shots (tools/shots_e4b3.js, final build, ERRORS 0): shots/e4b3_banner_desktop.png, shots/e4b3_banner_phone_844x390.png, shots/e4b3_build_red_msg.png, shots/e4b3_betrayal.png. Hook additions (read-only): __game.ui().banner {x,y,w,h,shown,text}, .you (Kaymuse sprite rect).
- Open: the UI-off fallback path (font/UI atlas failed to load) still draws the old banner at y 88 and a lit Test button: the E4b decision "switch off draws exactly what game_before_E4b.html draws" (frozen chamber 1 at 1.5 s is at banner time) would fail if changed; lead to decide. shots/build_ui_red_3x.png (shots_ui.js) predates the grey Test button. msgArea also shows on doorway-column tiles far from the door rows (whole columns c 1-2 / 23-24 are kept clear by the build rule). E4b3 writer done. Not published.
## E4b3 lead check (2026-12-02)
Lead runs on 80a6664b: run.js 56/56, browser.js 29/29, draws 217, heap +52 KB. Looked at e4b3_banner_phone_844x390.png: banner on top wall row, Kaymuse visible at spawn. Pushed as repo commit (see git log).
Fallback path (atlas fails / ui off) keeps the old banner at y 88 and lit TEST: kept, because the ui-off path must stay pixel-identical to game_before_E4b; on the E4e polish list.
- 14:40 owner: V logo sample approved ("ok"), md5 1x 748847d1. Kept as art9/logo/approved_v1. Lead follow-up: crown made larger with one clear crack (shown to owner before wiring).
- 15:00 owner: V logo with the new 45 px crown approved ("new"), md5 1x 0c8e5036. Kept as art9/logo/approved_v2 (v1 kept in approved_v1). Wire into E4c as a skippable splash before the title.
## E4c0 audit + owner decisions (2026-12-02)
Audit E4C0_AUDIT.md (read-only, 80a6664b): loop draws 60/s in every state; 99-100% identical frames on title/cards/build/pause; canvas backing k=4 (1664x832) always (L2947); warm-up only into a 1x1 scratch canvas; build layers built on the first build frame (12.9 ms); 0 frames over 50 ms; atlas grouping already fine.
Lead verified the touch bug: liftY (L2983) lifts every touch below grid top incl. TEST ON HERO at y 171-201 (L1060).
15:2x owner: frame rate = "Auto 30 when slow" (render every 2nd vsync while measured p95 > 20 ms for 2 s; desktop 60). Canvas = "2x + pixel font cards" (k max 2, cards and title in Ark pixel font).
## E4c0 writer
- 2026-12-02 start 80a6664b (== game_before_E4c0.html). End: thronefall.html = index.html sha 309ca6a8fa46, 4332 lines. Test backups: /tmp/e4c0w/browser_before_E4c0.js, ui_checks_before_E4c0.js. Not published, not pushed.
- Owner decisions in CONFIG with dated comments: FRAMECAP 'auto' + CAP_SLOW_MS 20 / CAP_SLOW_T 2 / CAP_FAST_MS 14 / CAP_FAST_T 4; K_MAX 2 (K_MAX_TEXT 4 while the UI is off or its font failed, keeps the E4b switch-off identity); UI.CARD_* and TITLE_Y (pixel-font cards). Assumption: "desktop stays at 60" = auto picks by measured drawn-frame time (rule 31), not by device; a fast desktop measures under 14 ms and stays at 60.
- 1 cause: audit L41-49 (99-100% identical frames redrawn 60/s) / removed by: render key (rkv/rkn, 18 inputs) + dirty flag (resize, context restored, tab shown, loads, cap change); stats.frames = loop callbacks, stats.draws = drawn / proof: browser "E4c0 render on change" (title 0, build idle 3, card 0, paused 0 draws in 3 s; live room 60/60).
- 2 cause: audit L43, L173-174 (2 full blits, 1631-2334 ops per hover) / removed by: one composed canvas per beat phase (uiF), preview dirty rect, grid layer cached by content key, slab + mini-grid atlas / proof: build frame = 1 blit (ui_checks check 1 changed on purpose: rects 2..4 -> exactly 1), "E4c0 same pixels" hover/placement path 0 px.
- 3 cause: audit L63-68 / removed by: HUD fillRect skipped with UI on; hearts, full dash meter, Hero bar baked into uiH on change; touch strip at rest = 1 blit / proof: count journey staticOps per room scene 3 (was 12), same-pixels plain/paused/dash/1 heart/boss1/phone 0 px.
- 4 + 9 cause: audit L45, L223 / removed by: title, cards, rotate drawn once into uiCard in the Ark font (look change, owner); long lines one glyph pass (uiTextLine, same pixels); k max 2 / proof: count journey fillText 0 on cards; "E4c0 pixel-font cards fit" 28 cards, 14 lines max, spacing >= 13, 0 over; label fit 81 labels 0 over; tools/k_diff.js: build and boss1 0 px; plain 179, remix 147, boss2 177 px, all in the Tesla charge ring (16 path rects at fractional positions); sprites/tiles identical.
- 5 cause: audit L201 / removed by: font/baseline set in ctxReset (resize, restore), fillCol/textAlign cached / proof: count journey red state sets 0 in every window.
- 6 cause: audit L205 (1x1 scratch warm) / removed by: warmMain draws every image and cached canvas 1x1 into the main canvas on the next drawn frame after a load / proof: "E4c0 warm-up" hook 23 sources on title frame 2, instrumented drawImage: 0 sources first drawn later (phone journey to boss2). Real-GPU gate: not run (no macOS runner this batch).
- 7 cause: audit L211 (12.9 ms first build frame, 4.9-5.5 room) / removed by: title-time prep jobs (floor base rows, slabs, mini grids, first run of grid/build/preview/room/HUD layers), room layer starts from the floor base, refreshes run in uiSync only below UI.SLICE_START_MS 1 ms and the draw waits a vsync above SLICE_MS 3 / proof: journey entry frames: shell part max 3.7 / 4.1 ms; GATE "<4 ms total" FAILS on logic frames: core startBuild / setupRoom alone 4.5-7.6 ms (unchanged core logic, not a layer build). Before: build 15.1-17.9, rooms 6.7-8.3.
- 8 / proof: "E4c0 frame cap": 7200-step state identical at 60/30/60 (draws 7057/3532/7062); auto: slow (26 ms) -> half after 2.2 s, draws/frames 0.5; fast -> back after 5.1 s. Stick read every vsync (readMove before steps). Real-phone fps gate: not run.
- Side finding cause: liftY lifted every touch below grid top / removed by: lift only when the lifted point is on the grid and the finger is not on TEST or LOCK (the literal "finger inside grid" would make the bottom row unreachable) / proof: "E4c0 phone ... TEST centre -> test, LOCK centre -> card"; phone tar-pit placement check still passes.
- Stale caches: "E4c0 no stale cache" 19 events (40 edits + 12 room visits, hover, resize, portrait rotate, cap 30, tab hidden/shown, card, hearts, dash, pause, Hero bar x2, room visit, new run title + build) each equal a full rebuild (screen + layers, context restore); restore vs fresh page 0 px; font blocked: old title 0 px vs before, k 3.
- Runs (final 309ca6a8): run.js 56 of 56 (/tmp/e4c0w/run_final.log), static FRAME PASS; ratchet vs game_before_E4c0: no new FAIL/WARN (11/10); browser.js 37 of 37 EXIT 0 (/tmp/e4c0w/br_final2.log), PERF maxDraws 205, heap +41 KB. Before build: 29 of 37, new checks fail cleanly (/tmp/e4c0w/br_before.log). Mutants (dash not baked, hover out of key, warm no-op, old liftY): 34 of 37, each caught (/tmp/e4c0w/br_mut.log); the hover mutant is caught by same-pixels, not by the stale check.
- Journey ms/s (phone 844x390 dpr 3, cap locked 60, tests/journey.js + journey_sum.js, table /tmp/e4c0w/journey_table.txt): every window saved more than the noise; e.g. build idle 246/241 -> 31, paused 249/236 -> 26, boss2 274/238 -> 111, plain 230/208 -> 94.
- Shots (tools/shots_e4c0.js, final build, ERRORS 0): shots/e4c0_title_desktop.png, e4c0_card_desktop.png, e4c0_card_phone_844x390.png, e4c0_build_desktop.png, e4c0_room_desktop.png, e4c0_phone_test_before_tap.png, e4c0_phone_test_tap_844x390.png.
- New files: tests/e4c0_checks.js, tests/journey.js, tests/journey_inst.js, tests/journey_sum.js, tools/k_diff.js, tools/shots_e4c0.js. Hooks added: setFrameCap (writer), frameCap, warm, cardFit, k, layers (read-only); core exports layoutBuild.
- Open: core logic frames over 4 ms (needs a core batch); the card layout now keeps the tap-line rows free (14-line cards use 13 px spacing); the auto cap and the 1-vsync holds are untested on a real phone.
## E4c0 lead check (2026-12-02)
Lead runs on 309ca6a8: run.js 56/56, browser.js 37/37 (8 new E4c0 checks PASS), draws max 212, heap +33 KB. Looked at e4c0_card_phone_844x390.png: pixel-font card readable, fits. Pushed (see repo log).
Open, gate not loosened: item 7 "<4 ms on first build frame and room entry" FAILS: core startBuild/setupRoom 4.5-7.6 ms alone (drawing now 3.7-4.1 ms). Next: E4c0b, profile first.
Writer calls confirmed by lead: auto frame cap picks by measured frame time on every device (rule 31; fast desktop stays 60); liftY lifts only when the lifted point lands on the grid and not on TEST/LOCK.
k=2 vs k=4: build, boss1 0 px diff; plain/remix/boss2 147-179 px in the Tesla charge ring (16 rects at fractional positions). Sprites and tiles identical.
## E4c0b writer
- 2026-12-02 start 309ca6a8 (== game_before_E4c0b.html). End: thronefall.html = index.html sha 005cffc8cef1, 4489 lines. Not published, not pushed. Scripts and logs: /tmp/e4c0b/.
- Profile (prof.js + inst.js: per-function timers, scene changes inside core.update; node --cpu-prof on eq.js): cycle 1 vs cycle 3 on the same work: startBuild 3.4-4.0 ms (markGates x6 2.3-3.3, passWithout x65) vs 0.4-0.5; setupRoom plain 3.8-8.9 ms (relocate 6.9, evalLayout x290, findRoute x294; placeSidekicks 1.0-1.8: findGate passWithout x49; computeSafeWindow 0.4) vs 0.3; node, warm code: room setup mean 3.8 ms, p95 9.6, max 34 (heavy layouts), findRoute self 9.2 s of goNext 15.3 s.
- 1 cause: relocate ran two full evalLayout (route BFS + every piece's threat) per tried spot (trace: relocate 6.9 ms, evalLayout x290, findRoute x294) / removed by: relocTry + trialEval: a non-solid piece leaves route and others as they were (only its own threat checked); a solid piece off the route leaves the route (BFS keeps a path when a tile off it is blocked), only DIRECTED pieces rechecked, and only when the new piece passes; a failed try is undone from relRoute/relOk (reset list: route when it moved, pathOk, pieces' ok, scratch tile, np; temps routeList/bfsPrev/threat redone by the closing evalLayout; spare slot as before); pass 0 skipped for solid non-DIRECTED pieces (never on the route; pass 1 visits the same spots) / proof: eq.js 60 seeds x 2 cycles, normal and heavy builds, new game per seed: 2114 + 2097 states (every layout slot, route, gates, map, pools, rnd tail) identical to old code; node room setup mean 3.84 -> 0.19 ms, p95 9.59 -> 0.34 (heavy).
- 2 cause: markGates and findGate ran a BFS (passWithout) for every 1-3 tile run (trace: markGates x6 2.3-3.3 ms, passWithout x65) / removed by: a run off a found entry-exit route answers yes without the search (no route: searched as before) / proof: same eq.js runs; markGates x6 0.2-0.3 ms.
- 3 cause: cold code on the first build and rooms (same work 3.7 vs 0.5 ms, 3.8 vs <0.15 ms) / removed by: a throwaway createGame made before the real one, played through core.warmStep (75 small steps: shapes, build, pieces, lock, setup parts, a whole climb with play) in requestIdleCallback time on title/card screens while >= UI.WARM_IDLE_MS is left (no rIC: one step per idle title/card frame under SLICE_START_MS); V8 shares feedback per closure site / proof: Chrome control, warm session: startBuild 0.5-0.6, setupRoom <0.15 ms; gate: warm-up done 171-316 ms after page start, worst title callback 0.3-2.0 ms, worst frame gap 16.8 ms; node ctxspec.js: room step 11.9/12.9/11.2 us one instance vs 11.1/12.1/10.8 two (no slowdown).
- 4 cause: scene setup, layer refresh and draw stacked in one frame (boss1: setupRoom 0.4 + uiSync 0.8 + render 1.5 = 4.0; plain: refreshHud 1.3 + render 2.4 = 3.9) / removed by: sceneNew (state or room.version changed by this frame's logic) holds the refresh to the next frame; the draw follows a refresh only while frame + drawEst stays under SLICE_MS (drawEst = slowest recent post-refresh draw, x DRAW_EST_DECAY 0.9 per draw, start DRAW_EST_MS 2.5) / proof: gate below.
- 5 cause: Chrome rasters a canvas when it is first drawn elsewhere, so the first room draw paid the rebuilt room layer (trace: drawRoom 5.0 ms with no child over 0.15; 4.3 with children 1.3) / removed by: rasterNow (1x1 drawImage into a 1x1 scratch canvas) after buildRoomLayer, refreshHud, grid part and panel part / proof: control game7f: flushOff 0.6-1.5 ms inside the slice, following draws 0.3-2.2, no 4-5 ms draws.
- 6 cause: the build screen refresh was one 1.4-4.4 ms job (uiText x26 0.8-1.4, uiPanel 0.6-1.2, grid 0.3-0.8) / removed by: refreshBuildUi in 3 parts (grid / tabs, header, bar, grid blit / panel), each its own slice, restart at part 0 on a newer uiVersion or a forced refresh; UI.HOLD_MAX 3 (was 2) / proof: gate build entries 1.2-3.0 ms; "E4c0 no stale cache" (40 edits, 12 room visits, new run) PASS.
- Test-only: the gate runs last in browser.js after the suite browser is closed. Control /tmp/e4c0b/crowd.js, same build: 7 other live game pages open (what browser.js leaves) 4.2-5.5 ms, none 2.7 ms. ui_checks preview check waits until the preview shows that tool on that tile (max 20 frames) instead of exactly 2 frames (refresh is sliced on purpose; comparison unchanged).
- New check tests/e4c0b_checks.js (item 7 gate, phone 844x390 dpr 3, cap 60, fresh page, 7 pieces per room, 2 cycles, scene changes inside core.update, window = change frame to first drawn frame): final browser.js run PASS worst 3.0 ms (build 2.9/2.4, plain 2.5/2.4, remix 3.0/1.8, boss1 1.4/1.1, boss2 1.9/1.9). Standalone runs: 3.0, 2.0, 2.2, 3.6, 2.3 ms. Before build, same method (E4C0B_MEASURE=1): worst 14.8 and 4.2 ms (plain 1 14.8, build 1 4.1, plain 2 4.2); the check fails it cleanly (no coreWarm hook).
- Logic unchanged: det.js (seeded bot, 7200 steps, cap 60 and 30) snapshot identical to game_before_E4c0b (933-char state incl. map, climb layout, counter log); balance.js 216 seeds both builds: output identical (/tmp/e4c0b/bal_before.txt vs bal_after.txt).
- Runs (final 005cffc8): run.js 56 of 56 EXIT 0, static FRAME PASS (/tmp/e4c0b/run_final.log); ratchet vs game_before_E4c0b: no new FAIL/WARN (same 11/10; createGame length FAIL 1616 -> 1705 lines); browser.js 38 of 38 EXIT 0, PERF maxDraws 204, heap +57 KB (/tmp/e4c0b/br_after4.log).
- Journey ms/s (phone, /tmp/e4c0b/journey_table.txt): not proven either way; frozen windows (no game frames) also drifted +3-7 ms/s between the before and after runs.
- Hooks added: coreWarm() (next warm-up step, -1 done), drawEst(i) (read-only); core exports warmStep (throwaway instance only). CONFIG: WARM_PLAY_STEPS 4, WARM_PLAY_SLICES 2, UI.HOLD_MAX 3, UI.WARM_IDLE_MS 8, UI.DRAW_EST_MS 2.5, UI.DRAW_EST_DECAY 0.9.
- Open: card refresh (refreshCardUi) 2.1-6.8 ms on lock-card frames (not in this gate); a tap within ~0.3 s of page start meets cold code; Safari fallback path (no requestIdleCallback) and real-phone timing untested.
## E4c0b lead check (2026-12-02)
Lead runs on 005cffc8: run.js 56/56, browser.js 38/38; item 7 gate worst 3.20 ms (build 1); draws max 204, heap +56 KB. Game has no localStorage/AudioContext, so the warm-up throwaway instance has no side effects there. Build preview now lags up to HOLD_MAX+1 = 4 frames (sliced refresh): owner told. Pushed.

## E4c1 writer
- 2026-12-02: STOPPED before any work. Projects tool (project_read) is not available in this agent session (ToolSearch finds no project tool). /home/claude/art9/scene/ is empty and art9/t3d/tools/ has no pose_sit.py; tower.py, scene_px.py, menu.py, room.py, throne.py, ambush.py not found anywhere on disk. No files written, no renders run.
- 2026-12-02 18:16 resumed after coordinator saved the scripts to disk (tower, scene_px, menu, room, throne; pose_sit).
- Edit 1 (needed to run, per HANDOFF): t3d/tools/convert.py line 8 added `if WHO == 'kaymusesit': WHO_P = 'kaymuse'`; backup tools/convert_before_E4c1.py. No other script edits.
- Chain: e4c1/heavy.sh (build kaymuse -> rig NO_GLB -> pose_sit -> dirs sit 0 with px4s/kaymusesit_fit.json = kaymuse_fit20.json, TILT 20 -> convert PX32=px32s -> tower.py out -> throne.py out), each Blender job under flock. Logs e4c1/heavy_run1.log, heavy_run2.log (0 tracebacks; EGL_BAD_MATCH warnings only, passes non-empty). Then scene_px -> out/start_bg.png, menu.py, room.py, e4c1/pack.py (packaging only, reuses the scripts' functions).
- Gates (scene/out/gates.json): semi 0 in tower_bg, menu_ui, throne_room, kaymuse_sit; colours tower_bg 37 (E1 37), screen with menu 43, throne still 41 (E2 42), bare room 38; contrast hover 13.9, idle 5.5, title 11.5, line 11.6, name tag 6.5; button 24 game px = 45.0 CSS px; atlas recomposes menu.py overlay exactly (3 hovers x 3 frames); room+sprite recomposes room.py scene(0) exactly.
- Determinism: full second run from clean intermediates: all deliverables, JSON, shots, GIF and px32s sprite md5-identical (e4c1/md5_run1.txt vs md5_run2.txt); Blender pass PNGs differ in md5 only by stamped Date/RenderTime metadata, pixels identical (5 of 5 scene passes checked).
- OPEN (owner/lead decision): still has 41 colours, not 42. Cause: convert.py line 124 keys the rim light on WHO, so 'kaymusesit' gets no rim (missing #a898b4). Proof: same sprite with RIM keyed on WHO_P (scratch e4c1/rimtest, 40 px differ) gives room_colours 42 exactly; shot e4c1/rimtest/out/throne_room_3x.png. Not applied: beyond the allowed edits.
- Assets copied to /home/claude/work/e4b/assets/scene/ (7 files). Room torches baked at frame 0 in throne_room.png. Shots in art9/scene/out/.
- Edit 2 (lead decision after the 41-colour finding): convert.py line 124 RIM `.get(WHO)` -> `.get(WHO_P)`. Rebuilt with two clean full runs (e4c1/full.sh rimA, rimB): throne still 42 colours (E2 42), semi 0 in all 4 PNGs, kaymuse_sit 18 colours, sprite equals the rimtest sprite; 23 deliverable/shot/sprite md5s identical (e4c1/md5_rimA.txt vs md5_rimB.txt). Assets re-copied to work/e4b/assets/scene (md5 match).
- Figures atlas: NOT re-run (t3d/final/figures_atlas.* still dated 12:02:32). The edit changes nothing for those figures: RIM only has a 'kaymuse' entry, and WHO_P differs from WHO only for crusaderb (-> crusader, no RIM entry) and kaymusesit.
## E4c1 lead check (2026-12-02): throne still 42 colours / 0 semi, tower_bg 37 / 0 semi (lead python check); looked at start_menu_3x and throne_room_3x. Rim fix on convert.py l.124 (.get(WHO_P)) = lead decision to restore the approved 42-colour still. Sent to owner for match confirmation. Pushed.
## E4d-prep ranger sit
- 2026-12-02 18:36: seated Ranger for the Blue ambush scene, same chain as E4c1 (script art9/e4dprep/heavy.sh = e4c1/heavy.sh with kaymuse -> ranger): build ranger -> rig NO_GLB -> pose_sit -> dirs rangersit sit 0 (px4s/rangersit_fit.json = t3d/ranger_fit20.json: ortho 1.1333, shift -0.03125, ground 28.27, TILT 20) -> convert PX32=px32s. Blender jobs under flock /home/claude/heavy.lock. Logs e4dprep/heavy_run1.log, heavy_run2.log (0 tracebacks; EGL_BAD_MATCH warnings only).
- Edit (only one): t3d/tools/convert.py line 9 added `if WHO == 'rangersit': WHO_P = 'ranger'` beside the kaymusesit line; backup tools/convert_before_E4dprep.py. thronefall.html not touched.
- Output: t3d/px32s/rangersit_S_sit00_1x.png (md5 0c44fed0..) + .json (631d1863..). Copy work/e4b/assets/scene/ranger_sit.png (md5 match) + ranger_sit.json (ground [16, 28.266], throne_at [208,116], draw_at_in_room [192,88]).
- Gates: semi 0; 11 colours; red ramp #8e1d2c/#e2432a/#ff8456 present (196 px recoloured to blue). Determinism: second run from clean intermediates (still/ranger.blend, game/ranger*_game.blend, px4s/rangersit_*, px32s/rangersit_* deleted) gives identical sprite PNG + JSON md5 (e4dprep/md5_run1.txt vs md5_run2.txt); Blender pass PNGs differ only by stamped Date/RenderTime metadata, pixels identical (3 of 3 S passes, re-render check).
- Shot: art9/scene/out/ranger_sit_on_throne_3x.png (throne_room.png + blue-recoloured sprite at (192,88)); looked at it: sits on the seat inside the throne back, boots on the seat front.
- Note (not changed, beyond the allowed edit): convert.py l.115 grey-sole rule is keyed on WHO == 'ranger', so rangersit has no #7c7690 soles; seated boots are not on the floor rows anyway.
## E4c2 lead (2026-12-02 19:40-20:45; the E4c2 writer made no change 18:30-19:37 and was stopped by the owner)
Built by the lead in-session. thronefall.html = index.html (sha below). Backup game_before_E4c2.html (= 005cffc8).
- Front end (shell only, core untouched): FEATURES.menu; V logo splash (approved v2), tower menu START/OPTIONS/CREDITS (menu_ui atlas), options volume (10 steps, localStorage in try/catch), credits (pixelfx line names Sprite Fusion/Hugo Duprez: sword-slash.js and hit-spark.js headers say adapted; Hollow Crown act.js not used), intro from intro.json (zoom 14, flash, iris 6, push 8, type 10, hold + tap line), returning player skips the intro at once.
- Music: Web Audio, spikes for title/build/test, coronation for rooms, -12.7 / -13.3 dB (to ~-24 LUFS), crossfade 0.8 s on the audio clock, master 0 on pause, context suspended when hidden, unlocked on first key/tap, navigator.audioSession 'playback'; file:// pages skip the fetch (silent).
- Entry gate fix: cause: splash entry frame 23.8 ms (canvases + first upload of the 1672x1470 logo strip + warm-up in one frame) / removed by: img.decode() before an image counts, canvases painted on one frame, warm-up on the next drawn frame, splash after that / proof: E4c2 entry gate worst 2.10 ms over 5 entries.
- Tests (game changed on purpose): browser.js pages set window.__noFrontEnd (listed test hook: old title, no music) so the other screens' checks run unchanged; e4c0b gate page too; asset copy uses fs.cpSync for the new assets/scene folder. New tests/e4c2_checks.js (11 checks, http-served pages, no flag): 0 of 11 on game_before_E4c2.html, 11 of 11 on this build.
- Runs: run.js 56/56 (static per-frame/per-event PASS); browser.js 49/49 twice; PERF run 1 worst 50 ms (once), run 2 worst 16.8 ms, draws 214, heap +64 KB. The 50 ms frame is open (not reproduced; heavy scene runs with the front end off).

## E4d writer
- 20:13: started. Backup game_before_E4d.html = b7d3faf0 (same as thronefall.html). Reading brief, ref player, data.
- 20:25: design read done (ref player, data, fe/card/build/room code). Plan: core G.scene/G.tut + scn table set by the shell; shell scene player on a 416x208 Uint32 buffer; tutorial overlay. Last cmd: python gem check (GEM_PX empty: throne glow px are side orbs rows 60-66, not top 40 rows).
- 20:37: core (G.scene/tut, scn, lockBuild/goNext/showCard, update branches) + shell (loader, idle prep, pixel-buffer player with all 11 effects, say/caption boxes, tutorial overlay, hooks) written. run.js 56/56, static PASS, ratchet no new FAIL/WARN. Next: browser smoke. Last cmd: check-static diff.
- 20:40: smoke OK: tutorial build lines flash (tabs, cruelty), blue ambush plays to caption, 18 frames of 9 scripts + ending look right (sheet /tmp/e4d/sheet1.png), 0 page errors. Fix: typed say prefix drawn as shadows (w+1) then bodies (w) so no column of the next glyph shows. Finding: GEM_PX empty with the approved throne (glow = side orbs rows 60-66), gem step is a no-op as in the preview. Next: tests/e4d_checks.js. Last cmd: node /tmp/e4d/frames.js.
- 20:46: tests/e4d_checks.js written (11 checks). Run 1: 7/11 (test-side faults: chamber reached without Lock, slash disc at UI.SLASH_AT, Test refused with a red piece). Open: ending window worst frame 11.7 ms (p95 0.4) - profiling next. Last cmd: node tests/e4d_checks.js.
- 20:49 owner: sprites_fx.png ranger warn/flash ramps approved ("ok" after the file was sent at 20:48); no longer an assumption.
- 20:54: fix: cause: the Test on Hero result card (showCard) cleared her line, so Lock & Arm line was lost / removed by: showCard no longer clears G.tut; lockBuild ends the build part (G.tut = -1, done |= 1) / proof: e4d_checks 11 of 11 (/tmp/e4d/chk5.log). Last cmd: node tests/e4d_checks.js thronefall.html.
- 21:04: before build: e4d_checks 0 of 11 (fails cleanly, /tmp/e4d/chk_before.log). Chamber box moved to y 42 (below the banner that stays up while time is held). browser.js now calls e4d_checks after e4c2. Running final run.js + browser.js. Last cmd: node tests/e4d_checks.js game_before_E4d.html.
- 21:12: browser.js run 1: 58 of 60 (/tmp/e4d/br_final.log). cause: the E4a/E4b switch-off checks find FEATURES by its literal ending "art: true, ui: true }", which my new switches pushed off the end / removed by: scenes and tutorial switches moved before menu (same values) / proof: next browser.js run. Last cmd: node tests/browser.js.
- 21:14: mid-word now measured on the last frame before the cut (prevT): 60 fps shows "...Even th|" then black. run.js 56/56 static PASS (/tmp/e4d/run_final2.log). Running final browser.js. Last cmd: node tests/run.js.
- 21:21: browser.js run 2: 59 of 60; the only FAIL is E4c0b item 7 warm "worst frame gap 33.4 ms" (limit 25; callbacks all < 2.6 ms). Noise band, standalone e4c0b_checks x3 each: this build PASS 3/3 (gap 16.7), game_before_E4d PASS 2/3 (one FAIL, callback 4.8 ms). Not proven to be ours; re-running the full suite once on the final file. Last cmd: node tests/e4c0b_checks.js (x6).
- 21:27 FINAL (thronefall.html = index.html = 8ad19b47; backup game_before_E4d.html = b7d3faf0):
  - Runs: run.js 56/56 + static FRAME PASS (/tmp/e4d/run_final2.log); ratchet vs game_before_E4d: no new FAIL/WARN (/tmp/e4d/ratchet_final.txt); browser.js 60 of 60 EXIT 0 (/tmp/e4d/br_final3.log, incl. 11 new E4d checks); tests/e4d_checks.js on game_before_E4d: 0 of 11 (/tmp/e4d/chk_before.log).
  - Entry gate: ambush 1.70 ms, ending 1.00 ms. Windows (phone dpr 3): ambush p95 1.10 / worst 2.90 ms, 92 ms/s; ending p95 0.40 / worst 2.80 ms, 71 ms/s.
  - Decisions: line 4 skips with no red piece; first-view tap finishes the typed line (seen: skip to the caption); ending taps do nothing on first view; scenes need http (file:// keeps the old card text). Team values not in the reference (CONFIG.SCENE): shake 2 px at 24 Hz, splash 0.6 s, pop 0.3 s, look dots, bubble / dizzy offsets.
  - Findings for the lead: GEM_PX is empty with the approved throne, so Yellow's gem step shows nothing (as in the preview). Red's lever is drawn under him once he reaches it (the reference's draw order). The ending cut lands at "...Even th|" (last frame), 83-84 of 88 chars.
  - Shots: shots/e4d_tut_build_line3.png, e4d_tut_chamber_slash.png, e4d_ambush_blue_sit.png, e4d_ambush_red_lever.png, e4d_ending_cut.png (21.75 s, the frame before the cut).
- 21:35: lead run on 8ad19b47: 58/60 (ambush entry 4.50 ms, E4c0b remix 1 4.2 ms). Profiling both entries. Last cmd: grep lead log.
- 21:40: fix 1: cause: the Lock & Arm callback held the Hero fill (profile: evalLayout 3.3 ms + fits 0.8 ms in lockBuild -> heroPlace) plus the first, cold scene paint (scPaint/scBlit first calls, putImageData + drawImage of a new canvas); control game_before_E4d Lock frame 4.1-5.0 ms in 4 of 4 / removed by: lockBuild split into start / lockRoom per logic step under the scene / lockFinish (same calls, same order; one call when scenes are off), scene player warmed in prep slices (each script painted per step time into the buffer, canvas drawn once at 1 px), card layer built after 1 s of scene / proof: Lock+ambush callbacks max 1.9 ms over 5 runs (/tmp/e4d/ctl.js), run.js 56/56. Next: E4c0b remix-1 ladder.
- 21:42: E4c0b ladder (standalone x4 each, entries build/plain/remix/boss1/boss2 x2 cycles): game_before_E4d over 4 ms in 4 of 4 runs (boss2 4.1, remix2 41.1, remix1 4.3, boss1 4.5 / boss2 5.6); this build in 1 of 4 (build1 4.7); remix1 here 1.6-2.1 vs before 2.0-4.3. The remix-1 4.2 ms is inside the baseline band (no E4d code on that path with __noFrontEnd beyond two lines in setupRoom). Running browser.js 3x in a row on the final file. Last cmd: node tests/e4c0b_checks.js x8.
- 21:48: browser.js run 1 of 3: 60 of 60 (ambush entry 1.80, ending 0.40, item 7 worst 2.30). Last cmd: browser.js x3 (running).
- 21:59: browser.js run 2: 60/60 (ambush 2.20, ending 0.40, item 7 worst 3.00); run 3: 59/60, item 7 FAIL on its title warm-up: frame 1 callback 5.8 ms (entries all < 3 ms). sha 2e9d80cd. Ladder on the warm-up callback next.
- 22:02: ladder (e4c0b x4 each): entries this build worst 2.6-4.0 vs before 3.4-5.4 (no regression); title warm-up worst callback this build 3.5/7.5/1.1/3.7 ms vs before 0.9/0.8/1.9/0.9 -> a regression on title frames, profiling.
- 22:05: fix 2: cause: ~1 MB of scene typed arrays made at page start (shell init) -> extra GC in the first title frames (profile: garbage collector 8.7 ms vs 3.6) / removed by: roomPix, kayF, kayHit, rngF made in the first prep slice, only when scenes load / proof: e4c0b x6 warm-up worst callback 0.5-2.9 ms (before build 1.1-2.7; was 3.5-7.5). Entries still 4.4 ms in 2 of 6 (before build 4.2 in 1 of 4): looking at which.
- 22:08: remix-1 ladder (e4c0b, entry worst ms): this build 3.4, 7.6, <3, <3, <3, 2.8, 2.1, 1.8; game_before_E4d 2.6, 2.0, 4.3, 3.4, <3 x4, 2.5, 3.6. Same band, one outlier each side; CPU profile of the remix-1 entry shows no E4d function (drawImage, refreshHud, drawRoomArt). With __noFrontEnd the only E4d code on that path is 2 lines in setupRoom. Not proven ours; running browser.js 3x on the final file.
- 22:16: final 3x browser.js: run 1 60/60 (ambush 0.90, ending 0.40, item 7 worst 2.80). Running 2 and 3.
- 22:26: FINAL after the lead gate fixes: sha ecac8878 (thronefall.html = index.html). browser.js 3 in a row: 60/60, 60/60, 60/60 (/tmp/e4d/br_fx_1-3.log); ambush entry 0.90 / 0.90 / 1.10 ms, ending 0.40 / 0.30 / 0.30, item 7 worst 2.80 / 2.70 / 2.50 (remix 1: 1.2 / 2.7 / 1.6). run.js 56/56 + static PASS (/tmp/e4d/run_fix2.log); ratchet vs before: 10 FAILs (was 11; lockBuild nesting gone), no new FAIL/WARN.
- 22:35: lead run on ecac8878: E4d ambush entry 4.80 ms (intermittent). Instrumenting frame parts in a test copy (inst_e4d.html).
- 22:41: instrumented e4d_checks x3 on inst_e4d.html (frame parts + heap): entry frames 0.3-0.9 ms every run; the slow scene frames (2.4-4.5 ms) are all render+rest, not update/uiSync/prep/fill (no lockPend, no refresh): the per-frame full repaint + putImageData. Lead added: repaint only on a 12 fps picture key. Implementing.
- 22:42: fix 3 (lead item): cause: drawScene repainted the whole 416x208 buffer and putImageData-uploaded it (346 KB) every drawn frame; the slow scene frames (2.4-4.5 ms, instrumented copy) were all in render / removed by: picture key floor(t * FPS) (FPS 12 from ambush_scripts.json, the approved preview rate): scEval + scPaint + putImageData only when the key changes, the cached sceneCan drawn every frame; push zoom, typed line (cached say canvases) and fade (one fillRect) stay per frame; core counts scene starts (G.sceneN) so a replayed script resets the shell state / proof: 15 frames of 10 scripts at k/12 identical to pre-change (0 px differ, /tmp/e4d/cmpA vs cmpB); e4d check 12 now asserts uploads per scene second <= 13. Running run.js, e4d_checks x5, browser.js x1.
- 22:52: e4d_checks x5: 11/11 each; ambush entry 1.00/1.10/0.60/1.90/2.30 ms, ending 0.40/0.30/0.30/0.30/0.20, uploads 9.8 per scene s; ambush window worst 2.4/15.9/3.2/2.2/2.3 ms (run 2: one frame 15.9 ms, p95 0.8, not traced). Running browser.js.
- 22:57: FINAL sha 081d3903 (= index.html). browser.js: 59/60 (/tmp/e4d/br_fix3.log): E4d entry gate PASS (ambush 0.80, ending 0.50, uploads 9.8/s); E4c0b item 7 FAIL: remix 2 entry 4.2 ms (frames [0.4, 4.2]; front end off, no scene code on that path). Open, not traced this round; earlier ladder: game_before_E4d over 4 ms in 4 of 4 standalone runs (remix1 4.3, remix2 41.1). run.js 56/56, ratchet unchanged.
## Lead 2026-12-02 23:05-23:35: rebuild guard + desktop keys
- Owner 22:37 "anything constantly rebuilt?": found the scene player repainting + putImageData every frame (rebuild check: 60.3/s on ecac8878). Writer fixed (081d3903): keyed on floor(t*12), 9.8-12 uploads/s.
- New automatic guards: run.js static rule "every pixel rebuild / upload in per-frame code is keyed" (KEYED: comment within 3 lines above; 3 unkeyed on ecac8878, 0 now); tests/rebuild_checks.js (menu/intro/build/chamber/throne 0 per s, scene <= 14 per s).
- Owner 23:12 keys (PC layout reference): Space = dash in rooms (confirm on cards/menus), J / left click slash, Shift / K dash, Esc / P pause. Tutorial caps 'Click' and 'Space' (CAP_W). No gamepad this release (owner). tests/keys_checks.js (fails on game_before_keys.html: Space slashed).
- Lead runs on 52906e7cf51b: run.js 57/57, browser.js 62/62, PERF worst 16.8 ms, draws 206, heap +75 KB.
- 2026-12-03 00:20 lead: owner 23:41 'use E instead of J': slash E / left click, J does nothing. keys_checks PASS (fails on game_before_keyE.html: J slashed, E nothing), run.js 57/57, e4d_checks 11/11 on c5e0c85f. Final panel agent was stopped at ~00:00 before writing its report (70 desktop shots in /home/claude/panel2/shots, no verdict).
- 2026-12-03 00:28 lead: test build 1c9e62c8 (= c5e0c85f + ?fps/#fps readout, run.js 57/57) published as a NEW private artifact 03774054-e200-4ee5-8d12-ea296b3fe5b7 (39 files) for the owner's phone test; the live artifact a9d86773 is unchanged. Final panel (time-boxed 25 min) judging 18c60fdd (same minus the #fps line).

## E4e1 writer
- 00:41: started. thronefall.html = game_before_E4e1.html = 1c9e62c8. Reading brief, panel, code spots.
- 00:42: coordinator added fix 9 (owner 00:42): minion spawns never on trap/hazard tiles; run.js check + balance.js before/after.
- 00:48: fix 9 code in (covered/spawnOk/spawnTile/settleSpawns/summonSkeleton, SPAWN_SAFE). Baseline balance 216 seeds running on game_before_E4e1 (/tmp/e4e1/bal_before.log). Next: fixes 1-7.
- 00:54: fixes 1-7 + 9 written. Spawn check (run.js 9z, standalone /tmp/e4e1/spawn_only.js): before 2535 of 5758 spawns on covered tiles = FAIL; after 0 of 5600 = PASS. Baseline balance (before): full good 4.3 / mid 2.6 / weak 0.5 clears per 12, yours 61/75/74%. Balance after running. Next: tests/e4e1_checks.js.
- 01:01: e4e1_checks 8/9 (returning-player check picked a chamber without guards: test fix next). Balance after (216): full good 3.6 (was 4.3, target 4-8), mid 2.7, weak 0.3; yours 62/70/74%. Measuring noise band (seeds 217-648, before vs after, /tmp/e4e1/bal_noise.log). Coordinator added fix 10 (music on phone, 00:58).
- 2026-12-03 01:05-01:12 owner (phone test screenshot, Split room): "this sort of room should not be available". Owner picks: remove Island, Keyhole, Hourglass (+ Split, lead: it was the screenshot); "because player will not follow one route the room must be designed that it have only one route"; pillars: "cannot build wall to wall in" = the player must not be able to place pillars wall to wall that close off / wall in part of a room. Level designer agent drafting 7 single-route shapes (/home/claude/shapes) for owner approval before shipping.
- 2026-12-03 01:02 owner phone screenshot shows the phone's sound mode muted (status-bar mute icon): noted for the music diagnosis.
- 2026-12-03 01:10 lead: SFX sample set (29 sounds, /home/claude/sfx) published as private audition artifact 11dbec13 for owner approval; not wired.
- 01:10: fix 10 code in (unlock on every activation gesture until running: keydown, mouse pointerdown, touch pointerup, touchend, click; silent buffer; music line on #fps). Balance noise: good full before 4.3/4.2/3.3, after 3.6/3.1/3.1 (seeds 1-216/217-432/433-648); SPAWN_SAFE off on the new build = before exactly (4.3/2.6/0.5); option SIDE_REMIX 2: good 4.4 mid 2.3 weak 0.6 yours 60/70/73% (seeds 1-216, not applied: owner/lead decision). Running gates.
- 2026-12-03 01:14 owner: SFX audition set approved ("ok"), 29 sounds as published (artifact 11dbec13, /home/claude/sfx/sfx.js). Wire next, after E4e1.
- 01:15: run.js 57/58 (/tmp/e4e1/run2.log): only FAIL balance good 3.6 clears (target 4-8). Fixed on the way: boss pieces / settle keep the boss gap (cause: settle moved ring-covered arena monsters next to entry/Hero; removed by: rule 3 + covered test in placeBossPieces; proof run2 boss check PASS); fire check sets Imps off (cause: imps no longer spawn on tar and reach the idle player at 3.95 s; game changed on purpose). Ratchet: no new FAIL/WARN (10/10). Running browser.js.
- 2026-12-03 01:22 owner: the 7 new single-route shapes approved ("ok") as in /home/claude/shapes/shapes.json (Zigzag, Serpentine, Spiral, Comb, Switchback, Gauntlet, Staircase); check.js PASS 49/49 (lead rerun). Wire after E4e2, with the pillar wall-to-wall rule.
- 01:35: fix 10 check (e4c2 item 12, sub-path /some/dir/): new build PASS (unlock start@pointerup:touch, ctx suspended -> running, both tracks 200 /some/dir/music/...); game_before_E4e1 FAIL (only resume@pointerdown:touch, which is not an activating event on iOS/Android). Note: headless Chrome emulated touch activates on pointerdown and Chrome later resumes anyway, so state alone cannot show the bug.
- 01:42: fix: cause: E4c0b entry gate over 4 ms in 4 of 8 runs (plain1 7.0, remix1 6.5/8.9, remix2 5.3; spawn rule off: 0 of 4; before build 0 of 3) = the new spawn search running cold on the first room entries / removed by: two JIT warm-up steps (spawnTile all rules + settleSpawns) / proof: e4c0b x5 0 over 4 ms, worst 3.2 (/tmp/e4e1/ladder_c0b.log). E4a + E4c0 pixel checks: compared copies switch SPAWN_SAFE off / show the old pause text (game changed on purpose). Running browser.js.
- 01:52: e4e1_checks 9/9 on the build, 0/9 on game_before_E4e1 (/tmp/e4e1/e4e1_*.log). Favicon check now counts server-side 404s (Playwright does not report the browser favicon request). Final run.js + browser.js next on the final file.
- 2026-12-03 01:54 owner: accepts the good-bot clear rate 3.6/12 (target 4-8) for now; one retune after the new shapes are in (E4e3). The run.js balance check is NOT changed: it stays red until that retune (owner-accepted known failure).
- 2026-12-03 01:55 owner: no full final check per batch now; one full round (run.js + browser.js + balance + real-GPU CI + panel) after the shapes batch (E4e3). Each batch still runs the checks covering what it touched.
- 02:00 FINAL E4e1: thronefall.html = index.html = db2bf3096a38 (backup game_before_E4e1.html = 1c9e62c8).
  - run.js 57/58 (/tmp/e4e1/run3.log): the 1 FAIL is balance good 3.6 clears/12 (target 4-8) = owner-accepted known failure (01:54; retune after the shapes batch; check unchanged). Static FRAME + keyed PASS. Ratchet vs game_before_E4e1: no new FAIL/WARN (10/10).
  - browser.js 71/72 (/tmp/e4e1/br3.log, ended before the 01:55 stop): FAIL E4c0b item 7 build 2 entry 6.3 ms (room entries all < 3 ms; not traced, open). Run br2 (before the warm-up fix) had E4c0b PASS but restore missing in E4c0 (fixed). PERF worst 16.8 ms, draws 206, heap +62 KB.
  - New checks fail cleanly on game_before_E4e1: e4e1_checks 0/9, run.js safe spawns FAIL (2535 covered), e4c2 sub-path music FAIL (resume only in touch pointerdown).
  - Balance (216 seeds, full build) before -> after: good 4.3 -> 3.6, mid 2.6 -> 2.7, weak 0.5 -> 0.3 (0.4 in run3); yours 61/75/74% -> 62-63/70/74%. Noise: before 4.3/4.2/3.3, after 3.6/3.1/3.1 on 3 seed sets; SPAWN_SAFE off reproduces before exactly. Option measured: SIDE_REMIX 2 -> good 4.4 mid 2.3 weak 0.6 (not applied).
  - Shots: shots/e4e1_test_phone.png, e4e1_guard_banner.png, e4e1_build_line5.png, e4e1_end_card.png.

## E4e2 writer
- 02:01: started (owner 01:55: straight after E4e1). Backup game_before_E4e2.html = db2bf3096a38. Reading brief, sfx.js API (init/id/play/lead, 30 ms retrigger, one BufferSource per play).
- 02:05: SFX wired: block pasted verbatim between core and shell; core counts 29 events (G.sfx, edges); shell sfxPump per frame, sfxPlay (pause/hidden gate, cap 2 per 50 ms), menu/options/trapdoor direct; options 2 rows (Effects volume, saved tgiootgy.sfx). Running run.js.
- 02:09: run.js 57/58 (only the accepted balance FAIL, good 3.6). Ratchet: 1 new FAIL = "function Builder is 94 lines" inside the verbatim SFX block (brief: paste as one block, do not change) -> lead decision. tests/sfx_checks.js written (6 checks); running it.
- 02:14: sfx_checks 6/6 on the build, 0/6 on game_before_E4e2 (fails cleanly); wired into browser.js. Running e4c2, e4d and key checks (front end, options and scene code touched).
- 02:21 FINAL E4e2 (partial checks per owner 01:55; full browser.js waits for the end): thronefall.html = index.html = 22ef729e0f8d (backup game_before_E4e2.html = db2bf3096a38).
  - run.js 57/58: only the owner-accepted balance FAIL (good 3.6). sfx_checks 6/6 (0/6 on game_before_E4e2). keys_checks PASS, e4c2 12/12. e4d 10/11 once (guard line still up after Enter, end line 13 done 3), then 11/11 twice: flaky, not traced (probe /tmp/e4e2/g13.js: Enter ends the guard line normally).
  - Ratchet: 1 new FAIL, "function Builder is 94 lines" inside the verbatim SFX block (brief: paste unchanged) -> lead decision.
  - Render: SFX.init after the music fetch+decode is done (state loaded/failed/off), on the title: 29 sounds, one per setTimeout(0) slice, 224 ms total, worst main-thread slice 7.4 ms (/tmp/e4e2/ms.js). Not rendered yet = SFX.play returns false = silent.
  - Design: core counts 29 events as edges (G.sfx, exported SFX_EVENTS); shell sfxPump once per frame plays each changed count once (8 spike grids on a beat = 1 strike); sfxPlay gates pause/hidden, cap 2 per 50 ms (FE.SFX_CAP / SFX_CAP_WIN); SFX gain beside the music master (FE.SFX_VOL 1.0), Options row 2 "Effects volume" saved as tgiootgy.sfx; ambush stinger on the trapdoor-open edge.
- 2026-12-03 lead: E4e2 22ef729e accepted into the chain. Ratchet FAIL 'function Builder is 94 lines' is inside the approved verbatim SFX block: lead accepts it as a known style FAIL (same class as the createGame length FAIL); the sounds stay unchanged. Open for the final round: E4c0b build-2 entry 6.3 ms (untraced), e4d guard-line flake (1 of 3).

## E4e3 writer
- 02:22: started. Backup game_before_E4e3.html = 22ef729e0f8d. Reading brief, shapes.json, check.js.
- 02:23: shapes swapped (7 approved, names in TEXT.shapes), pillar rule in placeAt (pillarWallsIn: (a) pocket BFS from the entry, (b) 8-connected pillar group touching walls N+S or W+E), TEXT.msgWallIn. Running run.js.
- 02:26: run.js 46/58 with the new shapes (/tmp/e4e3/run1.log). Balance (run.js child, 216 seeds, full build): good 0.2 / mid 0.2 / weak 0 clears per 12 (before 3.6/2.7/0.4), yours 40/57%, Test on Hero 3.4. Trace (/tmp/e4e3/trace.js fuzz f6): the good bot is not stuck, it is slow: 35-40 s per Spiral chamber (route 65 tiles, a perfect run 12.2 s) and the fire front (1 column / 1.7 s) burns it from rt 30. Measuring fire-speed options (no retune applied).
- 02:27: run.js new checks: one-route rules (loops/islands/square) PASS on the 7 shapes, mutation rejects Hourglass/Island/Split/Keyhole; pillar rule: per shape a walling placement (single, pair or diagonal pair) refused with msgWallIn, the same accepted by the pre-E4e3 code, a free pillar accepted. Next: fixture-based mechanics checks that used the old shape 0 geometry.
- 02:31: coordinator 02:30: owner-agreed retune now (targets GDD; do not touch shapes, tells, spawn rule; knobs budget/cap, sidekicks, fire, hearts/orbs, counter bag). run.js now 55/61 with fixtures (old Zigzag/Hourglass written into the test cores for the mechanics checks). Tracing deaths by source.
- 02:41: cause trace: deaths by source (216, full): good fire 128 of ~211 deaths, lantern 37, pincer 14; fire share 47%. Screens (72 seeds, good): FIRE_COL_TIME 3.4 -> 0.5; +BUDGET 7 -> 1.2; fire off + BUDGET 7 -> 1.5 (19 timeouts); FIRE 3.4 + FIRE2_DELAY 40 + BUDGET 7 + HEARTS 5 -> 3.3 (yours 47%). Bot dump (/tmp/e4e3/trace4.js, seed 10 Spiral): the good bot stands still 24 s at (8,2): every move east scores hazard 27-40 (a laser beam along the 2-wide corridor fires each beat; the corridor run is longer than the off-window), then the fire catches it.
- 02:50: candidate 1 at 216 (FIRE_DELAY 10, FIRE_COL_TIME 3.4, FIRE2_DELAY 40, BUDGET_PER_ROOM 7, HEARTS 5): full good 5.1 / mid 4.8 / weak 1.2, yours 52/67/70%, restarts 1.41/2.17/3.7 = all in target; Test on Hero full 3.4 (balance.js measures it on the unmutated CONFIG). HEARTS 5 breaks the HUD (hearts end at x 51, the Dash label starts at 38): screening HEARTS 3 instead.
- 03:17: 3-heart screens (72, good): FD15/FCT4.0/B7 -> 3.0; FD10/FCT3.4/B7/ORB0.5 -> 2.7; FD10/FCT3.4/B6/ORB0.35 -> 3.3; HEARTS 4 -> 4.0. Confirming HEARTS 4 at 216 (smaller HUD change than 5: hearts end x 42 vs 52; the Dash label starts at 38).
- 03:20: HEARTS 4 at 216: good 3.8 (misses 4) -> adopting candidate 1 (first setting meeting every bot target at 216): HEARTS 3->5, FIRE_DELAY 3->10, FIRE_COL_TIME 1.7->3.4, FIRE2_DELAY 16->40, BUDGET_PER_ROOM 15->7; HUD: Dash label 38->54, meter x 64->77, w 40->28 for 5 hearts. Running balance on the file (Test on Hero) and run.js.
- 03:28: balance on the file (216, full): good 5.1 / mid 4.8 / weak 1.2, yours 52/67/70%, boss restarts 1.41/2.17/3.7: all in target. Test on Hero full 1.8 hits per room (target 4; budget 7 means fewer pieces): MISSED, not retuned (TEST_TIME 15 -> 2.8, 20 -> 3.8 measured, /tmp/e4e3/toh.js). Running run.js.
## Bug hunt (read-only, 22ef729e, 2026-12-03 02:30-03:10) - lead accepted
- Entry frame 6.3 ms: not game work. Failing frames used 1.3-2.1 ms CPU vs 4.7-5.9 ms wall; 0 GC in any frame; control page doing a fixed 1.5 ms/frame went over 4 ms in 12 of 12 runs (to 19.5 ms) on this 2-vCPU VM. Gate moves to trace CPU time (wall still reported); the patched gate fails a copy with +5 ms real work in setupRoom (mutation). Nothing unused is drawn on the entry frames.
- Unused-render audit (6617 frames, 55 canvases): real waste = uiCard painted under the ambush scene then repainted before shown (2x, 4.7 ms, one 4.0 ms frame); uiF[0]/uiF[1] build phase recomposed before shown (11x, 3.0 ms); uiBan 9x 0.3 ms. Others by design (warm-up, rasterC scratch, prepared ahead). Planted unused canvas caught 45/45.
- Guard-line flake = GAME bug: during the 1.2 s chamber-line hold play runs and the fire hurts her (FIRE 4.7 s to her column); die() never clears the tutorial line. Lead decision: TUT.SAFE on (no damage while a chamber line is up; tutorial never kills; game-bug-hunting rule) + die() clears the line.
- Patches: /home/claude/work/hunt_patches/ (to apply after the E4e3 retune).
- 03:38: hunt patches applied (game TUT.SAFE + die() clears the line; e4d safety check; e4c0b CPU-time gate). Bots never see tutorial lines (G.tutOn is set by the shell only), so TUT.SAFE does not change balance.js. run.js after death-scenario fixes: next run pending. Next: render waste fixes (uiCard under scene, uiF build phase, uiBan) and the render audit check.
- 03:44: render fixes. uiCard: cause: card built at 1 s of scene, rebuilt when Lock & Arm finished under the scene (audit 2x 4.7 ms) / removed by: scCardWait for the whole scene (SC.CARD_AFTER removed). uiF[0/1]: cause: both beat phases repainted on every preview change, the hidden one overwritten before shown (11x) / removed by: owed rect per phase, only the phase on screen painted, the other on its beat. uiBan: cause: baked on every HUD refresh + clearRect before an opaque fill / removed by: bake on text change, no clearRect. sceneCan: cause: picture painted on a frame that showed the caption / removed by: scEval at t first. Proof: tests/render_audit_checks.js (new, in browser.js) next run.
- 03:49: E4e3 render audit check: PASS on the build (0 found), FAIL on game_before_E4e3 (20: uiF over in build). Shots: shots/e4e3_shape_<7 names>.png, e4e3_pillar_refused.png (Gauntlet 21,1: "Pillars, not prison walls. Leave a gap."). Fire-window fixes in the monster hazard checks. FINAL FULL ROUND starts: run.js.
- 03:56: FINAL ROUND run.js on 23d31cc6396d: 58/61 (/tmp/e4e3/final_run2.log). FAILs: combos (glyph+any 0/3, vine combos 1/3: good bot on the new shapes), fuzz 32/40 (good bot slow on Spiral/Switchback), balance (only Test on Hero 1.8 < 4; clears/yours/restarts in target). Static FRAME + keyed PASS. Running balance.js (216) then browser.js.
- 04:05: FINAL balance.js 216 (/tmp/e4e3/final_bal.log): full good 5.1 / mid 4.8 / weak 1.2, yours 52/67/70%, restarts 1.41/2.17/3.7; Test on Hero full 1.8 (miss); light build good 8.6 / mid 7.4 / weak 1.5. browser.js running.

- 07:35 (after the 04:10 server stop): classifying the 17 FAILs. GAME WRONG #1: HUD Dash label 54..76 in slot 54..75 (my retune layout, 1 px over) -> DASH_X 77->78, DASH_W 28->27 (Brutal slot still from 109). This also clears the fit lists in E4b2 HUD, E4e1 guard banner and E4e1 pause checks.
- 2026-12-03 owner decisions: (1) cruelty budget stays 60 total (BUDGET_PER_ROOM 15); retune bots back to targets with other knobs only (hearts, fire timings, orbs, sidekicks, counter bag). (2) Test on Hero 1.8 < 4: leave it, ship with the miss noted; balance check stays as is (not loosened).
- 07:36: OWNER DECISIONS: BUDGET_PER_ROOM back to 15 (60 total); retune with hearts (HUD fit), fire, orbs, sidekicks, counter bag only; Test on Hero miss accepted. Screening at 72 (good, full build) on budget 15.
- 2026-12-03 07:37 owner decision: hearts stay 3 (HEARTS 3). Combined with budget 15: retune with fire timings, orbs, sidekicks, counter bag only; HUD returns to the 3-heart layout.
- 07:38: OWNER 07:37: HEARTS back to 3 (comment "owner 2026-12-03: hearts stay 3"), HUD back to Dash 38 / 64 / w 40. Budget-15 screens before that (72, good): H5 FD20 FCT5 F2D60 -> 2.5; H6 +ORB0.4 -> 3.5; H7 +SIDE 1/2 -> 5.7 (hearts now fixed, so not usable). Screening fire/orbs/sidekicks only with hearts 3, budget 15.

## E4e3 writer HANDOVER (07:38, owner STOP)
- thronefall.html sha 8ddbdcd9f4b9 (index.html NOT updated: still the E4e2 file 22ef729e0f8d).
- Changes since 23d31cc6: HEARTS 5->3 (comment "owner 2026-12-03: hearts stay 3"); BUDGET_PER_ROOM 7->15 (comment "owner 2026-12-03: budget stays 60 total"); HUD back to DASH_LABEL_X 38, DASH_X 64, DASH_W 40. Still in from the 02:30 retune: FIRE_DELAY 10 (was 3), FIRE_COL_TIME 3.4 (was 1.7), FIRE2_DELAY 40 (was 16); their comments still cite the old 02:30 numbers, which are void now.
- Test changes since 23d31cc6 (not run yet): tests/cmp_copy.js (new; old build + new SHAPES + retuned values for the switch-off pixel checks), used in browser.js E4a, ui_checks.js E4b, e4c0_checks.js; reference-room fixture (pre-E4e3 Zigzag in shapeMask[0]) in browser.js mouse/betrayal/phone checks, e4d tutorial-lines check, e4e1 red-piece cases. sfx_checks fixture + fire wait NOT done.
- Jobs: none running, none killed (the last screens finished before the STOP).
- Screens with hearts 3 / budget 15 (72 seeds, good, full build): FD20 FCT5 F2D60 ORB0.5 SIDE 1/1 -> 1.8 clears (yours 74%); FD30 FCT8 F2D90 ORB1.0 SIDE 0/0 -> 2.3 (yours 72%). No setting of the allowed knobs reached good 4 (target 4-8). Top killer is now the player's own lantern, then fire.
- Next exact step: the owner picks a candidate or relaxes a fixed knob. Then set the chosen FIRE_*/ORB/SIDE values in CONFIG with fresh comments, finish sfx_checks (fixture + wait FIRE_DELAY + FIRE_COL_TIME + 1 s for fireTick), and run run.js, browser.js and balance.js once under flock on the final file.

## E4e4 release (lead, 2026-12-03 08:00-08:30)
- Owner 07:5x: balance option A: FIRE_DELAY 30, FIRE_COL_TIME 8, FIRE2_DELAY 90, ORB_CHANCE 1.0, SIDE_PLAIN 0, SIDE_REMIX 0 (6284ed174b6f).
- Owner 08:07: "increase cost of lantern": CRUELTY.lantern 2 -> 3 (0ca67688d67e = release build). Owner then ordered the release (cover, screenshots, page text, zip) without the remaining fixes.
- Checks brought to the owner's current decisions (game changed on purpose): run.js budget 60 (was 28), hearts 3 (was 5), fire and Brutal waits from CONFIG (were fixed 20 s); game_before_E4e3.html restored from 2eff35b for the shape mutation check; sfx_checks reference-room fixture + fire wait.
- run.js on 0ca67688: 58/61 (/tmp/e4e4/run3.log). FAIL combos (glyph+any 0/3: trace shows the good bot standing still in chamber 1 with exit open, guards 0, no damage, for 80 s: bot stall, cause not yet named), fuzz 27/40 (same stall), balance (good 2.6 accepted miss; mid 1.9 < 2 and mid restarts 0.63 < 1 NEW misses; Test on Hero 3.4 accepted).
- browser.js on 6284ed17 (before the lantern change): 78/82; 4 FAIL = switch-off pixel comparisons via the new cmp_copy.js (control shows 0 px with the switch on: the comparison does not draw; check fault suspected, not proven). Not re-run on 0ca67688.
- Real-GPU perf CI not run on this build.
- Release: release/ (cover_630x500.png from tower_bg + title plate at exact 2x, 5 screenshots from the unzipped zip served over http, 0 page errors; ITCH_PAGE.md). Zip: index.html + assets + music, 5.5 MB, secret scan clean.
- 2026-12-03 ~09:35 OWNER DECISION: Sidekicks back to 2/3 per chamber, ORB_CHANCE back to 0.2 (option A's 0/0 and 1.0 were chosen on bot numbers distorted by bot stalls). Fire stays option A. Also in (panel 08:38/08:42): M1 greed line fix, LANTERN_R 4 -> 3, SAW_SPEED 80, SKEL_SPEED 50, FIREBALL_SPEED 120, DRONE_GAP 1.8 (BEAT 2.1 rejected: safe windows 0.25 s). Bot fixes (bot.js): glyph and vine tax off when cursed/stalled, saw margin 10 px when stalled, dash through blades when stalled. Candidate run (216): balance all targets met, Test on Hero 4.3; fuzz 35/40.
- 09:50 FINAL ROUND on 5b51692e975f: run.js 62/62 (/tmp/e4e4/run10.log), browser.js 82/82 (/tmp/e4e4/br3.log). Release zip rebuilt from it; screenshots 01-03 retaken from the unzipped zip (0 page errors); title pixel-identical to the cover's source.
- 10:30-11:50: skeleton bone throw (owner pick "thrown bone only", sprite approved), BOSS_TRIES 8 (owner "no unlimited retries"; 5 measured good 3.9 < 4), weak-blade line (owner 10:46), ENTRY_GRACE 0.4 (exploit sweep: saw hit at 0.27 s after entry). Exploit sweep tests/exploit.js. FINAL ROUND cdbcff9bf497: run.js 63/63, browser.js 82/82. Release zip + screenshots retaken from the unzipped zip.

## E4f continue (lead, 2026-12-03 12:25-13:05)
- Owner 12:21-12:23: a continue that only works after a retaken throne; penalty "minus a quarter of cruelty points"; saved on the device (owner pasted the panel's yes).
- Reading taken: each paid continue takes 25% of the banked cruelty points (sum of cruelty x 250 x pact multiplier of won cycles) off the banked score and off that sum (so the next continue costs a quarter of what is left). Paid = the continue point was armed by Lock & Arm (a death, or a tab closed mid-climb); a point resumed before locking is free.
- Game: index.html 48bc7758474b (backup game_before_E4f.html = cdbcff9b). CONFIG FEATURES.cont, CONT_PENALTY 0.25, FE.KEY_CONT 'tgiootgy.cont'; TEXT contGo/contNew/contCost/contFree/contFled/contTitle/contCount. Core: cont point saved in goNext('cycle'), armed in lockBuild, used by goNext('cont'), cleared by restart/title/end; die() offers CONTINUE / NEW RUN past a throne; the title offers it when a point is saved; the Hero's marbles restored from the throne; end card shows "Continues: N". Shell: choice buttons on 'card' and 'over', labels by G.choiceKind; save written only when G.contVer changes; load in fePrefsLoad (contLoad refuses malformed data).
- Checks: run.js 9x (new) + learning/brutal new-run steps now pick NEW RUN (game changed on purpose); tests/cont_checks.js (3, in browser.js).
- Proof: run.js 64/64 (/tmp/e4f/run3.log), browser.js 85/85 (/tmp/e4f/br1.log) on 48bc7758474b = 149 of 149. Mutation: game_before_E4f.html run.js 63/64 (only 9x FAIL), cont_checks 0/3. Software-GPU worst 33.3 ms, heap +53 KB (counts only).
- Not run: balance.js (no climb rule changed), real-GPU perf CI, real phone. Release zip NOT rebuilt (release is still cdbcff9b). Nothing committed.
- Shots: builds/e4b/shots/f1_resume_card.png, f2_death_card_continue.png (death lines from a real weak-bot death at cycle 3).

## audit1 (lead, 2026-12-03 23:27 - 2026-12-04): the 16 audit questions, owner "fix them"; "follow theme and player not to know the twist"
- Owner decisions (23:27, binding): all 16 audit questions answered "fix them"; the twist stays hidden until the betrayal card.
- Lead readings stated to the owner: Q4 tap on own non-aimed piece = the piece's tile when the tile above cannot take the tool, else the
  ghost above (so every tile stays reachable); Q6 red only for a piece that would wall off the route, no ghost where a tap does not place,
  turn or erase; Q14 one rule: ghost exactly one tile above the finger, the finger's tile where the tile above is not buildable floor
  (top row included); Q16 checks run the shipped settings by default.
- Fixes (cause / removed by): F1 shell uiGhostDir read the facing through core.placeAt, which turns since turn1 / core.ghostEval reads it
  without changing the layout (probe hov.js: 3 hovers 1,1,1; hov2.js: 1 step per tap). F2 TEXT.tools.lantern 'Lantern 2' / 'Lantern 3'.
  Her box: tap hit the grid under it / buildRegion 1 = her box -> input.confirm only. Cancel: pointercancel -> onUp / onCancel, no tap.
  Lift: 18 px from a tile's top 4 px reached two rows / liftY snaps one tile. Q4 keepFinger only kept aimed pieces / liftUp rule above.
  Press/release: tap on release wherever / same region required. Right click: any button / main button only, contextmenu suppressed.
  Test: Esc/P cleared before updateTest / they end it; banner testStop all test long. Q7 msgAllFull in placeAt; Q8 msgNoFit (patchOff).
  Q12 msgTurnHint (strip, body colour) on placing a turret/laser/saw. Q13 lockFill / lockLeft twist-safe; glyph pattern twist-safe.
  Switch FEATURES.ghostRule (off = the old ghost, for pixel comparisons via tests/cmp_copy.js spawnOff).
- Checks: run.js freshCfg = shipped; oldRuleCfg (LEGAL_ANY off, kid1 off) for buildRules and E4b3, oneCardCfg for card-reading checks
  (rangers, imps, metaC, deathCard); passCard() goes through the short betrayal cards; fire check bound +5 s for the cards. New run.js
  "audit1 core"; new tests/audit1_checks.js (9, real pointer events, on the shipped build). browser.js runs everything on the shipped
  build (GAME_KID0 kept, unused by default). Old-build proof: game_before_audit1.html fails audit1 core and 9 of 9 audit1 browser checks.
- E4c2 entry gate: one 4.40 ms in a full run; standalone new 3.2 / 3.3 ms vs old 3.5 / 3.5 ms (same known flaky gate, not this batch).
- GDD v7 in docs/GDD.md and the Project; release/ITCH_PAGE.md controls made twist-safe (no climb controls on the page).

## audit2 (lead, 2026-12-04): owner 23:32 "smarten up the minion not to walk into the trap, let kaymuse attack have a knock back effect"
- Minions: cause: computeChase was a plain BFS, so every steer() path went straight over spikes, tar, lasers, saws, fire / removed by: the
  chase map is a shortest path with MON_AVOID (8) extra steps per tile covered() reports (Dial's buckets, made once) / proof: run.js
  "audit2": trap tiles on all chase paths 10465 -> 3088 (3 seeds x 3 player spots), never more from any tile, reach unchanged, 202 of
  1496 trap paths made clean. Switch FEATURES.monAvoid (off = the old BFS distances).
- Knockback: a slash shoves a hit minion SLASH_KB 22 px over SLASH_KB_T 0.14 s (not the Hero, not a Shield Wall link, not a blocked
  Crusader slash); moveBox stops it at walls; it does nothing else while shoved; traps still hurt where it lands. Switch FEATURES.slashKb.
  Proof: run.js "audit2": shove 23.6 px on open floor, not pushed with the switch off, stopped at a wall.
- Balance (216 seeds, run.js): good 4.5 -> 4.3 clears, mid 2.1 -> 2.8, weak 0.2 -> 0.3 (all inside the owner's bands); sweep 6/6 x 3.
- Runs on d0ef05d014f4: run.js 72/72 (/tmp/run_a2b.log), browser.js 104/104 (/tmp/br8.log). Old-build proof: game_before_audit2.html fails "audit2".
- Release zip "The Game Is Out To Get You (d0ef05d0).zip"; screenshots retaken from the served zip (0 errors).

## gate1 (lead, 2026-12-04): owner 01:54 "menu entry speed check over 4 ms (4.4-4.7) in 3 of 5 full runs ... find, probe for cause, then solve, no guesswork"
- Harness: probe/gate/gate2.js = the check's own flow and timing, 1x, no DevTools, run alone. Old build (d0ef05d0): 8 of 10 runs over 4 ms
  (menu to 7.5, intro to 7.9, splash 5.3, room 4.0-4.8); earlier batches 7-9 of 10. The full suite does not crowd the gate:
  probe run of browser.js, main browser (7 pages) closed in 271 ms before the gate; no other Chrome CPU during it (/tmp/gate_probe.log).
- (a) cause: sfxStart -> SFX.init's synchronous first step, 2.4-4.4 ms inside menu/intro frames (aligned CPU profile, slow.js) /
  removed by: SFX.init starts in its own setTimeout task (sfxInitTask) / proof: menu+intro entries over 4 ms in 7 of 10 runs -> 1 of 70 (menu 4.30).
- (b) cause: build entry frame 1 logic 2.8-3.9 ms = startBuild -> evalLayout -> markGates for 6 layouts / removed by: GATE_CACHE (per
  shape, checked against the shape mask), filled in idle time by the warm core / proof: run.js "gate1" cache check (mutant that ignores
  the mask fails it).
- (c) cause: build screen part 2 paid 1.4-3.0 ms to flush part 1's queued draws / removed by: rasterNow(uiB) at the end of part 1.
- (d) cause: one title warm job drew the whole build screen, 2.6-4.5 ms of a splash frame / removed by: one part per job (jobs 1-7).
- (e) cause: climb room layer built in one job 2.4-5.2 ms (tiles 1.0-2.3 + flush 1.2-2.9) / removed by: two half-room parts
  (buildRoomPart), tutorial box in its own slice, HOLD_MAX 3 -> 5.
- (f) cause: splash strip slab 204x35 looked up every pixel's colour, 3.5-5.6 ms in one job (instrumented), lookups 0.5-1.9 of it
  (slab.js); and uiPrep ran 3 jobs back to back / removed by: uiSlab skips the middle columns (colour fixed for dx >= CORNER+2; same
  fill calls for 12480 sizes, run.js "gate1" slab check, mutant fails) and a 2nd/3rd job starts only under UI.SLICE_START_MS.
- Check change (stricter, not looser): tests/e4c2_checks.js times each entry until its first drawn frame (at least 3, at most 12 frames).
- After: 6 of 70 runs over 4 ms alone (1/10, 1/20, 2/20, 2/20; was 8 of 10). Residual named, not removed: main-thread stalls. Control page
  (no game, 1.5 ms busy frame): 2 of 3517 frames over 4 ms (7.5, 8.3). Traces: V8 FlushInstructionCache 2.1-3.4 ms (tiered code install),
  first-call compiles 1.8-4.1 ms at build/room entry. Tried and NOT shipped: //# allFunctionsCalledOnLoad (first-call compiles in entry
  windows 72/21/3/28 -> 0, first frame +10 ms) left the gate at 2 of 20 vs 2 of 20.
- Final code 44b1ee03aa86: run.js 74/74 (/tmp/run_gate1.out). CORRECTION (it1, 2026-12-04): the "browser.js 104/104, gate worst
  2.90 ms" run had no file argument and tested the stale default thronefall.html (01:36, pre-gate1), not 44b1ee03. The first browser
  suite on gate1 code is the it1 run below (gate worst 2.20 ms). Defaults now point at index.html and print the file's sha.
- Release zip "The Game Is Out To Get You (44b1ee03).zip"; screenshots retaken from the served zip (0 errors).

## it1 (lead, 2026-12-04): owner 08:51 (Discord advice: players see the screen but do not know what is happening, so no "it")
- Turn preview: cause: the preview tiles of an aimed piece were the Kaymuse category's pattern sprite, dark red (122,30,52) off the
  beat, which reads as "refused" / removed by: uiDashBox, dotted hollow boxes in the piece's own line colour (UI.RAY: turret orange,
  laser pink, saw cyan), denser on the beat; switch FEATURES.rayPreview / proof: tests/it1_checks.js (real hover, canvas pixels over
  1.25 beats: orange 44-92 px in every sample, red 0; switch off brings the red back; game_before_it1 fails).
- Text: 28 player strings said "it"/"its" (tutorial 3/4/6/7/11/13, taunt, patterns turret/tar/laser, msgTurnHint, seen banners,
  lockLeft, testMore, betrayal2, a pact option, victory2, endAsk, contCost, 8 death-card tips): each now names the thing ("Tap the
  piece again to turn the aim", "Fires along the line each beat", "Cross behind the blade"...). Twist check still passes (first try used
  "down the", banned there, reworded). run.js "it1" (0 strings vs 28 on game_before_it1); e4d pinned tutorial lines updated (owner
  change, still verbatim + fit); GDD quotes updated (the Project GDD copy still has the 3 old quotes).
- Pixel comparisons: game_before_it1 (gate1) passes E4b/E4c0 same-pixel checks as is; it1 needed tests/cmp_copy.js: rayPreview off in
  spawnOff and the 28 reworded literals swapped into the old builds (changed on purpose), then both pass.
- Final code 7aa3004e6601: run.js 75/75 (/tmp/run_it1.out), browser.js 105/105 on index.html (/tmp/browser_it1c.out), E4c2 entry gate
  worst 2.20 ms. browser.js / run.js / audit1_checks.js now default to ../index.html and print the tested file's sha.

## play-time measurement (lead, 2026-12-04 21:54, owner asked how much headroom there is), build 7aa3004e, release/opengame/measure.js
- 2-core cloud machine, headless Chrome, software rendering (no real GPU: GitHub Actions still refused), cross-origin isolated (us timers),
  3 s settle + 10 s real play each: build 603 frames JS median 0.03 / p95 0.29 / worst 4.11 ms; Test on Hero 362 frames 0.09 / 0.27 /
  2.15; chamber 1 (move, slash, dash) 619 frames 0.09 / 0.20 / 2.39. Frame-to-frame p95 16.8-16.9 ms everywhere: no dropped frames.
- Trace, 5.07 s of chamber 1: renderer main thread busy 19.6% (996 ms; BeginMainFrame 471, rAF 271, Commit 166, under tracing), GPU-process
  compositor 12.7% (643 ms, software raster), renderer compositor 3.6%. Not measured: later chambers, the boss, a real GPU, a real phone.

## perf1 (lead, 2026-12-05): owner 09:53 perf audit (mobile + desktop), owner 10:18 apply the tightened checks. Test tools only: index.html unchanged (7aa3004e6601)
- Audit (claude.ai Project claude/PERF_AUDIT_2026-12-05.md, probe claude/tools/perf_probe.js): throne fight with the good bot, 4 viewports,
  frame JS p99 1.5-4.1 ms, worst 2.2-5.0 ms; game-code allocation about 0.3 KB/s; main canvas about 120-150 drawImage per frame and no
  save/restore/text/shadow/gradient; pools fixed. No FPS bottleneck found; real GPU and real phone not run.
- run.js static scan: 5 more patterns (closure `function (`, `{}`, array literal as argument, string/array builtins, costly canvas calls)
  for every FRAME line except inside PERF1_ALLOW (showResume: event, once per resume card; txt: art-fallback text path), each with its
  reason; the older patterns stay strict. Without the allowance it flags exactly those 3 lines. New check "static perf1 mutation": each of
  5 inserted lines in update() is caught (5 of 5).
- tests/perf_gate_checks.js (called from browser.js; standalone too): boss2, 3 rings, 8 lanterns, good bot, desktop 1920x1080 and phone
  844x390 dpr3 touch, 6 s settle + 20 s + 30 s. Gates: game-code allocation <= 1 KB/s; main canvas per drawn frame 0 save/restore/text/
  gradient/pattern/shadow/filter and drawImage <= 200; heap objects grow <= 32 KB in 30 s; pools keep their size; bot slashes; no errors.
  Frame JS reported, not gated (no real GPU).
- Heap gate: cause: the first version read performance.memory and failed (118 / 102 KB in 30 s); a snapshot diff showed the growth is
  compiled code (InstructionStream +58.9 KB, TrustedByteArray +22.3 KB, ProtectedFixedArray +10.0 KB: V8 optimising more functions),
  game objects +5 KB / removed by: the gate diffs two heap snapshots after GC and leaves out type 'code' / proof: clean 5.3 and 3.6 KB.
- Mutation proof (copies next to index.html, deleted after): update() allocating an object per step, leaking an array per step and growing
  the shots pool, render() calling save/restore: alloc 5.92 / 5.54 KB/s FAIL, save/restore 1.00 per frame FAIL, heap 178 / 180 KB FAIL,
  shots 730 -> 1932 FAIL (4 of 12 pass: scene and drawImage). 80 extra drawImage per frame: 232 / 231 FAIL (10 of 12).
- Clean build: perf_gate_checks.js 12 of 12 (/tmp/perf1_clean2.log); run.js 76 of 76 (/tmp/run_perf1.log).
- Full browser.js on index.html 7aa3004e, run 1: 116 of 117 (/tmp/br_perf1.log); perf1 12 of 12 inside it. The 1 FAIL: "no page errors"
  with ONE page error: TypeError drawImage "provided value is not of type" at S (6143) <- drawRoomArt (6170, the shot sprite
  A_BUL[kind*16 + own + dir8(vx, vy)]) <- render <- frame. A real crash (frame catch -> fatal error screen). Which run raised it is not
  known (the suite printed only the message). Run 2 with TRACE (browser.js now prints each page error with its time under TRACE): 117 of 117
  (/tmp/br_perf1_trace.log), no error. So it is intermittent.
- What is known: A_BUL is complete when the art is loaded; dir8 returns 0-7 for any finite vector, NaN for a NaN one, so the shot had a
  non-finite velocity (or the art tables were not ready). Every shot angle comes from atan2 of positions; every core normalisation found is
  guarded (|| 1 or dl < 1). Headless sweep (/home/claude/audit/nan_sweep.js: 120 bot runs, good/mid/weak x 40 seeds, cycles 1-2, hearts
  held) found no non-finite shot, enemy or player. Unproven suspect: pointer input when cssScale is 0 (resize with a 0 viewport: lx/ly divide
  by it -> stick NaN -> player NaN -> aimed shots NaN). Cause not named: no fix (rule: no cause, no fix). Next: TRACE runs until it recurs.

## fix1 (lead, 2026-12-05 13:1x, owner "do it" on the handoff): the perf1 intermittent crash. Test tools only: index.html unchanged (7aa3004e6601)
- Cause: tests/bot.js 230 (tryAttack): d = Math.hypot(shot - her) with no zero guard; a live shot exactly on her (hearts held, so shots
  pass through her while she is invulnerable) gives 0 / 0 = NaN input -> updatePlayer moves her to NaN -> the next aimed turret / drone
  shot gets atan2(NaN) velocity -> dir8 NaN -> A_BUL[NaN] undefined -> drawImage TypeError at S (6143) <- drawRoomArt (6170).
  Removed by: `|| 1` (a shot on her gives input 0, 0 and a slash), as every other bot normalisation already had.
- Proof of the chain (tools/probe_fix1): nan_chain.js: old bot with a shot at d = 0 writes mx NaN, my NaN (control d = 0.5: 1, 0); one NaN
  input step puts her at NaN, NaN; nan_b.js: an aimed turret then fires vx NaN vy NaN, dir8 NaN, table read undefined; nan_page.js (real
  page, art loaded): a NaN shot throws the exact perf1 trace, S 6143 <- drawRoomArt 6170 <- drawRoom 5955. Not observed: the d = 0 moment in
  perf1 run 1 itself (its log is gone); this is the only NaN source found in game and bot code, and it reproduces the exact error.
- Game guard not added (no silent guards). Real-player route to NaN input still open and unproven: pointer math divides by cssScale, which
  is 0 if the viewport is ever 0 x 0 (stick -> Infinity / Infinity = NaN). Owner decision: a resize guard is a game change (new sha, rezip).
- New checks: run.js "fix1": the bot with a shot exactly on her gives finite input, and run()'s new finite invariant (input, player, live
  shots, enemies every step, in every journey / sweep / flow run) catches one injected NaN input step. Old bot: FAIL "input NaN,NaN", not a
  throw (/tmp/run_fix1_oldbot.log 76 of 77). browser.js desktop flow and perf_gate_checks.js: first non-finite input / player / shot kept
  with its game time, part of their pass condition.
- Run 1 on the new tools (/tmp/br_fix1.log): 116 of 117. The FAIL: "E4d tutorial safety: with TUT.SAFE off she dies" b0 {"state":"over"}
  from arm(false), which changes no state. Cause: the check set time scale 1 between parts (a) and (b); real frames ran with her in the
  fire, the guard line over (TUT.SAFE only shields while a line is up, index.html 2590), 1 heart / removed by: time stays frozen from (a)
  through arm(false) / proof: e4d_checks.js standalone 14 of 14 (b: hearts 0, dt 0.02), full run 2 below.
- Also fixed: TRACE printed a blank "PAGE ERROR" for every errors.push() with nothing in it (41 lines in run 1; the page-error check passed);
  15 standalone test entry points still defaulted to the stale thronefall.html (now index.html); 3 test servers mapped "/" to it (dead path,
  pages load /index.html by name; now the file under test).
- Final: run.js 77 of 77 (/tmp/run_fix1.log); browser.js run 2 with TRACE 117 of 117 (/tmp/br_fix1b.log), 0 page errors, finite in all 3 bot runs.
- Project claude/GDD.md replaced with repo docs/GDD.md (the 3 pre-it1 strings gone).

## fix2 (lead, 2026-12-05 17:5x-18:35, owner "fix it, new build" + "grid red line"): build da8779075c05 (game change)
- (a) cause: resize() set cssScale = min(iw / W, ih / H) = 0 for a 0-wide or 0-tall window; lx/ly = (clientX - ox) / 0; a held stick then
  gave dx / d = Infinity / Infinity = NaN (readMove) -> NaN player (the perf1 crash chain) / removed by: resize() returns at once for
  iw <= 0 or ih <= 0 (last layout kept) / proof: tests/fix2_checks.js phone check: old input NaN,NaN player NaN,NaN; new finite, 0 errors,
  same canvas box after restore.
- (b) cause: uiMiniGrid (build strip 7x5 grid) coloured every hot cell PAT_HI/PAT_LO[cat]; it1 changed only the board / removed by: an aimed
  piece's line cells (turret, laser, saw; not the icon cell) filled UI.RAY[t] on the beat, hollow UI.RAY[t] box between / proof: fix2_checks.js
  desktop check, cells c5-6 r2 over 1.25 beats: new 96-128 line px, 0 other, all 3 pieces; old laser 0 line px, turret/saw off-beat other px.
- Checks: fix2_checks.js 2/2 new, 0/2 on game_before_fix2.html (7aa3004e). run.js 77/77 (/tmp/run_fix2.log); browser.js TRACE 119/119
  (/tmp/br_fix2.log; perf1 12/12: boss2 drawImage 151.0 / 151.3 per frame, alloc 0.37 / 0.27 KB/s; E4c2 entry gate worst 2.00 ms).
- Release zip "The Game Is Out To Get You (da877907).zip" (index.html, assets, music; 5.5 MB). Served unzipped over http: release_shots.js
  0 errors, 7 shots retaken into release/screenshots; blocked ui_atlas / figures_atlas / music: each reaches build, 0 page errors.

## gate3 (lead, 2026-12-05 18:2x, owner asked to keep profiling the E4c2 entry-gate stalls): probe only, no game change
- gate2.js 20 runs on da877907: 3 of 20 over 4 ms (room entry 4.50, 4.70; 0/1 4.00) (/tmp/gate_fix2_a.log).
- trace4.js now prints, per slow entry frame, the main-thread task's wall ms and thread CPU ms (trace tdur). 20 runs, LIM 3.5
  (/tmp/trace_fix2_cpu.log): 4 slow frames, wall / CPU 5.86 / 0.55, 5.27 / 1.79, 5.26 / 1.17, 4.78 / 1.86 ms. Other threads in the same
  frames: TurbofanTask 20.9 ms, MaglevTask 8.3 ms, compositor draw 1.3 ms.
- Conclusion: in every slow frame the game's main-thread CPU work was 0.55-1.86 ms (under the 4 ms limit); the rest of the wall time the
  thread was off a core while V8's background optimisers and the compositor ran on this 2-core machine. The earlier "V8.CompileCode 7.28 ms"
  and "FlushInstructionCache 2.6 ms" are the same stall landing inside those events. With --no-flush-bytecode (/tmp/trace_fix2_noflush.log)
  the compile spikes go but slow frames remain (empty main thread, BytecodeBudgetInterrupt 3.5-4.4 ms wall), so flushing is not the cause.
- What would differ if our code were at fault: CPU ms close to wall ms. It is not (0.55-1.86 of 4.78-5.86). Not run: a machine with more
  cores (CI billing refused), a real phone. Gate decision is the owner's: the check is unchanged (never loosened).

## fx1 (lead, 2026-12-05 20:5x-21:35, owner picks "hit-stop", "trap fire flash"): build 2b1d5fa1f7e1 (game change; playtest zip sent)
- Hit-stop: a landed slash (minion or Hero) holds the room HITSTOP_HIT 0.05 s, her hurt HITSTOP_HURT 0.08 s (no room logic: room time,
  hazards, enemies, her); SLASH / DASH pressed in the hold act on the first step after it; cleared in sfxRoom (every room and Test).
  FEATURES.hitStop. Room only (not Test on Hero).
- Trap fire flash: the strike step of your spikes / laser (beat A edge to up) and his spikes (beat B) stamps room.flA / room.flB; for
  TRAP_FLASH 0.05 s spikes draw from spkFl (the two raised-spike sprites with TRAP_FLASH_MIX 0.6 white, built once at art load, warmed
  with the other sources) and the laser beam in C.laserFlash. Same draw count (0 extra drawImage). FEATURES.trapFlash. Saws: no flash
  (they never "fire": always moving); art-off fallback drawing unchanged.
- First run.js 71/77: cause: tests/bot.js counted the hold as being stuck (lastProg, think) -> mid clears 2.8 -> 1.8 / removed by: the
  bot skips its tick in the hold / proof: balance back to good 4.3, mid 2.8, weak 0.3 (identical to da877907). Then 5 scripted checks
  that count ROOM steps (winCycle, hitOn, fireHit x2, grabber free, knockback) ran short inside holds / removed by: run.js holdOut(core)
  after their steps (room time, not update calls) / proof: 77/77. Float: 0.05 - 3/60 > 0 held a 4th step / removed by: hold while > 1e-6.
- New checks: run.js "fx1" (hold 3 / 5 steps, DASH in hold acts after, switch off, next room, strike stamp) FAILs on da877907;
  tests/fx1_checks.js (strike frame spike lum 188 vs 139 later, laser flash px 256 -> 0; switch off 139 -> 139, 0 px) FAILs on da877907.
- gate4: tests/e4c2_cpu.js reports each screen's worst early frame: JS ms, task wall, task CPU (not gated; gate unchanged).
- Final: run.js 78/78 (/tmp/run_fx1f.log); browser.js TRACE 120/120 (/tmp/br_fx1.log; perf1 boss2 drawImage 147.4 / 150.4, alloc 0.14 / 0.53
  KB/s; E4c2 gate worst 3.20 ms). Sample: strike vs 0.1 s later at desktop play size (sent).

## c1 Mana Corruption (lead, 2026-12-05 22:0x-23:xx, owner: "Your most-spent type"): build 8ad30910db7c, FEATURES.manaCorruption OFF by default
- Design: docs/design/content1.md. From CORRUPT_FROM (cycle 3), lockFinish sets G.corrupt = greedBest() (your own pieces' Cruelty, not his
  fill); the betrayal card adds TEXT.corruptLine with the piece name and TEXT.corruptWhat[kind] (no "it": owner it1 rule, run.js it1 caught
  the first wording). Kinds (CONFIG.CORRUPT_KIND), changed from the note where the note did not fit the piece: beat = spike (tiles get F_SPB:
  his spikes' warn, strike, sound, flash) and laser (laserMask 2: warns / burns on his beat too, his beat's tell, his beat's sounds);
  speed = turret shots and saw rail CORRUPT_SPEED 1.25; hp = skeleton / wraith / summoner / drone CORRUPT_HP 1.4; area = tar / glyph 5x5,
  lantern ring and tesla reach +1 tile (glyph and tesla moved from "beat" in the note: a glyph never fires; a tesla on both beats would
  charge almost all the time, a weak tell).
- Per-object fields set in placeTrap every room (pool defaults = uncorrupted): lantern k, tesla r, saw spd, laser both, turret spd (addTurret
  resets 1; drone gun spd 1). Hit tests, covered(), art and fallback drawing read them.
- Checks: run.js "c1" (card + G.corrupt at cycle 3, none at cycle 2 or switch off; every kind's numbers on vs off; a corrupted spike and a
  corrupted laser hurt her on his beat while yours is down) FAILs on 2b1d5fa1; tests/c1_checks.js (corrupted laser warn px 192, beam px 800
  vs 32 switch off) FAILs on 2b1d5fa1. run.js 79/79 (/tmp/run_c1c.log).

## c2 Hero new moves (lead, 2026-12-05 23:xx, owner "Smite + Fan throw"): build 449212d1ae66, FEATURES.heroNewMoves OFF by default
- heroMoves(h, p, dt) in updateHero, both boss fights: Smite from SMITE_FROM 2 (3x3 under her, SMITE_WARN 0.6 s blinking gold frame, burns
  SMITE_TIME 0.25 s, hurts her inside and monsters inside), Fan throw from FAN_FROM 3 (his warn-glow sprite FAN_WARN 0.5 s, aim locked at
  its start, FAN_N 3 'holybolt' shots from the shots pool via hgun, FAN_SPREAD 0.26 rad); Red (ENDING_RANGER) gets both. A move starts
  only while he walks; no Holy Dash starts in the Fan glow. Text: names / tips smite, holybolt. Drawing: art and fallback (smiteSquare).
- Checks: run.js "c2" (cycle 1 none, cycle 2 Smite x3, cycle 3 Smite x3 + Fan x3, Red both, switch off none, no dash in glow, 3 bolts,
  Smite tell 0.62 s / warn 0.60 s, outside no hit, monster hurt) FAILs on 8ad30910; tests/c2_checks.js (warn frame px 410, burn px 1871 of
  2304, off none) FAILs on 8ad30910. run.js 80/80 (/tmp/run_c2b.log).
- browser.js TRACE 121/122 (/tmp/br_c2.log): the 1 FAIL = E4c0b item 7 gate, title JIT warm-up "worst frame gap 33.2 ms" (limit 25; the
  frame's callback 0.2 ms; all entries pass, worst 2.80 ms CPU). Not caused by c2: standalone e4c0b_checks.js alternating builds, 3 runs
  each: 449212d1 gaps 16.7 / 16.7 / 16.7, 8ad30910 (control, passed its own full run) 33.4 / 33.4 / 16.7. Open: the warm-up gap is a wall
  time on this 2-vCPU VM (the check's own header: host takes the CPU 2-12 ms at random); same class as gate3. Check unchanged.

## c3 throne phase 3 "Throne crumbles" (lead, 2026-12-06 00:xx, owner pick B): build b77501694f06, FEATURES.phase3 OFF by default
- His 0 HP in the throne fight (boss2, phase 2) calls startPhase3(): HERO_HP_P3 16 x ranger factor (Red 20), counter-spike rings go
  quiet (ringActive / ringWarn cleared, no new rings), floor cleared, banner TEXT.crumbleBanner, G.p3ck = true (checkpoint). Phase 3:
  crumbleStep every step: cracks (crumble 1) fall after CRUMBLE_WARN 0.8 s into holes (2); every CRUMBLE_EVERY 0.8 s a wave cracks
  CRUMBLE_N 2 whole tiles, the first within 2 tiles of her; at most CRUMBLE_MAX 0.3 of the floor. A hole hurts her ('crumble', tell 0.8)
  and monsters. CRUMBLE_SURVIVE 20 s in phase 3, or his phase-3 HP to 0, wins (heroDefeated, which clears G.p3ck). A retry of a throne fight
  that reached phase 3 starts in phase 3 (startHero(2) -> startPhase3). He keeps Holy Dash (and c2 moves if on). Drawing: crumbleTiles
  (cracks: blinking C.hole frame; holes: one path, one fill), art and fallback. Text: crumbleBanner (fit-checked), names / tips crumble.
- Checks: run.js "c3" (start state, 22 waves with the first crack near her 22/22, falls on time 42/42, max share 0.18, hole hit with tell
  0.8, survive wins, death retries in phase 3, switch off wins at once, boss1 still flees) FAILs on 449212d1; tests/c3_checks.js (hole px
  256 of 256, crack frame px 112, switch off none) FAILs on 449212d1. run.js 81/81 (/tmp/run_c3b.log).
- Not run: the perf gate with the content switches on (it holds his HP, so it never reaches phase 3), a bot balance sweep past cycle 1
  with them on. Both are needed before any of the three switches goes on by default.
- Final on b77501694f06: run.js 81/81 (/tmp/run_c3b.log); browser.js TRACE 122/123 (/tmp/br_c3.log): c1, c2, c3 drawing checks pass;
  perf1 boss2 drawImage 147.0 / 146.1; 0 page errors; the 1 FAIL = E4c0b item 7 title warm-up gap 33.3 ms (callback 2.80 ms), the
  pre-existing intermittent shown on 8ad30910 in "c2" above.

## player report 2026-12-05 23:10 (owner relayed): "top-down or side? ... clicked, it wouldn't place [spikes] even with enough space"
- Probe tools/probe_spike_taps.js (b77501694f06, cycle 1, room 0 in each of the 7 shapes, Spike Grid tapped on every empty build tile):
  msgNoFit 727, placed 136, placed red 34 of 897 taps: the 3x3 patch must sit on open floor (owner audit1 23:27 rule) and the single-route
  shapes are mostly 1-2 tiles wide, so 81% of empty tiles refuse a spike with "Doesn't fit. Even cruelty needs elbow room." and no ghost
  (owner rule: no ghost where a tap gives a message). Options sent to the owner; nothing changed.
- Content switches all on (copy c65a2d237924, not committed): run.js 80/81, balance FAILs: good 3.0 clears (target 4-8), mid 1.4
  (2-6), restarts good 2.96 / mid 2.37 / weak 1.56 (/tmp/run_con.log). Cause not separated yet: phase 3 is in the cycle-1 throne fight
  and tests/bot.js knows nothing of cracks / holes (bots must be told). No content-on playtest build handed over.

## fit1 + bot2 (lead, 2026-12-06 00:xx, owner picks: "Patch may touch walls"; "Teach bots, then measure"): build 31fb986f112f
- fit1: fits() / patchOff() with FEATURES.patchWalls: a 3x3 Spike Grid / Tar / Glyph may overlap wall tiles of the build grid; centre must
  be buildable; doorway columns, outside the grid, pillars and other pieces still refuse. placeTrap marks floor tiles only (also fixes c1's
  corrupted 5x5 patches flagging walls). Build drawing (UI static layer, ghost, old fallback layer) draws patch tiles on floor only.
- Measured with patchWalls ON: spike taps placed on 673 of 897 empty tiles (was 170; tools/probe_spike_taps.js); balance FAILs: good 2.9
  clears (4-8), mid 1.2 (2-6), mid boss restarts 0.73, weak 0.45 (>= 1), your share 63-69% (/tmp/run_fit1a.log): a 3x3 now covers a whole
  1-3 wide corridor, so every crossing is a timing test and fewer runs reach the bosses. Also signature "vine" ratio 0.56 (cause not traced).
  So patchWalls is OFF by default until the owner picks a retune; with it off everything is as before (run.js 82/82, balance identical).
- bot2 (tests/bot.js, test tool): the bot now sees what a player sees: holes and cracks of the falling throne room, the Smite square,
  a corrupted laser on his beat, per-object lantern / tesla reach and saw speed. Content switches ON (copy, not committed): good 3.7
  clears (target >= 4), mid 2.7, weak 0.2, restarts good 2.47 / mid 1.66 / weak 1.56: only good clears miss (was good 3.0, mid 1.4 with
  the blind bot). Default build unchanged (good 4.3, mid 2.8, weak 0.3).
- Checks: run.js "fit1" (673 vs 170 placed, no centre on wall, no doorway, climb flags on walls 0) FAILs on b7750169. run.js 82/82
  (/tmp/run_fit1d.log). The drawing of floor-only patch icons has no browser check yet (switch off; add with the retune).
- First full browser run on fit1 (31fb986f): "E4c0 same pixels" FAIL, hover over a placed spike 14499 px: cause: the ghost and piece icons
  were filtered to buildable tiles even with patchWalls off (the ghost of a turn / erase hover can sit off the grid) and the fallback
  tar dots moved / removed by: the floor-only filter only when patchWalls is on; tar dots at their old patch px 4,4 and 20,18 / proof:
  run 2 passes it.
- Final 3d330ec2bb67: run.js 82/82 (/tmp/run_fit1e.log); browser.js TRACE 121/123 (/tmp/br_fit1b.log). The 2 FAILs are the two timing
  gates on this VM: E4c2 room entry 4.10 ms (gate3 class, 3/20 standalone before), E4c0b warm-up worst callback 5.40 ms + gap 33.5 ms.
  Standalone e4c0b_checks.js alternating, 3 runs each: 3d330ec2 warm worst 1.10 / 0.70 / 1.30 ms, gap 16.7-16.8; b7750169 0.50 / 1.50 /
  0.70, gap 16.7-16.8: no difference shown; not proven either way for the one full-run frame.

## ret1 (lead, 2026-12-06 01:0x-02:xx, owner 00:56 "after defeat each ranger, kaymuse should be back at her throne first before continuing next build"): build 04fdcdedea81
- assets/scene/ambush_scripts.json: new script 'return' (no ranger; Kaymuse seated on her throne as the scenes start her; slow push 1.0 ->
  1.35; her lines "My throne. Still warm. Still mine." / "Never again, I said. I always say that."; 6.3 s; taps type / skip as other scenes).
  The shell hands its index to the core (setScenes ret); heroDefeated starts it over the victory card (every throne win, Red's ending
  choice card too; not the midway flee). FEATURES.throneReturn (on: owner asked). Scenes off or files missing: the card as before.
- Checks: run.js "ret1" (scene 13 for 6.32 s, then the victory card, then build cycle 2; Red; switch off; boss1 flee none) FAILs on
  3d330ec2; tests/ret1_checks.js (real page through the front end, scene index 13 running at 4.2 s, then card, then cycle-2 build) FAILs on
  3d330ec2. run.js 83/83 (/tmp/run_ret1.log); browser.js TRACE 124/124 (/tmp/br_ret1.log). Shot: Kaymuse on her throne with line 2.

## tune1 panel (lead, 2026-12-06 07:4x-09:0x, owner "run panel on it"): build f3f5e080a2d3 (knobs only; defaults = before)
- Knobs: PATCH_WALL_TYPES, PATCH_MIN_FLOOR, PATCH_WALL_HERO (fits(..., hero) from heroPlace and relocate), P3_FROM. run.js 83/83
  (/tmp/run_tune1.log), balance identical. Scene line 1 "My throne. Still warm. Still mine." -> "Pesky Rangers." (owner 07:38).
  browser.js not yet run on f3f5e080 (the 07:4x run on 04fdcded + new line was stopped for the panel measurements).
- Panel and all numbers: docs/panel/PANEL_TUNE_2026-12-06.md (tools/tune_runs.js, tools/probe_spike_taps.js).

## tune2 (lead, 2026-12-06 09:xx-10:xx, owner picks: "Message + 3x3 outline", "Phase 3 on now, soften rest"): build 86b015cd3dcb
- Spikes: patchWalls stays off. A refused 3x3 tap (spike / tar / glyph) returns msgNoFitSpike / Tar / Glyph ("A Spike Grid needs 3x3 open
  floor. Cruelty needs elbows.") and flashes a grey UI.NOFIT frame for NOFIT_FLASH 0.6 s, clipped to the shown rows 1..ROWS-2 (the first
  wording, "...Even cruelty needs elbow room.", ran past the strip's 2 lines on the sample shot; shortened). UI path only (the old no-UI
  build layer has no frame).
- Content: FEATURES.phase3 ON, HERO_HP_P3 12. Softer pass for the held switches (still off): SMITE_FROM 3, SMITE_GAP 7, FAN_FROM 99 (Red
  only), CORRUPT_HP 1.2, CORRUPT_SPEED 1.15. run.js c2 check and tests/c2_checks.js now take the cycles from CONFIG.
- perf gate (tests/perf_gate_checks.js) now also runs the throne fight in phase 3 (startPhase3, his survive timer held): 24/24 standalone;
  phase 3 desktop drawImage 21.2 / frame, alloc 0.08 KB/s, heap +4.4 KB, 57 holes; phone 21.2, 0.16 KB/s, +6.4 KB, 58 holes.
- Checks: run.js "tune2" (keys, texts, 0.6 s flash, none on a placing tap) FAILs on f3f5e080; tests/tune2_checks.js desktop + phone (frame
  px 136, then 0) FAILs on f3f5e080. run.js 84/84 (/tmp/run_tune2c.log); balance with phase 3 on: good 4.1, mid 2.7, weak 0.2.
- First full browser run (/tmp/br_tune2.log) 136/138: (1) E4e2 sounds missed "victory": cause: its scripted slash now starts phase 3 /
  removed by: tests/sfx_checks.js slashes him down again when phase 3 started (game changed on purpose) / proof: standalone 6/6;
  (2) render audit "uiF[i] over" at build frames 2642 / 2685: standalone passes on 86b015cd and on f3f5e080; not reproduced, not proven.
- Final 86b015cd3dcb: run.js 84/84 (/tmp/run_tune2c.log); browser.js TRACE 138/138 (/tmp/br_tune2b.log).
- Softer content measured (switches on via MUT, tools/tune_runs.js T*/U*): cycle 2 good 4.4 / mid 1.3 = today's build (nothing new at 2);
  cycle 3 good 2.7 / mid 1.0 vs today 3.9 / 1.5 (Smite and Corruption both start at 3); cycle 4 4.1 / 1.6 vs 5.1 / 2.0.

## 3js3 (2026-12-06 18:15-19:4x, owner 16:54 "put into next session", 18:15 "go"): entry gates on the three.js build, index.html 23360094b87b
- Profile first (tools/probe_3js3: entry.js = E4c2 build entry per-frame GL / Canvas2D time + CPU profile; e4c0b_probe.js = the E4c0b
  flow with per-frame GL time, CPU profile and a V8 trace of the first room's draw frame; title.js = title frames over 4 ms with uploads).
- Build entry: slices tutorial box / grid / part 1 / panel then the draw (2 layer uploads 0.6-0.8 ms). Canvas2D fallback of the same file
  the same per-slice times (raster 0.5-1.9 ms per slice). Room entry draw frame 4-7 ms: texSubImage2D 1.0-1.4 ms (3-5 layers) + V8.CompileCode
  2.9-3.5 ms (ParseFunction 1.1-1.4, CompileIgnition 0.9-1.1): the room drawing code compiled on its first call.
- Fixes: layer uploads in their slices (GLX upload, shell layerUp); compile hint //# allFunctionsCalledOnLoad; room-art draw warm-up
  in idle time (roomWarm). Test: E4c0b 3js3 proof check (FAILs on 7d85b3d3 with roomWarm 0).
- Final: run.js 84/84, browser.js 139/139 on 23360094 (docs/3js3/). Zips + play_check + served-zip GL/fallback check + screenshots 01-07.
- Open: E4c0b warm-up part about 1 in 3 standalone (title texture uploads overlap the core warm-up; NEXT_SESSION.md 3js3 OPEN).

## teach1 (2026-12-06 19:4x-21:xx, owner 18:05-20:31): lock guard, fitting tiles, Remove, Remove hint, patchWalls on: 03cba0b2996d
- See NEXT_SESSION.md teach1. Bots with patchWalls on (24 seeds, full build, per 12): good 5 -> 2, mid 2 -> 1; retunes measured
  (warn 0.8 + up 0.4: 4 / 2; up 0.4: 4 / 1; cost 4: 3 / 0); owner: no retune, his play is manageable. run.js 87/88, browser.js 138/139.

## fire1 + fire2 (2026-12-06 21:3x-22:3x, owner 18:08, 21:5x): bd041feca2ca
- See NEXT_SESSION.md. run.js 87/88 (owner-accepted balance), browser.js 140/140 on bd041fec. Real-GPU fps of the shader not measured.

## a1 + b1 + c1 review (2026-12-07 05:28-07:xx, owner "approve." + A title warm-up stutter, B content switches, C similar games)
- Approvals logged (msgLockEmpty, msgRemoveHint, fireShader look). No game change this round; index.html bd041feca2ca.
- a1 baseline (docs/a1/): E4c0b standalone 3/6 FAIL on bd041fec: warm part 5.4 ms wall once; entries plain 2 9.5 / boss1 2 16.9 ms CPU.
  Title upload frames 6-17 ms all before the warm-up window (16 runs). Entry frames: Canvas2D layer painting + V8 Maglev finalize
  (0.5-4.7 ms) + MinorGC. Fix list F1-F3 in NEXT_SESSION.md; waiting on owner. Probe: tools/probe_a1/c0b_trace.js (pw_shim adds GC,
  compile and CPU-sample trace categories; its heavier trace makes the gate itself fail more: use it for composition only).
- b1: content-on copy measured (docs/b1/), perf 24/24 at cycle 3 with Smite and lantern corruption live; playtest zip sent.

## f1 + gfx1 (2026-12-07 06:08-09:xx, owner picks graphics 1-4 + F1-F3)
- F1: see docs/f1/NOTES.md and NEXT_SESSION.md. index.html c7431ee0a4fd. run.js 87/88, browser.js 140/140 (docs/f1/).
- F2 held (no failing measurement today; trade-off is later taps / entries). F3 held (no removal known).
- gfx1 sample: builds/e4b/sample_gfx1.html, docs/gfx1/. Waiting on the owner.

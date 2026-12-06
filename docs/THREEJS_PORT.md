# THREE.JS PORT: brief for a new session (owner 2026-12-06 10:54 "open new session convert to Three.js")

Read this, then docs/NEXT_SESSION.md "Start here" and "Rules that bit". Do not reopen the decisions below.

## Why (owner decision, 2026-12-06)
- OpenGame's Engine filter has 15 engines and no Canvas / Custom / Other button: a plain-canvas game cannot be found by engine.
  Three.js is 76% of jam entries (opengame.io/jam "Progress"). Owner also wants the better look three.js allows later (lights, depth).
- Measured before the decision (docs/panel/PANEL_TUNE_2026-12-06.md, docs/E4_LOG.md): speed is NOT a reason; the canvas build runs the
  heaviest fight at <= 5 ms game JS / frame, ~150 drawImage / frame (gate 200), on a software-GPU machine.

## Starting point
- Repo heavenfort77-cpu/the-game-is-out-to-get-you, main >= 10e915d. Build builds/e4b/index.html sha 86b015cd3dcb (7562 lines):
  run.js 84/84, browser.js 138/138. Upload build stays da877907 (itch + OpenGame) until the port is approved and checked.
- index.html = one file: CONFIG + TEXT + createGame() core between /*CORE-START*/ (line 17) and /*CORE-END*/ (line 3478), pure logic,
  no drawing; then the shell (drawing, UI, input, audio, scenes, front end).
- Assets: assets/*.png + *.json atlases (sprites, figures, tiles_a/b/c, floor, fx, ui, font_ark10), assets/scene/ (cutscene pictures +
  ambush_scripts.json), music/ (2 mp3). Logical screen 416 x 208, integer-scaled.

## What carries over unchanged
- The whole core (rules, CONFIG, TEXT, bots in tests/bot.js, balance tests/balance.js, run.js 84 checks): the core is engine-free.
- Audio (Web Audio), save storage, input mapping logic (pointer -> logical px stays the same maths).

## What is rewritten
- Every drawing path in the shell: room art (tiles, hazards, lanterns, lasers, teslas, saws, crumble holes, smite square), sprites
  (Kaymuse, Hero, rangers, minions, shots, sparks, orbs), the build screen UI (static + dynamic layers, mini grid, ghost, no-fit frame),
  HUD, cards, cutscenes (scene pictures, typed lines, push zoom, fades), front end (splash, menu, intro, options, credits).
- Browser checks that read canvas pixels (16 of 40 test files use getImageData): they must read the WebGL canvas
  (preserveDrawingBuffer only in tests, or readRenderTargetPixels) and keep the same assertions. Never loosen a check.

## Status
- 3js2: three.js build promoted to index.html (7d85b3d33e28), release zips and screenshots made, not uploaded. browser.js 136/138:
  two entry-time gates open on the GL build. docs/NEXT_SESSION.md "3js2", evidence docs/3js0/, docs/3js1/, docs/3js2/.

## Plan (owner rules: one sample first, prove before porting)
1. Batch 3js0 (ONE SCENE SAMPLE, owner approval gate): the throne fight (boss2) in three.js: orthographic camera at 416 x 208 logical
   px, NearestFilter textures from the existing atlases, one batched sprite system (InstancedMesh or a single dynamic BufferGeometry
   per atlas, NOT one mesh per sprite), pixel-exact placement. Same core, same input. Show it side by side with the canvas version at
   the same scale (pixel diff %, colour count) + measured draw calls, frame time desktop and phone (software GPU = counts only).
   Optionally one look upgrade behind a switch (e.g. 2-3 real lights + emissive glow cards on lanterns / torches) as a second sample.
2. Owner decides from the sample. Only then: batches per screen group (room + hazards; characters + shots; build UI; HUD + cards;
   cutscenes; front end), each with its checks ported in the same batch and the perf gate.
3. Release: OpenGame deploy (engine then detected as Three.js), itch zip, screenshots from the exact build, play_check.js.

## Rules that apply (owner Settings 23-44, Project instructions)
- 3D budget even for 2D: heaviest scene < 500 draw calls, counts behind a debug flag, checks pass/fail. Tier default medium, pixel ratio
  max 1.25, step down if frames stay > 20 ms, lock the tier in tests. 2-3 real lights max, fixed count. No frustumCulled = false.
- Textures 1024 max: the atlases are small PNGs; if any is > 1024, split, never shrink an approved asset without asking.
- renderer.compile + initTexture under the loading card; handle webglcontextlost / restored; dispose per level; renderer.info.memory flat.
- Pools stay pools (sprites, shots, sparks); no per-frame allocation; nothing renders behind opaque cards; pause = dt 0.
- Approved art must look identical unless the owner approves a change: compare by measurement and side by side.
- One heavy job at a time on the 2-core session machine; browser.js ~20 min in the background.

## Open items carried over (see docs/NEXT_SESSION.md)
- Owner still to play 86b015cd (hit-stop, trap flash, throne return scene, no-fit frame, phase 3).
- Held switches off: manaCorruption, heroNewMoves (softer values in), patchWalls.
- OpenGame: game is "on the gallery" but ranks below the 41 shown in Action & adventure; Newest tab / Review tab / ask OpenGame.

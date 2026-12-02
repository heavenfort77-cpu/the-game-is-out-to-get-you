# The Game Is Out To Get You (jam game, private working repo)
Snapshot store so a fresh session machine can continue without rebuilding. Plans and logs live in the claude.ai Project "dungeon" (claude/E4_PLAN.md, claude/E4_LOG.md, claude/HANDOFF.md); copies of the batch briefs and the machine log are in docs/.
- builds/live: the published build 1796156473-0055 (artifact a9d86773-...).
- builds/e4a: E4a final (art in the climb), sha 14bcdc25; run.js 55/55, browser.js 18/18 (lead-verified 2026-12-02).
- builds/e4b: E4b..E4c0 (UI, panel fixes, redraw-on-change, warm-up, auto 30 fps, 2x canvas, pixel-font cards), sha 309ca6a8; run.js 56/56, browser.js 37/37 (lead-verified 2026-12-02). Open: E4c0 item 7 core setup frame 4.5-7.6 ms (gate 4 ms).
- art/: generators and outputs (tiles, sprites, Blender figure pipeline incl. 32 px frames and final atlas, build-UI sample, pixelfx bakes).
- music/: the developer's two tracks (made with Google Gemini / Lyria).
Fresh machine: clone this repo; tests run with `node builds/<b>/tests/run.js builds/<b>/index.html` after copying index.html to thronefall.html beside tests/ (browser.js loads ../thronefall.html).

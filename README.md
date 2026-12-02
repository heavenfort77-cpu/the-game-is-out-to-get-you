# The Game Is Out To Get You (jam game, private working repo)
Snapshot store so a fresh session machine can continue without rebuilding. Plans and logs live in the claude.ai Project "dungeon" (claude/E4_PLAN.md, claude/E4_LOG.md, claude/HANDOFF.md); copies of the batch briefs and the machine log are in docs/.
- builds/live: the published build 1796156473-0055 (artifact a9d86773-...).
- builds/e4a: E4a final (art in the climb), sha 14bcdc25; run.js 55/55, browser.js 18/18 (lead-verified 2026-12-02).
- builds/e4b: E4b + E4b2 + E4b3 panel fixes, sha 80a6664b; run.js 56/56, browser.js 29/29 (lead-verified 2026-12-02). Panel report docs/panel/PANEL_E4b.md.
- art/: generators and outputs (tiles, sprites, Blender figure pipeline incl. 32 px frames and final atlas, build-UI sample, pixelfx bakes).
- music/: the developer's two tracks (made with Google Gemini / Lyria).
Fresh machine: clone this repo; tests run with `node builds/<b>/tests/run.js builds/<b>/index.html` after copying index.html to thronefall.html beside tests/ (browser.js loads ../thronefall.html).

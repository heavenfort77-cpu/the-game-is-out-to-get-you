# NEXT SESSION: The Game Is Out To Get You (2026-12-03 18:10 UTC+8)

## State
- main: cf72cd8 = keys1 (itch iframe focus fix) on 48bc7758. Its full suite never ran (CI blocked from run 4).
- Branch wip-ask1 (latest 445ee34): build builds/e4b/index.html sha a9f61d2f4de2. NOT merged, NOT released.
  - Checked locally (this session machine, Chrome only): run.js 68/68; browser.js 89/91; jam bots 8/8 reach the climb (tapper 35 s / 9 s, others 6-13 s).
  - browser.js open: E4c2 entry gate (same build 2.6-7.1 ms run to run, old build 2.5-3.5 in 3 runs: unresolved, needs a real-GPU run);
    E4c0b title warm-up gap 33.4 ms once (passed 3/3 standalone on both builds).
- GitHub Actions: refused since run 4 (billing / spending limit on the private repo). Pushing the game to public dawnpunk was refused (safety). Owner decides billing.
- Local runs: NODE_PATH=/opt/npm-tools/node_modules PW=/opt/npm-tools/node_modules/playwright; run.js, browser.js, ci/build_jam.js <game> <out> 2.

## Done on wip-ask1 (owner 2026-12-03)
- keys1: canvas/window focus on click and load (itch iframe). ask1: confirm window on LOCK & ARM (Enter too) and TEST ON HERO.
- Touch taps on a piece the tool acts on stay on the finger tile (laser turn veered off). path1: route always shown, no gate marks,
  any trap allowed unless it blocks the route (red ghost first); climb relocation keeps the threat rule.
- ask2: both window buttons lit; arrow over Kaymuse at chamber start (youMark); font digits 0 6 9 edited (original in art/font).
- jam1: full room -> next tap moves to the next room; unopened tabs pulse; tabs show n/8; lock default SEND HIM IN from half the budget.
- jam2: LOCK & ARM pulses when nothing is left to place; msgSpent.

## Open
1. Owner: approve the look (screens sent 2026-12-03), then merge wip-ask1 to main.
2. Kid review majors not fixed: climb start (6 text taps, dies fast, rangers look like the Hero), wall-of-text betrayal card,
   death card names unseen things, empty rebuild after death, dull 10 s test.
3. Firefox/WebKit iframe key check on the new build, real-GPU perf, real phone: need CI.
4. Release zip + screenshots + itch upload (testers still have cdbcff9b with dead laptop keys).

## Owner decisions 2026-12-03 (binding)
- Budget 60, hearts 3, BOSS_TRIES 8, fire option A, sidekicks 2/3, ORB_CHANCE 0.2, lantern cost 3, BEAT 2.4.
- Continue (12:21-12:23): only after a retaken throne; costs a quarter of banked cruelty points; saved on the device. Switch FEATURES.cont, CONT_PENALTY 0.25.
- itch page must not give away the betrayal.
- 14:28 confirm windows on LOCK & ARM / TEST ON HERO. 14:42 show only the hero path; only blocking it is refused (red); no other marks.
- 15:34 both window buttons lit; arrow over Kaymuse; font 0/6/9 legible. 16:05 lock default by spending (half), full room -> next room,
  pulse unopened tabs. 16:5x LOCK & ARM pulses when nothing is left to place.
- Earlier detail: E4f build 48bc7758 had 149/149 (run.js 64 + browser.js 85); docs/E4_LOG.md, docs/panel/PANEL_SCORE_cdbcff9b.md, GDD in the Project.

## Rules that bit
- Commit and push at the end of every batch; nothing lives only in a session clone or /tmp.
- Recover game_before_*.html from git before comparison checks. A new check must FAIL, not throw, on the old build.
- Background jobs die when a reply ends: run long checks under AskUserQuestion or wait in the foreground.
- Do not edit index.html or tests while browser.js runs (it loads modules and the game mid-run).
- Bots must be told what pulses/flashes, or they report jams the player would not have.

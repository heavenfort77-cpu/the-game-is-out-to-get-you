# NEXT SESSION: The Game Is Out To Get You (2026-12-03 14:10 UTC+8)

## State (all in this repo, main)
- Build: builds/e4b/index.html sha 48bc7758474b (E4f continue). Backup of the previous release: builds/e4b/game_before_E4f.html (cdbcff9b).
- Checks on 48bc7758: run.js 64/64 + browser.js 85/85 = 149 of 149. Old build fails the new ones (run.js 9x, tests/cont_checks.js 0/3).
- release/ still holds the cdbcff9b zip, cover and screenshots. Not rebuilt for E4f.
- Detail of every batch: docs/E4_LOG.md. Panel score: docs/panel/PANEL_SCORE_cdbcff9b.md. Design: GDD in the Project (claude/GDD.md).

## Open (owner's call)
1. Rebuild release zip + screenshots for 48bc7758 and upload to itch.
2. Real-GPU perf CI (perf.yml) and a real-phone run on 48bc7758.
3. Panel ideas: mirror line on the final card; recurrence line on a cycle-1 death card.

## Owner decisions 2026-12-03 (binding)
- Budget 60, hearts 3, BOSS_TRIES 8, fire option A, sidekicks 2/3, ORB_CHANCE 0.2, lantern cost 3, BEAT 2.4.
- Continue (12:21-12:23): only after a retaken throne; costs a quarter of banked cruelty points; saved on the device. Switch FEATURES.cont, CONT_PENALTY 0.25.
- itch page must not give away the betrayal.

## Rules
- Commit and push at the end of every batch; nothing lives only in a session clone or /tmp.
- Recover game_before_*.html from git before comparison checks.
- A new check must FAIL, not throw, on the old build.

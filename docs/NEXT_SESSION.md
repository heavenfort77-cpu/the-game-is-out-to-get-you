# NEXT SESSION: The Game Is Out To Get You (handover 2026-12-03 ~11:55 UTC+8)

## Where things are
- Repo github.com/heavenfort77-cpu/the-game-is-out-to-get-you (private). Release build: builds/e4b/index.html sha cdbcff9bf497.
- Full round on cdbcff9b: run.js 63/63, browser.js 82/82 (145 of 145). Balance (216 seeds): good 4.5 / mid 2.1 / weak 0.2 clears per 12, boss restarts 1.83 / 1.54 / 1.51, yours 81-87%, Test on Hero 4.3: every owner target met. Software-GPU worst frame 33.4 ms in the last browser run (counts only).
- Exploit/skill sweep: tests/exploit.js (10 strategies x 24 seeds, 3 cycles): no monitor hits on cdbcff9b; cheap and skip builds now end (boss tries).
- Release files: release/ (cover_630x500.png, screenshots from the unzipped zip, ITCH_PAGE.md spoiler-free; upload only 01-03 screenshots). The zip is rebuilt from builds/e4b: index.html + assets + music.
- Not done: real-GPU perf CI (perf.yml, ci-out) on this build; live artifact a9d86773 not republished; GDD not updated (E key, shapes, pillar rule, SFX, front end, the balance below).

## Owner decisions 2026-12-03 (binding)
- Budget 60 (15 per room), hearts 3, Test on Hero target unchanged (now met: 4.3).
- Fire: option A (FIRE_DELAY 30, FIRE_COL_TIME 8, FIRE2_DELAY 90).
- Sidekicks back to 2/3 per chamber, ORB_CHANCE back to 0.2 (09:3x; option A's 0/0 and 1.0 were chosen on stalled-bot numbers).
- Lantern cost 3 (08:07). "Spread the deaths" (08:42): LANTERN_R 4 -> 3, SAW_SPEED 80, SKEL_SPEED 50, FIREBALL_SPEED 120, DRONE_GAP 1.8. BEAT stays 2.4 (2.1 broke the 0.5 s safe window).
- itch page must not give away the betrayal.

## Added 10:30-11:50 (owner)
- Skeletons throw a bone (FEATURES.skelThrow first in the FEATURES list: tests switch art/ui off by matching 'art: true, ui: true }'); range 5 tiles, 0.5 s tell, gap 2.5 s, HP stays 3; bone sprite approved (art/bone/bone.py, cfg.ART.BONE drawn into boneCan).
- Boss fights: BOSS_TRIES 8 per fight (owner "no unlimited retries"; 5 broke the good-bot target), tries-left line, out-of-tries line; weak-blade line below cruelty 30 (owner: tell the player low cruelty is why the Hero is hard to hurt).
- ENTRY_GRACE 0.4 s: nothing hurts in a room's first 0.4 s (dash spammer was hit by a saw at 0.27 s).
- Check 9w (boss tries + bone; fails on game_before_E4e7.html); mutation spike-tell test waits for the second hit.

## Fixed this session (panel 2026-12-03)
- M1 first betrayal card: learned line read before this lock's greed (check 9v, fails on game_before_E4e6.html).
- Bot (tests/bot.js): glyph and vine tax off when cursed or stalled 1.5 s; saw margin 10 px when stalled; dash 3 steps along its path field through blades when stalled. Causes traced in docs/E4_LOG.md.
- Minors: slash cap "E/Click", Enter cap on tap-or-Enter chamber lines (keyCapX now 7 long), rotate request 3x pixel font or 20 px system font. Death card black frame was the transition (card fully drawn at 100 ms). Tutorial box position kept (clock held, no damage while a line is up).
- Tests: cmp_copy.js copies today's tuned values; game_before_E4b.html (14bcdc25) and game_before_E4c0.html (80a6664b) restored from git into builds/e4b.

## Panel concept suggestions (owner's call, none applied): docs/panel/PANEL_CONCEPT.md
1. Mirror line on the final card: "Hits by your own creations: N of M (P%)".
2. A recurrence line on a cycle-1 death card.

## Rules that bit this session
- A fresh machine lacks every game_before_*.html: recover them from git by their recorded sha before trusting a comparison check ("control 0 px" = not run).
- Bot stalls looked like balance: fix the bot first, then measure; option A was picked on stalled-bot numbers.
- Never chain rm with globs in one command (safety check refuses it).

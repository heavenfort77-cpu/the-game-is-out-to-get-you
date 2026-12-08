# Side session 2026-12-08 12:15-13:xx (owner "solve all these issue"): tools and measurements only, index.html and tests NOT changed

Context: another session was writing c4 (index.html + tests) at the same time, so this session added new files only.
Reviewed build: b646b56873f7 (commit 240e2ea, c4).

## Done
- Live build probe: tools/live/which_build.js <file | URL>: sha, the commit that made it, and dated markers (lockGuard = teach1 Erase -> Remove,
  fireShader, OVER_MIN = b1, lightPool = b2, killFlash = b8, monWait = c4). Tested: index.html -> b646b568 / 240e2ea, all markers; da877907
  -> 842c575, no markers. The public itch / OpenGame URLs are not in the repo and not found by search: owner to give the itch page link.
  Owner's 14:53 recording shows the Erase tool: Erase was renamed Remove in b5fcaf2a (teach1), so the live page then served a build
  OLDER than teach1, not the reported upload build c7431ee0.
- Field data on a real device: tools/field/perf_overlay.js + make.sh + check.js. make.sh makes a COPY (overlay loaded first in <head>,
  game file unchanged). Overlay: per screen (load, splash, menu, intro, build, rooms...) frame interval p50 / p95 / p99 / worst, frames over 20
  and 33 ms, game callback CPU p50 / p95 / worst, max draw calls, GPU name, frame cap state, long animation frames with script names where the
  browser has the API; saves to an artifact db when there is one, else a Copy button (text box + execCommand, for itch's iframe).
  check.js on the copy of b646b568: 15 of 15 PASS (desktop, phone, phone with no db: build screen reached, frames recorded, perf button
  never reaches the game, saved / copied, 0 page errors). Zip for an itch DRAFT page: "The Game Is Out To Get You FIELD TEST (b646b568).zip".
- Flake rate, E4c2 checks, 20 standalone runs on b646b568, nothing else open (docs/side_2026-12-08/e4c2_x20_b646b568.txt,
  tools/flake/run_e4c2.sh): entry gate 1 of 20 over 4 ms (4.90 ms); the 19 others 1.70-3.00 ms; other 11 checks 20 of 20.
  Assertions unchanged. Rule 28 still applies before any fix: profile the over-4 ms entry.
- Glossary: Project claude/GLOSSARY.md gained "Builds and checks" (build, main / upload / live build, lab / field data, flake rate, switch).

## Already solved before this session (the pasted handoff was older than main)
- Pending looks: b8 (c2fe340, owner 10:08 "the rest is ok"). fire2 extra draw calls: b5 (fire is a branch of the batch shader, 0 extra).

## Queue for the writer (game changes, after c4 hands over; not started here)
1. Build stamp: the build sha as text in the credits (and a <meta name="build">), so the live page names itself; then which_build.js
   reads it. Owner picks where it shows.
2. Release from main after c4: zips, play_check, journey_probe new + returning, screenshots; owner uploads; then which_build.js on the live page.
3. Save version: no version key today. Six keys (tgiootgy.vol / sfx / intro / scenes / tut / cont); cont is a JSON save that breaks if its
   shape changes. Add tgiootgy.ver + a load-time migration; keep a cont save from each released build as a test fixture.
4. Switch retirement: CONFIG FEATURES has 58 switches, all true. Each one is a code path the suite must keep both ways. Remove switches for
   approved, shipped features (big structural change: after a release, never beside one).
5. Colour-alone check (partial): every build-screen refusal already has a text line (msgBlocks, msgNoFit*, msgFixRed, ...). Not checked: climb
   warnings (tells) for a shape or blink backup. Needs screenshots from the exact build.
6. Not runnable here: Firefox / WebKit (only Chromium is installed), real GPU (Actions billing), fresh human player.

## 13:0x-14:0x owner "just edit what we have ... correct, polish and improve" (grill round, 4 answers + 2)
Owner answers: keep the c4 difficulty; input buffer YES 0.12 s; keep friendly fire (her shots hurt her minions, as the glossary says for
hazards); corruption look = "mixed" A+B+C (his 12:39 pick in the other session stands; my "A only" question was superseded).
Writer: the other session is still on c5 (pushed 12:59 and 13:58), so the input buffer waits on branch `inbuf`, merged after it hands over.

- Branch `inbuf` (2aa0f2b game, ff6d452 tests) on b671e99: CONFIG INPUT_BUF 0.12 + FEATURES.inputBuf. cause: input.slash / input.dash are
  one-step edges; a press while slashCd / dashCd > 0 was dropped. removed by: p.slashBuf / p.dashBuf keep the press INPUT_BUF seconds of game
  time and fire the first step the move is ready (reset with the player). proof: tests/inbuf_checks.js in run.js: slash 0.10 s early fires at
  0.10 s, switch off never, 0.20 s early never, ready at once; dash 0.10 s early at 0.10 s, off never. PASS on 206f951e, FAIL on eac76567.
- Suite on 206f951e (branch build): run.js 91/92 (the 1 = balance targets, owner-accepted; good bot 2.7 clears per 12, mid 1.1 -- the c4
  run had 2.3 / 1.0: NOT PROVEN whether the buffer or c5 moved it; same 216 seeds would need a run.js on eac76567).
  browser.js 159/160 (docs/side_2026-12-08/browser_inbuf_206f951e.txt): the 1 = perf1 desktop phase 3 "bot slashing 0 times".
  Not caused by the buffer: standalone perf gate x3 per build (perf_phase3_ab.txt): phase 3 bot slashing 0 in 1 of 6 on 206f951e and
  2 of 6 on eac76567 (the build without the buffer). Pre-existing, cause not named (bot cannot reach him on some hole layouts).
- Trial rebase of `inbuf` onto 69a3ede (c5 fix): clean, index.html 2d6cbb98, inbuf check PASS.
- MERGE RECIPE (next writer, after c5 hands over): git rebase origin/main on `inbuf`; run.js + browser.js once on the rebased commit;
  push to main; then the field copy: tools/field/make.sh OUT && node tools/field/check.js OUT.
- Glossary: Project claude/GLOSSARY.md + "Input buffer", "Friendly fire".

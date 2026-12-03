# AUDIT BRIEF: do the checks test what is supposed to happen? (owner 2026-12-03 23:05)

## Owner's instruction (binding)
"Run through all checks: what is written and what is supposed to happen, does it align. To ensure the tap issue and similar don't happen.
Tell me, don't do your own assumption."

So, for this audit:
1. Report only. Do NOT change the game or any check until the owner has answered the report.
2. Never fill a gap in intent with your own guess. If what is supposed to happen is not written down by the owner (or shown to the
   player on screen), it goes on the QUESTIONS list for the owner, word for word what is unclear.
3. Every claim in the report carries its source: file + line, decision date, or the on-screen text. No source = "unknown", not "aligned".

## Why (the tap issue, 2026-12-03)
- 14:31 fix: phone taps landed one tile above. The check only tested turning a laser with Laser picked. The help line on the build
  screen says "Tap: place. Tap turret/laser/saw: turn." -- any tool. With Skeleton picked the tap still did the wrong thing.
- 16:05 change "full room -> next tap moves to the next room" made EVERY tap in a full room jump rooms, including a tap meant to turn
  a turret. Its check only tapped empty tiles. Nobody combined: full room + tap on a piece.
- Lesson: checks were written for the one case being changed, not against everything the same input already does.

## What to produce (docs/AUDIT_REPORT.md, also pasted as text to the owner, who works on a phone)
A. Per check (run.js 70, browser.js 95 incl. its modules, ci/build_jam.js, ci/iframe_keys.js):
   | check name | what it actually asserts (read the code, not the title) | intent source (owner decision / on-screen text / GDD line) |
   | aligned? yes / no / unknown | what the player can do here that the check does not try |
   Flag titles that claim more than the code asserts.
B. Input matrix for the BUILD screen (the tap issue lives here), phone touch AND desktop mouse/keys:
   inputs: tap/click, touch lift (ghost above finger), Enter, Esc/P, 1-9 keys
   x targets: empty floor, wall, own piece (each type; aimed: turret/laser/saw), pillar, room tab, tool/category buttons,
     LOCK & ARM, TEST ON HERO, the confirm window buttons
   x states: tutorial line up (each line 0-7), room full (8 pieces), cruelty spent, every room full, window open, test running
   x tool picked (each tool, Erase, Pillar).
   For each cell: what the written intent says should happen (source), what the code does (read it; run it in a headless core
   if needed), and which check covers it. Empty "covered by" = gap. No written intent = QUESTION.
C. The same, shorter, for: the climb (stick, SLASH, DASH, keys, pause, tutorial lines, safe start), cards and windows
   (tap, Enter, 1/2, Esc), front end (splash, menu, intro, skip), continue card.
D. Written intent that no check tests at all (help line, message texts, CONFIG comments that state a rule, owner decisions).
E. QUESTIONS for the owner: numbered, one line each, each naming the exact screen/state/input.

## Where intent is written (read these first, in this order)
1. docs/NEXT_SESSION.md: owner decisions with times (2026-12-03), state of the build.
2. Project doc claude/GDD.md (design), docs/E4_LOG.md (every batch, owner decisions with dates), docs/panel/ (panel notes).
3. builds/e4b/index.html: TEXT (everything the player reads: help line, messages, tutorial lines, card lines) and CONFIG comments
   (most rules carry "owner <date/time>" in the comment above the value).
4. The checks: builds/e4b/tests/run.js (headless core), tests/browser.js and the modules it requires (*_checks.js), ci/*.js.
Only those, plus what the owner says, count as intent. A check's own title or comment is NOT intent.

## How to run things (this machine: 2 cores, 8 GB; one heavy job at a time)
- NODE_PATH=/opt/npm-tools/node_modules PW=/opt/npm-tools/node_modules/playwright
- cd builds/e4b && cp index.html thronefall.html; node tests/run.js index.html (about 3 min); node tests/browser.js index.html (about 12-15 min).
- browser.js runs its older flows on a copy with the kid1 switches off (see its header); kid_checks.js, iframe and touch checks use the real build.
- Headless core for quick experiments: see the top of tests/run.js (BASE.createGame, freshCfg, pin, near). freshCfg turns LEGAL_ANY and
  the six kid1 switches OFF on purpose (legacy checks); the shipped build has them ON. Say which one you used in every finding.
- Background jobs die when a reply ends: run long checks while waiting in the foreground, or under a question to the owner.
- GitHub Actions on this repo is refused (billing) since 14:21; do not plan on CI. Public repos must not receive this game's code.

## State at handover
- main 6ffd7b3, build builds/e4b/index.html sha 4440e2464edd; release zip "The Game Is Out To Get You (4440e246).zip" sent to the owner (upload is his).
- run.js 70/70; browser.js 94/95 (E4c2 entry speed gate 8.0 ms once on the splash; 3 reruns 3.3 / 2.9 / 3.7 ms pass).
- Not run: Firefox/WebKit, real-GPU speed, real phone.

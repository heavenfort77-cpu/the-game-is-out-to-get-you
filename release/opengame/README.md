# OpenGame drop (2026-12-04, owner 10:15: "ready to drop on OpenGame, do not deploy")
- Export = index.html + opengame.json + assets/ + music/ of the shipped build (7aa3004e), static, relative paths only, nothing cut.
  40 files, 6.02 MB unpacked, 5.53 MB zipped (limits: 25,000 files, 5 GB unpacked, 4 GB zipped, 1 GB per file).
- opengame.json: $schema + the six fields that accept "auto" (title, description, tagline, genre, controls, players) set to "auto";
  no build section; nothing else (the owner set nothing). Checked against the schema rules fetched from opengame.io.
- play_check.js: serves the unzipped export under a nested path and plays it (front end, real-click build, Test on Hero, LOCK & ARM,
  cards, chamber with keys); every request must be 200 and inside the game folder. Passed 3 of 3 on 7aa3004e, 0 page errors.
- Not deployed.

## 2026-12-06 (owner 10:05 "opengame don't read canvas")
- OpenGame's "auto" means its review writes title, description, tagline, genre, controls and players from the game. The game draws
  everything on a canvas, so review had no text to read. opengame.json now gives all six by hand, from the approved itch page (twist-safe):
  title 26 chars, description 654 (40-1000), tagline 66 (<= 140), genre action-adventure (itch: Action), controls keyboard + mouse
  (OpenGame has no touch option), players single. Checked against the schema rules.
- Export rebuilt from the upload build da877907 (commit 3d2e169): 40 files, 5.9 MB; play_check.js from a nested path: every step ok,
  22 requests all 200 inside the folder, 0 page errors. Zip "The Game Is Out To Get You (da877907) opengame.zip" sent.

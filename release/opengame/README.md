# OpenGame drop (2026-12-04, owner 10:15: "ready to drop on OpenGame, do not deploy")
- Export = index.html + opengame.json + assets/ + music/ of the shipped build (7aa3004e), static, relative paths only, nothing cut.
  40 files, 6.02 MB unpacked, 5.53 MB zipped (limits: 25,000 files, 5 GB unpacked, 4 GB zipped, 1 GB per file).
- opengame.json: $schema + the six fields that accept "auto" (title, description, tagline, genre, controls, players) set to "auto";
  no build section; nothing else (the owner set nothing). Checked against the schema rules fetched from opengame.io.
- play_check.js: serves the unzipped export under a nested path and plays it (front end, real-click build, Test on Hero, LOCK & ARM,
  cards, chamber with keys); every request must be 200 and inside the game folder. Passed 3 of 3 on 7aa3004e, 0 page errors.
- Not deployed.

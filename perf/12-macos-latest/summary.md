# Real-GPU frame timing
build 0ca67688d67e at 2026-12-03T00:14:21.755Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 56.3 | 16.7 | 18 | 283.5 | 24 | 10 | - | 0 |
| desktop | reference at the game backing size | 58.1 | 16.7 | 18.3 | 107.3 | 39 | 10 | - | 0 |
| desktop | control: rAF only, nothing drawn | 51 | 16.7 | 33.3 | 44.2 | 210 | 0 | - | 0 |
| desktop | menu | 45.8 | 16.9 | 33.5 | 53.6 | 117 | 2 | 0 / 0.1 / 2 | 0 |
| desktop | intro | 48.2 | 16.8 | 33.7 | 68.5 | 71 | 1 | 0.1 / 0.2 / 2.8 | 0 |
| desktop | build | 50.3 | 16.8 | 33.3 | 35.4 | 81 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| desktop | plain chamber | 59.6 | 16.7 | 17.9 | 55.1 | 21 | 1 | 0.2 / 0.4 / 1.3 | 0 |
| desktop | control: plain chamber, drawing off | 46.6 | 17 | 33.5 | 71.4 | 291 | 1 | 0.1 / 0.2 / 3.2 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 48.3 | 16.8 | 33.5 | 48 | 247 | 0 | 0 / 0.1 / 3.2 | 0 |
| desktop | heaviest, auto cap (shipped default) | 45.5 | 16.9 | 33.5 | 128.7 | 292 | 4 | 0 / 0.1 / 4.3 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.7 | 16.7 | 18.9 | 99.2 | 5 | 1 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.8 | 34.1 | 5 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 42.5 | 20.2 | 35.2 | 39.9 | 427 | 0 | - | 0 |
| phone | menu | 44.5 | 18.1 | 34.4 | 37.8 | 142 | 0 | 0.1 / 0.1 / 1.1 | 0 |
| phone | intro | 39.1 | 17.5 | 34 | 331.4 | 62 | 4 | 0.1 / 0.7 / 7 | 0 |
| phone | build | 47 | 17.4 | 33.7 | 36.6 | 109 | 0 | 0.1 / 0.2 / 1.4 | 0 |
| phone | plain chamber | 60 | 16.7 | 18.8 | 20.3 | 1 | 0 | 0.2 / 0.3 / 0.6 | 0 |
| phone | control: plain chamber, drawing off | 43.8 | 18.3 | 34 | 42.1 | 363 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 43.9 | 18.3 | 34.2 | 41.7 | 364 | 0 | 0 / 0.1 / 2.3 | 0 |
| phone | heaviest, auto cap (shipped default) | 44.8 | 18.1 | 33.8 | 41.6 | 346 | 0 | 0 / 0.1 / 0.6 | 0 |

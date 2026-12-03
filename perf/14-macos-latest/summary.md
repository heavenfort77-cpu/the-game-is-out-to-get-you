# Real-GPU frame timing
build cdbcff9bf497 at 2026-12-03T03:41:08.813Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18 | 52.7 | 14 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.7 | 16.7 | 18 | 102.2 | 17 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 48.3 | 16.7 | 33.4 | 189.7 | 218 | 6 | - | 0 |
| desktop | menu | 50.6 | 16.7 | 33.2 | 40.5 | 88 | 0 | 0 / 0.2 / 3.8 | 0 |
| desktop | intro | 50.4 | 16.8 | 33.2 | 58.2 | 59 | 2 | 0.1 / 0.5 / 44.1 | 0 |
| desktop | build | 51.1 | 16.7 | 33.4 | 35.2 | 72 | 0 | 0.1 / 0.2 / 1.7 | 0 |
| desktop | plain chamber | 57.9 | 16.7 | 17.9 | 349.9 | 25 | 4 | 0.2 / 0.4 / 4.9 | 0 |
| desktop | control: plain chamber, drawing off | 48.9 | 16.7 | 33.4 | 49.9 | 228 | 0 | 0.1 / 0.2 / 42.5 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 49.1 | 16.7 | 33.4 | 73.5 | 218 | 2 | 0 / 0.1 / 1 | 0 |
| desktop | heaviest, auto cap (shipped default) | 48.6 | 16.7 | 33.4 | 58.4 | 236 | 1 | 0 / 0.1 / 10.3 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.7 | 28.7 | 6 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.9 | 25.4 | 2 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 44.3 | 18.2 | 34.3 | 185.6 | 372 | 2 | - | 0 |
| phone | menu | 41.7 | 19.6 | 34.4 | 40.3 | 160 | 0 | 0.1 / 0.2 / 0.2 | 0 |
| phone | intro | 47.9 | 17.3 | 33.5 | 35.5 | 68 | 0 | 0.1 / 0.3 / 4.9 | 0 |
| phone | build | 48.9 | 17.1 | 33.6 | 38.5 | 94 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | plain chamber | 59.9 | 16.6 | 18.9 | 33.7 | 9 | 0 | 0.2 / 0.4 / 6.5 | 0 |
| phone | control: plain chamber, drawing off | 44.2 | 18.5 | 34.3 | 40 | 349 | 0 | 0.1 / 0.2 / 1.2 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.9 | 18.1 | 34.1 | 41.1 | 354 | 0 | 0.1 / 0.1 / 3 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.2 | 17.9 | 33.8 | 39.8 | 341 | 0 | 0.1 / 0.1 / 4.5 | 0 |

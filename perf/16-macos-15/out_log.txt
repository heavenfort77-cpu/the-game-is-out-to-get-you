# Real-GPU frame timing
build b04f46527f80 at 2026-12-03T06:17:57.303Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.7 | 16.7 | 17.9 | 65.5 | 10 | 1 | - | 0 |
| desktop | reference at the game backing size | 60 | 16.7 | 17.7 | 34.4 | 11 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 44.7 | 17.8 | 33.6 | 55.7 | 344 | 3 | - | 0 |
| desktop | menu | 46.1 | 17.2 | 33.3 | 37 | 117 | 0 | 0 / 0.1 / 0.4 | 0 |
| desktop | intro | 50.4 | 16.8 | 33.2 | 39 | 59 | 0 | 0.1 / 0.2 / 5.3 | 0 |
| desktop | build | 48.6 | 16.9 | 33.4 | 37.6 | 96 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| desktop | plain chamber | 59.9 | 16.7 | 17.9 | 37.5 | 18 | 0 | 0.2 / 0.3 / 19 | 0 |
| desktop | control: plain chamber, drawing off | 46.9 | 17 | 33.5 | 42.1 | 275 | 0 | 0.1 / 0.2 / 4 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 48.9 | 16.7 | 33.3 | 38.6 | 238 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | heaviest, auto cap (shipped default) | 47.4 | 17 | 33.4 | 80.2 | 256 | 1 | 0 / 0.1 / 4 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.8 | 19.7 | 0 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.8 | 21.4 | 2 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.1 | 20.2 | 35.2 | 41.5 | 432 | 0 | - | 0 |
| phone | menu | 45.5 | 18.1 | 33.9 | 41.9 | 133 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| phone | intro | 46.7 | 17.3 | 33.7 | 36.9 | 75 | 0 | 0.1 / 0.3 / 3 | 0 |
| phone | build | 49.4 | 17.1 | 33.7 | 36.5 | 87 | 0 | 0.1 / 0.3 / 2.7 | 0 |
| phone | plain chamber | 59.8 | 16.6 | 18.8 | 85.9 | 5 | 1 | 0.3 / 0.5 / 2.9 | 0 |
| phone | control: plain chamber, drawing off | 60 | 16.6 | 18.8 | 29.9 | 6 | 0 | 0.1 / 0.3 / 2 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 45.3 | 17.7 | 34.3 | 42 | 334 | 0 | 0.1 / 0.1 / 0.5 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.6 | 17.8 | 33.7 | 39.4 | 340 | 0 | 0.1 / 0.1 / 0.2 | 0 |

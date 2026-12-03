# Real-GPU frame timing
build 0ca67688d67e at 2026-12-03T00:14:25.937Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.9 | 46.1 | 11 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.8 | 16.7 | 17.9 | 46.6 | 19 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 47.7 | 17.3 | 33.1 | 40.5 | 303 | 0 | - | 0 |
| desktop | menu | 44.7 | 17.4 | 33.6 | 39.4 | 130 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | intro | 47.4 | 17.1 | 33.7 | 38.6 | 69 | 0 | 0.1 / 0.2 / 2.8 | 0 |
| desktop | build | 50.5 | 16.7 | 33.4 | 35.3 | 77 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| desktop | plain chamber | 59.1 | 16.7 | 18.3 | 72.5 | 32 | 4 | 0.2 / 0.5 / 4.5 | 0 |
| desktop | control: plain chamber, drawing off | 44.8 | 17.4 | 33.6 | 59.4 | 319 | 3 | 0.1 / 0.2 / 1.3 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 48.2 | 16.8 | 33.4 | 52.5 | 246 | 1 | 0 / 0.1 / 0.9 | 0 |
| desktop | heaviest, auto cap (shipped default) | 45.8 | 17.1 | 33.7 | 123.3 | 286 | 2 | 0 / 0.1 / 1.2 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.7 | 31 | 2 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.7 | 27.8 | 1 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 48.8 | 16.8 | 33.3 | 40.1 | 262 | 0 | - | 0 |
| phone | menu | 46.2 | 17.4 | 33.4 | 79.7 | 124 | 1 | 0.1 / 0.2 / 2.9 | 0 |
| phone | intro | 46.7 | 17.5 | 34.3 | 36.9 | 78 | 0 | 0.1 / 0.3 / 2.4 | 0 |
| phone | build | 46.9 | 17.2 | 34.5 | 44.5 | 113 | 0 | 0.1 / 0.2 / 1.9 | 0 |
| phone | plain chamber | 60 | 16.6 | 18.8 | 25.3 | 9 | 0 | 0.3 / 0.5 / 1.6 | 0 |
| phone | control: plain chamber, drawing off | 59.7 | 16.6 | 18.8 | 111.3 | 8 | 1 | 0.1 / 0.3 / 2.5 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 46.4 | 17.7 | 34 | 41.1 | 330 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| phone | heaviest, auto cap (shipped default) | 46.3 | 17.7 | 33.8 | 40.6 | 313 | 0 | 0.1 / 0.2 / 3.9 | 0 |

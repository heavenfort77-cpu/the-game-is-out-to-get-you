# Real-GPU frame timing
build 52906e7cf51b at 2026-12-02T15:47:03.480Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.4 | 16.7 | 18.1 | 78.4 | 21 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.8 | 34.9 | 8 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.4 | 16.7 | 33.3 | 52.7 | 249 | 1 | - | 0 |
| desktop | menu | 46.9 | 16.8 | 33.4 | 52.7 | 111 | 1 | 0 / 0.1 / 1.1 | 0 |
| desktop | intro | 48.4 | 16.8 | 33.5 | 39.9 | 66 | 0 | 0.1 / 0.2 / 7.6 | 0 |
| desktop | build | 49.8 | 16.8 | 33.6 | 61.1 | 81 | 1 | 0.1 / 0.2 / 1.7 | 0 |
| desktop | plain chamber | 59.3 | 16.7 | 18.3 | 44.5 | 36 | 0 | 0.2 / 0.4 / 40.5 | 0 |
| desktop | control: plain chamber, drawing off | 46.5 | 17 | 33.6 | 41.8 | 283 | 0 | 0.1 / 0.2 / 1.1 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47.9 | 16.8 | 33.4 | 58.9 | 250 | 1 | 0 / 0.1 / 1.9 | 0 |
| desktop | heaviest, auto cap (shipped default) | 44.8 | 17.2 | 33.8 | 109.4 | 310 | 2 | 0 / 0.1 / 0.9 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.4 | 16.7 | 18.7 | 65.2 | 26 | 1 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.7 | 35.1 | 5 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 54 | 16.7 | 33.1 | 106.4 | 121 | 1 | - | 0 |
| phone | menu | 50.1 | 16.7 | 33.4 | 35.2 | 79 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | intro | 48.9 | 17.1 | 33.4 | 35.1 | 63 | 0 | 0.1 / 0.2 / 2.6 | 0 |
| phone | build | 50.2 | 17.1 | 33.6 | 37.4 | 79 | 0 | 0.1 / 0.2 / 1.5 | 0 |
| phone | plain chamber | 60 | 16.7 | 18.8 | 28.1 | 8 | 0 | 0.2 / 0.5 / 5.8 | 0 |
| phone | control: plain chamber, drawing off | 45.3 | 17.7 | 34 | 39.3 | 336 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 46.4 | 17.5 | 34.2 | 42.1 | 325 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | heaviest, auto cap (shipped default) | 46.8 | 17.5 | 33.8 | 39.9 | 316 | 0 | 0.1 / 0.1 / 0.8 | 0 |

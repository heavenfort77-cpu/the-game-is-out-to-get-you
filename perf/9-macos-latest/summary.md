# Real-GPU frame timing
build 22ef729e0f8d at 2026-12-02T18:36:59.765Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.8 | 16.7 | 17.9 | 217 | 14 | 3 | - | 0 |
| desktop | reference at the game backing size | 59.8 | 16.7 | 17.8 | 64.4 | 8 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 53.4 | 16.7 | 32.9 | 49.4 | 147 | 0 | - | 0 |
| desktop | menu | 44.4 | 17.2 | 33.7 | 74.6 | 132 | 2 | 0 / 0.1 / 0.5 | 0 |
| desktop | intro | 48.8 | 16.7 | 33.4 | 69.9 | 62 | 2 | 0.1 / 0.2 / 6.2 | 0 |
| desktop | build | 49.5 | 16.8 | 33.4 | 35.2 | 87 | 0 | 0.1 / 0.2 / 1.1 | 0 |
| desktop | plain chamber | 59.2 | 16.7 | 18.1 | 48.2 | 37 | 0 | 0.2 / 0.4 / 5.6 | 0 |
| desktop | control: plain chamber, drawing off | 47.4 | 16.9 | 33.4 | 59.3 | 265 | 1 | 0.1 / 0.2 / 2.2 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 49.1 | 16.7 | 33.3 | 50.8 | 223 | 1 | 0 / 0.1 / 0.7 | 0 |
| desktop | heaviest, auto cap (shipped default) | 44.2 | 17.2 | 33.6 | 241.7 | 297 | 7 | 0 / 0.1 / 27.6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.8 | 36.1 | 9 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.6 | 19 | 25.4 | 10 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 42.6 | 20.4 | 36.4 | 42.6 | 434 | 0 | - | 0 |
| phone | menu | 45.7 | 17.4 | 33.4 | 34.7 | 116 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | intro | 48.2 | 17.1 | 33.9 | 37.2 | 66 | 0 | 0.1 / 0.2 / 3.8 | 0 |
| phone | build | 42.9 | 17.2 | 33.8 | 332.7 | 89 | 5 | 0.1 / 0.2 / 1.6 | 0 |
| phone | plain chamber | 59.9 | 16.7 | 18.8 | 42.6 | 7 | 0 | 0.2 / 0.4 / 5.9 | 0 |
| phone | control: plain chamber, drawing off | 44.8 | 17.8 | 34 | 39.9 | 341 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 45.7 | 17.7 | 33.9 | 40 | 330 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | heaviest, auto cap (shipped default) | 44.6 | 18 | 33.9 | 41.8 | 339 | 0 | 0 / 0.1 / 0.9 | 0 |

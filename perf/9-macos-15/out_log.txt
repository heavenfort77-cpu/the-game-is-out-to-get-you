# Real-GPU frame timing
build 22ef729e0f8d at 2026-12-02T18:32:01.048Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 17.8 | 82.9 | 11 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.8 | 32.3 | 14 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 44.8 | 18 | 33.8 | 69.3 | 341 | 1 | - | 0 |
| desktop | menu | 44.9 | 17.4 | 33.4 | 34.4 | 124 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | intro | 48 | 17 | 33.2 | 36.8 | 69 | 0 | 0.1 / 0.2 / 2.2 | 0 |
| desktop | build | 50.5 | 16.7 | 33.3 | 35.7 | 83 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| desktop | plain chamber | 59.7 | 16.7 | 18 | 41 | 21 | 0 | 0.2 / 0.3 / 10.9 | 0 |
| desktop | control: plain chamber, drawing off | 47.3 | 17 | 33.4 | 38.9 | 276 | 0 | 0.1 / 0.2 / 1 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 50.4 | 16.7 | 33.3 | 38.4 | 205 | 0 | 0 / 0.1 / 3.2 | 0 |
| desktop | heaviest, auto cap (shipped default) | 47.7 | 16.9 | 33.5 | 43.6 | 256 | 0 | 0 / 0.1 / 0.6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.7 | 20.1 | 1 | 0 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.7 | 58.2 | 3 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.6 | 20.1 | 35.8 | 41.6 | 440 | 0 | - | 0 |
| phone | menu | 45.4 | 17.6 | 34 | 39.8 | 137 | 0 | 0.1 / 0.2 / 0.2 | 0 |
| phone | intro | 49.5 | 16.9 | 33.6 | 34.7 | 60 | 0 | 0.1 / 0.3 / 17 | 0 |
| phone | build | 49.9 | 17 | 33.7 | 35.3 | 82 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | plain chamber | 60 | 16.7 | 18.7 | 23.8 | 3 | 0 | 0.2 / 0.4 / 2 | 0 |
| phone | control: plain chamber, drawing off | 45.6 | 17.7 | 33.8 | 41.5 | 328 | 0 | 0.1 / 0.2 / 1.3 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 47.3 | 17.2 | 33.5 | 40.5 | 277 | 0 | 0 / 0.1 / 1.8 | 0 |
| phone | heaviest, auto cap (shipped default) | 46.8 | 17.4 | 33.6 | 41.7 | 318 | 0 | 0 / 0.1 / 0.9 | 0 |

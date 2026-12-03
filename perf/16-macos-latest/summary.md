# Real-GPU frame timing
build b04f46527f80 at 2026-12-03T06:17:59.865Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.1 | 16.7 | 18.3 | 87.3 | 34 | 9 | - | 0 |
| desktop | reference at the game backing size | 59.3 | 16.7 | 18.4 | 59.7 | 32 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.9 | 16.7 | 33.3 | 59.3 | 218 | 2 | - | 0 |
| desktop | menu | 47 | 16.8 | 33.7 | 69 | 105 | 2 | 0 / 0.2 / 0.7 | 0 |
| desktop | intro | 49.6 | 17 | 33.4 | 37 | 59 | 0 | 0.1 / 0.3 / 6.1 | 0 |
| desktop | build | 49.5 | 16.7 | 33.5 | 46.1 | 87 | 0 | 0.1 / 0.2 / 11.3 | 0 |
| desktop | plain chamber | 59.5 | 16.7 | 17.9 | 60.2 | 20 | 1 | 0.2 / 0.4 / 1.5 | 0 |
| desktop | control: plain chamber, drawing off | 45.3 | 17 | 33.7 | 134.7 | 299 | 2 | 0.1 / 0.2 / 16.5 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 49.9 | 16.7 | 33.4 | 52.8 | 215 | 1 | 0 / 0.1 / 20.8 | 0 |
| desktop | heaviest, auto cap (shipped default) | 43.9 | 17.4 | 33.8 | 37.9 | 324 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.6 | 19 | 26.7 | 1 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.6 | 19 | 24.7 | 5 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 42.1 | 21.4 | 35 | 41 | 462 | 0 | - | 0 |
| phone | menu | 44.1 | 18.2 | 33.7 | 38.7 | 137 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | intro | 48.9 | 17 | 33.4 | 35.4 | 61 | 0 | 0.1 / 0.3 / 3 | 0 |
| phone | build | 47 | 17.4 | 33.9 | 35.9 | 106 | 0 | 0.1 / 0.2 / 0.7 | 0 |
| phone | plain chamber | 60 | 16.7 | 18.8 | 22.7 | 6 | 0 | 0.2 / 0.4 / 9 | 0 |
| phone | control: plain chamber, drawing off | 45.1 | 17.7 | 34 | 39.9 | 324 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 43 | 18.8 | 34 | 41.2 | 390 | 0 | 0.1 / 0.1 / 0.6 | 0 |
| phone | heaviest, auto cap (shipped default) | 44 | 18 | 34 | 41 | 352 | 0 | 0 / 0.1 / 1 | 0 |

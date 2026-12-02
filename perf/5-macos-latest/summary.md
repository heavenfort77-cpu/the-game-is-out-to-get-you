# Real-GPU frame timing
build b7d3faf082b1 at 2026-12-02T13:43:46.093Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.4 | 16.7 | 17.9 | 83.1 | 17 | 3 | - | 0 |
| desktop | reference at the game backing size | 59.5 | 16.7 | 17.8 | 78.7 | 11 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 52.3 | 16.7 | 33.3 | 44.3 | 168 | 0 | - | 0 |
| desktop | menu | 42 | 18 | 34.3 | 65.2 | 149 | 1 | 0 / 0.2 / 0.8 | 0 |
| desktop | intro | 48.9 | 16.7 | 33.4 | 66.6 | 58 | 1 | 0.1 / 0.2 / 3.4 | 0 |
| desktop | build | 46.5 | 17 | 33.4 | 35.6 | 111 | 0 | 0 / 0.1 / 0.5 | 0 |
| desktop | plain chamber | 46 | 17 | 33.5 | 89.3 | 282 | 7 | 0 / 0.1 / 0.8 | 0 |
| desktop | control: plain chamber, drawing off | 47.2 | 16.9 | 33.4 | 61.4 | 272 | 3 | 0 / 0.1 / 0.3 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 46.5 | 17 | 33.5 | 41.5 | 276 | 0 | 0.1 / 0.4 / 0.8 | 0 |
| desktop | heaviest, auto cap (shipped default) | 50.3 | 16.7 | 33.3 | 59 | 203 | 1 | 0 / 0.1 / 1.5 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 18.7 | 51.2 | 22 | 1 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.8 | 29.8 | 9 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.1 | 20.4 | 34.5 | 40.9 | 438 | 0 | - | 0 |
| phone | menu | 45 | 17.6 | 33.6 | 34.9 | 123 | 0 | 0 / 0.1 / 3.2 | 0 |
| phone | intro | 45.8 | 17.3 | 33.8 | 35.5 | 79 | 0 | 0 / 0.1 / 3.4 | 0 |
| phone | build | 45.4 | 17.5 | 33.6 | 35.8 | 118 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | plain chamber | 42.9 | 18.2 | 33.9 | 366.5 | 357 | 2 | 0 / 0.1 / 0.5 | 0 |
| phone | control: plain chamber, drawing off | 45.4 | 17.6 | 33.5 | 41.1 | 315 | 0 | 0 / 0.1 / 1.4 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.4 | 18.2 | 33.8 | 39.5 | 348 | 0 | 0 / 0.1 / 1.4 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.1 | 17.7 | 33.8 | 40.5 | 332 | 0 | 0 / 0.1 / 1.9 | 0 |

# Real-GPU frame timing
build c5e0c85f3b88 at 2026-12-02T16:18:12.775Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.5 | 16.7 | 18.1 | 67.8 | 17 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.8 | 16.7 | 17.8 | 46.8 | 16 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.6 | 16.7 | 33.4 | 58.3 | 226 | 4 | - | 0 |
| desktop | menu | 47.9 | 16.7 | 33.4 | 47.4 | 99 | 0 | 0 / 0.2 / 0.7 | 0 |
| desktop | intro | 49.5 | 16.8 | 33.5 | 80.3 | 55 | 4 | 0.1 / 0.5 / 42.3 | 0 |
| desktop | build | 51 | 16.7 | 33.3 | 60.5 | 74 | 3 | 0.1 / 0.3 / 5.6 | 0 |
| desktop | plain chamber | 59.7 | 16.7 | 17.9 | 49.8 | 18 | 0 | 0.2 / 0.5 / 12 | 0 |
| desktop | control: plain chamber, drawing off | 46.4 | 17 | 33.6 | 53.7 | 285 | 2 | 0.1 / 0.3 / 4.4 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 46.7 | 17.1 | 33.6 | 111 | 286 | 3 | 0 / 0.2 / 3.6 | 0 |
| desktop | heaviest, auto cap (shipped default) | 47.7 | 16.9 | 33.4 | 44.4 | 253 | 0 | 0 / 0.2 / 2.9 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18.8 | 86.9 | 5 | 1 | - | 0 |
| phone | reference at the game backing size | 60 | 16.6 | 18.8 | 29.6 | 9 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.1 | 19.4 | 34.6 | 114.8 | 399 | 4 | - | 0 |
| phone | menu | 43 | 19.2 | 34.2 | 79.4 | 156 | 1 | 0.1 / 0.2 / 0.3 | 0 |
| phone | intro | 48.4 | 17.2 | 33.6 | 44.8 | 65 | 0 | 0.1 / 0.3 / 6.6 | 0 |
| phone | build | 47.4 | 17.3 | 34.1 | 37.2 | 105 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| phone | plain chamber | 60 | 16.6 | 18.8 | 23.3 | 9 | 0 | 0.2 / 0.4 / 2 | 0 |
| phone | control: plain chamber, drawing off | 47.2 | 17.3 | 33.6 | 41.3 | 277 | 0 | 0.1 / 0.2 / 2 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 47.1 | 17.6 | 33.6 | 40.8 | 285 | 0 | 0 / 0.1 / 0.9 | 0 |
| phone | heaviest, auto cap (shipped default) | 47 | 17.5 | 33.8 | 38.8 | 287 | 0 | 0 / 0.1 / 0.4 | 0 |

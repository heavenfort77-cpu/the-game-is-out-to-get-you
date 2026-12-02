# Real-GPU frame timing
build b7d3faf082b1 at 2026-12-02T13:26:08.549Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 17.8 | 52.3 | 23 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.8 | 47.6 | 13 | 0 | - | 0 |
| desktop | menu | 43.3 | 17.6 | 33.7 | 37.3 | 136 | 0 | 0 / 0.1 / 0.6 | 0 |
| desktop | intro | 46.1 | 16.8 | 33.7 | 52.4 | 77 | 3 | 0.1 / 0.2 / 1.9 | 0 |
| desktop | build | 50.1 | 16.7 | 33.3 | 37 | 81 | 0 | 0 / 0.1 / 0.6 | 0 |
| desktop | plain chamber | 47.6 | 16.8 | 33.4 | 42.4 | 255 | 0 | 0 / 0.1 / 0.5 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 48 | 16.8 | 33.4 | 72.1 | 252 | 2 | 0 / 0.1 / 3 | 0 |
| desktop | heaviest, auto cap (shipped default) | 51.5 | 16.7 | 33.3 | 38.9 | 178 | 0 | 0 / 0.1 / 1.7 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.9 | 77.2 | 9 | 1 | - | 0 |
| phone | reference at the game backing size | 59 | 16.7 | 18.9 | 181.8 | 30 | 1 | - | 0 |
| phone | menu | 48.1 | 16.9 | 33.4 | 34.5 | 95 | 0 | 0 / 0.2 / 0.6 | 0 |
| phone | intro | 46.2 | 17.5 | 33.7 | 35.1 | 76 | 0 | 0.1 / 0.2 / 5.2 | 0 |
| phone | build | 47.5 | 17.4 | 33.4 | 69.2 | 98 | 1 | 0.1 / 0.2 / 1 | 0 |
| phone | plain chamber | 46.7 | 17.2 | 33.5 | 37.6 | 267 | 0 | 0 / 0.1 / 1.3 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 45.6 | 17.8 | 33.9 | 40.1 | 323 | 0 | 0.1 / 0.1 / 2.3 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.4 | 17.8 | 33.6 | 79.2 | 355 | 1 | 0 / 0.1 / 0.9 | 0 |

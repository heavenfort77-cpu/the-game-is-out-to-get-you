# Real-GPU frame timing
build b7d3faf082b1 at 2026-12-02T13:26:08.770Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 17.9 | 67.7 | 11 | 2 | - | 0 |
| desktop | reference at the game backing size | 59.3 | 16.7 | 17.9 | 78 | 12 | 3 | - | 0 |
| desktop | menu | 52.1 | 16.7 | 33.3 | 51.5 | 60 | 1 | 0 / 0.1 / 0.2 | 0 |
| desktop | intro | 51.1 | 16.7 | 33.3 | 50 | 48 | 0 | 0.1 / 0.2 / 3.3 | 0 |
| desktop | build | 50.1 | 16.7 | 33.3 | 40 | 81 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | plain chamber | 48 | 16.8 | 33.3 | 45 | 250 | 0 | 0 / 0.2 / 2.7 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 58.4 | 16.7 | 18.2 | 132.1 | 36 | 5 | 0.4 / 0.7 / 18.9 | 0 |
| desktop | heaviest, auto cap (shipped default) | 58.1 | 16.7 | 18.1 | 367.6 | 37 | 1 | 0.3 / 0.6 / 11.9 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.7 | 59.2 | 8 | 1 | - | 0 |
| phone | reference at the game backing size | 59.4 | 16.7 | 17.8 | 51.7 | 30 | 1 | - | 0 |
| phone | menu | 49.4 | 16.7 | 33.4 | 39.2 | 87 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | intro | 48.5 | 16.7 | 33.4 | 37.1 | 65 | 0 | 0 / 0.1 / 3.2 | 0 |
| phone | build | 43.9 | 17.1 | 33.5 | 105.1 | 127 | 2 | 0 / 0.1 / 6.7 | 1 |
| phone | plain chamber | 46.5 | 17 | 33.6 | 35.5 | 271 | 0 | 0 / 0.2 / 2.3 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 60 | 16.6 | 18.7 | 21.7 | 1 | 0 | 0.3 / 0.6 / 5.6 | 0 |
| phone | heaviest, auto cap (shipped default) | 55.9 | 16.7 | 18.9 | 353.6 | 24 | 8 | 0.4 / 0.7 / 12.5 | 0 |

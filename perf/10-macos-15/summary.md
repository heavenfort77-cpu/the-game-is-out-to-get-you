# Real-GPU frame timing
build 23d31cc6396d at 2026-12-02T23:35:25.221Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 17.8 | 46.6 | 16 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.7 | 41.1 | 8 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 44.6 | 17.7 | 33.7 | 81.6 | 342 | 1 | - | 0 |
| desktop | menu | 47.6 | 16.9 | 33.2 | 37.4 | 102 | 0 | 0 / 0.1 / 2.1 | 0 |
| desktop | intro | 48.8 | 16.8 | 33.4 | 52.5 | 65 | 1 | 0.1 / 0.2 / 4.6 | 0 |
| desktop | build | 51.1 | 16.7 | 33.4 | 54.7 | 74 | 2 | 0.1 / 0.2 / 4.8 | 0 |
| desktop | plain chamber | 60 | 16.7 | 18 | 30 | 13 | 0 | 0.2 / 0.4 / 17.1 | 0 |
| desktop | control: plain chamber, drawing off | 45.8 | 17.1 | 33.6 | 45.3 | 301 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47.8 | 16.8 | 33.5 | 38.8 | 254 | 0 | 0 / 0.1 / 0.7 | 0 |
| desktop | heaviest, auto cap (shipped default) | 45.8 | 17.1 | 33.7 | 38.4 | 294 | 0 | 0 / 0.1 / 3.9 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.7 | 24.2 | 3 | 0 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.9 | 44.6 | 4 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 44.3 | 18.9 | 34.9 | 40.3 | 413 | 0 | - | 0 |
| phone | menu | 46.8 | 17.5 | 33.8 | 41.4 | 122 | 0 | 0.1 / 0.1 / 0.3 | 0 |
| phone | intro | 48.9 | 17.1 | 33.9 | 36.4 | 64 | 0 | 0.1 / 0.3 / 3.1 | 0 |
| phone | build | 46.7 | 17.3 | 34 | 42 | 108 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| phone | plain chamber | 59.9 | 16.7 | 18.8 | 54.1 | 9 | 1 | 0.2 / 0.4 / 2 | 0 |
| phone | control: plain chamber, drawing off | 45.7 | 17.7 | 33.9 | 41.2 | 332 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.5 | 17.9 | 34 | 60.6 | 352 | 1 | 0.1 / 0.1 / 0.5 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.2 | 17.9 | 33.8 | 40.8 | 348 | 0 | 0 / 0.1 / 0.4 | 0 |

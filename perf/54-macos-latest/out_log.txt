# Real-GPU frame timing
build 8add94bebbbb at 2026-12-10T01:18:58.179Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.8 | 16.7 | 17.9 | 133.8 | 19 | 5 | - | 0 |
| desktop | reference at the game backing size | 59.3 | 16.7 | 17.8 | 124.3 | 22 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 53.3 | 16.7 | 32.9 | 60 | 147 | 1 | - | 0 |
| desktop | menu | 42.6 | 17.6 | 34.6 | 88.3 | 140 | 4 | 0 / 0.1 / 2.6 | 0 |
| desktop | intro | 51.3 | 16.7 | 33.2 | 34.4 | 50 | 0 | 0.1 / 0.5 / 12.3 | 0 |
| desktop | build | 49 | 16.8 | 33.5 | 64.2 | 87 | 1 | 0.1 / 0.3 / 1 | 0 |
| desktop | plain chamber | 53.2 | 16.7 | 33.2 | 77.5 | 139 | 3 | 0.3 / 0.8 / 32.9 | 0 |
| desktop | control: plain chamber, drawing off | 48 | 16.8 | 33.4 | 80.5 | 248 | 4 | 0 / 0.1 / 1.2 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 49.8 | 16.7 | 33.4 | 43.6 | 209 | 0 | 0 / 0.1 / 0.5 | 0 |
| desktop | heaviest, auto cap (shipped default) | 46.4 | 17.1 | 33.5 | 41.6 | 280 | 0 | 0 / 0.1 / 1.5 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.8 | 21.5 | 1 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 19 | 21.7 | 5 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 44.2 | 18 | 34.6 | 90.1 | 347 | 6 | - | 0 |
| phone | menu | 44.1 | 18.2 | 34 | 40.4 | 139 | 0 | 0.1 / 0.2 / 6.3 | 0 |
| phone | intro | 46.4 | 17.2 | 34.1 | 103.9 | 76 | 1 | 0.1 / 0.4 / 2.2 | 0 |
| phone | build | 42.4 | 17.5 | 34 | 407.5 | 107 | 3 | 0.1 / 0.4 / 0.8 | 0 |
| phone | plain chamber | 46.5 | 17.5 | 33.6 | 39.5 | 296 | 0 | 0.1 / 0.7 / 6.6 | 0 |
| phone | control: plain chamber, drawing off | 44.3 | 18.2 | 34.1 | 39.7 | 354 | 0 | 0 / 0.1 / 0.5 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 45.9 | 17.5 | 33.9 | 39.1 | 313 | 0 | 0 / 0.1 / 2.1 | 0 |
| phone | heaviest, auto cap (shipped default) | 45 | 18.1 | 34 | 42 | 347 | 0 | 0 / 0.1 / 4.2 | 0 |

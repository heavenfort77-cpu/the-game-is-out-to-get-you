# Real-GPU frame timing
build cdbcff9bf497 at 2026-12-03T03:45:57.888Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.1 | 43.9 | 11 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 18.2 | 38.5 | 18 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 50 | 16.7 | 33.3 | 41.6 | 233 | 0 | - | 0 |
| desktop | menu | 41.6 | 18.2 | 34.3 | 73 | 151 | 1 | 0 / 0.1 / 0.9 | 0 |
| desktop | intro | 46.5 | 17.3 | 33.5 | 43.2 | 84 | 0 | 0.1 / 0.2 / 3.9 | 0 |
| desktop | build | 49.1 | 16.9 | 33.6 | 36.3 | 91 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| desktop | plain chamber | 59.9 | 16.7 | 17.9 | 35.7 | 7 | 0 | 0.1 / 0.3 / 1.9 | 0 |
| desktop | control: plain chamber, drawing off | 47.1 | 16.8 | 33.4 | 41.2 | 282 | 0 | 0.1 / 0.2 / 0.7 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 48.4 | 16.7 | 33.4 | 42.6 | 243 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | heaviest, auto cap (shipped default) | 44.9 | 17.2 | 33.7 | 56.8 | 305 | 1 | 0 / 0.1 / 1 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.6 | 18.9 | 31.2 | 10 | 0 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 19 | 58.4 | 1 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 47 | 18 | 34.9 | 41 | 346 | 0 | - | 0 |
| phone | menu | 46.4 | 17.8 | 33.6 | 39.7 | 129 | 0 | 0.1 / 0.1 / 0.2 | 0 |
| phone | intro | 49.8 | 17.1 | 33.5 | 35.7 | 60 | 0 | 0.1 / 0.3 / 3.2 | 0 |
| phone | build | 48.6 | 17.2 | 33.5 | 37.3 | 95 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| phone | plain chamber | 59.9 | 16.6 | 18.9 | 38.4 | 9 | 0 | 0.2 / 0.5 / 4.1 | 0 |
| phone | control: plain chamber, drawing off | 45.1 | 17.9 | 34.1 | 50.3 | 341 | 1 | 0.1 / 0.2 / 0.6 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 46.7 | 17.5 | 33.6 | 40.7 | 310 | 0 | 0 / 0.1 / 1.3 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.5 | 17.6 | 34 | 40.3 | 330 | 0 | 0 / 0.1 / 0.3 | 0 |

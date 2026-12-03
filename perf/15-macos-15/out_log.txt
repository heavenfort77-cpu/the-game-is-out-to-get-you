# Real-GPU frame timing
build 48bc7758474b at 2026-12-03T06:09:17.364Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18.1 | 32.5 | 16 | 0 | - | 0 |
| desktop | reference at the game backing size | 60 | 16.7 | 18.1 | 31.3 | 18 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 57.5 | 16.7 | 18 | 36 | 53 | 0 | - | 0 |
| desktop | menu | 49.1 | 16.8 | 33.3 | 49.4 | 95 | 0 | 0 / 0.1 / 15.2 | 0 |
| desktop | intro | 48 | 16.9 | 33.4 | 36.2 | 66 | 0 | 0.1 / 0.2 / 9.9 | 0 |
| desktop | build | 48.1 | 17 | 33.7 | 35.2 | 99 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| desktop | plain chamber | 60 | 16.7 | 18 | 30.1 | 5 | 0 | 0.2 / 0.4 / 4.5 | 0 |
| desktop | control: plain chamber, drawing off | 44.5 | 17.7 | 33.8 | 41 | 345 | 0 | 0.1 / 0.2 / 0.7 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 45.2 | 17.8 | 33.7 | 56.9 | 316 | 1 | 0 / 0.1 / 0.2 | 0 |
| desktop | heaviest, auto cap (shipped default) | 45.8 | 17.5 | 33.9 | 40.4 | 317 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.9 | 21.5 | 7 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 19 | 24.2 | 9 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.2 | 20.4 | 35.2 | 68.3 | 440 | 1 | - | 0 |
| phone | menu | 45.2 | 17.8 | 34 | 40.1 | 131 | 0 | 0.1 / 0.1 / 0.3 | 0 |
| phone | intro | 47.6 | 17.4 | 33.7 | 35.3 | 69 | 0 | 0.1 / 0.2 / 2.5 | 0 |
| phone | build | 46.6 | 17.3 | 33.8 | 36.4 | 112 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| phone | plain chamber | 60 | 16.7 | 18.7 | 21.3 | 7 | 0 | 0.2 / 0.4 / 4.4 | 0 |
| phone | control: plain chamber, drawing off | 45.5 | 18 | 33.9 | 42.1 | 349 | 0 | 0.1 / 0.2 / 0.9 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 45.6 | 17.4 | 33.8 | 40 | 318 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.4 | 17.8 | 33.8 | 40.9 | 334 | 0 | 0 / 0.1 / 0.2 | 0 |

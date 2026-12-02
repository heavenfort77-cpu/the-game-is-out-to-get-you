# Real-GPU frame timing
build 8ddbdcd9f4b9 at 2026-12-02T23:44:56.661Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 18 | 120.5 | 6 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.7 | 30.1 | 8 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 50.9 | 16.7 | 33.2 | 76.3 | 211 | 1 | - | 0 |
| desktop | menu | 43.7 | 17.8 | 34 | 49.7 | 136 | 0 | 0 / 0.1 / 0.4 | 0 |
| desktop | intro | 48.7 | 16.9 | 33.6 | 38.4 | 65 | 0 | 0.1 / 0.2 / 3.6 | 0 |
| desktop | build | 47.1 | 17.1 | 33.8 | 46.6 | 110 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| desktop | plain chamber | 60 | 16.7 | 17.8 | 26.6 | 1 | 0 | 0.1 / 0.2 / 3 | 0 |
| desktop | control: plain chamber, drawing off | 60 | 16.7 | 18 | 26.2 | 10 | 0 | 0.1 / 0.2 / 0.9 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47 | 16.9 | 33.4 | 42.5 | 272 | 0 | 0 / 0.1 / 0.5 | 0 |
| desktop | heaviest, auto cap (shipped default) | 45.4 | 17.2 | 33.6 | 36.7 | 301 | 0 | 0 / 0.1 / 0.8 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.8 | 36.8 | 7 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.9 | 20.6 | 1 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 44.3 | 19.5 | 35.3 | 41.3 | 421 | 0 | - | 0 |
| phone | menu | 43.9 | 19 | 34 | 38.9 | 152 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | intro | 48.4 | 17.1 | 33.7 | 36.8 | 67 | 0 | 0.1 / 0.2 / 3.3 | 0 |
| phone | build | 48.9 | 17.1 | 33.7 | 37.3 | 96 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | plain chamber | 60 | 16.6 | 18.7 | 23 | 5 | 0 | 0.2 / 0.3 / 6.7 | 0 |
| phone | control: plain chamber, drawing off | 45 | 17.9 | 34 | 40.8 | 345 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.8 | 17.9 | 34.3 | 40.3 | 351 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | heaviest, auto cap (shipped default) | 45 | 17.8 | 33.8 | 39.9 | 338 | 0 | 0 / 0.1 / 0.2 | 0 |

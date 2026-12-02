# Real-GPU frame timing
build 8ddbdcd9f4b9 at 2026-12-02T23:44:06.620Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59 | 16.7 | 18 | 195.1 | 23 | 2 | - | 0 |
| desktop | reference at the game backing size | 59.7 | 16.7 | 17.8 | 50.9 | 10 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.3 | 16.7 | 33.3 | 41.9 | 219 | 0 | - | 0 |
| desktop | menu | 44.4 | 17.1 | 33.5 | 114.5 | 122 | 1 | 0 / 0.1 / 0.5 | 0 |
| desktop | intro | 46.7 | 16.9 | 33.8 | 118.7 | 73 | 3 | 0.1 / 0.2 / 20.7 | 0 |
| desktop | build | 49.1 | 16.8 | 33.4 | 42.7 | 95 | 0 | 0.1 / 0.2 / 0.2 | 0 |
| desktop | plain chamber | 58.8 | 16.7 | 17.8 | 185.7 | 19 | 3 | 0.2 / 0.4 / 32.7 | 0 |
| desktop | control: plain chamber, drawing off | 47.1 | 16.8 | 33.4 | 39.7 | 274 | 0 | 0.1 / 0.2 / 11.4 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47.3 | 16.8 | 33.4 | 38 | 265 | 0 | 0 / 0.1 / 1.1 | 0 |
| desktop | heaviest, auto cap (shipped default) | 46 | 16.8 | 33.5 | 39 | 288 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.6 | 18.7 | 19.7 | 0 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.6 | 18.8 | 21 | 4 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 41.6 | 22.2 | 35.1 | 40.8 | 471 | 0 | - | 0 |
| phone | menu | 41.6 | 18.6 | 34.9 | 134.3 | 146 | 2 | 0 / 0.2 / 2.1 | 0 |
| phone | intro | 48.1 | 17.2 | 33.8 | 39.3 | 65 | 0 | 0.1 / 0.2 / 1.2 | 0 |
| phone | build | 47.4 | 17.4 | 34 | 38.5 | 102 | 0 | 0.1 / 0.3 / 0.4 | 0 |
| phone | plain chamber | 60 | 16.7 | 18.9 | 22 | 4 | 0 | 0.2 / 0.4 / 6.2 | 0 |
| phone | control: plain chamber, drawing off | 43.6 | 18.4 | 34.1 | 39.5 | 360 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.4 | 18.2 | 33.7 | 42.6 | 358 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | heaviest, auto cap (shipped default) | 44.2 | 18.1 | 34.4 | 40.7 | 361 | 0 | 0 / 0.1 / 0.8 | 0 |

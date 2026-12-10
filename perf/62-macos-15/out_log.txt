# Real-GPU frame timing
build 0a66354d7f61 at 2026-12-10T08:34:25.601Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.8 | 45.6 | 11 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.7 | 16.7 | 17.8 | 54.1 | 18 | 2 | - | 0 |
| desktop | control: rAF only, nothing drawn | 47.1 | 17.1 | 33.4 | 55.2 | 310 | 2 | - | 0 |
| desktop | menu | 46.4 | 16.9 | 33.4 | 45.8 | 119 | 0 | 0 / 0.2 / 0.8 | 0 |
| desktop | intro | 48.1 | 17.2 | 33.3 | 37.1 | 72 | 0 | 0.1 / 0.4 / 2.2 | 0 |
| desktop | build | 47.4 | 17.1 | 34 | 44.5 | 108 | 0 | 0.1 / 0.4 / 1.9 | 0 |
| desktop | plain chamber [room plain, 1179 frames drawn, 66 draws max] | 59.2 | 16.7 | 18.2 | 69.6 | 29 | 2 | 0.5 / 1.3 / 26.9 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1195 frames drawn, 276 draws max] | 59.7 | 16.7 | 17.8 | 46 | 16 | 0 | 0.6 / 1.3 / 22.7 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 298 draws max] | 60 | 16.7 | 17.8 | 23.9 | 7 | 0 | 0.7 / 1.3 / 5.1 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 18.7 | 46 | 28 | 0 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.8 | 59.8 | 11 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 45.6 | 18.2 | 34.6 | 40.3 | 364 | 0 | - | 0 |
| phone | menu | 43.8 | 18.2 | 34.1 | 39.9 | 145 | 0 | 0 / 0.1 / 0.4 | 0 |
| phone | intro | 48.6 | 17.2 | 33.5 | 38.4 | 68 | 0 | 0.1 / 0.4 / 2.7 | 0 |
| phone | build | 49.4 | 17.2 | 33.5 | 36.6 | 89 | 0 | 0.1 / 0.4 / 1.4 | 0 |
| phone | plain chamber [room plain, 1199 frames drawn, 57 draws max] | 59.9 | 16.7 | 18.8 | 30.9 | 9 | 0 | 0.6 / 1 / 9.6 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1198 frames drawn, 285 draws max] | 59.9 | 16.7 | 18.8 | 51.4 | 14 | 1 | 0.7 / 1.5 / 15.7 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 287 draws max] | 60 | 16.6 | 18.7 | 26.1 | 4 | 0 | 0.7 / 1.4 / 8.6 | 0 |

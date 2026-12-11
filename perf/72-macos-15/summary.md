# Real-GPU frame timing
build d8835e362e40 at 2026-12-11T05:48:31.161Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.7 | 16.7 | 18.6 | 36.6 | 40 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 18 | 31.4 | 12 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 50.3 | 16.7 | 33.3 | 47.2 | 232 | 0 | - | 0 |
| desktop | menu | 45.2 | 17.2 | 33.9 | 38.2 | 124 | 0 | 0 / 0.1 / 0.4 | 0 |
| desktop | intro | 47.7 | 17 | 33.6 | 38.8 | 72 | 0 | 0.1 / 0.5 / 1.8 | 0 |
| desktop | build | 49.2 | 16.8 | 33.6 | 35.5 | 89 | 0 | 0.1 / 0.4 / 1.4 | 0 |
| desktop | plain chamber [room plain, 1195 frames drawn, 70 draws max] | 59.8 | 16.7 | 17.8 | 50.5 | 8 | 1 | 0.4 / 0.9 / 20.5 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1195 frames drawn, 296 draws max] | 59.7 | 16.7 | 17.8 | 60.2 | 13 | 1 | 0.6 / 1.3 / 6.9 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1185 frames drawn, 324 draws max] | 59.2 | 16.7 | 19 | 67.1 | 32 | 1 | 0.7 / 1.7 / 32.8 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.8 | 33.5 | 14 | 0 | - | 0 |
| phone | reference at the game backing size | 59.6 | 16.7 | 18.7 | 153.1 | 1 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 50.1 | 16.8 | 33.2 | 38.4 | 208 | 0 | - | 0 |
| phone | menu | 47.6 | 17.1 | 33.7 | 38 | 107 | 0 | 0 / 0.1 / 1.3 | 0 |
| phone | intro | 48 | 17.2 | 33.8 | 38.6 | 68 | 0 | 0.1 / 0.5 / 9.4 | 0 |
| phone | build | 48.5 | 17.1 | 33.8 | 39.2 | 96 | 0 | 0.1 / 0.4 / 1.7 | 0 |
| phone | plain chamber [room plain, 1198 frames drawn, 57 draws max] | 59.9 | 16.6 | 18.9 | 78.9 | 6 | 1 | 0.5 / 0.9 / 7.1 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 298 draws max] | 60 | 16.6 | 18.8 | 21.2 | 7 | 0 | 0.7 / 1.3 / 15.2 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 359 draws max] | 60 | 16.6 | 19 | 35 | 14 | 0 | 0.7 / 1.4 / 20.3 | 0 |

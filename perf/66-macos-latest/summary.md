# Real-GPU frame timing
build ccf905ead64c at 2026-12-10T16:02:13.886Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.2 | 16.7 | 17.9 | 151 | 23 | 4 | - | 0 |
| desktop | reference at the game backing size | 59.2 | 16.7 | 17.8 | 168.6 | 13 | 3 | - | 0 |
| desktop | control: rAF only, nothing drawn | 51.2 | 16.7 | 33.3 | 56 | 183 | 1 | - | 0 |
| desktop | menu | 47.7 | 16.7 | 33.4 | 93.6 | 94 | 3 | 0 / 0.1 / 1.2 | 0 |
| desktop | intro | 47.1 | 17 | 34.1 | 80.1 | 72 | 2 | 0.1 / 0.3 / 1.8 | 0 |
| desktop | build | 49.8 | 16.8 | 33.5 | 45.8 | 86 | 0 | 0.1 / 0.3 / 1 | 0 |
| desktop | plain chamber [room plain, 1170 frames drawn, 61 draws max] | 58.5 | 16.7 | 18.2 | 300.8 | 34 | 1 | 0.5 / 1.1 / 20 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1195 frames drawn, 243 draws max] | 59.7 | 16.7 | 17.9 | 39.3 | 21 | 0 | 0.6 / 1.2 / 8.9 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1198 frames drawn, 273 draws max] | 59.8 | 16.7 | 17.9 | 42.5 | 10 | 0 | 0.5 / 1.1 / 19.7 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.5 | 16.7 | 18.7 | 232.7 | 13 | 3 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.9 | 36.1 | 10 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.6 | 18.9 | 34.9 | 78.5 | 396 | 2 | - | 0 |
| phone | menu | 44.7 | 17.8 | 33.9 | 40.1 | 137 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | intro | 47.7 | 17.3 | 34 | 37.8 | 74 | 0 | 0.1 / 0.5 / 1.5 | 0 |
| phone | build | 46.6 | 17.3 | 34.2 | 38.4 | 113 | 0 | 0.1 / 0.4 / 1.7 | 0 |
| phone | plain chamber [room plain, 1135 frames drawn, 66 draws max] | 56.8 | 16.7 | 18.8 | 329.1 | 18 | 5 | 0.6 / 1.1 / 114.6 | 1 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 287 draws max] | 60 | 16.6 | 19 | 23.8 | 12 | 0 | 0.7 / 1.4 / 8.1 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 286 draws max] | 60 | 16.7 | 18.8 | 22.1 | 4 | 0 | 0.7 / 1.4 / 12.4 | 0 |

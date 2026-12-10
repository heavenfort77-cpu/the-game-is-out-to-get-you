# Real-GPU frame timing
build 0ad23b1396d3 at 2026-12-10T13:14:40.599Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.5 | 16.7 | 18.3 | 234 | 12 | 4 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.8 | 32.9 | 11 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 55.7 | 16.7 | 31.3 | 40.1 | 116 | 0 | - | 0 |
| desktop | menu | 43 | 18.1 | 33.6 | 41.6 | 151 | 0 | 0 / 0.1 / 1.4 | 0 |
| desktop | intro | 48.6 | 16.8 | 33.4 | 36.8 | 68 | 0 | 0.1 / 0.3 / 1.7 | 0 |
| desktop | build | 46.4 | 17 | 33.7 | 38.5 | 116 | 0 | 0 / 0.2 / 0.9 | 0 |
| desktop | plain chamber [room plain, 1201 frames drawn, 63 draws max] | 60 | 16.7 | 18.2 | 21 | 5 | 0 | 0.3 / 0.7 / 2 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 324 draws max] | 60 | 16.7 | 18.3 | 23.7 | 7 | 0 | 0.4 / 0.8 / 1.8 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 308 draws max] | 60 | 16.7 | 18.3 | 22.1 | 11 | 0 | 0.7 / 1.2 / 9.8 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.6 | 30.5 | 25 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.3 | 34 | 19 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 41 | 22.9 | 35.2 | 42.6 | 466 | 0 | - | 0 |
| phone | menu | 42.5 | 19.4 | 34.9 | 41.5 | 160 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| phone | intro | 47.4 | 17.2 | 34.4 | 37.8 | 75 | 0 | 0.1 / 0.7 / 1.8 | 0 |
| phone | build | 47.1 | 17.3 | 33.8 | 40.6 | 117 | 0 | 0.1 / 0.5 / 1.3 | 0 |
| phone | plain chamber [room plain, 1200 frames drawn, 57 draws max] | 60 | 16.7 | 19.1 | 24.5 | 14 | 0 | 0.7 / 1 / 5.8 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1175 frames drawn, 290 draws max] | 58.7 | 16.7 | 19 | 233.2 | 20 | 4 | 0.8 / 1.6 / 3.4 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 307 draws max] | 60 | 16.7 | 19.1 | 23 | 22 | 0 | 0.8 / 1.7 / 3.4 | 0 |

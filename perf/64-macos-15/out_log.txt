# Real-GPU frame timing
build 0ad23b1396d3 at 2026-12-10T14:27:48.978Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18 | 40.2 | 7 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.9 | 36.1 | 17 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.7 | 16.7 | 33.4 | 51.8 | 235 | 1 | - | 0 |
| desktop | menu | 43.6 | 17.4 | 33.5 | 49.9 | 134 | 0 | 0 / 0.1 / 0.4 | 0 |
| desktop | intro | 47.1 | 17.2 | 33.2 | 35.2 | 75 | 0 | 0 / 0.3 / 1.5 | 0 |
| desktop | build | 47.6 | 17.2 | 33.5 | 38 | 106 | 0 | 0 / 0.2 / 2.1 | 0 |
| desktop | plain chamber [room plain, 1197 frames drawn, 58 draws max] | 59.9 | 16.7 | 17.9 | 32.5 | 9 | 0 | 0.3 / 0.6 / 12.1 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 259 draws max] | 60 | 16.7 | 17.9 | 27.5 | 6 | 0 | 0.4 / 0.7 / 4.8 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1197 frames drawn, 289 draws max] | 59.8 | 16.7 | 18.3 | 50.4 | 21 | 1 | 0.4 / 0.8 / 17.5 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 17.8 | 27.3 | 7 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 17.9 | 25.1 | 3 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.5 | 19.9 | 34.8 | 40.8 | 431 | 0 | - | 0 |
| phone | menu | 46.6 | 17 | 33.4 | 35.5 | 108 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | intro | 47.8 | 17.1 | 33.4 | 35 | 68 | 0 | 0.1 / 0.2 / 1.2 | 0 |
| phone | build | 48.4 | 16.8 | 33.6 | 35.5 | 99 | 0 | 0.1 / 0.2 / 1.1 | 0 |
| phone | plain chamber [room plain, 1201 frames drawn, 65 draws max] | 60 | 16.7 | 18.8 | 19.9 | 0 | 0 | 0.3 / 0.6 / 1.6 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 270 draws max] | 60 | 16.6 | 18.8 | 20.6 | 6 | 0 | 0.9 / 1.7 / 3.1 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 247 draws max] | 60 | 16.6 | 18.7 | 21 | 3 | 0 | 0.9 / 1.6 / 2.3 | 0 |

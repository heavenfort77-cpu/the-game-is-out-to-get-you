# Real-GPU frame timing
build b00b65147dd7 at 2026-12-10T04:35:48.445Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.2 | 16.7 | 18.7 | 82.2 | 29 | 2 | - | 0 |
| desktop | reference at the game backing size | 59.5 | 16.7 | 18.7 | 45.6 | 23 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 45 | 17.6 | 33.8 | 41.2 | 341 | 0 | - | 0 |
| desktop | menu | 43 | 18.5 | 34 | 42.5 | 147 | 0 | 0 / 0.1 / 0.4 | 0 |
| desktop | intro | 45.6 | 17.5 | 34.1 | 34.9 | 86 | 0 | 0.1 / 0.5 / 2.3 | 0 |
| desktop | build | 47.1 | 17.4 | 34 | 42.2 | 112 | 0 | 0.1 / 0.5 / 2 | 0 |
| desktop | plain chamber [room plain, 1142 frames drawn, 74 draws max] | 57.4 | 16.7 | 19.1 | 480.2 | 19 | 4 | 0.6 / 1.1 / 6.1 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1198 frames drawn, 212 draws max] | 59.9 | 16.7 | 18.8 | 70.8 | 5 | 1 | 0.5 / 1.1 / 7.5 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 220 draws max] | 60 | 16.6 | 19.1 | 23.8 | 8 | 0 | 0.6 / 1.2 / 5.9 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 19.1 | 23.9 | 9 | 0 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 19.2 | 32 | 13 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 40.9 | 24 | 35.8 | 41.2 | 485 | 0 | - | 0 |
| phone | menu | 43.2 | 18.6 | 34.2 | 40.9 | 149 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| phone | intro | 47.1 | 17.6 | 33.8 | 36.7 | 78 | 0 | 0.1 / 0.6 / 2.8 | 0 |
| phone | build | 47.8 | 17.2 | 33.7 | 38.3 | 105 | 0 | 0.1 / 0.4 / 1.6 | 0 |
| phone | plain chamber [room plain, 1201 frames drawn, 67 draws max] | 60 | 16.6 | 18.9 | 22.3 | 5 | 0 | 0.5 / 1 / 2.6 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 205 draws max] | 60 | 16.7 | 19 | 20.9 | 3 | 0 | 0.7 / 1.4 / 2.8 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 208 draws max] | 60 | 16.7 | 18.9 | 22 | 2 | 0 | 0.7 / 1.4 / 3.6 | 0 |

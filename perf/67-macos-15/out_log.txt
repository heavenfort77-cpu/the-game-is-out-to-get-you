# Real-GPU frame timing
build 7ca630cafbd9 at 2026-12-10T19:43:30.990Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 17.8 | 39.3 | 4 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.7 | 35.8 | 9 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 45.8 | 17.4 | 33.5 | 89.5 | 315 | 3 | - | 0 |
| desktop | menu | 46.4 | 17 | 33.4 | 35.2 | 109 | 0 | 0 / 0.1 / 0.4 | 0 |
| desktop | intro | 46.9 | 17 | 33.4 | 39.7 | 78 | 0 | 0.1 / 0.3 / 1.4 | 0 |
| desktop | build | 49.4 | 16.7 | 33.4 | 37.7 | 87 | 0 | 0.1 / 0.3 / 1.8 | 0 |
| desktop | plain chamber [room plain, 1197 frames drawn, 70 draws max] | 59.8 | 16.7 | 18.1 | 38.5 | 12 | 0 | 0.4 / 0.9 / 7.3 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1193 frames drawn, 286 draws max] | 59.6 | 16.7 | 17.8 | 62.3 | 12 | 2 | 0.4 / 1 / 2.6 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 322 draws max] | 60 | 16.7 | 18 | 35.8 | 15 | 0 | 0.7 / 1.5 / 6.9 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.1 | 37 | 21 | 0 | - | 0 |
| phone | reference at the game backing size | 59.8 | 16.7 | 18.8 | 63.8 | 8 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 48.8 | 17.3 | 33.5 | 40.9 | 283 | 0 | - | 0 |
| phone | menu | 44.2 | 18.3 | 34.1 | 38.5 | 146 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | intro | 48.8 | 17.4 | 33.7 | 35.6 | 69 | 0 | 0.1 / 0.5 / 7.4 | 0 |
| phone | build | 48.7 | 17 | 33.4 | 35.3 | 94 | 0 | 0.1 / 0.5 / 2.6 | 0 |
| phone | plain chamber [room plain, 1199 frames drawn, 58 draws max] | 60 | 16.6 | 18.9 | 28.4 | 10 | 0 | 0.6 / 1 / 5.6 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1199 frames drawn, 280 draws max] | 59.9 | 16.7 | 18.9 | 48.3 | 11 | 0 | 0.7 / 1.4 / 5.6 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1197 frames drawn, 304 draws max] | 59.8 | 16.6 | 18.9 | 82.8 | 10 | 1 | 0.7 / 1.5 / 8.4 | 0 |

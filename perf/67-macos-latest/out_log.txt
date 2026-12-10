# Real-GPU frame timing
build 7ca630cafbd9 at 2026-12-10T19:48:34.302Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.8 | 16.7 | 17.7 | 133.4 | 11 | 3 | - | 0 |
| desktop | reference at the game backing size | 59.7 | 16.7 | 17.8 | 66.8 | 16 | 2 | - | 0 |
| desktop | control: rAF only, nothing drawn | 48.1 | 16.8 | 33.3 | 47.1 | 275 | 0 | - | 0 |
| desktop | menu | 45.1 | 17.1 | 33.6 | 87.3 | 119 | 3 | 0.1 / 0.2 / 0.6 | 0 |
| desktop | intro | 49.3 | 16.8 | 33.8 | 35.7 | 60 | 0 | 0.1 / 0.4 / 9.9 | 0 |
| desktop | build | 51.6 | 16.7 | 33.3 | 39.8 | 69 | 0 | 0.1 / 0.3 / 18.1 | 0 |
| desktop | plain chamber [room plain, 1190 frames drawn, 55 draws max] | 59.5 | 16.7 | 17.8 | 48.8 | 18 | 0 | 0.5 / 0.9 / 7 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1172 frames drawn, 257 draws max] | 58.5 | 16.7 | 18 | 200.1 | 31 | 4 | 0.6 / 1.3 / 12.3 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1198 frames drawn, 322 draws max] | 59.9 | 16.7 | 17.7 | 33.9 | 3 | 0 | 0.6 / 1.1 / 9.2 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18.7 | 43.1 | 11 | 0 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.7 | 70.4 | 4 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 47.3 | 16.9 | 33.4 | 119.9 | 259 | 6 | - | 0 |
| phone | menu | 44.8 | 17.5 | 33.6 | 34.9 | 123 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| phone | intro | 46.9 | 17.3 | 33.6 | 35.1 | 73 | 0 | 0.1 / 0.4 / 5.6 | 0 |
| phone | build | 47.2 | 17.1 | 33.6 | 36 | 103 | 0 | 0.1 / 0.4 / 1.2 | 0 |
| phone | plain chamber [room plain, 1121 frames drawn, 64 draws max] | 56.4 | 16.6 | 18.9 | 530.2 | 12 | 4 | 0.6 / 1.1 / 7.1 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 314 draws max] | 60 | 16.7 | 18.7 | 20.5 | 1 | 0 | 0.8 / 1.5 / 5.9 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1199 frames drawn, 341 draws max] | 59.9 | 16.6 | 18.9 | 38.5 | 5 | 0 | 0.7 / 1.4 / 5.1 | 0 |

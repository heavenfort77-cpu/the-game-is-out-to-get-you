# Real-GPU frame timing
build ccf905ead64c at 2026-12-10T16:07:11.285Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.4 | 16.7 | 18.1 | 41.4 | 31 | 0 | - | 0 |
| desktop | reference at the game backing size | 57.9 | 16.7 | 18.6 | 197 | 30 | 6 | - | 0 |
| desktop | control: rAF only, nothing drawn | 47.5 | 16.9 | 33.4 | 41.4 | 271 | 0 | - | 0 |
| desktop | menu | 45.3 | 17.1 | 33.6 | 44.4 | 122 | 0 | 0 / 0.1 / 0.2 | 0 |
| desktop | intro | 48.2 | 16.9 | 33.4 | 49 | 66 | 0 | 0.1 / 0.4 / 4.7 | 0 |
| desktop | build | 47.6 | 17 | 33.6 | 36.3 | 99 | 0 | 0.1 / 0.3 / 1.2 | 0 |
| desktop | plain chamber [room plain, 1199 frames drawn, 60 draws max] | 59.9 | 16.7 | 18 | 42.6 | 10 | 0 | 0.4 / 0.8 / 12.2 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1199 frames drawn, 266 draws max] | 59.9 | 16.7 | 17.9 | 46.3 | 7 | 0 | 0.5 / 1 / 2.5 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1190 frames drawn, 348 draws max] | 59.4 | 16.7 | 18.2 | 53.5 | 33 | 2 | 0.5 / 1.3 / 15.4 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18.3 | 55 | 11 | 1 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 18.7 | 32 | 13 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 52.1 | 16.7 | 33.3 | 72.5 | 160 | 2 | - | 0 |
| phone | menu | 53.3 | 16.7 | 33.3 | 40.7 | 56 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | intro | 51.6 | 16.7 | 33.3 | 60.7 | 46 | 1 | 0.1 / 0.5 / 6.2 | 0 |
| phone | build | 50.9 | 16.7 | 33.3 | 42.3 | 93 | 0 | 0.1 / 0.4 / 2.6 | 0 |
| phone | plain chamber [room plain, 1196 frames drawn, 65 draws max] | 59.7 | 16.7 | 18.7 | 38.9 | 19 | 0 | 0.4 / 0.9 / 17.8 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1192 frames drawn, 362 draws max] | 59.6 | 16.7 | 18.7 | 62.9 | 17 | 1 | 0.5 / 1.2 / 18.2 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1193 frames drawn, 366 draws max] | 59.6 | 16.7 | 18.7 | 51.9 | 26 | 1 | 0.6 / 1.5 / 5.7 | 0 |

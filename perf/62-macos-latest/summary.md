# Real-GPU frame timing
build 0a66354d7f61 at 2026-12-10T08:27:20.263Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.2 | 16.7 | 17.9 | 99.4 | 16 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.2 | 16.7 | 18 | 141.5 | 14 | 4 | - | 0 |
| desktop | control: rAF only, nothing drawn | 48.6 | 16.7 | 33.4 | 94.5 | 241 | 5 | - | 0 |
| desktop | menu | 52.3 | 16.7 | 33.3 | 48.2 | 65 | 0 | 0 / 0.2 / 1 | 0 |
| desktop | intro | 53.5 | 16.7 | 33 | 37.8 | 40 | 0 | 0.1 / 0.5 / 2.1 | 0 |
| desktop | build | 51 | 16.7 | 33.3 | 35 | 73 | 0 | 0.1 / 0.4 / 2 | 0 |
| desktop | plain chamber [room plain, 1135 frames drawn, 74 draws max] | 57 | 16.7 | 21.1 | 250.6 | 62 | 7 | 0.6 / 1.3 / 6.8 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1167 frames drawn, 281 draws max] | 58.4 | 16.7 | 18 | 234.2 | 29 | 4 | 0.7 / 1.6 / 16.2 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1191 frames drawn, 324 draws max] | 59.5 | 16.7 | 17.7 | 66.7 | 15 | 1 | 0.7 / 1.3 / 7.3 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.2 | 16.7 | 18.8 | 76.4 | 30 | 3 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.8 | 30.2 | 5 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 46.4 | 17.2 | 33.5 | 173.7 | 294 | 5 | - | 0 |
| phone | menu | 48.4 | 16.9 | 33.4 | 36.4 | 94 | 0 | 0.1 / 0.2 / 2.2 | 0 |
| phone | intro | 48.6 | 17.1 | 33.7 | 36.4 | 63 | 0 | 0.1 / 0.4 / 2.5 | 0 |
| phone | build | 46.9 | 17.4 | 33.5 | 35.2 | 107 | 0 | 0.1 / 0.4 / 1.7 | 0 |
| phone | plain chamber [room plain, 1120 frames drawn, 77 draws max] | 56.2 | 16.7 | 18.8 | 498.2 | 13 | 4 | 0.5 / 1.1 / 18.7 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1200 frames drawn, 308 draws max] | 60 | 16.6 | 18.8 | 20.2 | 1 | 0 | 0.6 / 1.2 / 5.5 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 327 draws max] | 59.9 | 16.7 | 18.9 | 32.1 | 11 | 0 | 0.7 / 1.2 / 9.7 | 0 |

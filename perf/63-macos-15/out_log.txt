# Real-GPU frame timing
build 0ad23b1396d3 at 2026-12-10T13:14:46.894Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.7 | 16.7 | 18 | 60.7 | 26 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.8 | 16.7 | 17.9 | 40.1 | 18 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 44.9 | 17.5 | 33.7 | 96.5 | 334 | 1 | - | 0 |
| desktop | menu | 43.3 | 17.9 | 33.6 | 35.8 | 135 | 0 | 0.1 / 0.2 / 2 | 0 |
| desktop | intro | 46.9 | 17 | 33.5 | 35.3 | 73 | 0 | 0.1 / 0.5 / 4.5 | 0 |
| desktop | build | 47.5 | 17.2 | 33.4 | 39 | 106 | 0 | 0.1 / 0.4 / 2.2 | 0 |
| desktop | plain chamber [room plain, 1197 frames drawn, 65 draws max] | 59.9 | 16.7 | 18.1 | 35.1 | 16 | 0 | 0.4 / 0.9 / 5.1 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1197 frames drawn, 288 draws max] | 59.8 | 16.7 | 18.1 | 40.8 | 21 | 0 | 0.5 / 1.2 / 18.4 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1189 frames drawn, 311 draws max] | 59.4 | 16.7 | 18.1 | 58.9 | 26 | 1 | 0.5 / 1.2 / 12.6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.6 | 18.2 | 26.5 | 5 | 0 | - | 0 |
| phone | reference at the game backing size | 59.4 | 16.7 | 18.7 | 100.3 | 24 | 2 | - | 0 |
| phone | control: rAF only, nothing drawn | 52.9 | 16.7 | 33.3 | 56.8 | 154 | 1 | - | 0 |
| phone | menu | 48.5 | 16.7 | 33.4 | 43.9 | 96 | 0 | 0 / 0.1 / 0.8 | 0 |
| phone | intro | 50.9 | 16.7 | 33.3 | 43.1 | 52 | 0 | 0.1 / 0.3 / 1.5 | 0 |
| phone | build | 48.2 | 16.8 | 34.2 | 85.4 | 99 | 4 | 0.1 / 0.4 / 18.3 | 0 |
| phone | plain chamber [room plain, 1195 frames drawn, 69 draws max] | 59.8 | 16.7 | 18.7 | 40.8 | 8 | 0 | 0.4 / 0.9 / 6.6 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1191 frames drawn, 294 draws max] | 59.5 | 16.7 | 18.7 | 54.8 | 17 | 1 | 0.5 / 1.1 / 20.9 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1197 frames drawn, 273 draws max] | 59.8 | 16.7 | 18.7 | 36.5 | 8 | 0 | 0.5 / 1.2 / 32 | 0 |

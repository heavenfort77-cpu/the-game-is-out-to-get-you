# Real-GPU frame timing
build ccf905ead64c at 2026-12-10T15:05:10.261Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.3 | 16.7 | 18 | 150 | 20 | 6 | - | 0 |
| desktop | reference at the game backing size | 59.7 | 16.7 | 17.9 | 36.3 | 18 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 51.5 | 16.7 | 33.3 | 60.5 | 194 | 1 | - | 0 |
| desktop | menu | 45.2 | 17.3 | 33.7 | 54.2 | 126 | 1 | 0 / 0.1 / 27.6 | 0 |
| desktop | intro | 49.8 | 16.8 | 33.3 | 40.7 | 61 | 0 | 0.1 / 0.3 / 11.8 | 0 |
| desktop | build | 49.5 | 16.8 | 33.5 | 43.6 | 86 | 0 | 0.1 / 0.2 / 1.2 | 0 |
| desktop | plain chamber [room plain, 1167 frames drawn, 64 draws max] | 58.4 | 16.7 | 17.8 | 400 | 11 | 3 | 0.4 / 0.9 / 35.3 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1192 frames drawn, 302 draws max] | 59.5 | 16.7 | 17.9 | 48.8 | 19 | 0 | 0.6 / 1.2 / 19.1 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 374 draws max] | 60 | 16.7 | 17.8 | 20.6 | 1 | 0 | 0.5 / 1 / 3.4 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18.7 | 70.4 | 13 | 1 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 19 | 33.8 | 13 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 42 | 21.8 | 35.7 | 41.4 | 466 | 0 | - | 0 |
| phone | menu | 46.2 | 17.4 | 33.4 | 39.8 | 123 | 0 | 0.1 / 0.2 / 4.8 | 0 |
| phone | intro | 48.2 | 17.3 | 34.2 | 42.2 | 67 | 0 | 0.1 / 0.5 / 3.2 | 0 |
| phone | build | 48.3 | 17.2 | 34 | 41 | 103 | 0 | 0.1 / 0.4 / 1.4 | 0 |
| phone | plain chamber [room plain, 1195 frames drawn, 80 draws max] | 60 | 16.7 | 18.8 | 23.7 | 8 | 0 | 0.6 / 1 / 4.8 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1197 frames drawn, 285 draws max] | 59.9 | 16.7 | 18.9 | 51 | 14 | 1 | 0.7 / 1.4 / 8.3 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 257 draws max] | 59.9 | 16.6 | 18.9 | 34.4 | 10 | 0 | 0.7 / 1.5 / 5.5 | 0 |

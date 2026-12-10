# Real-GPU frame timing
build b00b65147dd7 at 2026-12-10T05:07:45.926Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.7 | 43.3 | 15 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.7 | 16.7 | 18 | 57.7 | 11 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.1 | 16.8 | 33.4 | 50.4 | 228 | 1 | - | 0 |
| desktop | menu | 47.9 | 16.8 | 33.4 | 39.3 | 97 | 0 | 0 / 0.2 / 0.5 | 0 |
| desktop | intro | 49.3 | 16.8 | 33.4 | 34.6 | 63 | 0 | 0.1 / 0.4 / 2 | 0 |
| desktop | build | 50.4 | 16.8 | 33.4 | 36.4 | 77 | 0 | 0.1 / 0.4 / 2.6 | 0 |
| desktop | plain chamber [room plain, 1196 frames drawn, 61 draws max] | 59.9 | 16.7 | 18.7 | 33.2 | 4 | 0 | 0.5 / 1 / 9.1 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 210 draws max] | 60 | 16.6 | 18.7 | 21.5 | 2 | 0 | 0.6 / 1.2 / 5.1 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 212 draws max] | 60 | 16.6 | 18.9 | 37.2 | 7 | 0 | 0.7 / 1.3 / 6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 19 | 27.9 | 13 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 19 | 23.4 | 10 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.4 | 20.2 | 35.2 | 41.9 | 437 | 0 | - | 0 |
| phone | menu | 46.1 | 17.7 | 33.8 | 39 | 126 | 0 | 0.1 / 0.2 / 4 | 0 |
| phone | intro | 49.6 | 17.2 | 33.7 | 37.9 | 61 | 0 | 0.1 / 0.5 / 4.8 | 0 |
| phone | build | 49.1 | 17.1 | 33.7 | 38.7 | 95 | 0 | 0.1 / 0.5 / 1.8 | 0 |
| phone | plain chamber [room plain, 1185 frames drawn, 67 draws max] | 59.4 | 16.7 | 18.9 | 159.7 | 14 | 1 | 0.7 / 1.2 / 159.8 | 1 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 207 draws max] | 60 | 16.6 | 18.9 | 21.7 | 8 | 0 | 0.6 / 1.2 / 8.1 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 220 draws max] | 60 | 16.6 | 18.9 | 22.2 | 9 | 0 | 0.7 / 1.3 / 3.8 | 0 |

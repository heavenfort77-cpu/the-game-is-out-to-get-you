# Real-GPU frame timing
build b00b65147dd7 at 2026-12-10T05:17:57.298Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 17.9 | 35.7 | 8 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 18.3 | 37.1 | 6 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.8 | 17.1 | 33.4 | 58.1 | 273 | 1 | - | 0 |
| desktop | menu | 43.2 | 17.8 | 33.8 | 39.3 | 144 | 0 | 0 / 0.1 / 0.2 | 0 |
| desktop | intro | 48.9 | 17.1 | 33.4 | 35.6 | 61 | 0 | 0.1 / 0.6 / 1.1 | 0 |
| desktop | build | 47.6 | 17 | 33.5 | 36.2 | 103 | 0 | 0.1 / 0.5 / 1.4 | 0 |
| desktop | plain chamber [room plain, 1201 frames drawn, 71 draws max] | 60 | 16.7 | 18.7 | 27.9 | 9 | 0 | 0.3 / 0.8 / 11.3 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1200 frames drawn, 206 draws max] | 60 | 16.6 | 18.9 | 24.2 | 10 | 0 | 0.7 / 1.5 / 4.4 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1199 frames drawn, 207 draws max] | 59.9 | 16.7 | 18.8 | 56.1 | 7 | 1 | 0.7 / 1.4 / 4.8 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 19 | 21 | 10 | 0 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.7 | 19.1 | 35.5 | 17 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 41.6 | 21.6 | 35.9 | 41.7 | 464 | 0 | - | 0 |
| phone | menu | 44.5 | 18.1 | 34 | 40.6 | 143 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| phone | intro | 48.7 | 17.2 | 33.5 | 36.2 | 67 | 0 | 0.1 / 0.5 / 2.7 | 0 |
| phone | build | 49 | 17.1 | 33.8 | 35.3 | 96 | 0 | 0.1 / 0.4 / 1.5 | 0 |
| phone | plain chamber [room plain, 1200 frames drawn, 68 draws max] | 60 | 16.6 | 18.9 | 22.1 | 7 | 0 | 0.7 / 1.2 / 4.4 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1199 frames drawn, 209 draws max] | 59.9 | 16.6 | 18.7 | 39 | 9 | 0 | 0.7 / 1.4 / 4.4 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 214 draws max] | 60 | 16.6 | 18.7 | 21 | 4 | 0 | 0.8 / 1.4 / 4.5 | 0 |

# Real-GPU frame timing
build b00b65147dd7 at 2026-12-10T05:50:10.628Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.9 | 16.7 | 18.6 | 366.8 | 13 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.5 | 16.7 | 18.1 | 150.1 | 19 | 2 | - | 0 |
| desktop | control: rAF only, nothing drawn | 55 | 16.7 | 32.6 | 40.9 | 132 | 0 | - | 0 |
| desktop | menu | 48.2 | 16.7 | 33.4 | 47.5 | 100 | 0 | 0 / 0.1 / 0.2 | 0 |
| desktop | intro | 48.3 | 16.8 | 33.4 | 35.6 | 68 | 0 | 0.1 / 0.3 / 1.2 | 0 |
| desktop | build | 48.2 | 17 | 33.4 | 41 | 100 | 0 | 0.1 / 0.3 / 1.2 | 0 |
| desktop | plain chamber [room plain, 1200 frames drawn, 65 draws max] | 60 | 16.7 | 18.3 | 22.5 | 3 | 0 | 0.5 / 0.8 / 1.6 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 206 draws max] | 60 | 16.7 | 18.2 | 28.7 | 4 | 0 | 0.6 / 1.1 / 2.3 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 206 draws max] | 60 | 16.7 | 18.2 | 23 | 4 | 0 | 0.6 / 1.1 / 6.2 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.3 | 16.7 | 18.3 | 150.9 | 15 | 3 | - | 0 |
| phone | reference at the game backing size | 59.9 | 16.6 | 18.3 | 35.6 | 14 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 42 | 20.9 | 34.5 | 41.2 | 441 | 0 | - | 0 |
| phone | menu | 44.2 | 18.1 | 34.2 | 41 | 141 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | intro | 46.8 | 17.7 | 33.6 | 34.9 | 82 | 0 | 0.1 / 0.5 / 1.8 | 0 |
| phone | build | 47.3 | 17.4 | 33.9 | 37.6 | 123 | 0 | 0.1 / 0.4 / 1.1 | 0 |
| phone | plain chamber [room plain, 1201 frames drawn, 68 draws max] | 60 | 16.7 | 19.1 | 24.7 | 16 | 0 | 0.7 / 1 / 10.9 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 221 draws max] | 60 | 16.7 | 19.3 | 23.5 | 23 | 0 | 0.7 / 1.5 / 2.9 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1173 frames drawn, 218 draws max] | 58.6 | 16.7 | 19.1 | 249.5 | 25 | 3 | 0.8 / 1.6 / 2.5 | 0 |

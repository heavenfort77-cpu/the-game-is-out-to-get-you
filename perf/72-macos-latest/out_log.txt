# Real-GPU frame timing
build d8835e362e40 at 2026-12-11T05:48:28.306Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 57.8 | 16.7 | 18 | 383.3 | 13 | 4 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.7 | 35.8 | 13 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 44.7 | 17.3 | 33.5 | 98.1 | 315 | 4 | - | 0 |
| desktop | menu | 44 | 17.5 | 33.8 | 56.6 | 137 | 1 | 0 / 0.1 / 0.6 | 0 |
| desktop | intro | 48.6 | 16.8 | 33.4 | 34.4 | 63 | 0 | 0.1 / 0.3 / 1.5 | 0 |
| desktop | build | 49 | 16.8 | 33.5 | 37.5 | 94 | 0 | 0.1 / 0.3 / 1.9 | 0 |
| desktop | plain chamber [room plain, 1200 frames drawn, 66 draws max] | 59.9 | 16.7 | 18 | 30.3 | 12 | 0 | 0.3 / 0.6 / 4.7 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1198 frames drawn, 272 draws max] | 59.8 | 16.7 | 17.9 | 40.4 | 12 | 0 | 0.4 / 0.7 / 29.5 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1189 frames drawn, 295 draws max] | 59.4 | 16.7 | 17.9 | 97.1 | 9 | 2 | 0.4 / 0.9 / 3.6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 17.9 | 30.8 | 4 | 0 | - | 0 |
| phone | reference at the game backing size | 59.8 | 16.7 | 18.7 | 77.9 | 5 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 42.5 | 20.2 | 35.7 | 40 | 435 | 0 | - | 0 |
| phone | menu | 44.6 | 18.8 | 34 | 40.5 | 156 | 0 | 0.1 / 0.2 / 0.2 | 0 |
| phone | intro | 46.7 | 17.4 | 34.4 | 37.2 | 78 | 0 | 0.1 / 0.5 / 1.2 | 0 |
| phone | build | 46.1 | 17.4 | 33.6 | 39.4 | 117 | 0 | 0.1 / 0.4 / 1 | 0 |
| phone | plain chamber [room plain, 1201 frames drawn, 75 draws max] | 60 | 16.6 | 18.9 | 20.8 | 4 | 0 | 0.6 / 0.9 / 4 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1159 frames drawn, 272 draws max] | 57.9 | 16.6 | 18.9 | 257.8 | 10 | 4 | 0.8 / 1.6 / 3.3 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 327 draws max] | 60 | 16.7 | 18.9 | 20.8 | 4 | 0 | 0.8 / 1.5 / 5.1 | 0 |

# Real-GPU frame timing
build 9c3ca75f3f96 at 2026-12-10T03:46:31.762Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 17.8 | 30.3 | 7 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.7 | 34.5 | 11 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49.8 | 16.7 | 33.3 | 62.3 | 230 | 1 | - | 0 |
| desktop | menu | 49 | 16.7 | 33.3 | 37.1 | 96 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | intro | 50 | 16.7 | 33.3 | 34.7 | 61 | 0 | 0.1 / 0.3 / 1.2 | 0 |
| desktop | build | 52.3 | 16.7 | 33.4 | 34.7 | 66 | 0 | 0.1 / 0.2 / 1.1 | 0 |
| desktop | plain chamber [room plain, 1199 frames drawn, 63 draws max] | 59.9 | 16.7 | 17.8 | 41 | 14 | 0 | 0.3 / 0.7 / 22.8 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 208 draws max] | 60 | 16.7 | 17.7 | 28.7 | 3 | 0 | 0.4 / 0.7 / 3.3 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1199 frames drawn, 212 draws max] | 59.9 | 16.7 | 17.8 | 32.1 | 18 | 0 | 0.4 / 0.8 / 10.7 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 17.9 | 47.2 | 10 | 0 | - | 0 |
| phone | reference at the game backing size | 59.5 | 16.7 | 18.6 | 122.6 | 14 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 50.6 | 16.7 | 33.3 | 38.8 | 199 | 0 | - | 0 |
| phone | menu | 44.8 | 18 | 34.1 | 41 | 141 | 0 | 0.1 / 0.2 / 1 | 0 |
| phone | intro | 48 | 17.1 | 33.6 | 40.4 | 68 | 0 | 0.1 / 0.5 / 3.5 | 0 |
| phone | build | 49 | 17 | 33.7 | 39.4 | 95 | 0 | 0.1 / 0.4 / 1.7 | 0 |
| phone | plain chamber [room plain, 1184 frames drawn, 68 draws max] | 59.7 | 16.6 | 18.8 | 33.7 | 10 | 0 | 0.6 / 1 / 3 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 210 draws max] | 60 | 16.6 | 18.9 | 21.1 | 8 | 0 | 0.7 / 1.5 / 3.7 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 208 draws max] | 60 | 16.6 | 18.7 | 33.7 | 7 | 0 | 0.7 / 1.4 / 12.9 | 0 |

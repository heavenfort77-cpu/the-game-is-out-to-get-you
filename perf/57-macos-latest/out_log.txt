# Real-GPU frame timing
build 9c3ca75f3f96 at 2026-12-10T03:46:39.176Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.6 | 16.7 | 17.9 | 166 | 27 | 4 | - | 0 |
| desktop | reference at the game backing size | 59 | 16.7 | 17.9 | 250.8 | 14 | 2 | - | 0 |
| desktop | control: rAF only, nothing drawn | 50.3 | 16.8 | 33.3 | 58.4 | 210 | 2 | - | 0 |
| desktop | menu | 42.6 | 17.4 | 33.4 | 192.9 | 120 | 3 | 0 / 0.2 / 1.7 | 1 |
| desktop | intro | 47.5 | 17 | 33.4 | 67.8 | 67 | 2 | 0.1 / 0.5 / 3.1 | 0 |
| desktop | build | 48.3 | 16.8 | 33.5 | 48.2 | 92 | 0 | 0.1 / 0.3 / 2.1 | 0 |
| desktop | plain chamber [room plain, 1187 frames drawn, 66 draws max] | 59.5 | 16.7 | 18.7 | 128.7 | 6 | 1 | 0.4 / 0.9 / 2.4 | 1 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1199 frames drawn, 210 draws max] | 59.9 | 16.6 | 18.8 | 59.1 | 11 | 1 | 0.5 / 1.1 / 7.9 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 213 draws max] | 60 | 16.6 | 18.7 | 32.3 | 3 | 0 | 0.5 / 1 / 8 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 19 | 29.7 | 8 | 0 | - | 0 |
| phone | reference at the game backing size | 56.7 | 16.7 | 19 | 433.4 | 10 | 5 | - | 0 |
| phone | control: rAF only, nothing drawn | 48.2 | 17.3 | 33.6 | 40.2 | 287 | 0 | - | 0 |
| phone | menu | 46.5 | 17.9 | 33.4 | 38.6 | 132 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| phone | intro | 47.8 | 17.2 | 33.9 | 40.4 | 69 | 0 | 0.1 / 0.5 / 3.4 | 0 |
| phone | build | 48 | 17.2 | 33.7 | 40.4 | 104 | 0 | 0.1 / 0.4 / 1.9 | 0 |
| phone | plain chamber [room plain, 1195 frames drawn, 75 draws max] | 59.9 | 16.6 | 18.8 | 33.1 | 9 | 0 | 0.7 / 1.1 / 3.5 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 207 draws max] | 60 | 16.6 | 18.7 | 27.8 | 7 | 0 | 0.6 / 1.2 / 5.7 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1199 frames drawn, 205 draws max] | 59.9 | 16.6 | 18.8 | 46.5 | 12 | 0 | 0.6 / 1.3 / 8.2 | 0 |

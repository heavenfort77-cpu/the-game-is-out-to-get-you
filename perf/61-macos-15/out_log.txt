# Real-GPU frame timing
build b00b65147dd7 at 2026-12-10T05:50:17.520Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 18.1 | 115.7 | 16 | 1 | - | 0 |
| desktop | reference at the game backing size | 59.5 | 16.7 | 18 | 93 | 10 | 2 | - | 0 |
| desktop | control: rAF only, nothing drawn | 53.2 | 16.7 | 33.3 | 100.1 | 137 | 3 | - | 0 |
| desktop | menu | 49.9 | 16.7 | 33.4 | 37.8 | 91 | 0 | 0 / 0.1 / 0.6 | 0 |
| desktop | intro | 52.7 | 16.7 | 33.3 | 35.1 | 40 | 0 | 0.1 / 0.4 / 1.6 | 0 |
| desktop | build | 52.4 | 16.7 | 33.3 | 49.6 | 61 | 0 | 0.1 / 0.4 / 1.9 | 0 |
| desktop | plain chamber [room plain, 1146 frames drawn, 60 draws max] | 57.3 | 16.7 | 20.5 | 150.7 | 60 | 7 | 0.5 / 1.3 / 31.8 | 1 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1194 frames drawn, 222 draws max] | 59.7 | 16.7 | 18.7 | 45.1 | 11 | 0 | 0.5 / 1 / 19.1 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1197 frames drawn, 212 draws max] | 59.8 | 16.7 | 18.7 | 43.3 | 8 | 0 | 0.4 / 0.9 / 9.3 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.7 | 22.6 | 6 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.6 | 18.9 | 20.8 | 1 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 47 | 17.4 | 33.8 | 40.2 | 310 | 0 | - | 0 |
| phone | menu | 42.3 | 18.9 | 34.7 | 39 | 153 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| phone | intro | 48.7 | 17.1 | 33.8 | 36.6 | 67 | 0 | 0.1 / 0.4 / 1.4 | 0 |
| phone | build | 47.8 | 17.4 | 33.8 | 36.6 | 107 | 0 | 0.1 / 0.4 / 1.4 | 0 |
| phone | plain chamber [room plain, 1200 frames drawn, 57 draws max] | 60 | 16.7 | 18.7 | 21.3 | 5 | 0 | 0.6 / 0.9 / 7.4 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1200 frames drawn, 214 draws max] | 59.9 | 16.6 | 18.9 | 44.7 | 12 | 0 | 0.6 / 1.3 / 9.8 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 214 draws max] | 60 | 16.7 | 18.9 | 29.8 | 12 | 0 | 0.7 / 1.5 / 9.6 | 0 |

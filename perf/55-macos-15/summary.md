# Real-GPU frame timing
build 8add94bebbbb at 2026-12-10T01:30:56.068Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.9 | 36.7 | 11 | 0 | - | 0 |
| desktop | reference at the game backing size | 60 | 16.7 | 17.7 | 29.2 | 11 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 48.8 | 16.8 | 33.3 | 44.8 | 273 | 0 | - | 0 |
| desktop | menu | 46.6 | 16.9 | 33.6 | 45.4 | 114 | 0 | 0 / 0.2 / 0.3 | 0 |
| desktop | intro | 47.5 | 17 | 33.9 | 40.8 | 77 | 0 | 0.1 / 0.4 / 3.5 | 0 |
| desktop | build | 48 | 17 | 33.4 | 35.6 | 101 | 0 | 0.1 / 0.2 / 0.8 | 0 |
| desktop | plain chamber [room plain, 1179 frames drawn, 67 draws max] | 59.2 | 16.7 | 18.2 | 105.6 | 27 | 1 | 0.4 / 1 / 22 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1198 frames drawn, 207 draws max] | 59.8 | 16.7 | 18 | 35.4 | 14 | 0 | 0.6 / 1.2 / 12.8 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 211 draws max] | 60 | 16.7 | 17.7 | 32.3 | 6 | 0 | 0.5 / 1.1 / 16.8 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 17.9 | 30.3 | 10 | 0 | - | 0 |
| phone | reference at the game backing size | 59.5 | 16.7 | 18.9 | 57.1 | 28 | 2 | - | 0 |
| phone | control: rAF only, nothing drawn | 45.1 | 19.4 | 34.2 | 40.4 | 430 | 0 | - | 0 |
| phone | menu | 43.6 | 18.1 | 33.9 | 37.4 | 144 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | intro | 47.8 | 17.3 | 33.9 | 36.5 | 72 | 0 | 0.1 / 0.5 / 6.4 | 0 |
| phone | build | 49.9 | 17.1 | 33.5 | 38.7 | 89 | 0 | 0.1 / 0.4 / 1.8 | 0 |
| phone | plain chamber [room plain, 1197 frames drawn, 54 draws max] | 59.9 | 16.6 | 18.9 | 31.8 | 8 | 0 | 0.6 / 1.1 / 13.9 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 207 draws max] | 60 | 16.6 | 18.9 | 22.4 | 11 | 0 | 0.7 / 1.5 / 5 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 205 draws max] | 60 | 16.6 | 18.7 | 27.5 | 6 | 0 | 0.7 / 1.4 / 9.7 | 0 |

# Real-GPU frame timing
build 8add94bebbbb at 2026-12-10T01:31:02.999Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.4 | 16.7 | 17.8 | 183.2 | 12 | 6 | - | 0 |
| desktop | reference at the game backing size | 59.2 | 16.7 | 17.8 | 140.6 | 13 | 2 | - | 0 |
| desktop | control: rAF only, nothing drawn | 53.6 | 16.7 | 33.1 | 35.3 | 147 | 0 | - | 0 |
| desktop | menu | 45 | 17.1 | 33.7 | 64.3 | 120 | 2 | 0.1 / 0.2 / 9.3 | 0 |
| desktop | intro | 48.4 | 16.7 | 33.4 | 74.1 | 64 | 3 | 0.1 / 0.5 / 6.3 | 0 |
| desktop | build | 48.6 | 16.9 | 33.5 | 40.8 | 102 | 0 | 0.1 / 0.4 / 10 | 0 |
| desktop | plain chamber [room plain, 1170 frames drawn, 60 draws max] | 58.4 | 16.7 | 17.8 | 199.8 | 29 | 3 | 0.6 / 1 / 10.4 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1192 frames drawn, 204 draws max] | 59.5 | 16.7 | 17.8 | 51.3 | 19 | 1 | 0.6 / 1.1 / 16.4 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1193 frames drawn, 208 draws max] | 59.6 | 16.7 | 17.8 | 48.7 | 13 | 0 | 0.6 / 1.2 / 7 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18.7 | 38.3 | 12 | 0 | - | 0 |
| phone | reference at the game backing size | 59.8 | 16.7 | 18.8 | 63.4 | 16 | 2 | - | 0 |
| phone | control: rAF only, nothing drawn | 47.3 | 17.1 | 33.4 | 100.3 | 269 | 5 | - | 0 |
| phone | menu | 45.7 | 17 | 33.5 | 58 | 114 | 1 | 0 / 0.1 / 2.8 | 0 |
| phone | intro | 46.9 | 17.1 | 33.5 | 34.7 | 74 | 0 | 0.1 / 0.4 / 2.1 | 0 |
| phone | build | 46.1 | 17.5 | 33.7 | 35.2 | 116 | 0 | 0.1 / 0.4 / 1.3 | 0 |
| phone | plain chamber [room plain, 1201 frames drawn, 65 draws max] | 60 | 16.7 | 18.7 | 25.3 | 4 | 0 | 0.6 / 1 / 4.2 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1135 frames drawn, 194 draws max] | 56.7 | 16.6 | 18.9 | 379.1 | 12 | 6 | 0.7 / 1.3 / 14.6 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 198 draws max] | 60 | 16.6 | 18.8 | 27.8 | 8 | 0 | 0.6 / 1.2 / 12.9 | 0 |

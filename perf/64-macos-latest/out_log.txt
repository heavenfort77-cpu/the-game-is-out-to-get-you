# Real-GPU frame timing
build 0ad23b1396d3 at 2026-12-10T14:28:00.878Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 17.8 | 66.9 | 13 | 2 | - | 0 |
| desktop | reference at the game backing size | 59.8 | 16.7 | 17.9 | 66.6 | 8 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 51.1 | 16.7 | 33.3 | 55.8 | 189 | 3 | - | 0 |
| desktop | menu | 50.4 | 16.7 | 33.3 | 57.2 | 82 | 2 | 0 / 0.1 / 3.9 | 0 |
| desktop | intro | 50.4 | 16.7 | 33.4 | 68.8 | 54 | 2 | 0.1 / 0.6 / 17.6 | 1 |
| desktop | build | 50.9 | 16.7 | 33.3 | 48.8 | 75 | 0 | 0.1 / 0.4 / 2.2 | 0 |
| desktop | plain chamber [room plain, 1157 frames drawn, 67 draws max] | 58.2 | 16.7 | 20.5 | 66.2 | 62 | 3 | 0.6 / 1.3 / 21.9 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1157 frames drawn, 301 draws max] | 57.8 | 16.7 | 18.2 | 267.5 | 41 | 5 | 0.6 / 1.4 / 11.7 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1188 frames drawn, 303 draws max] | 59.3 | 16.7 | 17.8 | 51.2 | 18 | 1 | 0.7 / 1.4 / 33.6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59 | 16.7 | 18.8 | 60.3 | 33 | 4 | - | 0 |
| phone | reference at the game backing size | 59.6 | 16.7 | 18.7 | 113.9 | 12 | 1 | - | 0 |
| phone | control: rAF only, nothing drawn | 50 | 16.8 | 33.3 | 82.5 | 226 | 1 | - | 0 |
| phone | menu | 46.7 | 17 | 33.5 | 36.6 | 109 | 0 | 0.1 / 0.2 / 0.7 | 0 |
| phone | intro | 47.4 | 17.1 | 33.6 | 35.5 | 70 | 0 | 0.1 / 0.5 / 8.4 | 0 |
| phone | build | 47.6 | 17 | 33.5 | 35.3 | 100 | 0 | 0.1 / 0.4 / 2 | 0 |
| phone | plain chamber [room plain, 1171 frames drawn, 69 draws max] | 58.3 | 16.7 | 18.9 | 222.6 | 19 | 5 | 0.5 / 1 / 4.9 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1202 frames drawn, 258 draws max] | 60 | 16.7 | 18.7 | 22.8 | 4 | 0 | 0.5 / 1.2 / 9.4 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 283 draws max] | 60 | 16.6 | 18.8 | 21.7 | 3 | 0 | 0.6 / 1.3 / 4.2 | 0 |

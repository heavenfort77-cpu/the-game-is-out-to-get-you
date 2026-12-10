# Real-GPU frame timing
build b00b65147dd7 at 2026-12-10T05:18:02.540Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.8 | 16.7 | 18.1 | 116 | 21 | 4 | - | 0 |
| desktop | reference at the game backing size | 59.6 | 16.7 | 18.2 | 45.8 | 30 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 47.4 | 16.9 | 33.4 | 54.6 | 301 | 2 | - | 0 |
| desktop | menu | 44.6 | 17.3 | 33.8 | 52.2 | 128 | 1 | 0 / 0.1 / 0.3 | 0 |
| desktop | intro | 52.2 | 16.7 | 33.3 | 44.2 | 49 | 0 | 0.1 / 0.3 / 2.1 | 0 |
| desktop | build | 49.8 | 16.8 | 33.5 | 40.5 | 86 | 0 | 0.1 / 0.3 / 10.6 | 0 |
| desktop | plain chamber [room plain, 1156 frames drawn, 66 draws max] | 57.9 | 16.7 | 18.2 | 184.4 | 41 | 5 | 0.4 / 1 / 20.4 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1189 frames drawn, 210 draws max] | 59.4 | 16.7 | 17.8 | 59.9 | 19 | 1 | 0.5 / 1.1 / 14.1 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 210 draws max] | 60 | 16.7 | 18.7 | 32.6 | 10 | 0 | 0.5 / 1.1 / 14.8 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.7 | 33.5 | 11 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.8 | 34.3 | 14 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 49.4 | 16.9 | 33.3 | 39.1 | 255 | 0 | - | 0 |
| phone | menu | 45.6 | 17.5 | 33.6 | 35.3 | 125 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | intro | 48.2 | 17.5 | 33.5 | 35.7 | 72 | 0 | 0.1 / 0.5 / 9.1 | 0 |
| phone | build | 41.3 | 17.3 | 34.4 | 365.5 | 102 | 4 | 0.1 / 0.4 / 1.9 | 0 |
| phone | plain chamber [room plain, 1198 frames drawn, 72 draws max] | 60 | 16.6 | 19.1 | 33.3 | 12 | 0 | 0.6 / 1.1 / 8.6 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 211 draws max] | 60 | 16.7 | 19 | 26.9 | 9 | 0 | 0.6 / 1.2 / 4.1 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 212 draws max] | 60 | 16.6 | 19 | 29.4 | 10 | 0 | 0.6 / 1.1 / 2.8 | 0 |

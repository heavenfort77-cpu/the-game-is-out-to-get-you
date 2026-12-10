# Real-GPU frame timing
build 7ca630cafbd9 at 2026-12-10T23:48:38.448Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.6 | 16.7 | 17.9 | 91.6 | 12 | 1 | - | 0 |
| desktop | reference at the game backing size | 60 | 16.7 | 17.8 | 34.2 | 17 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 48.3 | 16.8 | 33.3 | 81.2 | 269 | 4 | - | 0 |
| desktop | menu | 48.1 | 16.8 | 33.4 | 48.4 | 97 | 0 | 0 / 0.1 / 0.5 | 0 |
| desktop | intro | 48.7 | 16.7 | 33.4 | 66.5 | 61 | 1 | 0.1 / 0.5 / 1.4 | 0 |
| desktop | build | 49.1 | 16.8 | 33.3 | 37.8 | 93 | 0 | 0.1 / 0.3 / 1.4 | 0 |
| desktop | plain chamber [room plain, 1195 frames drawn, 67 draws max] | 59.7 | 16.7 | 18 | 35.7 | 20 | 0 | 0.5 / 0.9 / 21.6 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1197 frames drawn, 289 draws max] | 59.8 | 16.7 | 17.9 | 37.1 | 11 | 0 | 0.5 / 1.1 / 12.6 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 278 draws max] | 60 | 16.7 | 17.9 | 32.4 | 4 | 0 | 0.4 / 1 / 7.1 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.8 | 16.7 | 18.7 | 116.9 | 43 | 2 | - | 0 |
| phone | reference at the game backing size | 59 | 16.7 | 18.8 | 225.7 | 23 | 2 | - | 0 |
| phone | control: rAF only, nothing drawn | 49.1 | 17.1 | 33.5 | 41.2 | 262 | 0 | - | 0 |
| phone | menu | 43.8 | 18.7 | 35 | 47.3 | 144 | 0 | 0.1 / 0.3 / 6.5 | 0 |
| phone | intro | 46.7 | 17.3 | 33.7 | 35.1 | 76 | 0 | 0.1 / 0.5 / 2.7 | 0 |
| phone | build | 49.6 | 17.1 | 33.7 | 38.9 | 88 | 0 | 0.1 / 0.4 / 1.3 | 0 |
| phone | plain chamber [room plain, 1201 frames drawn, 58 draws max] | 60 | 16.7 | 18.7 | 22.9 | 4 | 0 | 0.6 / 1 / 15.4 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1191 frames drawn, 303 draws max] | 59.6 | 16.7 | 19 | 95.7 | 18 | 2 | 0.8 / 1.8 / 17 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 348 draws max] | 60 | 16.6 | 18.9 | 31.7 | 10 | 0 | 0.8 / 1.5 / 9.8 | 0 |

## Frames over 100 ms (game windows)
row: t, dt, frame() ms, uploads, sub-uploads, px, compiles, links, sounds, heap MB, state, room t, hit-stop, her hurt, line, minions, shots
- phone reference: 116.9 ms
- phone reference at the game backing size: 225.7 ms

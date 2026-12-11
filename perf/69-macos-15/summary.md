# Real-GPU frame timing
build 7ca630cafbd9 at 2026-12-11T00:00:55.165Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18 | 47.7 | 7 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.9 | 16.7 | 17.9 | 35.9 | 12 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 48.6 | 16.7 | 33.4 | 45.8 | 267 | 0 | - | 0 |
| desktop | menu | 41.1 | 19 | 33.9 | 42.6 | 158 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| desktop | intro | 48.5 | 16.9 | 33.3 | 36.7 | 64 | 0 | 0.1 / 0.3 / 1.8 | 0 |
| desktop | build | 48.3 | 17 | 33.3 | 39.9 | 100 | 0 | 0.1 / 0.2 / 3.1 | 0 |
| desktop | plain chamber [room plain, 1201 frames drawn, 67 draws max] | 60 | 16.7 | 18 | 26.9 | 8 | 0 | 0.4 / 0.7 / 5.1 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 278 draws max] | 60 | 16.7 | 18 | 27.4 | 5 | 0 | 0.4 / 0.7 / 1.4 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1198 frames drawn, 278 draws max] | 59.8 | 16.7 | 18 | 33.7 | 18 | 0 | 0.4 / 0.8 / 7 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18 | 53.9 | 10 | 1 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18 | 21 | 3 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.7 | 19.2 | 34.4 | 42.3 | 409 | 0 | - | 0 |
| phone | menu | 47 | 17.4 | 34.3 | 41.3 | 121 | 0 | 0.1 / 0.2 / 0.2 | 0 |
| phone | intro | 47.3 | 17.4 | 33.8 | 40.4 | 73 | 0 | 0.1 / 0.8 / 2.2 | 0 |
| phone | build | 47.5 | 17.2 | 33.7 | 40.7 | 109 | 0 | 0.1 / 0.7 / 1.5 | 0 |
| phone | plain chamber [room plain, 1201 frames drawn, 54 draws max] | 60 | 16.6 | 19 | 21.5 | 4 | 0 | 0.6 / 1.3 / 3.5 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 294 draws max] | 60 | 16.6 | 18.8 | 21.5 | 5 | 0 | 0.9 / 1.6 / 3.8 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1200 frames drawn, 290 draws max] | 60 | 16.6 | 18.9 | 33.4 | 10 | 0 | 0.8 / 1.6 / 6.4 | 0 |

## Frames over 100 ms (game windows)
row: t, dt, frame() ms, uploads, sub-uploads, px, compiles, links, sounds, heap MB, state, room t, hit-stop, her hurt, line, minions, shots

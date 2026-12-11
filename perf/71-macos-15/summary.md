# Real-GPU frame timing
build 7ca630cafbd9 at 2026-12-11T00:07:50.269Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.9 | 41.8 | 18 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.3 | 16.7 | 18 | 174.2 | 17 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 47.9 | 16.9 | 33.4 | 57.2 | 271 | 2 | - | 0 |
| desktop | control: plain WebGL at the game backing size, 64 quads | 60 | 16.7 | 18 | 25.1 | 4 | 0 | - | 0 |
| desktop | control: plain WebGL, again | 59.8 | 16.7 | 18.3 | 35.2 | 20 | 0 | - | 0 |
| desktop | menu | 45 | 17.4 | 33.4 | 46.3 | 124 | 0 | 0 / 0.1 / 1.6 | 0 |
| desktop | intro | 49.8 | 16.8 | 33.3 | 43.2 | 59 | 0 | 0.1 / 0.4 / 2.5 | 0 |
| desktop | build | 49 | 16.9 | 33.4 | 35.7 | 94 | 0 | 0.1 / 0.3 / 17 | 0 |
| desktop | plain chamber [room plain, 1197 frames drawn, 60 draws max] | 59.9 | 16.7 | 18 | 40.8 | 8 | 0 | 0.4 / 0.9 / 14.9 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1178 frames drawn, 322 draws max] | 58.8 | 16.7 | 18 | 162.3 | 29 | 2 | 0.6 / 1.4 / 25.6 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1194 frames drawn, 307 draws max] | 59.6 | 16.7 | 18.7 | 103.4 | 14 | 1 | 0.5 / 1.4 / 29.8 | 1 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.7 | 35.5 | 13 | 0 | - | 0 |
| phone | reference at the game backing size | 59.2 | 16.7 | 18.7 | 87.8 | 32 | 2 | - | 0 |
| phone | control: rAF only, nothing drawn | 53.9 | 16.7 | 33.3 | 45.7 | 137 | 0 | - | 0 |
| phone | control: plain WebGL at the game backing size, 64 quads | 59.8 | 16.7 | 18.7 | 34.1 | 21 | 0 | - | 0 |
| phone | control: plain WebGL, again | 59.8 | 16.7 | 18.7 | 38.8 | 7 | 0 | - | 0 |
| phone | menu | 50 | 16.7 | 33.3 | 45 | 94 | 0 | 0 / 0.1 / 10.8 | 0 |
| phone | intro | 52.6 | 16.7 | 33.4 | 45.6 | 42 | 0 | 0.1 / 0.3 / 1.2 | 0 |
| phone | build | 51.5 | 16.7 | 33.3 | 35.6 | 75 | 0 | 0.1 / 0.3 / 1.9 | 0 |
| phone | plain chamber [room plain, 1199 frames drawn, 59 draws max] | 59.9 | 16.7 | 18.7 | 33.7 | 8 | 0 | 0.5 / 1 / 11.1 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1200 frames drawn, 291 draws max] | 59.9 | 16.7 | 18.8 | 34 | 4 | 0 | 0.5 / 1 / 9.8 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1198 frames drawn, 358 draws max] | 59.9 | 16.6 | 18.8 | 46.9 | 12 | 0 | 0.7 / 1.5 / 9.2 | 0 |

## Frames over 100 ms (game windows)
row: t, dt, frame() ms, uploads, sub-uploads, px, compiles, links, sounds, heap MB, state, room t, hit-stop, her hurt, line, minions, shots
- desktop reference at the game backing size: 174.2 ms

### desktop heaviest (throne fight, bot playing): 162.3 ms
    79396 16.4 0.4 69 139 19926268 2 1 165 16.56 room 18.22 0 0 -1 0 0
    79413.1 17.1 0.8 69 139 19926268 2 1 165 16.56 room 18.25 0 0 -1 0 0
    79429.4 16.3 0.6 69 139 19926268 2 1 165 16.56 room 18.27 0 0 -1 0 0
    79448.2 18.8 0.6 69 139 19926268 2 1 165 16.61 room 18.28 0 0 -1 0 0
    79462.6 14.4 2 69 139 19926268 2 1 165 16.61 room 18.28 0 0 -1 0 0
    79479.2 16.6 0.4 69 139 19926268 2 1 165 16.61 room 18.3 0 0 -1 0 0
    79496.3 17.1 1 69 139 19926268 2 1 165 16.61 room 18.33 0 0 -1 0 0
    79530.8 34.5 0.5 69 139 19926268 2 1 165 16.66 room 18.37 0 0 -1 0 0
  > 79693.1 162.3 0.9 69 139 19926268 2 1 165 16.69 room 18.42 0 0 -1 0 0
    79713 19.9 1.1 69 139 19926268 2 1 165 16.69 room 18.43 0 0 -1 0 0
    79729.2 16.2 0.8 69 139 19926268 2 1 165 16.69 room 18.45 0 0 -1 0 0
    79747 17.8 1.1 69 139 19926268 2 1 165 16.71 room 18.47 0 0 -1 0 0

### desktop heaviest, auto cap (shipped default): 103.4 ms
    95396.9 16.4 1.2 69 139 19926268 2 1 165 16.55 room 33.87 0 0.33 -1 0 0
    95412.6 15.7 1.7 69 139 19926268 2 1 165 16.55 room 33.88 0 0.32 -1 0 0
    95429.4 16.8 0.7 69 139 19926268 2 1 165 16.65 room 33.9 0 0.3 -1 0 0
    95450.9 21.5 0.5 69 139 19926268 2 1 165 16.65 room 33.92 0 0.28 -1 0 0
    95464.5 13.6 1.9 69 139 19926268 2 1 165 16.65 room 33.93 0 0.27 -1 0 0
    95482.1 17.6 1.7 69 139 19926268 2 1 165 16.75 room 33.95 0 0.25 -1 0 0
    95496.6 14.5 0.9 69 139 19926268 2 1 165 16.75 room 33.97 0 0.23 -1 0 0
    95519.1 22.5 0.3 69 139 19926268 2 1 165 16.75 room 33.98 0 0.22 -1 0 0
  > 95622.5 103.4 17.1 69 139 19926268 2 1 165 16.88 room 34.03 0 0.17 -1 0 0
    95629.3 6.8 3.7 69 139 19926268 2 1 165 16.88 room 34.05 0 0.15 -1 0 0
    95646.9 17.6 0.7 69 139 19926268 2 1 165 16.88 room 34.07 0 0.13 -1 0 0
    95663.7 16.8 4.2 69 139 19926268 2 1 165 17.02 room 34.08 0 0.12 -1 0 0

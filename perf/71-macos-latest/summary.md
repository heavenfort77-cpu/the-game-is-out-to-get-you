# Real-GPU frame timing
build 7ca630cafbd9 at 2026-12-11T00:07:51.910Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 57.7 | 16.7 | 18.1 | 147.9 | 28 | 10 | - | 0 |
| desktop | reference at the game backing size | 59.4 | 16.7 | 17.8 | 98.9 | 13 | 2 | - | 0 |
| desktop | control: rAF only, nothing drawn | 51.4 | 16.7 | 33.3 | 96.4 | 170 | 3 | - | 0 |
| desktop | control: plain WebGL at the game backing size, 64 quads | 59.1 | 16.7 | 18 | 61.4 | 32 | 2 | - | 0 |
| desktop | control: plain WebGL, again | 59 | 16.7 | 18.2 | 65.3 | 43 | 2 | - | 0 |
| desktop | menu | 46.3 | 16.9 | 33.6 | 57 | 111 | 3 | 0.1 / 0.2 / 0.4 | 0 |
| desktop | intro | 50.6 | 16.7 | 33.6 | 37.2 | 56 | 0 | 0.1 / 0.4 / 9.5 | 0 |
| desktop | build | 49.1 | 16.8 | 33.4 | 45.8 | 91 | 0 | 0.1 / 0.4 / 1.2 | 0 |
| desktop | plain chamber [room plain, 1178 frames drawn, 59 draws max] | 59 | 16.7 | 18.4 | 49.8 | 36 | 0 | 0.5 / 1.1 / 10.6 | 0 |
| desktop | heaviest (throne fight, bot playing) [room boss2, 1196 frames drawn, 275 draws max] | 59.7 | 16.7 | 17.9 | 54.3 | 11 | 1 | 0.7 / 1.4 / 3.9 | 0 |
| desktop | heaviest, auto cap (shipped default) [room boss2, 1131 frames drawn, 350 draws max] | 56.5 | 16.7 | 19.1 | 173.8 | 32 | 12 | 0.7 / 1.8 / 117.1 | 1 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 18.7 | 41.5 | 11 | 0 | - | 0 |
| phone | reference at the game backing size | 59.7 | 16.7 | 18.8 | 83.1 | 4 | 2 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.4 | 19.3 | 34.7 | 44 | 395 | 0 | - | 0 |
| phone | control: plain WebGL at the game backing size, 64 quads | 56.2 | 16.7 | 19 | 566.7 | 13 | 5 | - | 0 |
| phone | control: plain WebGL, again | 59.9 | 16.6 | 19 | 33.1 | 13 | 0 | - | 0 |
| phone | menu | 42.7 | 18.7 | 34 | 38.6 | 153 | 0 | 0.1 / 0.2 / 1.5 | 0 |
| phone | intro | 49.3 | 17.2 | 33.7 | 35.9 | 64 | 0 | 0.1 / 0.5 / 3.4 | 0 |
| phone | build | 46.2 | 17.5 | 34 | 38.1 | 119 | 0 | 0.1 / 0.4 / 1.2 | 0 |
| phone | plain chamber [room plain, 1190 frames drawn, 60 draws max] | 59.5 | 16.6 | 19 | 59.9 | 17 | 2 | 0.5 / 1.1 / 9.9 | 0 |
| phone | heaviest (throne fight, bot playing) [room boss2, 1201 frames drawn, 266 draws max] | 60 | 16.6 | 19 | 20.8 | 1 | 0 | 0.7 / 1.4 / 9.5 | 0 |
| phone | heaviest, auto cap (shipped default) [room boss2, 1201 frames drawn, 356 draws max] | 60 | 16.6 | 18.9 | 20.8 | 1 | 0 | 0.7 / 1.4 / 5 | 0 |

## Frames over 100 ms (game windows)
row: t, dt, frame() ms, uploads, sub-uploads, px, compiles, links, sounds, heap MB, state, room t, hit-stop, her hurt, line, minions, shots
- desktop reference: 103.6 ms
- desktop reference: 133.6 ms
- desktop reference: 147.9 ms

### desktop heaviest, auto cap (shipped default): 134.3 ms
    101410.4 15 0.5 69 140 19933756 2 1 165 18.97 room 39.25 -0.003 0 -1 2 1
    101428.4 18 1.5 69 140 19933756 2 1 165 19.15 room 39.28 -0.003 0 -1 2 1
    101443 14.6 0.5 69 140 19933756 2 1 165 19.15 room 39.28 -0.003 0 -1 2 1
    101461.7 18.7 24 69 140 19933756 2 1 165 19.2 room 39.32 -0.003 0 -1 2 1
    101514.5 52.8 4.5 69 140 19933756 2 1 165 19.2 room 39.37 -0.003 0 -1 2 1
    101528.3 13.8 2.4 69 140 19933756 2 1 165 19.32 room 39.37 -0.003 0 -1 2 1
    101612.1 83.8 1.7 69 140 19933756 2 1 165 19.32 room 39.42 -0.003 0 -1 2 1
    101629.2 17.1 117.1 69 140 19933756 2 1 165 19.42 room 39.43 -0.003 0 -1 2 1
  > 101763.5 134.3 2.3 69 140 19933756 2 1 165 19.42 room 39.48 -0.003 0 -1 2 1
    101780 16.5 1 69 140 19933756 2 1 165 19.42 room 39.5 -0.003 0 -1 2 1
    101793.6 13.6 1.7 69 140 19933756 2 1 165 19.42 room 39.52 -0.003 0 -1 2 1
    101811.7 18.1 2.7 69 140 19933756 2 1 165 19.57 room 39.53 -0.003 0 -1 2 1

### desktop heaviest, auto cap (shipped default): 137.8 ms
    101763.5 134.3 2.3 69 140 19933756 2 1 165 19.42 room 39.48 -0.003 0 -1 2 1
    101780 16.5 1 69 140 19933756 2 1 165 19.42 room 39.5 -0.003 0 -1 2 1
    101793.6 13.6 1.7 69 140 19933756 2 1 165 19.42 room 39.52 -0.003 0 -1 2 1
    101811.7 18.1 2.7 69 140 19933756 2 1 165 19.57 room 39.53 -0.003 0 -1 2 1
    101887.8 76.1 1.1 69 140 19933756 2 1 165 19.64 room 39.58 -0.003 0 -1 2 1
    101977.3 89.5 2.6 69 140 19933756 2 1 165 18.1 room 39.63 -0.003 0 -1 2 0
    101997.2 19.9 1.8 69 140 19933756 2 1 165 18.1 room 39.67 -0.003 0 -1 2 0
    102009.8 12.6 6.8 69 140 19933756 2 1 165 18.1 room 39.67 -0.003 0 -1 2 0
  > 102147.6 137.8 0.5 69 140 19933756 2 1 165 18.18 room 39.72 -0.003 0 -1 2 0
    102321.4 173.8 0.5 69 140 19933756 2 1 165 18.18 room 39.77 -0.003 0 -1 2 0

### desktop heaviest, auto cap (shipped default): 173.8 ms
    101780 16.5 1 69 140 19933756 2 1 165 19.42 room 39.5 -0.003 0 -1 2 1
    101793.6 13.6 1.7 69 140 19933756 2 1 165 19.42 room 39.52 -0.003 0 -1 2 1
    101811.7 18.1 2.7 69 140 19933756 2 1 165 19.57 room 39.53 -0.003 0 -1 2 1
    101887.8 76.1 1.1 69 140 19933756 2 1 165 19.64 room 39.58 -0.003 0 -1 2 1
    101977.3 89.5 2.6 69 140 19933756 2 1 165 18.1 room 39.63 -0.003 0 -1 2 0
    101997.2 19.9 1.8 69 140 19933756 2 1 165 18.1 room 39.67 -0.003 0 -1 2 0
    102009.8 12.6 6.8 69 140 19933756 2 1 165 18.1 room 39.67 -0.003 0 -1 2 0
    102147.6 137.8 0.5 69 140 19933756 2 1 165 18.18 room 39.72 -0.003 0 -1 2 0
  > 102321.4 173.8 0.5 69 140 19933756 2 1 165 18.18 room 39.77 -0.003 0 -1 2 0
    102445.8 124.4 1.7 69 140 19933756 2 1 165 18.22 room 39.82 -0.003 0 -1 2 0

### desktop heaviest, auto cap (shipped default): 124.4 ms
    101793.6 13.6 1.7 69 140 19933756 2 1 165 19.42 room 39.52 -0.003 0 -1 2 1
    101811.7 18.1 2.7 69 140 19933756 2 1 165 19.57 room 39.53 -0.003 0 -1 2 1
    101887.8 76.1 1.1 69 140 19933756 2 1 165 19.64 room 39.58 -0.003 0 -1 2 1
    101977.3 89.5 2.6 69 140 19933756 2 1 165 18.1 room 39.63 -0.003 0 -1 2 0
    101997.2 19.9 1.8 69 140 19933756 2 1 165 18.1 room 39.67 -0.003 0 -1 2 0
    102009.8 12.6 6.8 69 140 19933756 2 1 165 18.1 room 39.67 -0.003 0 -1 2 0
    102147.6 137.8 0.5 69 140 19933756 2 1 165 18.18 room 39.72 -0.003 0 -1 2 0
    102321.4 173.8 0.5 69 140 19933756 2 1 165 18.18 room 39.77 -0.003 0 -1 2 0
  > 102445.8 124.4 1.7 69 140 19933756 2 1 165 18.22 room 39.82 -0.003 0 -1 2 0
    102461.7 15.9 0.9 69 140 19933756 2 1 165 18.22 room 39.83 -0.003 0 -1 2 0
    102476.3 14.6 1.1 69 140 19933756 2 1 165 18.23 room 39.85 -0.003 0 -1 2 0
    102547.3 71 0.5 69 140 19933756 2 1 165 18.23 room 39.9 -0.003 0 -1 2 0
- phone control: plain WebGL at the game backing size, 64 quads: 152.1 ms
- phone control: plain WebGL at the game backing size, 64 quads: 277.4 ms
- phone control: plain WebGL at the game backing size, 64 quads: 566.7 ms
- phone control: plain WebGL at the game backing size, 64 quads: 266.8 ms

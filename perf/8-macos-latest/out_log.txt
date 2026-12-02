# Real-GPU frame timing
build 1c9e62c85890 at 2026-12-02T16:33:30.266Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.7 | 16.7 | 18 | 150.8 | 22 | 3 | - | 0 |
| desktop | reference at the game backing size | 57.5 | 16.7 | 18.6 | 230.5 | 36 | 9 | - | 0 |
| desktop | control: rAF only, nothing drawn | 53.3 | 16.7 | 33.2 | 71.8 | 136 | 3 | - | 0 |
| desktop | menu | 45.9 | 16.9 | 33.7 | 89.3 | 110 | 4 | 0.1 / 0.2 / 3.3 | 0 |
| desktop | intro | 47.6 | 17 | 33.7 | 62.8 | 69 | 1 | 0.1 / 0.2 / 3.7 | 0 |
| desktop | build | 50.1 | 16.7 | 33.4 | 89.8 | 75 | 3 | 0.1 / 0.2 / 1.6 | 0 |
| desktop | plain chamber | 59.1 | 16.7 | 18.2 | 52 | 39 | 2 | 0.2 / 0.5 / 23.8 | 0 |
| desktop | control: plain chamber, drawing off | 48.2 | 16.8 | 33.5 | 69.2 | 249 | 1 | 0.1 / 0.2 / 0.9 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47.4 | 16.7 | 33.4 | 88.4 | 250 | 3 | 0 / 0.1 / 7.8 | 0 |
| desktop | heaviest, auto cap (shipped default) | 47.9 | 16.8 | 33.4 | 55.1 | 246 | 1 | 0 / 0.1 / 15.8 | 1 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.7 | 35.3 | 11 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.9 | 24.8 | 4 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 43.3 | 20.1 | 34.2 | 41 | 433 | 0 | - | 0 |
| phone | menu | 43.8 | 18.2 | 33.9 | 40.6 | 145 | 0 | 0.1 / 0.2 / 0.2 | 0 |
| phone | intro | 46.6 | 17.2 | 33.8 | 35.3 | 75 | 0 | 0.1 / 0.2 / 2.1 | 0 |
| phone | build | 48.9 | 17 | 33.6 | 40.7 | 92 | 0 | 0.1 / 0.2 / 0.3 | 0 |
| phone | plain chamber | 60 | 16.6 | 18.7 | 26 | 1 | 0 | 0.2 / 0.4 / 3.5 | 0 |
| phone | control: plain chamber, drawing off | 44.1 | 18.1 | 34 | 40.4 | 350 | 0 | 0.1 / 0.2 / 5.9 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.4 | 18.1 | 34 | 41.2 | 345 | 0 | 0 / 0.2 / 2.1 | 0 |
| phone | heaviest, auto cap (shipped default) | 45 | 17.7 | 33.9 | 40.3 | 330 | 0 | 0 / 0.1 / 0.9 | 0 |

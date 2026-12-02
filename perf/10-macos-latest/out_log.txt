# Real-GPU frame timing
build 23d31cc6396d at 2026-12-02T23:35:27.294Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.9 | 16.7 | 18 | 234.5 | 20 | 3 | - | 0 |
| desktop | reference at the game backing size | 60 | 16.7 | 17.9 | 27.4 | 1 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 46.4 | 16.8 | 33.6 | 122.7 | 258 | 10 | - | 0 |
| desktop | menu | 46.9 | 16.8 | 33.4 | 58.1 | 106 | 2 | 0 / 0.1 / 0.3 | 0 |
| desktop | intro | 50.9 | 16.7 | 33.3 | 39.2 | 52 | 0 | 0.1 / 0.2 / 4.1 | 0 |
| desktop | build | 50.7 | 16.7 | 33.3 | 52.7 | 77 | 1 | 0.1 / 0.2 / 1.8 | 0 |
| desktop | plain chamber | 59.5 | 16.7 | 17.9 | 66.2 | 15 | 3 | 0.2 / 0.4 / 2.8 | 0 |
| desktop | control: plain chamber, drawing off | 47.6 | 16.8 | 33.4 | 89.2 | 254 | 4 | 0.1 / 0.2 / 3.4 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 50.2 | 16.7 | 33.3 | 67.1 | 212 | 1 | 0 / 0.1 / 0.4 | 0 |
| desktop | heaviest, auto cap (shipped default) | 47.6 | 16.8 | 33.4 | 46.8 | 256 | 0 | 0 / 0.1 / 1.6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.8 | 47.3 | 8 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.9 | 29.7 | 7 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 42.8 | 19.8 | 35.7 | 41.2 | 420 | 0 | - | 0 |
| phone | menu | 42.1 | 17.8 | 34.4 | 183.1 | 133 | 3 | 0 / 0.1 / 1.3 | 0 |
| phone | intro | 47.2 | 17.4 | 33.7 | 37 | 72 | 0 | 0.1 / 0.2 / 5.3 | 0 |
| phone | build | 47.4 | 17.3 | 33.7 | 36.5 | 104 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| phone | plain chamber | 60 | 16.6 | 18.8 | 21.9 | 5 | 0 | 0.2 / 0.4 / 3.7 | 0 |
| phone | control: plain chamber, drawing off | 60 | 16.7 | 18.9 | 22.1 | 8 | 0 | 0.1 / 0.3 / 1.1 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.3 | 18.1 | 33.9 | 40.5 | 361 | 0 | 0 / 0.1 / 1.1 | 0 |
| phone | heaviest, auto cap (shipped default) | 43.3 | 18.7 | 34.1 | 39.7 | 380 | 0 | 0 / 0.1 / 0.6 | 0 |

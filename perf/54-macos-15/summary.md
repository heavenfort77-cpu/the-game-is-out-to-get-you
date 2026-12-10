# Real-GPU frame timing
build 8add94bebbbb at 2026-12-10T01:18:48.279Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18 | 33.8 | 11 | 0 | - | 0 |
| desktop | reference at the game backing size | 60 | 16.7 | 17.7 | 33.6 | 5 | 0 | - | 0 |
| desktop | control: rAF only, nothing drawn | 47.2 | 17.1 | 33.4 | 43.7 | 299 | 0 | - | 0 |
| desktop | menu | 45.4 | 16.9 | 33.7 | 63.3 | 123 | 1 | 0 / 0.1 / 0.9 | 0 |
| desktop | intro | 47.3 | 17 | 33.6 | 47.4 | 71 | 0 | 0.1 / 0.4 / 2.1 | 0 |
| desktop | build | 49.7 | 16.7 | 33.4 | 38.5 | 87 | 0 | 0.1 / 0.3 / 1.4 | 0 |
| desktop | plain chamber | 53.9 | 16.7 | 33 | 130.4 | 127 | 2 | 0.3 / 0.8 / 14.1 | 0 |
| desktop | control: plain chamber, drawing off | 48.3 | 16.7 | 33.4 | 40.5 | 246 | 0 | 0 / 0.1 / 0.5 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47.5 | 16.9 | 33.4 | 44.1 | 272 | 0 | 0 / 0.1 / 6.6 | 0 |
| desktop | heaviest, auto cap (shipped default) | 46.9 | 16.9 | 33.4 | 57.6 | 270 | 1 | 0 / 0.1 / 0.2 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 18.7 | 39.6 | 16 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.7 | 33.8 | 4 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 48.9 | 16.8 | 33.3 | 39 | 238 | 0 | - | 0 |
| phone | menu | 46 | 17.7 | 33.9 | 40.5 | 135 | 0 | 0 / 0.1 / 0.4 | 0 |
| phone | intro | 49.5 | 17 | 33.8 | 35.8 | 62 | 0 | 0.1 / 0.4 / 1.5 | 0 |
| phone | build | 47.3 | 17.2 | 33.9 | 40.6 | 111 | 0 | 0.1 / 0.3 / 0.7 | 0 |
| phone | plain chamber | 52.5 | 16.9 | 33.3 | 40.8 | 157 | 0 | 0.5 / 0.9 / 3.2 | 0 |
| phone | control: plain chamber, drawing off | 46 | 17.7 | 33.9 | 41.9 | 321 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 45.8 | 17.7 | 33.9 | 40 | 331 | 0 | 0 / 0.1 / 0.7 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.4 | 17.9 | 33.8 | 40.5 | 333 | 0 | 0 / 0.1 / 0.4 | 0 |

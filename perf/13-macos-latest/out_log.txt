# Real-GPU frame timing
build 5b51692e975f at 2026-12-03T01:44:18.054Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 58.6 | 16.7 | 17.9 | 249.4 | 14 | 3 | - | 0 |
| desktop | reference at the game backing size | 59.5 | 16.7 | 17.8 | 67.9 | 16 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 49 | 16.7 | 33.4 | 40.2 | 241 | 0 | - | 0 |
| desktop | menu | 45.3 | 17.2 | 33.7 | 56.8 | 123 | 1 | 0 / 0.1 / 2.2 | 0 |
| desktop | intro | 48.5 | 16.7 | 33.6 | 86.4 | 59 | 3 | 0.1 / 0.3 / 40 | 0 |
| desktop | build | 49.1 | 16.8 | 33.3 | 42.9 | 89 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| desktop | plain chamber | 58 | 16.7 | 17.8 | 299.9 | 23 | 3 | 0.2 / 0.5 / 2.7 | 0 |
| desktop | control: plain chamber, drawing off | 46.9 | 16.9 | 33.4 | 159.3 | 267 | 3 | 0.1 / 0.2 / 1.5 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47.8 | 16.8 | 33.4 | 36.9 | 252 | 0 | 0 / 0.1 / 0.5 | 0 |
| desktop | heaviest, auto cap (shipped default) | 43.4 | 17.5 | 33.9 | 97.7 | 330 | 3 | 0 / 0.1 / 1.6 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 60 | 16.7 | 18.8 | 24.5 | 11 | 0 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.7 | 33 | 6 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 48.8 | 16.7 | 33.4 | 41.9 | 244 | 0 | - | 0 |
| phone | menu | 44.2 | 17.9 | 34 | 39.8 | 141 | 0 | 0.1 / 0.2 / 0.4 | 0 |
| phone | intro | 47.7 | 17.1 | 34 | 35.5 | 70 | 0 | 0.1 / 0.3 / 5.3 | 0 |
| phone | build | 40.5 | 17.3 | 34.5 | 508.7 | 91 | 6 | 0.1 / 0.2 / 1 | 0 |
| phone | plain chamber | 60 | 16.6 | 18.8 | 24.8 | 7 | 0 | 0.2 / 0.3 / 7.4 | 0 |
| phone | control: plain chamber, drawing off | 43.5 | 18.2 | 34.2 | 40.3 | 361 | 0 | 0.1 / 0.2 / 0.5 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 44.2 | 17.9 | 34 | 41.6 | 346 | 0 | 0 / 0.1 / 0.4 | 0 |
| phone | heaviest, auto cap (shipped default) | 43.9 | 18 | 34.4 | 40.3 | 361 | 0 | 0 / 0.1 / 0.4 | 0 |

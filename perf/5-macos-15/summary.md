# Real-GPU frame timing
build b7d3faf082b1 at 2026-12-02T13:48:41.346Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | game frame() p50 / p95 / max ms | long tasks |
|---|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.8 | 16.7 | 17.8 | 38.1 | 13 | 0 | - | 0 |
| desktop | reference at the game backing size | 59.5 | 16.7 | 18 | 52.8 | 26 | 1 | - | 0 |
| desktop | control: rAF only, nothing drawn | 51.5 | 16.7 | 33.3 | 40.7 | 202 | 0 | - | 0 |
| desktop | menu | 47.6 | 16.8 | 33.4 | 38.4 | 105 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | intro | 45.3 | 17.3 | 33.4 | 60.3 | 83 | 1 | 0 / 0.2 / 4.6 | 0 |
| desktop | build | 47.9 | 16.8 | 33.3 | 38.8 | 100 | 0 | 0 / 0.1 / 0.3 | 0 |
| desktop | plain chamber | 48.5 | 16.8 | 33.4 | 37.2 | 237 | 0 | 0 / 0.2 / 1 | 0 |
| desktop | control: plain chamber, drawing off | 46.4 | 16.9 | 33.6 | 54.1 | 283 | 1 | 0 / 0.1 / 7.6 | 0 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 47.1 | 16.9 | 33.4 | 40.6 | 272 | 0 | 0 / 0.1 / 0.7 | 0 |
| desktop | heaviest, auto cap (shipped default) | 48.5 | 16.8 | 33.4 | 38.4 | 238 | 0 | 0 / 0.1 / 0.2 | 0 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.5 | 16.7 | 18.7 | 58.5 | 18 | 1 | - | 0 |
| phone | reference at the game backing size | 60 | 16.7 | 18.7 | 29 | 2 | 0 | - | 0 |
| phone | control: rAF only, nothing drawn | 46.9 | 17.7 | 34.2 | 41.3 | 314 | 0 | - | 0 |
| phone | menu | 45.3 | 17.8 | 33.8 | 41 | 136 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | intro | 46.8 | 17.6 | 34.5 | 42.2 | 82 | 0 | 0.1 / 0.2 / 2.5 | 0 |
| phone | build | 45.9 | 17.8 | 33.9 | 38.9 | 125 | 0 | 0 / 0.1 / 0.3 | 0 |
| phone | plain chamber | 44.6 | 18 | 34 | 40.9 | 343 | 0 | 0 / 0.1 / 0.5 | 0 |
| phone | control: plain chamber, drawing off | 46.2 | 17.7 | 33.6 | 41.2 | 313 | 0 | 0 / 0.1 / 0.4 | 0 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 46.2 | 17.7 | 33.7 | 41.5 | 310 | 0 | 0 / 0.1 / 2 | 0 |
| phone | heaviest, auto cap (shipped default) | 45.2 | 17.8 | 33.9 | 39.5 | 338 | 0 | 0 / 0.1 / 0.7 | 0 |

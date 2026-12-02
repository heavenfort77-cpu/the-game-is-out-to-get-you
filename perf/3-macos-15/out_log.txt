# Real-GPU frame timing
build b7d3faf082b1 at 2026-12-02T13:15:00.900Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | max draws |
|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.7 | 16.7 | 17.9 | 58.5 | 11 | 2 | 0 |
| desktop | menu | 44.9 | 17.3 | 33.9 | 38.3 | 130 | 0 | 5 |
| desktop | intro | 46.4 | 16.9 | 33.5 | 69.9 | 72 | 2 | 5 |
| desktop | build | 46.8 | 16.9 | 33.7 | 58 | 112 | 1 | 1 |
| desktop | plain chamber | 48 | 16.8 | 33.4 | 48.5 | 260 | 0 | 1 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 48 | 16.8 | 33.3 | 61.7 | 249 | 2 | 1 |
| desktop | heaviest, auto cap (shipped default) | 47.8 | 16.8 | 33.4 | 44.7 | 258 | 0 | 1 |
| phone | reference (GPU: ANGLE (Apple, ANGLE Metal Renderer: Apple Paravirtual device, Unspecified Version)) | 59.9 | 16.7 | 17.8 | 38.5 | 13 | 0 | 0 |
| phone | menu | 49.8 | 16.8 | 33.3 | 36.9 | 87 | 0 | 5 |
| phone | intro | 52.2 | 16.7 | 33.1 | 34.8 | 48 | 0 | 5 |
| phone | build | 46.5 | 17.2 | 33.5 | 36.3 | 112 | 0 | 1 |
| phone | plain chamber | 45.9 | 17 | 33.5 | 343.9 | 275 | 2 | 15 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 49.5 | 16.7 | 33.4 | 35.1 | 212 | 0 | 1 |
| phone | heaviest, auto cap (shipped default) | 49.4 | 16.7 | 33.4 | 40.7 | 217 | 0 | 1 |

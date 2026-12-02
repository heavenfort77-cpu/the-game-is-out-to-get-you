# Real-GPU frame timing
build b7d3faf082b1 at 2026-12-02T13:15:06.950Z

| device | scene | fps | p50 ms | p95 ms | worst ms | >20 ms | >50 ms | max draws |
|---|---|---|---|---|---|---|---|---|
| desktop | reference (GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)) | 29.8 | 33.3 | 34.2 | 99.5 | 595 | 4 | 0 |
| desktop | menu | 28.6 | 32.9 | 63 | 68.4 | 229 | 15 | 5 |
| desktop | intro | 23.9 | 33.3 | 65.6 | 67.6 | 130 | 45 | 5 |
| desktop | build | 29.8 | 33 | 34.2 | 76 | 238 | 4 | 1 |
| desktop | plain chamber | 21.7 | 34.3 | 67.5 | 73.7 | 434 | 169 | 1 |
| desktop | heaviest (throne, 3 rings, 8 lanterns) | 23.9 | 33.9 | 66.9 | 93.7 | 477 | 123 | 1 |
| desktop | heaviest, auto cap (shipped default) | 28.9 | 33.3 | 37.4 | 66.9 | 579 | 23 | 1 |
| phone | reference (GPU: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)) | 29.8 | 33.3 | 35.7 | 132.7 | 596 | 2 | 0 |
| phone | menu | 27.9 | 33.3 | 65 | 113.9 | 223 | 17 | 5 |
| phone | intro | 25.7 | 33.5 | 66.5 | 67.5 | 141 | 25 | 5 |
| phone | build | 21.7 | 34.2 | 67.1 | 68 | 173 | 68 | 1 |
| phone | plain chamber | 23.4 | 33.7 | 66.6 | 67.8 | 468 | 135 | 14 |
| phone | heaviest (throne, 3 rings, 8 lanterns) | 25.6 | 33.6 | 66.6 | 68.4 | 512 | 89 | 88 |
| phone | heaviest, auto cap (shipped default) | 25.9 | 33.6 | 66.5 | 67.5 | 517 | 84 | 1 |

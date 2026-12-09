# Hellfire Turret, approved 2026-12-09 20:02 (owner: "use the updated turret as standard")

The standard for every remaining trap, slash, shot and muzzle flash in the art pass.

- Sprites: traps32.png + traps32.json (keys tur_<yours|hero>_<aim 0-4>_<glow 0|1>: [x, y, w, h, ground row]; aim 0 all-round, 1 E,
  2 S toward the camera, 3 W, 4 N away). The same sheet holds the round 7 lantern, laser, tesla and saw (team-judged, not owner-approved
  one by one). turret_sheet_1x.png / _3x.png: the 20 turret sprites (row 1 yours, row 2 his; per aim: rest, wind-up).
- Source: traps3d.py (a copy of art/traps/traps3d.py at commit 7be66dd). Run: python3 traps3d.py <out dir> (numpy + Pillow only).
- The rules it sets (from art/style_study/Dungeon-Tilt20-Study.md and rounds 3-7 in docs/art1/NOTES.md):
  - 32 x 32 cell, ground row 29, feet 6 px below the tile centre; the figures' camera (20 degrees) and key light (upper left front).
  - A small 3D model ray-cast one ray per pixel; 4-step ramps by light value, cuts 0.05 / 0.24 / 0.6; contact lines; a 1 px rim on the
    light side (not on iron); a 1 px outline outside in the side's colour (yours #201810, his #2b1620).
  - Side's colour for ownership (yours crimson, his gold); the whole body on the warn ramp at the wind-up.
  - Demonic shape language for the dungeon's own pieces; side views turned three-quarters (pure profile at 32 px reads as a bird).
  - Study targets: 19-31 px tall, 7-13 colours, isolated 2.9-10.9%, mean run 1.7-2.3; klad check with no banding or strays.
  - Measured on the turret: 23 px, 12-13 colours, isolated 9.1-10.7%, run 1.70-1.94; klad 0-3 corners per sprite.

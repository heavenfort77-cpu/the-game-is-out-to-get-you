# Dungeon Tilt-20 (the game's own approved look): study

- Reference: the game's approved sprites in builds/e4b/assets (Kaymuse and the rangers, sprites_atlas.png; the minions, figures_atlas.png;
  tiles, tiles_a/b/c_atlas.png, floor_tiles_1x.png). Original art of this project. Measured 2026-12-09 with art/style_study/measure.py on
  the PNGs themselves (exact pixels, no compression, nothing read by eye). Purpose: the targets for the art pass (owner 2026-12-09 "redo
  all cheap item with all skill").
- Measured (opaque bounding box per sprite; colours; isolated = pixels with no same-colour 4-neighbour; run = mean same-colour run along
  rows; r4 = share in runs of 4+; blk = share in 2x2 same-colour blocks; slope = mean luminance left minus right / top minus bottom;
  outline = commonest edge colour and its share of edge pixels):

| group | size | colours | isolated % | run | r4 % | blk % | slope lr / tb | outline |
|---|---|---|---|---|---|---|---|---|
| Kaymuse (3 views) | 20-26 x 27-30 | 15-18 | 6.3-9.7 | 1.89-2.19 | 39-48 | 24-40 | -0.05..+0.05 / +0.04..+0.06 | #201810 94-100% |
| rangers (Red, Blue) | 17-25 x 30-31 | 10-12 | 12.6-13.2 | 1.93-2.11 | 40-44 | 22-26 | varies / -0.10..-0.16 | #2b1620 93-100% |
| minions (10) | 16-30 x 23-31 | 6-13 | 2.9-10.9 | 1.72-2.24 (wall 3.55) | 24-50 | 15-29 | +0.02..+0.05 / mostly + | #201810 yours, #2b1620 his, 93-100% |
| traps today (turret, lantern, laser, tesla, saw) | 10-15 x 13-16 | 5-8 | 0-7.5 | 1.76-2.48 | 15-58 | 13-22 | +0.06..+0.22 / + | #2b1620 90-100% |
| floor effects today (spike, ring, jet, rod, gust, drain) | 4-13 x 8-14 | 2-5 | 0-100 | 1.0-2.1 | 0-37 | 0-24 | small | the effect colour |
| floor tiles (8) | 15-16 x 16 | 5-6 | 0-2.1 | 2.2-6.9 | 46-90 | 27-61 | flat | #0c0910 seams |
| wall tiles | 16 x 16 | 2-4 | 0 | 2.8-3.9 | 66-81 | 47-54 | flat | - |

- Not measurable, described: chibi figures built from 3D models (figures.py, Tilt-20: camera 20 degrees, key light upper left front),
  3-step ramps (shade, base, lit; highlight on a few materials), 1 px closed outline in the side's colour (Kaymuse umber #201810 for her
  side, plum #2b1620 for the Hero's), contact lines from depth, no anti-aliasing, alpha 0 / 255 only. Tiles are flat top-down texture
  fields (few colours, long runs, no light slope).
- What makes the traps look cheap (the finding): size and detail budget, not construction. Today's standing traps sit in a 16 px cell
  (10-15 px tall, 5-8 colours) beside minions 23-31 px tall with 6-13 colours; floor effects are 2-5 colour dot patterns. Their run and
  isolated numbers are inside the figures' range, so more noise would not help (cocolito: change the method, not the noise).
- Nearest neighbour: the minions (figures.py). Standing traps should be drawn at the figures' rung with the figures' camera and ramps.
- Values (from the measurements):
  - standing traps (turret, lantern, laser emitter, tesla, saw, drone-like pieces): 32 rung, 19-24 px tall, 9-13 colours, isolated 3-11%,
    run 1.7-2.3, closed outline in the side's colour >= 90% of edge pixels, light slope + across and down (lit upper left);
  - floor traps (spike plate, ring, jet, rod, pad, drain, tar, glyph): 16 rung for the plate (flat field rules: few colours, long runs),
    with raised parts allowed to stand up to 8 px above the tile (spikes, jets);
  - warn state: the whole body on the side's warn ramp (yours #b8441c #ff7a3c #ffc08a, his #c9a640 #fff2a8 #fffbe0), as the figures do.
- Sizes:

| rung | frame | height | colours | outline | status |
|---|---|---|---|---|---|
| 16 | 16 x 16 (+8 above for raised parts) | tile | 4-9 | none on plates, 1 px on raised parts | measured (tiles) |
| 32 | 32 x 32, ground row 29 | 19-24 (traps), 23-31 (figures) | 9-13 (traps), 6-18 (figures) | 1 px, side colour | measured (figures, Kaymuse) |
| 48 / 64 / 96 | - | - | - | - | not used by this game |

- Sample set planned (art pass item 1, traps): turret round 3 at the 32 rung (art/traps/traps3d.py), spike grid round 2 at the 16 rung
  (art/traps/traps_px.py); in the game at play size; then, after approval, the other 10 kinds.
- Draft library entry: not written (this is the game's own style, not a Style Library study); the zip waits for the owner's word.

## Standard set by the owner (2026-12-09 20:02)
- The Hellfire Turret round 7 (art/approved/hellfire_turret_2026-12-09/) is the standard for every trap and trap effect still to draw:
  its camera, ramps and band cuts, rim, outline, side colours, warn ramp and the three-quarter rule for side views. Measured: 23 px,
  12-13 colours, isolated 9.1-10.7%, run 1.70-1.94 (all inside the 32-rung targets above).

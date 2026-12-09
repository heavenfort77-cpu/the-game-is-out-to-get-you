# Art pass 1 (2026-12-09): look audit, trap redraw sample, baked light sample. WAITING for owner approval

Owner 2026-12-09 14:56-14:58: "the art is lacking for the traps, it look shabby in comparison and can do lightmap bake?" then "do it and
what else look cheap". Taken as: start the art pass now, ahead of the fresh-player test. Branch vfx1, game 7cfb9b9f (bakeLight OFF).

## Audit: what looks cheap (journey shots from 33972ccc: audit_journey_sheet.png; title and intro throne are the approved art and hold up)
1. Traps, all 12 kinds: flat icons on the floor. Measured at play size: 9-13 colours (with the floor), 0-0.4% isolated pixels, no light
   direction, no shadow; Kaymuse 26 colours, 3.8%. Spike grid + turret redrawn as the sample; 10 kinds left (lantern, tesla, laser, saw,
   tar, curse glyph, ring, jet, rod, gust pad, riptide drain).
2. Wall field: one flat brick texture over most of the screen, as bright far from the path as next to it. Baked light sample.
3. Floor: dark tiles with few decals and no props (bones, chains, rubble, cracks around traps).
4. Curse glyph: a thin purple line circle that reads as a UI overlay, not carved into the floor.
5. Shield Wall Sidekicks: a column of blue balls.
6. Exit door: a small flat slab in the wall, no frame or light (the bake's warm spill helps a little).
7. Climb top band: the taunt box and the banner line stack over the room's top rows (two text strips at once).
8. Throne room: the same floor tile repeated, flat light.
Build screen, HUD, title, intro and the characters read fine.

## Trap redraw sample (art/traps/traps_px.py; output traps_16.png / traps.json; sheet art3_trap_sprites_6x.png)
- Round 1 (art/traps/traps.py): the figures' 3D point render at 16 px came out as bars and blobs; dropped.
- Round 2: hand-placed pixel maps, Kaymuse's outline #201810, 3-4 step ramps lit from the upper left. Spike socket: bolted iron plate,
  4 holes (9 colours, 6.1% isolated); tell: glowing holes + tips; up: steel-shaded spikes, front row 2 px shorter so rows don't merge into
  bars. Turret: cannon housing in the side's colour, steel cap, front port, 4 px barrel per aim (12-13 colours, 4-6% isolated); the
  wind-up turns the whole body to the warn ramp like the figures (round 2's port-only glow was weaker than today's tell).
- Sample: atlases patched in a copy only (game files unchanged): art2_traps_old_left_new_right.png (warn / A up / B up), art1 middle.
- Weak spots: turrets stay small (16 px cell, same as today); his gold turret is dim under the light pool; spikes up show 4 per tile
  (today 9 small ones).

## Baked light sample (FEATURES.bakeLight, ART.BAKE; OFF)
- At the room layer's last build part: floor occlusion and a drop shadow away from the upper-left key light, the wall mass darkening
  with distance from the floor (chamfer distance: bands follow the path's edge), a warm spill from the exit door; multiply / lighter into
  the static layer once. 0 per-frame cost; the bake itself took 20.7-30.7 ms in sample runs, inside an entry frame, so it must move to idle /
  lock time before it is switched on (E4c2 entry gate 4 ms).
- Round notes: round 1 darkened only the floor channels (path darker, walls flat); a box blur left diamond bands; dither read as noise.
- Bug found and fixed on the way: the bake's call line split buildRoomPart's if / else, so the box fallback floor was drawn over the art
  (flat floor, no seams) even with the bake off. Proof: trap_sample old vs fixed = 0.1% pixels (the tellTop difference), was 33%.
- Sample: art1_today_traps_bake.png (top today, middle new traps, bottom new traps + bake).

## Checks this round
run.js on 7cfb9b9f (bake off): 99/100, the 1 = balance (owner-accepted, numbers unchanged); static scans pass.
Tools: tools/vfx1/trap_sample.js (seeded room, spikes + 7 turrets, 3 beats; optional feature switches).

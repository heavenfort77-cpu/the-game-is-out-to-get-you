# Art pass 1 (2026-12-09): look audit, trap redraw sample, baked light sample. WAITING for owner approval

## Round 13 (2026-12-10 04:29 owner "finish the art pass in that order ... team judges each sample and goes on"): audit items 2-8, in the game
- All in builds/e4b/index.html behind FEATURES.art2 (text panel: oneStrip); one sheet assets/dungeon2_atlas.png (tools/art1/bake_dungeon2.py
  packs docs/art1/round12 and writes the "d2" index); draw offsets per sprite (sprOX / sprOY), so no draw call site changed for traps.
- Walls (art/room/room_px.py): three tiers by distance from the floor: dressed stone (48 x 48 seamless, 9 positions x 16 masks), the same
  stones darker, raw rock nearly black. Mean lightness in chamber 1: 45.0 / 27.8 / 17.1. Darkening is in the tiles (owner 16:20: no bake).
- Floor props: bones, skull, stain, sword, broken ranger helmets beside traps; rubble and cracks elsewhere; never on a trap, a piece tile,
  the first two or last two columns, or side by side. Wall decals: skull niche, ring, claw marks.
- Gate: 16 x 48, stone piers with gold caps, a horned keystone, stairs narrowing to the right, portcullis when shut, a gem in the door's
  colour; a stepped fan of its light on the floor and a hole in the light pool while open.
- Shield Wall (art/room/shieldwall.py): a tower shield held high over the approved body; a column reads as a wall of shields. Rows 704-927
  of figures_baked.png replaced (the old ones in git before b3cea22).
- Throne room: slabs in two tones that follow his spike rings, a thin inlay where rings meet, a crimson runner from the entry to the
  gate; torches and banners on the top wall; the torches cut the light pool.
- Text (item 7): a chamber bark is a one-line strip on the bottom wall row (y 192-207), the banner keeps the top wall row; both rows are
  wall in every shape, so no text covers floor. A long line turns to page 2 at half its time. Drafts dropped: the banner waiting for the
  bark (run.js kid1 and T1 barks failed), both in one panel under the HUD (the fresh player lost 5 of 11 hearts behind it).
- Throne floor holes only on tiles his rings reach (RING flag): the first draft had holes everywhere and hid the safe middle.
- Spike plates at rest sank into the dark floor: top and left edges take the iron's base tone.
- Corrupted pieces keep a 1 px outline in his colour (the new pieces are steel, iron and bone: little colour for the swap to move).
- Build-screen icons (art/traps/icons.py): spikes, turret, laser, lantern, tesla, saw from the new models, ray-cast at 14 px.
- Found in the game and fixed: the new spike tell was dimmer than the old one (holes on the ramp's shade tone) -> hot needle tips
  (pale top, two bright rows, dim foot).

## Round 12 (2026-12-10): the seven weak spots
- Laser: louvred panel, iron lens ring, cooling slab, 18 -> 20-21 px, 10-12 colours, isolated 2.2-10.6%, run 1.74-2.26. Dropped on the way:
  two fins (horns from the front), a cable (a mug handle). Saw: eight raked teeth on a flat plate primitive, isolated 14.6 -> 7.8-8.1%, run
  2.31 -> 2.10-2.13, 9 colours. Tesla: iron rod and collar, 14 -> 11 colours.
- Your needles: pixel maps (ray-cast cylinders merged into two knives), 4 -> 7 px above the tile, the front pair 3 px to the right so a
  field of plates reads as rows of spikes. His spikes and the ring 11 / 10 -> 8 colours with the plate. Socket holes and bolts moved to fit.
- Tar: a 48 x 48 seamless field (9 variants by column % 3 + 3 * (row % 3)): seven long swells and five bubbles; two drafts dropped (shark
  fins, grass). Sparks 6 x 6 with an outline.
- klad 1.0.2 (main 2f67323, built in 14 min 10 s): floor 42 fixed, 23 skipped by design; traps 18 fixed; effects 4; room pieces 32 (the
  gate's gold caps and bars left as drawn). After: 15 of 211 floor sprites with majors (13 banding on designed lines, the embers). Turret
  and lantern pixel-identical to the approved sheet. Sheets docs/art1/round12.

## Round 11 (2026-12-09 21:06 owner "go"): slashes, shots, muzzle flashes, sparks in the turret's standard (team-judged)
- art/traps/fx_px.py: effects are light, not solid models, so they are pixel shapes (the pixel-vfx way): each defined once in its own frame
  and rasterised per direction (8, game dir8), never a rotated sprite; 4 x 4 coverage samples kept at >= 0.5; tone zones from the turret's
  warn ramps (+ a white core) and the side's body ramp; 1 px outline in the side's colour. Cells as today's atlas: shots 12 x 12 (fireball,
  prismball, drone bolt x yours / his x 8 directions = 48), slash 40 x 40 (8 x 2), muzzle flash 8 x 8 (2 per side), spark 4 x 4 (per side).
- What each is: fireball = a white 2 px core, an orange ball, a red tail licking side to side; prismball = a crystal rhombus in the side's
  body ramp, the facet toward the light lit, a ridge and a white glint, a trailing spark; drone bolt = a slim capsule hot at the head and
  two dashes; muzzle flash = a starburst (hot core, four rays, diagonal points), frame 1 four sparks; spark = a 3 x 3 plus (no room for
  an outline in the 4 x 4 cell); Kaymuse's slash = a crescent at radius 15 over the game's +-1.1 rad arc, thickest behind the leading tip,
  white outer rim and pale steel body; frame 0 the leading two thirds, frame 1 the whole sweep thinner with crimson toward the trailing tip.
- Panel rounds: 11a (fireball a pale blob with a stub tail, the flash a UI plus, the slash thin) -> 11c (fireball core / ball / tail
  zones) -> 11d (flash starburst) -> 11e (a 2 px crimson inner band made the slash a dark arc at play size, weaker than today's) -> 11f
  (tones along the arc, not across: no edge band, side colour on the trailing tip).
- Numbers (study range for figures 2.9-10.9% isolated, run 1.7-2.3; effects reported only): fireball 9.4-18.9% / 1.47-1.71 (the licking
  tail), prismball 6.8-10.4% / 1.41-2.32, drone 5.6% / 1.44-1.80, slash 6.0-10.4% / 1.78-3.20, flash frame 0 38.5% (single-pixel rays).
- klad 1.0.2: 70 sprites; touch-up (tools/vfx1/klad_touchup.py --fx): 4 corners fixed by rule, 4 skipped by design (the prismball's
  trailing spark); after: 4 sprites with major findings, all those meant strays.
- Samples docs/art1/round11: art24b_today_fx_6x.png (today), art26_fx_round11_6x.png (shots E / SE / S / W per side, flashes, sparks,
  slashes; the render before the 4-pixel touch-up), art25_today_round11_4x.png (today top / round 11 bottom: a small room with the round 7
  turrets and Kaymuse; composite, not a game capture). Atlas fx.png / fx.json (touched). Tool tools/vfx1/fx_sample.py.
- Item 1 (traps, floor traps, effects) is drawn. Next: the integration batch.

## Round 10 (2026-12-09 21:06 owner "go, and let klad touch up"): klad touch-up of the floor traps
- klad 1.0.2 has no automatic fix (check lists places to look at), so tools/vfx1/klad_touchup.py applies one written rule per MAJOR finding
  with `klad pixel` in each sprite's own bundle and exports through klad: stray -> commonest neighbour colour (erased outside the shape);
  doubled corner -> the inner neighbour's tone (the turret's round 5 rule); banding -> joins its darker side; jagged left as found.
  Skipped by design: the Flame Jet's embers (a first run erased them; restored), the tar pit's lip / foot / side lines, pad chevron and
  ring lines. State sprites touched on their base, then cut back; the glyph touched whole.
- Result: 49 findings fixed, 15 skipped (log docs/art1/round10/touchup_log.json); 124 pixels changed. klad after: 10 of 115 sprites with
  major findings (was 39): 9 banding (the skipped designed lines), 2 strays (the embers), 1 jagged. Gates PASS (floor3d.py run on the
  touched sprites: python3 art/traps/floor3d.py <out> <touched dir>).
- Bug found on the way: klad import does not overwrite an existing bundle, so a second run in the same folder checked the already-touched
  copies and reported 0 fixes; the tool now works in a fresh folder per run.
- Sprites docs/art1/round10 (replace round 9's): floor24 / floor16 / glyph48, klad.txt, art23 (6x), art24 (3x composite). Floor traps done.

## Round 9 (2026-12-09 21:01 owner "do it" on the 21:00 review "this standard?": five pieces below the turret standard)
- art/traps/floor3d.py (round 8 kept as art/traps/round8/floor3d_round8.py); sprites docs/art1/round9 (replace round 8's).
- Fire jet (read as a candle at phone size, 0.9% isolated): five tongues across 12 px, zone edges waver by row, a narrow white core low
  down, two embers above the tips: isolated 4.1-5.1%, run 2.21.
- Curse glyph (fainter than today, rings dashed): the line is one continuous glow (soul #a88ae0), the pixel outside it toward the upper
  left the shadowed wall, toward the lower right the lit floor lip; as bright as today's and still carved. 4 colours, run 1.66.
- Tar (olive camouflage): today's tar olive (#2b2a12) for 90% of the surface, base 5.5%, wet gloss only on the top 1.5% of each swell.
- Active gust pad (cream speckle): the well lights up pale gold behind two dark-gold chevrons; tell = two pale chevrons on the dark well.
  Body read 77%; isolated 8.2%, run 2.02.
- His shards (14.9% isolated, a lit / base checker from stacked slices): a new ray-marched diamond pyramid primitive, one per shard, flat
  faces: isolated 9.7%, run 1.75 (turret 9.1-10.7%, 1.70-1.94).
- Against the turret on the raised pieces: needles 5.9% / 1.64, shards 9.7 / 1.75, hoop 6.9 / 2.11, fire 4.1-5.1 / 2.21, rod strike 9.1 /
  1.67 (study range 2.9-10.9%, 1.7-2.3).
- Gates PASS (same list as round 8). klad 1.0.2: 39 of 115 sprites with major findings (25 corners, 31 banding: 16 are the tar pit's
  1 px lip and foot lines and 8 the gust chevrons, edge lines by design; 2 strays, 1 jagged); to look at in the hand clean-up.
- Panel: the five pass; next: slashes, shots, muzzle flashes, sparks.

## Round 8 (2026-12-09 20:2x-21:xx): floor traps at the 16 rung, in the approved turret's standard (team-judged, owner 19:52 "ask yourself")
- art/traps/floor3d.py (imports traps3d.py's primitives and ramps): every floor trap a small 3D model ray-cast one ray per pixel with the
  turret's key light; the floor seen top-down with heights up the screen (row = 16 + z - h). Cells 16 x 24 (tile = rows 8-23, raised parts
  up to 8 px above; draw at tile y - 8); tar 16 x 16 (3 variants x 16 masks), curse glyph 48 x 48 carved. Bases (socket, vent, rod, pad,
  drain) and state sprites drawn as the game layers them (state = full model minus base).
- What each is now: socket = dark bolted iron plate, 4 holes (tell: holes on the side's warn ramp); your spikes = 4 steel needles with
  crimson collars, front pair 2 px shorter; his = 3 gold shards fanned out (a crown, not needles); ring = gold stud / glowing inlaid circle /
  a gold hoop risen 2 px; Flame Jet = iron vent with a barred slot and gold caps, tell = glowing slot + embers, up = 3 flame tongues in
  height zones; Lightning Rod = iron foot and rod, gold cap, tell = cap and 8 charge studs in the ranger's colour, up = bolt + closed flash
  ring; gust pad = gold-rimmed iron vent, chevrons (idle 1 dim, tell 2 pale, active 2 bright + an inner light ring); riptide drain = iron
  ring on dark water, flow chevrons + wave lines in the ranger's colour; tar = a sunken pool, mostly shade with a few wet highlights, far
  pit wall and lit near lip; curse glyph = today's design carved: shadowed up-left wall, soul light in the groove, lit floor lip.
- Panel rounds: 8a (thin grey needles, a gold ziggurat, a sausage fire, a face on the south gust pad, rod 12 colours) -> 8b (turret cuts on
  raised parts, shards, pixel flame) -> 8c (stacked needle segments darkened each other: contact lines only between pieces) -> 8d
  (staggered holes made the plate a face: back to a square) -> 8g at play size (light grey plates read as buttons: tops to iron shade;
  glyph glow one step up) -> 8i / 8j klad fixes (closed flash ring, flame by height zones, tar orphan clean-up, 2 x 2 charge studs).
  Earlier rounds' sheets: art/traps/round8/.
- Gates (tiles_b.py's, kept): colour cap 8 per sprite, no semi-alpha, tell vs active IoU <= 0.6 and >= 4 px, your vs his spikes, needles
  >= 3 x 5 px, riptide OKLab >= 0.15 from the drain: PASS. One gate corrected because the art changed on purpose (rule 18): the 3:1 read
  now measures the hazard's body, not the outline and contact shadows the approved standard adds; limit unchanged (50%). Body / all-pixel
  reads: spikes yours 62/37%, his 86/62%, ring 98/63%, jet 94/68%, rod 81/63%, gust 100/100%, riptide 68-100%, tells 100%.
- Study numbers (16 rung, 4-9 colours with the base): bases 4-7; states with their base 6-9 except his spikes and the ring up at 10 (1 over).
  Raise above the tile: needles 4, shards 3, hoop 3, fire 8, rod bolt 8 (max 8).
- klad 1.0.2 check (115 sprites, states on their base, glyph whole): 34 with major findings, down from 79 in 8h: 35 corners (1 px circles,
  chevrons, the tar pit's wall corner, the rod's flash ring), 15 banding (gust chevron rows, the pad rim, jet slot ends), 4 strays (his
  shards' tips), 2 jagged (flame outline). To look at in the hand clean-up; not blocking (the turret was approved with 0-3 corners each).
- Weak spots: glyph curves alternate shadow and glow pixels (rings look a little dashed at 3x); your back needles show only 4 px above the
  tile; tar variants repeat at a 3 x 2 pool.
- Samples docs/art1/round8: art15b_today_floor_6x.png (today), art17_floor_round8_6x.png (every base and state over the floor),
  art18_tar_glyph_round8_6x.png, art16_today_round8_3x.png (today top / round 8 bottom on the game's floor with Kaymuse and the Red
  Ranger: a composite from the atlases, not a game capture; the in-game check is in the integration batch). Sprites floor24.png/json,
  floor16.png/json, glyph48.png. Tools: tools/vfx1/floor_sample.py, tools/vfx1/floor_klad_check.sh.
- Next: item 1 part 2, slashes / shots (fireball, prismball, drone bolt) / muzzle flashes / sparks; then the integration batch.

## Round 7 (owner 19:52 "ask yourself": the team judges the samples and goes on; the owner is no longer asked per sample)
- Panel on round 6: front and back views pass; side views fail (a crested bird and a beak at phone size, worst on his gold one).
  6d (horns swept back, open maw) still read as a bird; 6e turns the side aims' faces three-quarters (50 degrees): brow, both eyes,
  open maw and both horns show. Pass. Turret numbers: 23 px, 12-13 colours, isolated 9.1-10.7%, run 1.70-1.94 (all in range).
- Tech pieces at the 32 rung (art/traps/traps3d.py laser(), tesla(), saw()): Laser Tripwire = iron plinth, steel housing with teal
  panels, a barrel with a red lens ball toward the beam and a sight ridge on top (7a's flat lens vanished edge-on; 7b fixed); Tesla Coil
  = iron base, three copper rings on a steel rod, teal orb that goes white while charging; Saw = steel blade with 12 teeth standing in
  its slot, teal hub, frame 1 turns the teeth half a step. Panel: pass; laser a bit plain.
- Numbers: laser 18 px (1 under 19), 11 colours, isolated 3.1-4.5%; tesla 25 px, 14 colours (1 over 13), 6.5%; saw 19 px, 11 colours,
  isolated 14.6% and run 2.31 (the teeth, over).
- In the game (patched copy): every standing trap now drawn from its 32 px cell with its feet 6 px below the tile centre (sample patch in
  artTurrets, artLanterns, artLasers, artTeslasSaws; not in the game file). The laser beam starts at the lens as before.
- Samples docs/art1/round7: art13_round6d_6x.png (today / 6c / 6e), art14_tech_6x.png (today vs new laser, tesla, saw),
  art15_phone_today_round7_warn.png (phone: today, round 7 at rest, at the warning).
- Next: floor traps (spike plate, ring, jet, rod, gust pad, riptide drain, tar, curse glyph), then slashes, shots, muzzle flashes.

## Round 6 (owner 19:32 "you tell me?" on round 5 at phone size; team verdict: an oil drum, not a Hellfire Turret; 19:33 "go ahead")
- traps3d.py (round 5 kept in art/traps/round5/): Hellfire Turret = iron plinth, round head in the side's colour, iron brow, a jaw that
  juts toward the aim (the maw is the muzzle), two eyes, two horns hooking forward (yours bone, his ivory); maw and eyes dim at rest,
  the whole head on the warn ramp at the wind-up. 6b / 6c fixes: horns rooted further back and hooked forward (they stacked into one
  spike in the side views), jaw in the head's colour (the iron jaw vanished on the floor), the plinth all iron and fewer steps on the
  small parts (colours were 14-18).
- Study numbers: height 21-23, colours 12-13 (in range), run 1.71-1.88 (in range), isolated 9.9% on side aims (in range), 11.0-11.4% on
  aims 0 and 2 (0.1-0.5 over).
- klad check (10 of the 20 turret sprites, every aim and both sides): 0-3 corners each, no banding, no strays.
- Samples docs/art1/round6: art11_round6_6x.png (today / round 5 / round 6, aims E, E warn, his W, S, his N), art12_phone_today_round6_
  warn.png (phone 844 x 390: today, round 6 at rest, at the warning).

## Round 5 (owner 18:45 quoted round 4's weak spots back = fix them)
- traps3d.py (round 4 kept in art/traps/round4/): his gold ramp lifted (deep #7a4a1c, shade #c98a2e), dark iron lid, body 20 px tall
  (was 18), an iron ring half way along each barrel, no rim on the iron foot; hand clean-up by colour and place: the foot's steel ring
  is one 2 px lit shape, the foot's lit top keeps its left half, the outline L where barrel meets body steps diagonally.
- Study numbers: turret 20 px (in range), 11-12 colours, isolated 5.0-9.9%, run 2.16-2.31 (aim 1 at rest 2.31: 0.01 over); lantern
  25 px, 11 colours, run 1.76, isolated 2.7% (0.2 under: the post lost its rim).
- klad check: turrets 1-2 places each (was 2-6): a 1 px tone row along the foot (13,28) and the body's base (13,25), on aim 2 the
  muzzle (14,19), one corner on aim 2; lantern 3: the two cage bars (meant, 1 px bars) and one corner at the foot.
- Samples docs/art1/round5: art9_round5_6x.png (today / round 4 / round 5 beside the skeleton), art10_phone_today_round5_warn.png
  (phone 844 x 390: today, round 5 at rest, at the warning). The purple circle on the lantern at rest is the game's lantern ring
  effect, not the sprite.

## Round 4 (owner 18:41 "go" on the 16:20 review: round 3 turret read as a ball with an eye and sank into the dark at rest; the bake's
## wall bands read as grime at phone size; slashes / shots / muzzle flashes join item 1)
- art/traps/traps3d.py (round 3 kept as art/traps/round3/traps3d_round3.py): band cuts 0.05 / 0.24 / 0.6 (were 0.38 / 0.78), a rim pass
  (pixels with open space above or left take the lit tone), turret = drum body with a flat steel cap, steel band, thick barrel with a
  muzzle ring, port only on the wind-up; Soul Lantern = iron post, caged ghost-light core, warn ramp on the wind-up.
- Against the study: turret 18 px tall (off: 19-31), 10-12 colours, isolated 3.4-10.9%, run 2.63-2.78 on side aims (off: 1.7-2.3);
  lantern 25 px, 11 colours, 4.2%, run 1.74 (all in range).
- klad check on the 22 sprites: 1 clean, 21 with 1-6 places to look at, mostly 1 px banding along the rim (the rim light, meant) and a
  few corners / jags on the foot; hand clean-up waits until the look is approved.
- Bake: off in the samples (owner 16:20 review: dropped as drawn; only wall-base shade + door glow if it comes back).
- Samples (docs/art1/round4): art6_round4_6x.png (today / round 3 / round 4 beside the skeleton, clean floor tile; round 3's white
  columns were floor_tiles_1x.png separators cropped on a 16 grid), art7_phone_today_round4_warn.png (844 x 390 at 3x: today, round 4
  at rest, round 4 at the warning), art8_desktop_round4.png. The lantern's purple circle at rest is its ring at the sample's set size,
  not the sprite.

## Round 3 (owner 15:31 "/cocolito /klad-headless-cli /turnaround-to-cutaway-and-game-model to redo all cheap item with all skill";
## owner picks 15:3x: pixel sprites, not 3D models; all 8 items in order, each sampled and approved before the next)
- Style study of the game's own approved art: art/style_study/Dungeon-Tilt20-Study.md (measure.py, measurements.json). Finding: traps
  look cheap from size and detail budget, not construction (standing traps 10-15 px, 5-8 colours beside minions 23-31 px, 6-13 colours;
  run / isolated numbers already in the figures' range). Standing traps move to the figures' 32 rung.
- Turret round 3: art/traps/traps3d.py (cocolito method 2: small 3D model ray-cast one ray per pixel at 32 x 32, figures' camera and
  light, side ramps, contact lines, outline outside). Against the study: height 20 (target 19-31), colours 12 (7-13), isolated 8.0-8.3%
  on aims 1-4 (2.9-10.9), 12.3% on aim 0 and 11.7% on his aim 2 (off by about 1), mean run 2.38-2.40 on side aims (off: 1.7-2.3).
- klad 1.0.2 (main 9fdce4c, built here; pixel art is on main now) check on all 20 turret sprites: banding on the side barrels found and
  fixed in traps3d.py (barrel columns: 2 lit rows then base); left "to look at": one jagged step in the foot outline (22,25 / 9,25) on
  aims 1, 3, 4 (the octagon foot's corner). klad output is not shipped (check only).
- In the game (patched copy only): turrets drawn from a 32 px cell, feet 6 px below the tile centre (sample patch in artTurrets, not in
  the game file). docs/art1/round3/art5_round3_in_game.png (today / warn / spikes up), art4_turret_rounds_6x.png (today, round 1-3 beside
  the skeleton and imp at 6x).
- turnaround-to-cutaway: owner chose pixel sprites, so its GLB / film stages are not used; Blender (bpy) installed for later checks.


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

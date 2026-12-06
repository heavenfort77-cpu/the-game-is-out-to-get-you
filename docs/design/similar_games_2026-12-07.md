# Similar games review (owner 2026-12-07 05:28 "look at other similar game anything that can improve for current graphics included")

Read-only review. Nothing built. Each item: what the other game does (source), what it would be here, cost, perf note.
Costs are guesses (no measurement yet); perf notes follow rules 23-44. Look changes need an owner pick and a play-size sample first (rule 4).
Our look today = release/screenshots 03 (build) and 05 (chamber) from bd041fec: flat even light, dark floor tiles, flat brick walls,
sprites stand on the floor with no shadow, fire shader at the left edge.

## Graphics (ranked by gain for cost, my pick order)
1. Light pool. Darkest Dungeon builds its dread on torchlight (creative director Chris Bourassa, GDC 2016 "A Torch in the Dark");
   Legend of Dungeon reviews single out the lighting. Here: dim the room ambient a little and let the lanterns, the fire, tesla arcs and
   Kaymuse's aura light the floor around them. Three.js build: one 416x208 light texture redrawn only when a light moves or flickers step
   (fixed light count, pooled, rule 38), multiplied over the room in one extra draw. Canvas2D fallback keeps today's flat look.
   Cost: 1 batch. Perf: +1 draw call, one small upload per light change.
2. Contact shadows. Every figure and piece gets a soft dark ellipse under its feet (same atlas, one quad each). Grounds the sprites,
   which now float on the tiles. Cost: half a batch. Perf: about +40 quads, 0 draw calls (same texture run).
3. Placement pop. Thronefall makes placing feel clear with a mesh scale pop, particles and a sound (Game Developer interview). Here:
   a placed piece squashes in over 0.12 s with a 6-particle dust puff (pool); Remove gets the reverse. Cost: small. Perf: pooled.
4. Corruption shows as a glitch (pairs with B). Pony Island / Inscryption / Doki Doki use deliberate UI and sprite glitches as the
   game turning on the player: our theme exactly. Here: the corrupted trap type's card and pieces get a 1-2 px row shift and palette
   flicker in the fire-style shader, so the player sees which type turned. Cost: 1 batch. Perf: shader only, no new textures.
5. Wall faces. Walls are flat brick fields seen from above; a darker front-face strip under each wall top gives the 3/4 depth most
   dungeon pixel games use. Art change to the approved tiles: needs your sample approval (rule 4, never replace silently).
6. Kill punch-in. Darkest Dungeon II gave combat its own presentation tools (GDC 2024 talk "Critical! Combat Presentation Tools");
   Legend of Keepers reviews praise its gruesome deaths. Here: on the hero's death and on boss phase changes the ortho camera zooms 8%
   for 0.3 s with the existing hit-stop. Cost: small (camera only on three.js). Perf: none.
7. Ambient motes. Embers near the fire, dust in lantern light (pool of 24, update only on screen). Cost: small.
8. Chamber grade. One full-screen tint per chamber (cold first chambers, warmer toward the throne). Cost: small. Perf: one quad.

## Design (not graphics)
9. Dungeon Warfare 2 earns praise for physics trap mayhem (knock enemies into other traps). We have slash knockback; a trap chain
   (turret push into spikes) could pay a Cruelty bonus and a Kaymuse line. Players there complain about tedious item management and
   heavy meta-progression: keep our build screen lean.
10. Thronefall's critics fault thin combat feedback in its minimal style: our hit-stop + fire flash already cover this; keep them.
11. Legend of Keepers keeps a snarky voice in event text; Kaymuse lines reacting to which trap got him (one line per trap type, first
    time only) cost text only.

## Not taken
- Normal-mapped sprites (The Siege and the Sandfox, Sprite Lamp): every sprite frame needs a painted normal map. Item 1 gets most of
  the look for none of that art.

## Sources
Game Developer: Thronefall interview; GDC Vault: "A Torch in the Dark" (Darkest Dungeon), "Critical! Combat Presentation Tools for
Darkest Dungeon II"; TechRaptor, Softpedia, PC Invasion, COGconnected reviews of Legend of Keepers; Gamezebo, Legend of Dungeon review;
TouchArcade and Vaporlens on Dungeon Warfare 2; Game Developer on The Siege and the Sandfox normal maps; PC Gamer on Pony Island.

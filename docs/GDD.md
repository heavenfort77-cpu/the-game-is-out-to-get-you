# GDD v7 — The Game Is Out To Get You

(Formerly "Thronefall Reversal"; renamed 2026-12-01 because "Thronefall" is an existing Grizzly Games title.)
v7 (2026-12-03 23:27, owner "fix them" after the check audit): Build, Test on Hero, the twist rule and Controls brought up to the owner's 2026-12-02/03 decisions.

Jam theme: "The game is out to get you" (read as: life is out to get you). Inspiration: Dazai's No Longer Human, Nietzsche (eternal recurrence), Evangelion's last episode. Tone: snarky, evil Hero vs evil Lord.
Platform: one HTML canvas file, played on phone (landscape, touch) and laptop/desktop (keyboard + mouse). Desktop is master. Box prototype now; shaders and VFX (burning rooms) only in the real game.
Terms: claude/GLOSSARY.md. Decision record: claude/docs/adr/0001-hidden-random-counters.md (amended). Balance numbers: claude/7C_LOG.md.

## Story (owner 2026-12-02 03:33)
Kaymuse, the Demon Lord, sits on her throne plotting the Hero's death. The Hero (this cycle's Sentai ranger) throws her down her own dungeon instead, and she must fight her way back up to reach him. Winning means she retakes her throne, beats the ranger and vows it will never happen again. It happens again, and again, ranger after ranger, until she defeats Red. A player who chooses to go on meets the **multiverse rangers**: the same five from other universes, who "sent notes".
In the game: title "You are Kaymuse, the Demon Lord. A smug Hero is coming for your throne." / "From your throne, plot his death: build the cruellest dungeon you can." Betrayal card: "Kaymuse waits on her throne..." (cycle 1) or "'Never again,' she swore. The Hero strolls in again." (later), then "He throws Kaymuse down her own pit and doubles everything. Climb back." Victory: "Kaymuse slashes him through the window. The throne is hers again." ... "'Never again,' Kaymuse vows. The pit disagrees." Red's ending: "'Never again'? The multiverse heard you. Live every cycle again?" with "GO ON = MULTIVERSE RANGERS. BRUTAL". From cycle 6 the rangers are "Multiverse <Colour> Ranger" with their own roll calls. Switch: CONFIG.FEATURES.multiverse.

## The misdirection (core of the theme)
The player believes they are building a dungeon to torment the Hero. Title, page and build screen say so, and **Test on Hero** lets them watch a smug Hero dummy walk the room exactly as built and take hits. Nothing before Lock & Arm hints that the dungeon is for them. Then the betrayal: they climb it, and nothing is where they put it. Every later choice keeps the lie going: the pieces you placed come back in the boss arenas, your greed teaches the Hero, and the pact's "punishments for the Hero" all land on you.
- **The twist stays hidden until the betrayal card** (owner 2026-12-03 23:27): nothing a player reads before Lock & Arm (title, intro, her build lines, tool names and costs, patterns, build messages, the Lock and Test windows, Test on Hero, the itch page) mentions the climb, slashing, hearts, the pit or the Hero's fill. Checked by run.js "audit1 core".

## Loop (one cycle)
1. **Build.** min(cycle+3, 6) rooms, each a different shape (bag of 7 single-route shapes, owner 2026-12-03 01:22: Zigzag, Serpentine, Spiral, Comb, Switchback, Gauntlet, Staircase). **No open rooms**: one route per room, no loops or islands, widest open square 3; a pillar may not wall a pocket in or run wall to wall. Pieces: Kaymuse (Spike Grid 3, Hellfire Turret 3, Skeleton Guard 2, Tar Pit 1), Myst (Soul Lantern 3 (owner 2026-12-03), Curse Glyph 1, Wraith 2, Bone Summoner 3), Tech (Laser Tripwire 2, Tesla Coil 2, Saw Rail 3, Sentry Drone 3); up to 4 free pillars per room. Up to 8 pieces per room; **budget 15 cruelty per room shared across the dungeon: 60 for the first 4-room dungeon** (owner 2026-12-02 03:33, kept 2026-12-03 07:36; 75 for 5 rooms, 90 for 6).
   - Any piece may go anywhere as long as the Hero's route stays open (owner 2026-12-03 14:42); only a piece that would wall off the route is refused. The route is always shown; no gate marks.
   - **Ghost** (owner 2026-12-03 23:27): shown only where a tap places, turns or erases; red only for a piece that would wall off the route; none where a tap gives a message or moves you to the next room.
   - A tap on a turret, laser or saw turns it one step with any tool but Erase (turn1, owner video 21:52); placing one shows "Tap the piece again to turn the aim. Any tool but Erase." (not red).
   - A full room sends the next tap on empty floor to the next room with space; every room full: "Every room is full. Time to LOCK & ARM." wherever you tap (16:05, 23:27). Unopened room tabs pulse; tabs show n/8; LOCK & ARM pulses when nothing is left to place (16:05, 16:5x).
   - LOCK & ARM and TEST ON HERO open a confirm window first (14:28); the Lock window starts on SEND HIM IN from half the budget spent, else KEEP BUILDING (16:05), and names thin rooms only as "He will stroll right through." (23:27).
   - **Hidden Hero fill:** rooms under 2 pieces are silently topped up from a marble bag of all 12 types; no Cruelty for them; revealed on the betrayal card.
   - **Test on Hero:** the dummy patrols the room's route for 10 s, posing on every trapped tile; the card shows his hit count. A banner says "Tap or Esc ends the test."; tap, click, Enter, Space, E, Esc or P end it (owner 23:27).
2. **Betrayal.** The ranger's roll call, the story lines above, what he learned from your last climb and from your greed, what he filled; Kaymuse goes down the pit. Shown in up to 3 short cards (kid1, owner 18:13).
3. **Climb.** Each room becomes a plain chamber then a remix chamber. **In both, the Hero moves every piece to a new legal spot at least 3 tiles from where you placed it, preferring your path** (pillars and room shape stay; the Hero keeps the threat rule). The remix adds one Hero Counter. A fire front chases you from the entry (owner option A: FIRE_DELAY 10, FIRE_COL_TIME 5). Trap chambers unlock on arrival; guard chambers when all guards are dead. Monsters path around walls toward you. 3 s safe start in cycle 1 chamber 1 (kid1).
   - **Rising tempo**: the beat speeds up chamber pair by chamber pair, to 0.85× in the last pair; warnings never shrink.
   - **Exit on the beat**: an unlocked stairwell is open only 0.9 s per beat (it opens as your spikes drop and flashes 0.4 s before it shuts); touching the open doorway pulls you through.
   - **Pincer fire** (remix chambers only): from 16 s a second front creeps in from the exit side, one column per 1.7 s; it burns only while the counter beat is up, warned like the spikes, so it is crossed in the safe window.
   - **Hazards hurt everyone**: fire, pincer, your spikes, Hero spikes, Flame Jet, Lightning Rod, laser, lantern ring, tesla arc, saw and every shot also hurt monsters standing in them (1 damage, 0.6 s monster i-frames). Hazard kills count.
4. **Midway boss** after the pair at or past halfway: Hero phase 1, then he flees.
5. **Throne boss**: phase 2 (rings of counter-spikes), phase 3 (the throne room's floor falls; amber cracks warn). **The revenge scene** (owner 2026-12-10): he is on her throne, she slashes him out the window and sits down; Kaymuse retakes her throne; next cycle, next ranger.
   - **Both boss fights**: 9 of the pieces you placed this cycle (drawn weighted by cruelty) pop up in the arena, at least 3 tiles from the entry and the Hero; below half HP he chains a second Holy Dash, with its own full 0.6 s tell. You heal 1 heart at each boss door. Hero HP 32 / 44 (Red 40 / 55); your slash does 1 + 0.02 per Cruelty. 8 tries per boss fight (owner 10:48).
6. **Ending after Red**: beating the Red Ranger at the end of the loop (cycle 5, 10, ...) offers END HERE (final score, title) or GO ON (the multiverse rangers).
7. **The pact**: GO ON opens a demon's pact: "How should the Hero suffer next time?" Pick any of More Sidekicks for him / A hotter bonfire for him / Fewer hearts for him / Let him heal (the fight lasts longer). Each adds +0.25 to the score multiplier. The reveal: "Every one of those was for you, Your Darkness." They apply to you (one more Sidekick everywhere, fire 0.8× column time, one heart fewer, Hero HP 1.25×) on top of Brutal until a new run.
8. **Brutal** (multiverse loops): 3 hearts, no Soul Orbs, double HP for monsters and the Hero, faster everything, faster learning. Every hit keeps its 0.4 s tell and remix rooms their 0.5 s safe window.

## Sentai rangers and learning
One loop is Blue, Yellow, Green, Pink, Red. Red comes last and is the strongest: 1.25× Hero HP, Holy Dash gap 0.8×, and a double Flame Jet. The boss wears the ranger's colour.
- **Learning:** every hit you take in a climb is credited to what caused it (a counter or signature trap directly, or the source that moved, held or bewitched you within the last 1 s). Beating the ranger turns those hits into extra marbles in the next ranger's bags: cumulative, at most 4 extra each. Boss restarts keep the climb's hits; a continue keeps the marbles he had at the throne; a new run forgets everything.
- **Greed teaches the Hero**: at Lock & Arm every 15 Cruelty you placed (owner start 5, retuned for the 60 budget) adds 1 marble to the counter matching the piece type you spent most on (same cap); the card says "Greedy, aren't we? Your cruelty taught me: <counter> +N".
- Switches: CONFIG.FEATURES.rangers, learning, greed, multiverse.

### Five fights (owner 2026-12-10 15:24 "each ranger should be unique")
Switch `rangerFights`, values `CONFIG.RF`. Every move shows at least 0.4 s of warning. On his throne a ranger has 1.7x HP and moves come 1.4x as fast; any ranger speeds up in a long fight; her taken-back powers do half damage to rangers.
- **Blue, the Tide:** a wall of water crosses the room with one gap, and he surfs in the gap (stand where he surfs; a dash also goes through). Then he lies on the beach. Third move: three water jets. On his throne, or under half HP, the wave comes back.
- **Yellow, the Thief:** lightning marks on the floor; he steps out of the last one. Every third move a lash steals her strongest taken-back power; three hits and he drops the loot. With nothing to steal the lash costs a heart.
- **Green, the Gardener:** 5 s late to his own throne (his skeletons open the fight). Thorn rows through her tile; a flower heals him (20% of his HP at most) until she cuts the flower.
- **Pink, the Idol:** heart fans; splits into three, only the real one has a shadow. A slashed fake bursts into hearts; finding the real one stuns her. Spotlight (the Smite square) on the throne.
- **Red, the Protagonist:** keeps the Holy Dash, rings, Smite and Fan; every third move is Blue's wave; plot armour: beaten on his throne he gets up once (his last 20%).
- No guests: the midway boss and the throne are both that cycle's ranger (owner 2026-12-10 17:20 "blue should be blue. pink should not pop in").

## Pieces in the climb
Spike Grid (3×3, your beat) · Turret (fires straight on your beat) · Skeleton (wind-up cleave) · Tar (slow) · Soul Lantern (ring of ghost-fire on your beat) · Curse Glyph (3×3; next hit costs 2 hearts until you land a slash; its build-screen line speaks of the Hero, as the lie requires) · Wraith (drifts through walls, only hittable while solid, grab wind-up) · Bone Summoner (raises up to 3 weak skeletons) · Laser Tripwire (beam on your beat) · Tesla Coil (charge glow, then arc within 3 tiles) · Saw Rail (blade runs up to 5 tiles) · Sentry Drone (keeps distance, 3-shot bursts). Every hit has a tell of at least 0.4 s.

## Hero Counters (one per remix room, placed relative to the moved layout)
Bag per room: 4 base marbles + 1 per matching piece (spike/glyph/tesla→Inverted Spikes, turret/laser/drone→Prism, skeleton/wraith/summoner→Crusader, tar/lantern/saw→Gust) + 1 marble of this ranger's signature trap + learned and greed marbles. Inverted Spikes ring your pieces; Prism sits at the end of your line pieces and fires back; Zealot Crusader stands where your pieces cluster (2 blocked slashes break his shield); Gust pads launch you along the route into your pieces.

## Signature traps (owner 2026-12-01 21:20)
Each ranger's unique trap: a 5th counter only in his own bag, and always in both his boss fights. Blue Riptide Floor (strips that shove you back toward the entry), Yellow Lightning Rod (3×3 strike zones), Green Vine Snare (3×3 patches, walking 0.25×), Pink Charm Bubble (reverses controls 1.5 s; one slash pops it; respawns), Red Flame Jet (two columns of fire across the route, at 1/3 and 2/3 of it). Jet, Rod and Riptide work on the counter beat with the 0.5 s warning.

## Sidekicks and Imps
Sidekicks (Sentai minions, the ranger's colour): 2 per plain chamber, 3 per remix, 3 respawning in boss fights (owner 09:35); Shield Wall (blocks a gate, pushes on the counter beat), Grabber (half speed until slashed), Herder (shoves you toward your own hazards). Never damage, don't lock the exit. Imps (Kaymuse's own, hidden, free): 2 per chamber and boss fight; they turn on her; their hits count as her own creation. First sight of each kind is named in a banner (kid1).

## Take one back (owner 2026-12-10 14:55 prototype, 15:24 "do it")
After every trapped-again chamber a card offers up to three kinds of trap she built (that room's first). The one she takes is her power for the rest of the climb: kept on a boss retry, lost with a new climb or cycle. Level = how many of that trap she built, 3 at most, so a crueller dungeon arms her better. Switch `reclaim`, values `CONFIG.RECLAIM`.
Spike Grid: slashes stab the floor ahead. Turret: a small one follows and shoots. Skeleton: one fights for her. Tar: dashes leave puddles. Lantern: a shield eats one hit and burns the room. Glyph: every few slashes hit twice as hard. Wraith: dashes hurt and come back sooner. Summoner: kills send back skulls. Laser: a slash fires a beam every few seconds. Tesla: hits jump on. Saw: a blade circles her. Drone: swats a shot and sends one back.

## Rewards, death, score
Cruelty (player-placed only) raises Abyssal Slash damage and score. **3 hearts per climb, +1 at each boss door** (owner 07:37); Soul Orbs (chance 0.2) restore one. A chamber death ("Killed by your own creation" / "Killed by the Hero's remix") ends the run in cycle 1; rising again restores the locked build (kid1). Boss death restarts that fight at the boss door with full hearts, −500 (8 tries per fight). **The death card explains** (batch 8a): the fatal blow; what put you there; "Cursed: that hit cost 2 hearts" when it did; "Next time, <how to read that blow>"; and, on the chamber card only, "This climb you were hit by: ...". In cycle 1 the card is plain: killed by + tip + score (kid1). Switch: CONFIG.FEATURES.deathCard. Score per cycle: (cycle×1000 + Cruelty×250 + hearts×300 − 2/s − 500 per boss restart) × pact multiplier.
- **Continue (E4f, owner 2026-12-03 12:21-12:23):** a retaken throne saves a continue point at the next cycle's build. From then on a run-ending death offers **CONTINUE** (back to that build) or **NEW RUN**. A continue costs a quarter of the banked cruelty points, off the banked score and off those points; it is paid once the point is armed by Lock & Arm. Saved on the device (localStorage 'tgiootgy.cont') and offered on the title as "The pit remembers you.". NEW RUN, END HERE and the title after the end wipe it. Switch: CONFIG.FEATURES.cont; CONFIG.CONT_PENALTY 0.25.
- **No build after a death (owner 2026-12-10 10:29 "if fail, should not go back to building"):** every run-ending death offers **RISE AGAIN** (chamber 1 of the same dungeon, same cycle; past a retaken throne it costs what a continue costs) or **GIVE UP** (the title, everything wiped). CONTINUE / NEW RUN is left only on the title after a page reload, where the dungeon is not saved, so it opens that cycle's build. Switch: CONFIG.FEATURES.noRebuild.
- **The dungeon remembers (owner 2026-12-10):** a stain marks where she died (the last 8, until the title), and she remarks on one as she passes. Switch: ages.
- **Cruelty is the slash (owner 2026-12-10):** said only after the betrayal: her line on the first slash that lands in cycle 1, and "Slash x2.1" in the info box from the second build on. Switch: cruelBark.

## Balance targets (owner 2026-12-01 22:50; automatic check on 216 seeds since 2026-12-02 03:03)
Cycle 1, full-budget build (the bot spends about 56 of 60), per 12 runs: clears good 4-8, mid 2-6, weak 0-2; bosses a real wall (mid and weak 1+ restart per run, good sometimes); your pieces > 50% of chamber hits; Test on Hero full-build room 4+ hits.

## Escalation
Rooms cap at 6. Brutal (cycle 6+) ignores the 1.4× cap below. From cycle 3: one Mana Corruption per cycle (switched off). All escalation capped at 1.4×.

## Controls
- **Build** (owner 2026-12-03 23:27): room tabs; Kaymuse/Myst/Tech; tools 1-4 (keys 1-4), Pillar/Erase (5/6), categories (7/8/9). Left click or tap a tile; a press and its release must be on the same thing; right click does nothing. On touch the ghost sits exactly one tile above the finger and places on release; the finger's own tile is used when the tool acts on the piece under it (turn, erase), when the finger is on your piece and the tile above cannot take the tool, or when the tile above is not buildable floor (a wall, a doorway, the top row's outer wall). A touch the phone cancels does nothing. While her tutorial line is up, a tap on her text box only moves her on. Enter opens the LOCK & ARM window (while her line is up it only moves her on). Esc, P, Space and E do nothing on the build screen.
- **Windows** (Lock, Test, ending, continue): 1/2 or arrows pick, Enter / Space / E confirm, a tap on a button; Esc / P = back on the Lock and Test windows.
- **Climb** (owner 2026-12-02 23:12, 23:41): WASD/arrows or left-half stick; slash E, left click or SLASH; dash Space, Shift, K or DASH; P/Esc pause (tap, P or Esc resume).
- **Pact**: 1-4 or tap to pick, Enter or SEAL THE PACT.

## Switched off until the owner approves the loop
Nothing in play: throne phase 3 and Mana Corruption (from cycle 3) are on. Art, audio, Hero script, shaders/VFX later.

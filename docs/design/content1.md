# content1 design notes (2026-12-05, owner picked: Throne phase 3, Mana Corruption, Hero new moves)

OWNER DECISIONS 2026-12-05 22:0x: phase 3 = alternative B "Throne crumbles"; Mana Corruption picks your most-spent type;
Hero new moves = Smite + Fan throw. fx1 (hit-stop, trap flash): owner plays 2b1d5fa1 first, release held.

Team: designer drafts, critics question, producer trims. Nothing is built until the owner approves. Each feature gets a FEATURES switch
(phase3, manaCorruption, heroNewMoves already exist, off), its values in CONFIG, fairness checks (every hit has a tell of at least 0.4 s,
escalation capped at 1.4x) and a bot sweep (good / mid / weak still meet the balance targets).

## 1. Throne phase 3: "He becomes you"
- Trigger: the throne Hero's phase-2 HP hits 0. Instead of going out the window he stands up, says one snarky line, and fights on.
- Theme: recurrence (Nietzsche), the mirror (Evangelion's last episode). He copies HER moves: a slash (0.5 s wind-up glow,
  arc in front of him) and a dash (0.4 s crouch tell); his Holy Dash is gone. Your phase-2 counter-spike rings stay up.
- HP 16 (Red 20). One heart back at the start of phase 3? Critic: no, the boss door already heals 1; phase 3 is the wall.
- Tries: a death in phase 3 restarts at phase 3, not phase 1 (checkpoint before the major challenge, none inside it).
- Cost: 1 sprite set reuse (Hero sprite with her slash effect), 0 extra pools, about +4 drawImage (his slash arc).
- Alternative B: the throne room crumbles (warned 0.8 s per tile), survive 20 s or cut his last 16 HP.

## 2. Mana Corruption (GDD: from cycle 3, one per cycle, capped 1.4x)
- At the betrayal, the Hero corrupts the piece type you spent the most Cruelty on. The card says so: "Corrupted: your <piece> now
  answers to me too." (twist-safe: it is on the betrayal card, after Lock & Arm).
- What corruption does, by piece family (one trait, never stacked):
  - Spike Grid / Curse Glyph / Tesla: also fire on HIS counter beat (same tell as his spikes).
  - Turret / Laser / Drone: shots and beams 1.25x faster (cap 1.4x).
  - Skeleton / Wraith / Summoner: 1.4x HP.
  - Tar / Lantern / Saw: area or path +1 tile.
- Learning and greed stay as they are; Brutal keeps its own rules (corruption still one per cycle).
- Cost: logic only, 0 extra draws (a purple tint on corrupted pieces = a second sprite row, about 0 extra draws).

## 3. Hero new moves (both boss fights, unlocked by cycle)
- Smite (from cycle 2): a 3x3 holy square marked under her (0.6 s glow), then it strikes for 0.2 s. Mixed into his gap between dashes.
- Fan throw (from cycle 3): 3 light bolts in a 30-degree fan from his pooled shots; 0.5 s wind-up glow on his hands.
- Red gets both at once from his first fight in the loop; Brutal keeps the tells (0.4 s floor).
- Cost: shots pool already sized for bosses (check: pools keep their size); Smite square about +9 drawImage while up.

## Status
- c1 Mana Corruption BUILT 2026-12-05 (switch off until the owner plays it). Kinds as in docs/E4_LOG.md "c1": glyph and tesla moved to
  'area', laser to 'beat' (a glyph never fires; a tesla on both beats would charge almost always).
- c2 Hero new moves BUILT 2026-12-05 (FEATURES.heroNewMoves, off). c3 phase 3 "Throne crumbles" BUILT 2026-12-06 (FEATURES.phase3, off).
- Before any switch goes on by default: owner plays it; perf gate with the switches on (Red throne, phase 3); bot sweep past cycle 1.

## Order and gates
Mana Corruption first (logic only, smallest), then Hero new moves, then phase 3 (largest). Each one: design note -> prototype behind
its switch -> run.js + bot sweep + perf gate -> owner plays -> on by default only after the owner says so.

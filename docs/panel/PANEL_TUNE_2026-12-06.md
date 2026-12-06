# Panel: spikes over walls, and the content tune (2026-12-06 07:4x-09:0x)

Owner asked: "run panel on it". Build f3f5e080a2d3 (adds knobs only; defaults = today). All numbers: tests/balance.js, 216 seeds, full
build, bots good / mid / weak (tools/tune_runs.js; logs /tmp/tune1.log, /tmp/tune2.log). Targets (owner, cycle 1): clears per 12 good
4-8, mid 2-6, weak 0-2; boss restarts mid and weak >= 1. Bots now see every new hazard (bot2). Bots are not people: the panel treats a
miss as "harder for a careful player", not as proof of unfair.

Panel: Designer, Tech lead, QA, three players (P1 fresh phone player, P2 veteran, P3 the reporting player), one critic.

## 1. Spikes over walls

Placeable spike tiles of 897 empty ones (tools/probe_spike_taps.js): strict 170, walls allowed 673, needs 7 floor tiles 337.

| Candidate | good | mid | weak | mid restarts |
|---|---|---|---|---|
| shipped (strict 3x3) | 4.3 | 2.8 | 0.3 | 1.47 |
| S0 walls allowed, all patches | 2.9 | 1.2 | 0.2 | 0.73 |
| S1 + spike Cruelty 4 | 2.8 | 0.8 | 0.1 | 0.77 |
| S2 + needs 6 floor tiles | 2.8 | 0.8 | 0.2 | 0.74 |
| S4 + needs 7 floor tiles (corners only) | 2.8 | 1.1 | 0.1 | 0.81 |
| S5 your taps only (Hero strict) | 2.4 | 0.8 | 0.2 | 0.87 |
| S6 your taps only, 7 floor tiles | 1.9 | 0.8 | 0.2 | 0.93 |
| S3 tar / glyph only (spikes strict) | 4.1 | 1.8 | 0.1 | 1.67 |

- Designer: every wall-overlapping spike variant breaks cycle 1 (good under 3, mid near 1). Keeping the Hero strict did not help (S5),
  so the cause is your own spikes: a 3x3 on a 1-2 wide corridor covers every crossing, and every crossing becomes a beat test. The
  dungeon gets much harsher, which is not what the player asked for; they asked to understand where a spike goes.
- QA: Cruelty 4 changed nothing because the bot's build plan buys the same pieces; cost is not measured by this bot. Not proven.
- P3 (reporter): "I didn't know it needed 3x3." A message that says so, plus seeing the 3x3 where I tapped, would have been enough.
- P1: on a phone there is no hover; the refused tap must show WHERE the patch would go.
- P2: corridor spikes would be fun as a rare power move, not the default.
- Critic: the theme is that the game is out to get YOU (Kaymuse), not that the build screen is. Refusals must read as rules, not bugs.
- Verdict: do not turn walls on. Instead: (a) say the rule: "A Spike Grid needs 3x3 open floor" (Tar, Glyph the same); (b) on a refused
  tap, flash a grey 3x3 outline where the patch would sit for 0.6 s (touch and mouse). No balance change. Second choice: S3 (tar / glyph
  over walls, spikes strict): good 4.1 passes, mid 1.8 just under 2.

## 2. Content tune

| Candidate | cycle | good | mid | weak |
|---|---|---|---|---|
| shipped | 1 | 4.3 | 2.8 | 0.3 |
| K0 content on | 1 | 3.7 | 2.7 | 0.2 |
| K1 content on, phase-3 HP 12 | 1 | 4.1 | 2.7 | 0.2 |
| K2 content on, survive 15 s | 1 | 3.9 | 2.7 | 0.2 |
| K3 content on, phase 3 from cycle 2 | 1 | 4.3 | 2.8 | 0.3 |
| shipped | 2 | 4.6 | 1.5 | 0.2 |
| K0 content on | 2 | 2.3 | 0.6 | 0 |
| K4 Smite only (+ corruption, off until 3) | 2 | 2.5 | 0.8 | 0 |
| K5 phase 3 only | 2 | 4.3 | 1.3 | 0.1 |
| K6 content on, HP 12 | 2 | 2.3 | 0.7 | 0 |
| K7 content on, HP 12, Smite every 7 s | 2 | 3.2 | 0.7 | 0.1 |
| K8 content on, HP 12, Smite from cycle 3 | 2 | 4.4 | 1.3 | 0.2 |
| shipped | 3 | 3.9 | 1.6 | 0.1 |
| K9 content on, HP 12, Smite from 3 | 3 | 2.0 | 0.4 | 0 |
| K10 HP 12, Smite from 4, Fan from 5 (corruption + phase 3) | 3 | 2.9 | 1.1 | 0.2 |
| shipped | 4 | 5.1 | 2.0 | 0.4 |
| K11 HP 12, Smite from 4, Fan from 5 | 4 | 2.9 | 1.8 | 0 |

- Designer: of your two options, HP 12 is the one: cycle 1 passes (4.1 / 2.7 / 0.2) and players meet the crumbling throne at the first
  throne. "Phase 3 from cycle 2" also passes cycle 1 but only because players never see it there.
- Designer: the real wall is not phase 3. Phase 3 alone costs little (cycle 2: good 4.3 vs 4.6). The Smite costs most (cycle 2 good 4.6
  -> 2.5); Mana Corruption costs about one clear at cycle 3 (K10: 2.9 vs 3.9). Everything together at cycle 3 halves clears (2.0 vs 3.9).
  The GDD wants small steps, capped about 1.4x.
- Tech lead / QA: perf gate with the switches on, and the drawing of Smite / holes on phone, are still not run.
- P2: the Smite is fair (0.6 s gold frame) but every 4 s on top of Holy Dash is too much. P1: the fan and the smite together read as
  noise on a small screen. Critic: one new cruelty per Hero, each named on its banner, fits "the game learns you".
- Verdict: turn on phase 3 with HP 12 now. Hold Smite, Fan and Corruption (switches stay off) for one softer pass: one new thing per
  ranger, Smite every 7 s and from cycle 3, Fan for Red only, corruption x1.2 / x1.15 instead of x1.4 / x1.25. Measure again, then you play.

## Not run
Perf gate with content on (phase 3 at Red), phone checks of the new drawing, a human play of corridor spikes.

## Follow-up after the owner's picks (2026-12-06 10:xx, build 86b015cd)
Owner picked: message + 3x3 outline; phase 3 on (HP 12) and the softer pass. Softer pass measured (switches on):

| cycle | today (phase 3 on) good / mid | softer content on good / mid |
|---|---|---|
| 2 | 4.4 / 1.3 | 4.4 / 1.3 |
| 3 | 3.9 / 1.5 | 2.7 / 1.0 |
| 4 | 5.1 / 2.0 | 4.1 / 1.6 |

- Designer: cycle 3 still gets two new things at once (Smite and Corruption both from 3). Next step if wanted: Smite from 4, measure.

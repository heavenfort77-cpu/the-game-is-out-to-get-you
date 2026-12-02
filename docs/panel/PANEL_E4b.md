# Panel review: E4a climb art + E4b build screen, HUD/UI, pixelfx (build dfc4e867)

How this was played: real build at file://, Chrome via Playwright, every browser under flock and closed after use. Desktop 1280x720 (mouse and keyboard). Phone landscape 844x390 (hasTouch, isMobile, DPR 3; CDP multi-touch). 0 page errors in 8 runs.
Method notes: the desktop climb was driven by a script that only pressed arrow keys toward the exit (using the game's distance field), pressed J when an enemy was within 40 px, and sometimes pressed K. That is a bot, not a skilled human.
State-jumped shots: g1_boss1_*, g1_boss2_* (G.ci set, then core.goNext('next')). Slowed but otherwise played: g03/g04 (timeScale 0.25), p10/p11 (timeScale 0.3). Everything else was played from the title screen.

## 1. Verdict: SHIP WITH NOTES

## 2. Findings
Blockers: none found.

Majors
- M1 (mid-skill, phone, fresh): the "The Hero rearranged your room." banner is an opaque band from logical y 88 to 114, shown for 2.2 s. It hides Kaymuse's spawn point (measured player y 112) and both door rows. Enemies keep moving under it (measured 37 px per 0.2 s while bannerT > 0). It appears on every plain and remix chamber (8 of 10). Shots: g01_chamber1_banner_covers_player.png vs g02_chamber1_after_banner.png, f200_chamber_plain.png, p08_climb_phone_banner.png. No hit was taken during the banner in the measured run (hearts stayed at 3), so this is not a blocker. Still, it uses up reaction time next to the bonfire front: a heart was lost at about 3.6 s while standing at spawn (g03).
- M2 (fresh): nothing on screen tells a new player how to turn a piece. The red-piece message says "Move or turn them." (d07_build_lock_try.png), but the help line is switched off in E4b. Tapping the same piece again turns it, but this was only found from the code (placeAt).
- M3 (fresh): clicking a wall tile gives "Keep the doorways clear." (s3 log, wall tile -> msgArea). That message is wrong for a wall and sent the fresh player hunting for doorways.

Minors
- m1 (fresh): TEST ON HERO stays lit while a red piece exists. Clicking it does nothing except repeat the red message (d08_test_hero_a.png: the state stayed 'build'). LOCK & ARM greys out correctly (d06/d07).
- m2 (art): a column of 3 identical stacked heads turns blue or gold and can't be identified (g01, g02, p10). It is likely the Blue Ranger's Shield Wall sidekick (code: SIDE_HOME[0]='wall'). This was not confirmed at runtime.
- m3 (art): the midway boss arena fills with white square particles that look like bullets (g1_boss1_statejump_b.png). The throne room is very busy with ring borders, grates, turrets and drones (g1_boss2_statejump_a.png).
- m4 (art): the cards (betrayal, test result, death, rotate) use a smooth system monospace font. The build UI, HUD and banner use the pixel font (f03_after_lock.png vs d02_build_start.png).
- m5 (tone): on the betrayal card the yellow roll-call line comes before the line that sets the scene (f03_after_lock.png, p07_betrayal_phone.png).
- m6 (phone): the "Kaymuse" category label fills its tab edge to edge (p02_build_phone.png), although the uiFit hook reports bad=[]. The stick ring and the DASH/SLASH discs cover the bottom corners of the room (p10).

Checks that passed
- Touch targets on phone (CSS px, scale 1.875), all at least 44: tabs 75x45, categories 48.8x45, tools 183.8x45, pillar/erase 90x45, lock 183.8x48.8, test 187.5x56.3, pause 56.3x48.8, slash/dash hit areas 105x105.
- On touch, the ghost piece floats above the finger and the piece is placed there (p03 -> cruelty 3).
- Pressing stick + DASH and stick + SLASH together both register (s7: dashT 0.11, slashT > 0).
- pixelfx counts: slash burst 80 (desktop); slash press flash 79 and dash press flash 10 (phone).

## 3. Panel (scores: fun / readability / fairness / tone)
- Fresh player: 6/5/6/8. The build screen looks good (d02). Learning to place and turn pieces was trial and error, and I lost track of myself under the banner (g01).
- Mid-skill roguelite player: 7/6/6/7. Slash and dash feel and read well (g03, g04). The 2.2 s blind spawn next to the fire front is the main complaint, and the boss arena is cluttered (g1_boss1_b).
- Phone-only player: 6/6/6/7. All targets are 45 px or more. Placing with the lifted ghost works (p03). The button flashes read well (p10, p11). The controls cover the room corners.
- Game-feel / art critic: 7/6/6/7. The climb art is cohesive and the slash crescent and dash afterimage are good (g03, g04). The two fonts clash, the stacked sidekick can't be read, and the throne room is noisy.
- Jam-theme / tone critic: 6/7/6/8. The snark lands: "Not a scratch. He is laughing at you." (e06), "Your imps don't recognise you without the crown." (f03), "KILLED BY YOUR OWN CREATION" (f100). There is no Evangelion or Dazai beat in this scope beyond the betrayal; that is expected, since intro and ending are later batches.

## 4. Fresh player's stuck points
1. The first placement, next to the door, was rejected: "Keep the doorways clear." (d03).
2. A wall tile also said "Keep the doorways clear." (M3).
3. A red piece said "Move or turn them", with no hint of how to turn it (M2, d07).
4. Clicking TEST ON HERO with a red piece did nothing visible (m1, d08).
5. At the start of the climb Kaymuse was hidden under the banner (M1, g01). The run died in chamber 1 to the Skeleton Guard (3 hits from her own creations), as shown on the death card (f100). The climb keys appear nowhere on screen; the tutorial is a later batch, so this is noted, not marked as missing.

## 5. Shots to look at first
- /home/claude/panel/shots/g01_chamber1_banner_covers_player.png
- /home/claude/panel/shots/d07_build_lock_try.png
- /home/claude/panel/shots/p10_slash_button_flash_mid.png
- /home/claude/panel/shots/g1_boss1_statejump_b.png
- /home/claude/panel/shots/f03_after_lock.png

# cards1: cards to scenes, batches A and B (session 2026-12-13 21:00, owner 20:55 "follow what panel say")

Plan: claude/CARDS_TO_SCENES_PLAN_2026-12-13.md. Branch why1, one writer. Backup builds/e4b/game_before_cards1.html.

## Design (one decision for all 14 spots)
The card logic stays as it is: G.state 'card'/'over', cardNext, choiceKind, goNext, keys, buttons, taps, Esc. Only how a card is
played changes: core stageOf() names it, the shell draws it.
- place (FEATURES.inPlace, batch A): Lock confirm, Test confirm, test result. The build screen as it was, a message box (gold rim,
  PLACE in CONFIG) with the lines and the same two buttons over it. No dark screen.
- pit (cardScenes): death, boss retry, rise again, continue (also the title's resume). Throne room; she climbs out of the floor grate
  (STAGE.CLIMB), steps right. On a choice she walks: left onto the grate = the left button (RISE AGAIN / CONTINUE), out right = the
  right one (GIVE UP / NEW RUN). The left/right arrows already picked left/right buttons, so walking and keys agree.
- end (cardScenes): GO ON / END HERE. She sits, stands left of the throne; out left = GO ON, back to the throne = END HERE.
- throne (cardScenes): victory, pact result, the ending's score. She sits on the throne, the lines as a caption under it.
- fled (fleeBanner): the mid boss's flee line is a banner in his chamber for FLEE.T s (nothing hurts her, his shots go), then the
  next chamber. No card.
- The caption and buttons are one cached layer (uiCard, transparent), redrawn only when the card changes; per frame: room picture,
  layer, her sprite (3 draws). wantDraw keeps pit and end live (keep3 lesson).
- Every switch off = the old card. No art loaded = the old card.

## Spots that need no change (proof)
- 4 no-fill: lockBuild shows it and starts the ambush scene in the same call (G.scene >= 0 before any draw); with taunts on, the scene
  ends straight into the climb. Its line is the T_NOFILL taunt in chamber 1. Check A4.
- 5 betrayal lines, 6 card queue: with taunts on (shipped), lockFinish leaves no lines under the scene (lines = [] when underScene),
  so no card shows. They show only when the scene files fail to load (fallback).

## Waits for art approval (stay cards)
- 12 pact (four floor tiles), 13 take (pieces on the map table), keep's map table: samples in art/cards1/out.

## Premortem
Tests read card state: unchanged logic. Frozen picture: wantDraw. Transparent layer over GL: NormalBlending, non-premultiplied (as
sprites). Allocation in frame code: run.js static scan. Missing art: fallback. Rotate: drawn before state. Context loss: no new
textures. A flee death: hurt() off while fleeT > 0, fleeT reset in setupRoom.

## Not done in this batch
- The mid boss "runs off": he vanishes as before (the hero figure draws only while hero.on; a fleeing figure needs its own draw path).
- Browser checks: no browser runs on this machine (Chromium download refused by the network); they need a CI run.

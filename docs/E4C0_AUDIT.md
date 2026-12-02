# E4C0 performance audit (read-only, before E4c)

Game: /home/claude/work/e4b/thronefall.html, sha256 80a6664b241f (unchanged before and after the audit).
Runner: 2-core Linux box, Chrome 158 headless, software raster, Playwright 1.63. Every browser ran under `flock /home/claude/heavy.lock`, one at a time.
Because this is a software-raster runner, draw counts, frame counts and determinism are exact. The ms/s figures only compare options on this machine. They are not phone numbers (rule 25).
Scripts and raw results are in /tmp/e4c0/:
- inst.js: counters
- journey.js: the full journey
- an.js: summary
- det.js: 60 vs 30 determinism
- alloc.js: heap sampling
- bench.js: synthetic layer and backing-store proxy
- out_*.json: raw data

## How the journey was driven
The journey ran front to back in one page:
- title → build (real taps placing spikes and turrets, real pointer hover; on phone, CDP touch drags) → Test on Hero → test-end card → Lock → betrayal card → plain → remix → pause → boss1 → boss2 → victory card → cycle 2 build → lock → plain → death card → restart build → lock → plain (new run, same page).
- Desktop: 1920x1080, dpr 1. Phone: 844x390, dpr 3, isMobile, touch. Both run with k = 4, so the backing store is 1664x832.

Real input was used for title, build taps and hover, Test, Lock, card confirm (Enter or tap) and pause (P or the pause button).
State jumps used the `window.__game` hooks:
- `core.placeAt(..,'erase')` removed red pieces before Test and Lock.
- `goNext('next')` jumped to remix, boss1 and boss2.
- `player.inv = 99` was set during the boss windows.
- Victory: Hero hp set to 0.001 with Kaymuse placed next to him and slashing.
- Death: hearts = 1, i-frames 0, Kaymuse placed on spike tiles.
- The bot from tests/bot.js played the rooms.
- Hidden tab: faked `document.hidden` and dispatched one visibilitychange event, because headless cannot hide a tab.

Runs:
- out_desktop_count_60 and out_phone_count_60: counters.
- out_phone_time_60_a, out_phone_time_60, out_phone_time_30_a, out_phone_time_30: timing, with no counters.
- det.js: determinism.
- alloc.js: allocation.
- bench.js: proxy benchmark.

## Measured before (per drawn frame, main canvas; phone run, desktop in brackets where it differs)

| scene | draws/s | drawImage | fillRect | fillText | state sets (redundant) | frames identical to the previous one |
|---|---|---|---|---|---|---|
| title | 60 | 0 | 1 | 4 | 11 (6) | 307/308 |
| build idle | 60 | 2 (full-screen) | 0 | 0 | 2 (2) | 903/917 |
| build hover | 60 | 2, plus 1631 [2334] offscreen ops per rebuild | 0 | 0 | 2 (2) | 99% |
| test | 60 | 21 [16] | 3 | 0 | 5 (2) | 8% |
| cards (test, betrayal, victory, death) | 60 | 0 | 1 | 4-12, including `fillText('')` for blank lines | 11-27 (7-23) | 99-100% |
| plain / remix | 60 | 28 / 30 [24 / 22] | 3 | 0 | 5 (2) | 0% |
| paused | 60 | 34 [14] | 3 | 0 | 6 (2) | 253/254 (100%) |
| boss1 | 60 | 36 [44] | 11 | 0 | 13 (6) | 0-1% |
| boss2 (heaviest) | 60 | 88 [94] | 11 | 0 | 14 (6) | 0% |

Other per-frame measurements:
- measureText: 0 per frame.
- filter, globalAlpha, imageSmoothingEnabled, save and restore: 0 per frame on the main canvas, except globalAlpha for wraiths.
- setTransform: 1 per frame.
- Atlas switches per frame: 8-12 in rooms (boss2: 94 draws, 8 switches).
- Canvases, Images and ImageData created inside game frames: 0 in every run. All 33 canvases and 12 Images were made at load.

Static content drawn every frame, unchanged between frames (ops seen in at least 95% of a scene's frames):
- **Title:** the full-screen fillRect and the same 4 fillText lines.
- **Cards:** the full-screen fillRect and every card line, including empty strings.
- **Build:** canvas#22 (uiB, 416x208) and the beat canvas (uiP), both full-screen.
- **Rooms:**
  - HUD background fillRect(0,0,416,16), fully covered by the uiH blit (L3265).
  - Room layer canvas#1 (416x192).
  - HUD canvas#25.
  - 3 heart blits.
  - 2 dash-bar fills (static when not dashing).
  - On phone: stick ring, knob, SLASH disc and DASH disc (4 blits).
  - On bosses: 3 Hero-bar separator fills (L3783).
- **Paused:** all 37 ops of the room frame, repeated identically.

Already cached (no change needed): the room floor and walls (off layer, rebuilt only when room.version changes), the HUD text (uiH), the banner, the pause band and the touch discs (uiBtn).

## Frame rate: how the loop draws now
- The rAF loop (L3807-3827) calls render every vsync in every state: title, cards, build, paused and rooms all draw at 60/s.
- Hidden tab: the browser stops rAF, so there are 0 draws. visibilitychange (L3019) pauses only in `room` state. With dt clamped to 0.05 there is no catch-up burst.
- Determinism (det.js): seeded Math.random, the mid-skill bot driving every logic step, frames pumped by hand.
  - After 7200 steps (120 s of game time: title → build → cards → rooms → boss2), the full state snapshot is identical at 60 fps and 30 fps. That covers state, room, room.t, Kaymuse, hearts, Hero, enemies, shots and stats.
  - 60 vs 60 repeat is also identical. Drawing at 30 does not change gameplay.

### Frame-rate option table (phone 844x390 dpr 3, main-thread ms per second, CDP TaskDuration, mean of 2 runs per rate)

"Frozen" means no redraw at all (rAF kept running, game frame skipped). That is what render-only-on-change would cost on that screen. The noise column is the gap between the two 60-fps runs. A saving inside the noise is not proven.

| window | 60 fps | 30 fps | saved by 30 | noise (60 vs 60) | frozen (no redraw) |
|---|---|---|---|---|---|
| title | 158 | 104 | 54 | 78 (not proven) | 100 |
| build idle | 246 | 169 | 77 | 62 | 83 |
| build hover | 285 | 184 | 102 | 37 | - |
| test | 213 | 156 | 57 | 5 | - |
| betrayal card | 160 | 112 | 49 | 8 | - |
| victory card | 156 | 123 | 33 | 12 | - |
| death card | 158 | 145 | 13 (not proven) | 22 | 95 |
| paused | 244 | 168 | 76 | 37 | 79 |
| plain | 244 | 177 | 67 | 63 | - |
| remix | 228 | 173 | 55 | 26 | - |
| boss1 | 246 | 178 | 67 | 11 | - |
| boss2 (heaviest) | 261 | 193 | 68 | 11 | - |
| plain, run 2 / run 3 | 239 / 245 | 136 / 158 | 103 / 88 | 22 / 25 | - |

Synthetic proxy (bench.js, same phone viewport, 30 sprites per frame, 2 reps). It only isolates the backing-store size:
- k=4 full room blit: 265 / 350 ms/s.
- Static background canvas under a transparent sprite canvas: 238 / 309.
- 1x backing store scaled by CSS: 56 / 79.
- No drawing: 22 / 30.

Visible cost of a 30 fps cap:
- Motion is drawn at 30 steps.
- The 12 Hz blink tells (spikes, jets, wraith flicker, i-frame blink) sample unevenly: 2 or 3 frames instead of 5 and 5.
- The touch stick is read once per 2 logic steps, adding about 17 ms of input latency.

No cost on these:
- After-images: GHOST_EVERY 0.033 already gives one every 2nd frame at 60.
- pixelfx rows: authored at 30 fps.
- Gameplay: identical.

Per rule 31, the cap should be chosen by measured frame time, not by touch.

## Long frames and warm-up
- **Long frames:** 0 game frames over 50 ms (vsync gap or callback) in 6 journeys. The longest callbacks were:
  - 13.7 ms: a build placement rebuild.
  - 12.9 ms: the first build frame.
  - 4.9-5.5 ms: room entry.
- **LoAF:** one long animation frame (51 ms, blocking 0, no script attributed), on the static betrayal card (out_phone_count_60, t=34675). It is a render-side dropped vsync and was not attributable further here.
- **GC (heap drops):** 71 in the 60-fps run, none coinciding with a frame over 50 ms.
- **Allocation (alloc.js):**
  - 5-11 KB/s on title, build and cards.
  - 23 KB/s paused.
  - 200 KB/s in plain and 254 KB/s in boss2. Top functions: drawFigure L3616, moveBox L870, artHazards L3488, artHero L3644, updateEnemies L2075. This is number boxing; there is no `new` in that source.

Warm-up inventory:

| item | loaded | decoded and drawn once before first use? | first main-canvas draw (phone run) |
|---|---|---|---|
| 8 art atlases (tiles_a/b/c, fire, floor, sprites, sprites_fx, figures_baked) | at start (L2430) | yes, into a 1x1 scratch canvas (warmArt L2466). Decode proven; upload to the main canvas NOT proven. | first Test frame (tiles_b, tiles_c, sprites), first plain frame (tiles_a, figures_baked), first fire (fire), boss1 (sprites_fx) |
| font_ark10, ui_atlas, fx_atlas | at start (L2513) | yes, 1x1 scratch (uiWarm L2611) | first Test frame (ui_atlas), boss1 (fx_atlas) |
| font tint rows (fontTint) | at uiReady; 10+ colours pre-tinted (L2590) | yes (L2614). New colours are tinted at event time (uiTxtRow L2617); none happened on this journey. | never drawn directly |
| pixelfx sheet and mirrored slash row (canvas 1638x282) | at start (L2527) | yes, 1x1 scratch (L2564) | first slash in plain |
| uiB, uiP x2 (build) | canvases at uiReady, content lazy | NO: built on the first build frame (12.9 ms callback) | build frame 1 |
| room layer `off`, uiH, uiBan | content built on the first frame of each room | NO: built in the room's first frame (4.9-5.5 ms) | each room entry |
| uiPau, uiBtn discs | at uiReady | content yes, first draw lazy | first pause, first room |
| title and card font | system `8px monospace` | nothing to load | - |
| audio | none in this build | - | - |

## Rule check
| rule | result |
|---|---|
| dt clamped about 0.05 | PASS: MAX_DT 0.05 (L32), clamp at L3813 |
| pause when hidden | PASS in effect. visibilitychange L3019-3022 pauses in `room` (fake event: paused false → true); rAF stops in hidden tabs. Test state is not paused, but nothing runs while rAF is stopped. |
| nothing renders behind an opaque card or menu | PASS: title and cards draw only the card. The pause band is a 30 px band, not opaque full-screen. |
| end screens freeze the simulation | PASS: over and victory only advance cardT (L1788-1792) |
| pause gives dt 0 | PASS for logic (L1779 returns before any time update). FAIL against "nothing runs while paused": render continues at 60/s with identical frames (34 drawImage per frame). |
| no allocations, DOM, name lookups or traversals per frame | PASS by static scan of the 3 /*FRAME*/ regions. The only hits are `ctx.font` and `textBaseline` set every frame (L3207-3208, redundant 7158/7158 frames). Runtime: 0 canvases, Images or ImageData per frame. Heap sampling shows 200-254 KB/s of number boxing in rooms (minor). |

## ONE fix list (E4c)
LOOK marks an item that changes the look; the owner decides those from the options with measured gains. Every other item draws the same pixels.

1. **Render only on change for static screens** (title, cards, build idle, pause).
   - Cause:
     - 99-100% of frames are identical (title 307/308, build 903/917, paused 253/254, cards 99-100%) yet are redrawn at 60/s.
     - Phone ms/s compared with no redraw: build idle 246 vs 83, paused 244 vs 79, death card 158 vs 95, title 158 vs 100. Title is inside the noise of 78.
   - Proposed removal: a render key in the shell, compared each frame; skip render() when the key is unchanged; logic steps keep running. The key covers:
     - state, G.uiVersion, paused
     - cardT >= CARD_MIN (the "tap" line)
     - build beat phase (`uiS.beat < BEAT*BEAT_ON`), G.hc/G.hr, k
     - touch stick and press-flash state
     - fatal and rotateNeeded
   - Force a redraw on resize (canvas.width resets the canvas), on contextrestored, and on visibilitychange back to visible.
   - Proof: a check that counts `__game.stats.frames` over 3 s of game time in title, card, build idle and paused, expecting at most (beat flips + 2). Also a screenshot pixel diff of 0 against the current build on each of those screens. Premortem items: resize, orientation and rotate band, context loss and restore, tab hidden, new run in the same page.
2. **Build screen: one blit instead of two, and a smaller hover rebuild.**
   - Cause:
     - Per frame: 2 full-screen blits (uiB plus uiP[beat], L3742-3743).
     - Per hover or placement: 1631-2334 offscreen ops on average, up to 4821-5226. Callback 2.0-3.3 ms on average, up to 7.7-11.5 ms on this desktop-class runner; a phone is probably several times slower (guess).
     - refreshPreviewUi (L2832) clears and redraws both full W x H beat canvases, redraws the 35-cell mini grid twice and runs core.placeAt plus erase (uiGhostDir L2825) on every new hover tile. refreshBuildUi (L2751) redraws the whole screen on every uiVersion change.
   - Proposed removal:
     - Compose uiB and uiP[ph] into 2 final canvases when either changes; per frame (with item 1, only on change) draw 1 blit.
     - Cache the mini grid per tool and phase.
     - Clear and redraw only the previous and new ghost and threat bounding rect.
     - Split refreshBuildUi into panel (tool or category changes) and grid (placement).
   - Proof: an ops-per-rebuild counter (inst.js) under 300 per hover change, a worst-callback gate, and a pixel diff of 0 against the current build screen for a scripted hover and placement path.
3. **Room HUD and touch overlay grouped into their caches.**
   - Cause: in every room frame these are static:
     - fillRect(0,0,416,16) fully overdrawn by uiH (L3265 with the UI on).
     - 3 heart blits (L3771).
     - 2 dash-bar fills while the cooldown is 0 (L3773).
     - 3 Hero-bar separator fills on bosses (L3783).
     - On phone, the ring, knob and 2 discs (L3794-3798): 4 blits at rest.
   - That is 6-12 static ops in every room frame.
   - Proposed removal:
     - Skip the HUD fillRect when uiS.on.
     - Bake hearts and bar separators into uiH, with hearts added to hud.key.
     - Draw the dash fill only while dashCd > 0.
     - Cache "ring, knob at rest, 2 discs" as one touch-layer canvas, drawn as 1 blit; draw the live pieces only while the stick is held or a flash is playing.
   - Proof: the inst.js static-ops list for room scenes drops from 12 to 3 or fewer; pixel diff 0 on plain, boss1 and phone touch screenshots.
4. **Cards and title text pre-rendered once per card.**
   - Cause: 4-12 fillText per frame on the same lines (drawTitle L3219, drawCard L3226), including fillText('') for blank lines. Text state sets are 17-23 redundant per frame.
   - Proposed removal: draw each card once into a cached canvas at the current k when showCard or uiVersion changes, skip empty lines, then 1 blit (or none, with item 1).
   - Proof: fillText per frame = 0 on cards; pixel diff 0.
   - Option, LOOK: render cards with the existing pixel font atlas instead of system monospace. The gain is the same; it is a look change.
5. **Redundant context state.**
   - Cause: `ctx.font` and `ctx.textBaseline` are set on every frame (L3207-3208; 7158/7158 frames, always the same value). textAlign and fillStyle are re-set for every txt() and R() call (rooms: 2 of 5-6 sets redundant; cards: 17-23 of 21-27).
   - Proposed removal: set font and baseline in resize() after canvas.width; in R() and txt(), skip the assignment when the colour or alignment is unchanged (a cached last value).
   - Proof: the inst.js `red` count is 0 on title, cards and rooms.
6. **Warm-up into the canvas that draws.**
   - Cause: every atlas and the pfx sheet is warmed only into a 1x1 scratch canvas (L2466-2471, L2611-2615, L2564). First draws on the main canvas land on play frames: first Test frame, first plain frame, first slash, first fire, boss1. Decode is proven (0 frames over 50 ms); GPU upload is not proven on a software runner.
   - Proposed removal: on the title's first frame, draw each art, UI and pfx image and each cached canvas (off, uiB, uiP, uiH, uiBan, uiPau, uiBtn) once at 1x1 into the main ctx, then paint the title over it in the same frame.
   - Proof:
     - A read-only hook lists the frame of each image's first main-canvas draw; all must be the title frame.
     - A real-GPU (macOS runner) worst frame under 20 ms on the first Test, plain, slash and boss1 frames.
7. **Lazy layer builds made smaller and spread.**
   - Cause: the build layers are built on the first build frame (12.9 ms callback), and the room layer plus HUD on each room's first frame (4.9-5.5 ms).
   - Proposed removal:
     - Build uiB and uiP during the title, time-sliced (title is static).
     - Build the next chamber's room layer a few rows per frame while the card before it is up. Today the card is static and cheap; with item 1 it costs about nothing.
   - This spreads the work rather than moving it (Part 3, performance).
   - Proof: worst callback on the first build frame and on room entry under 4 ms on this runner, and under 20 ms on a real phone.
8. **Frame-rate cap option (LOOK).**
   - Cause: rooms on phone cost 228-261 ms/s at 60 and 156-193 at 30; 55-103 ms/s saved, inside the noise for plain run 1. Logic is fixed-step and det.js shows identical state.
   - Proposed removal: in frame(), keep the logic steps every vsync and call render only every 2nd vsync when a measured p95 frame time stays above 20 ms for 2 s, or by a CONFIG switch. Read the touch stick every vsync, not only on drawn frames, so input latency does not grow.
   - Proof: the det.js check (60 vs 30 snapshot identical after 7200 steps) plus an fps gate on a real phone.
   - Owner decides: smoothness and blink evenness against the saving.
9. **Backing-store size option (LOOK, text only).**
   - Cause: k = ceil(cssScale x dpr) is capped at 4 (L2947), giving a 1664x832 canvas on both phone and desktop. In the proxy, a 1x backing store cuts main-thread cost from 265-350 to 56-79 ms/s; a static background canvas only reaches 238-309.
   - Proposed removal: CONFIG option to draw at k=1 or k=2 and let CSS `image-rendering:pixelated` (already set) scale it up.
   - Sprites and tiles are drawn at integer logical positions, so they look the same. The system-monospace title and card text would become blocky; item 4's pixel-font option removes that difference.
   - Proof: pixel diff on rooms and build at play size, and a real-phone fps gate.
10. **Room allocation (low priority, no look change).**
    - Cause: 200-254 KB/s of sampled allocation in rooms (drawFigure L3616, moveBox L870, artHazards L3488, artHero L3644, updateEnemies L2075: double boxing). It causes minor GCs about every second. No frame over 50 ms on this runner.
    - Proposed removal: only if a phone profile shows GC in a long frame. Then keep hot doubles in typed arrays or Smi-friendly fields.
    - Proof: alloc.js gate under 50 KB/s in boss2.

Not proposed (measured, not worth it): re-ordering draws by atlas. Rooms already have 8-12 source switches per 22-94 draws, and changing the order would break depth order.

## Side finding (not performance, phone only)
On touch, tapping the TEST ON HERO button at its centre does nothing. liftY (L2983) lifts every touch below the grid's top edge and left of its right edge by TOUCH_LIFT 18 (L373). The button sits at y 171-201 (L1060), so only its bottom 12 px respond. This reproduced in both phone runs ("TEST centre tap missed" in the run log); a tap at y=197 worked.

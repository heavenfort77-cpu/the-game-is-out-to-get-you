# b2 notes (2026-12-07/08)
- Light pool + foot shadow in index.html 9b17e9dc (owner 22:01 "do point 5"). Perf gate 24/24 with it on; frame cost while walking
  (tools/b2/light_cost.js, same page on/off): desktop median 0.20 -> 0.50, p95 0.40 -> 1.10 ms; phone 0.20 -> 0.60, p95 0.50 -> 1.20 ms.
- Foot shadow (FOOT 16 x 5, as approved) is hidden under Kaymuse's robe (wider than 16 px); visible under the Hero, imps, skeletons.
- run.js 88/89 (the accepted balance target), browser.js 146/147 (docs/b2/browser_9b17e9dc.txt).
- The 1 browser fail, OPEN, pre-existing: fire2 "draw calls at most sprite fire + 1". Cause: the shader fire is its own material, so it
  splits the sprite batch: +1 when no sprite-atlas draw follows it in the frame, +2 when one does (exit, turrets, lanterns, figures).
  Fails on b7d9ebe9 (b1 build) too: 1 of 3 runs as is; 2 of 3 with time frozen and enemies off. Not changed (rule 18). Owner decision:
  accept +2 (a looser check), or GLX merges sprite quads that do not overlap the fire into the earlier run (same pixels, new code).

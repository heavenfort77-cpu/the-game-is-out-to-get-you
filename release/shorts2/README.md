# Shorts2 (2026-12-05, owner 13:19 "a few: 1 with twist reveal, 1 with twist hidden, 1 where image and caption follow the song")
After the first Short's analytics (1,045 views, 94% Shorts feed, 30% stayed, 0:10 average of 0:31): motion from frame 1, montage cut
to 6 s or less, no still title or end card, loops back to its opener.
- A (twist hidden), 15.0 s: Test on Hero hits 2 s before the drop of "Smile for the Spikes", montage 2x on the drop, the test,
  "He deserves it." / "Probably." / "Play it on itch.io". Only pre-lock footage (segments C, D).
- B (twist reveal, on purpose), 27.3 s: hits, montage 3x, test, LOCK & ARM window, the Blue Ranger's betrayal cutscene with its
  lines as captions, the pit card, the climb through her own traps ("Every trap you built..." / "...was for you."). Music switches to
  "A Hollow Coronation" at the throw.
- C (lyrics; owner 14:18 "caption should be written as the lyrics"), 27.6 s: the first chorus of "Smile for the Spikes" (41.83-69.47 s)
  as karaoke: each word appears when sung, the sung word in gold. Word times from faster-whisper (large-v3 on 41-58 s, medium on
  38-70 s; lyrics_times.json). Cut and zoom pulse on every beat (151.99 bpm). Pre-lock only. Text: the owner's written lyrics (14:40); the wordless choir part (56.8-65.8 s) has no caption.
- Owner 14:18 "guide viewer to these": A, B and C end on "Free on itch.io & OpenGame" / "Links on my channel" (links in Shorts
  descriptions are not clickable; channel profile links and a Short's related video are).
- All 1080x1920, 30 fps, H.264 + AAC; captions in the game font (Ark Pixel, OFL), centred, <= 860 px, above y 1560.
- Remake: node capture2.js <frames> (build 7aa3004e, virtual 30 fps clock, real keys; mid bot in the climb, hearts held),
  then python3 make.py <frames> <out> [A B C].
- Owner 14:43 "all three need Kaymuse on the throne to sell the objective": A and B open on 1 s of hits, then 1.9 s of the throne room
  (iris in, push-in, her line typing; capture_intro.js segment I) with 'Another Hero. Another "chosen one".', then the montage from the
  drop. C shows the tower zoom into her throne while she sings "I am Kaymuse,", the montage to "how you fell.", the test from "Line up".
  A 15.9 s, B 28.2 s, C 27.6 s.

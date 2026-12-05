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
  38-70 s; lyrics_times.json). Cut and zoom pulse on every beat (151.99 bpm). Pre-lock only. Words heard with confidence: "I am Kaymuse,
  and you will lose.", "Oh oh...", "Kaymuse! Smile for the spikes!". Best guesses until the owner sends the written lyrics:
  "Every foe remembers how you fell." / "Line of Rangers, take away the fruit." / "Your brave little hearts will bring us hell."
  (edit LYRICS in make.py: words only, times stay).
- Owner 14:18 "guide viewer to these": A, B and C end on "Free on itch.io & OpenGame" / "Links on my channel" (links in Shorts
  descriptions are not clickable; channel profile links and a Short's related video are).
- All 1080x1920, 30 fps, H.264 + AAC; captions in the game font (Ark Pixel, OFL), centred, <= 860 px, above y 1560.
- Remake: node capture2.js <frames> (build 7aa3004e, virtual 30 fps clock, real keys; mid bot in the climb, hearts held),
  then python3 make.py <frames> <out> [A B C].

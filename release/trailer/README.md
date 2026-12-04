# Trailer (2026-12-04, owner 08:42: "trailer that does not give away the twist", music "Smile for the Spikes")
- 48.7 s, 1920x1080, 30 fps. Only pre-lock material: title, intro, build screen, Test on Hero (nothing after LOCK & ARM).
- Captions from the twist-checked itch copy, in the game's font (Ark Pixel, OFL). Music: smile_for_the_spikes.mp3 from 23.15 s, so the
  build montage starts on the drop (44.15 s in the track = 0:21.0 in the trailer).
- Remake: node capture.js /home/claude/trailer/frames (build 7aa3004e since it1, virtual 30 fps clock, real keys/clicks), python3 caps.py,
  then the ffmpeg scene encodes (A title 9 s, B intro 12 s, C build 12 s, D test 9.7 s, E end card 6 s), concat -c copy, music added.

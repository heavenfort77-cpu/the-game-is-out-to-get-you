# YouTube Short (2026-12-04, owner 14:56 "create video for youtube short")
- 30.7 s, 1080x1920, 30 fps, H.264 + AAC. Same twist-safe footage as the trailer (build 7aa3004e: title, build montage, Test on Hero;
  nothing after LOCK & ARM). Music: smile_for_the_spikes.mp3 from 40.15 s, so the build montage starts on the drop (0:04).
- Layout: game full width at y 690 on a dark blurred copy of itself; title above; captions below (<= 860 px wide, above y 1560: clear of
  the Shorts buttons and title bar). Captions and end card in the game font (Ark Pixel, OFL).
- Remake: frames from ../trailer/capture.js, then python3 shorts.py and the ffmpeg scene encodes (S1 title 4 s from frame 151,
  S2 build 12 s, S3 test 9.73 s, S4 end card 5 s), concat -c copy, music added.

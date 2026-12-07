#!/bin/sh
# b3: the sample sheet (off | on pairs, labelled) and the clips (MP4, H.264, 30 fps) from tools/b3/capture.js output.
# usage: sh tools/b3/assemble.sh <capture dir> <out dir>
IN=$1; OUT=$2; mkdir -p "$OUT"
FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf
lab() { echo "drawtext=fontfile=$FONT:text='$1':x=10:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.7:boxborderw=6"; }
pair() { # name, label off, label on, off png, on png
  ffmpeg -v error -y -i "$IN/$4" -i "$IN/$5" -filter_complex "[0]scale=832:-2:flags=neighbor,$(lab "$2")[a];[1]scale=832:-2:flags=neighbor,$(lab "$3")[b];[a][b]hstack" "$OUT/pair_$1.png"; }
pair room 'all looks OFF (batch 2 build)' 'all looks ON' room_off.png room_on.png
pair wall 'wall faces OFF (full scale crop)' 'wall faces ON' wall_off.png wall_on.png
pair grade 'chamber 7, tint OFF' 'chamber 7, warm tint ON' grade7_off.png grade7_on.png
pair glitch 'corruption glitch OFF' 'glitch ON (corrupted lanterns)' glitch_off.png glitch_on.png
pair punch 'kill punch OFF' 'kill punch at its peak' punch_off.png punch_on.png
pair pop 'placement pop 10% in' 'placement pop 40% in' pop_a.png pop_b.png
ffmpeg -v error -y -i "$IN/fire_off.png" -i "$IN/fire_on.png" -filter_complex "[0]scale=-2:416:flags=neighbor,$(lab 'fire now')[a];[1]scale=-2:416:flags=neighbor,$(lab 'fire look + embers')[b];[a][b]hstack,pad=1664:416:0:0:black" "$OUT/pair_fire.png"
ffmpeg -v error -y -i "$OUT/pair_room.png" -i "$OUT/pair_fire.png" -i "$OUT/pair_wall.png" -i "$OUT/pair_glitch.png" -i "$OUT/pair_punch.png" -i "$OUT/pair_pop.png" -i "$OUT/pair_grade.png" -filter_complex "vstack=inputs=7" "$OUT/b3_sample_sheet.png"
# clips
mp4() { ffmpeg -v error -y -framerate 30 -i "$IN/clip_$1/%04d.png" -vf "scale=1664:832:flags=neighbor,$(lab "$2")" -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p "$OUT/$1.mp4"; }
mp4 glitch 'corruption glitch (corrupted lanterns)'
mp4 punch 'kill punch-in (a kill every 0.6 s)'
mp4 pop 'placement pop'
ffmpeg -v error -y -framerate 30 -i "$IN/clip_fire_old/%04d.png" -framerate 30 -i "$IN/clip_fire_new/%04d.png" -filter_complex "[0]scale=1080:540:flags=neighbor,$(lab 'fire now')[a];[1]scale=1080:540:flags=neighbor,$(lab 'fire look + embers + light')[b];[a][b]vstack" -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p "$OUT/fire_compare.mp4"
ls -la "$OUT"

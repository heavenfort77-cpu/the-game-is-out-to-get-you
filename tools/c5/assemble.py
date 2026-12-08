# c5: small per-scene visuals (top: today's game, bottom: the proposal) + MP4 clips from tools/c5/capture_corrupt.js output.
# usage: python3 tools/c5/assemble.py <cap dir> <out dir>
import sys, os, subprocess, json
from PIL import Image, ImageDraw, ImageFont
CAP, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24)
ROOM = json.load(open(os.path.join(CAP, 'room.json')))
def im(n): return Image.open(os.path.join(CAP, n)).convert('RGB')
def label(img, text):
    d = ImageDraw.Draw(img); w = d.textlength(text, font=FONT)
    d.rectangle((0, 0, w + 16, 34), fill=(0, 0, 0)); d.text((8, 4), text, fill=(255, 255, 255), font=FONT); return img
def col(imgs, gap=10):
    w = max(i.width for i in imgs); h = sum(i.height for i in imgs) + gap * (len(imgs) - 1)
    o = Image.new('RGB', (w, h), (24, 24, 24)); y = 0
    for i in imgs: o.paste(i, (0, y)); y += i.height + gap
    return o
def half(i): return i.resize((i.width // 2, i.height // 2), Image.NEAREST)
col([label(half(im('now.png')), 'NOW (corrupted lanterns look like hers)'), label(half(im('new.png')), 'NEW A+B (his colours, his creep)')]).save(os.path.join(OUT, '1_his_colours_and_creep.png'))
col([label(half(im('warn_now.png')), 'NOW (his beat in 0.25 s: no sign)'), label(half(im('warn_new.png')), 'NEW A (outline = his beat coming)')]).save(os.path.join(OUT, '2_his_beat_warning.png'))
# zoom on lantern 1 at 2x of the capture (8x game px), now | new side by side
z = []
for n, t in (('now.png', 'NOW'), ('new.png', 'NEW')):
    lx, ly = ROOM['lan'][1]; cx, cy = lx * 4, ly * 4
    c = im(n).crop((int(cx) - 64, int(cy) - 64, int(cx) + 64, int(cy) + 64)); c = c.resize((c.width * 2, c.height * 2), Image.NEAREST); z.append(label(c, t))
o = Image.new('RGB', (z[0].width * 2 + 10, z[0].height), (24, 24, 24)); o.paste(z[0], (0, 0)); o.paste(z[1], (z[0].width + 10, 0)); o.save(os.path.join(OUT, '3_zoom_lantern.png'))
# takeover frames strip: 0, 0.27, 0.53, 0.8 (flash), 0.93 s at 30 fps
fr = [0, 8, 16, 24, 28]
tiles = [label(half(im(os.path.join('clip_take', '%04d.png' % i))), '%.2f s' % (i / 30)) for i in fr]
col(tiles[:3]).save(os.path.join(OUT, '4_takeover_a.png')); col(tiles[3:]).save(os.path.join(OUT, '4_takeover_b.png'))
for clip, name in (('loop', '5_his_colours_loop.mp4'), ('take', '6_takeover.mp4')):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', os.path.join(CAP, 'clip_' + clip, '%04d.png'), '-vf', 'scale=iw/2:ih/2:flags=neighbor,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', os.path.join(OUT, name)], check=True)
print('ok')

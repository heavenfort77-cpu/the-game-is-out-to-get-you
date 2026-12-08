# b7: one labelled visual per look from tools/b7/capture_looks.js output, plus MP4 clips. usage: python3 tools/b7/assemble.py <cap> <out>
import sys, os, json, subprocess
from PIL import Image, ImageDraw, ImageFont
CAP, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
K = 4  # canvas px per game px (1664 / 416)
def im(n): return Image.open(os.path.join(CAP, n)).convert('RGB')
def crop(img, gx, gy, gw, gh, z=1):
    c = img.crop((gx * K, gy * K, (gx + gw) * K, (gy + gh) * K))
    return c.resize((c.width * z, c.height * z), Image.NEAREST) if z != 1 else c
def label(img, text):
    d = ImageDraw.Draw(img); w = d.textlength(text, font=FONT)
    d.rectangle((0, 0, w + 16, 38), fill=(0, 0, 0)); d.text((8, 5), text, fill=(255, 255, 255), font=FONT); return img
def row(imgs, gap=12):
    h = max(i.height for i in imgs); w = sum(i.width for i in imgs) + gap * (len(imgs) - 1)
    o = Image.new('RGB', (w, h), (24, 24, 24)); x = 0
    for i in imgs: o.paste(i, (x, 0)); x += i.width + gap
    return o
def col(imgs, gap=12):
    w = max(i.width for i in imgs); h = sum(i.height for i in imgs) + gap * (len(imgs) - 1)
    o = Image.new('RGB', (w, h), (24, 24, 24)); y = 0
    for i in imgs: o.paste(i, (0, y)); y += i.height + gap
    return o
def fr(clip, i): return im(os.path.join('clip_' + clip, '%04d.png' % i))
HUD = 16
# 1 placement pop: first piece, frames 0, 2, 4, 7 (0.0 / 0.07 / 0.13 / 0.23 s), 2x around it
pops = json.load(open(os.path.join(CAP, 'pop.json')))
f0, (c, r, ox, oy, bt) = pops[0]
cx, cy = ox + c * bt, oy + r * bt
strip = [label(crop(fr('pop', f0 + k), cx - 36, cy - 30, 72, 60, 2), '%.2f s' % (k / 30)) for k in (0, 2, 4, 7)]
before = label(crop(fr('pop', max(0, f0 + 14)), cx - 36, cy - 30, 72, 60, 2), 'settled')
row(strip + [before]).save(os.path.join(OUT, '1_placement_pop.png'))
# 2 corruption glitch: around the first lantern, off | on, 3x
lan = [[216, 168], [152, 88]]
try:
    for l in open(os.path.join(CAP, 'log.txt')):
        if l.startswith('lanterns '): lan = json.loads(l[9:])
except Exception: pass
lx, ly = lan[0]
g = [label(crop(im('glitch_off.png'), lx - 30, HUD + ly - 28, 60, 50, 3), 'glitch OFF'), label(crop(im('glitch_on.png'), lx - 30, HUD + ly - 28, 60, 50, 3), 'glitch ON (corrupted lantern)')]
row(g).save(os.path.join(OUT, '2_corruption_glitch.png'))
# 3 wall faces: the room middle, off | on, 2x
w = [label(crop(im('wall_off.png'), 120, HUD + 40, 176, 110, 2), 'wall faces OFF'), label(crop(im('wall_on.png'), 120, HUD + 40, 176, 110, 2), 'wall faces ON')]
col(w).save(os.path.join(OUT, '3_wall_faces.png'))
# 4 kill: punch-in vs white flash, same staged kill, frames -1 .. +5 (1/30 s apart), 2x around the kill
kills = json.load(open(os.path.join(CAP, 'kills.json')))
rows = []
for name, key, title in (('punch', 'kp', 'zoom punch-in'), ('flash', 'kf', 'white flash')):
    kx, ky = kills[key][0], kills[key][1]
    rows.append(row([label(crop(fr(name, 11 + k), kx - 40, HUD + ky - 40, 80, 70, 2), title + (' before' if k == 0 else ' +%d' % k)) for k in (0, 1, 2, 3, 4)]))
col(rows).save(os.path.join(OUT, '4_kill_punch_vs_flash.png'))
# 5 chamber tint: chamber 1 off / on, 3, 5, 7 on, 7 off; half size
t = [label(im('tint_off_c1.png').resize((832, 416)), 'chamber 1, tint OFF'), label(im('tint_on_c1.png').resize((832, 416)), 'chamber 1-2: cold blue'),
     label(im('tint_on_c3.png').resize((832, 416)), 'chamber 3-4: violet'), label(im('tint_on_c5.png').resize((832, 416)), 'chamber 5-6: rose'),
     label(im('tint_off_c7.png').resize((832, 416)), 'chamber 7, tint OFF'), label(im('tint_on_c7.png').resize((832, 416)), 'chamber 7-8: warm red')]
col([row(t[0:2]), row(t[2:4]), row(t[4:6])]).save(os.path.join(OUT, '5_chamber_tint.png'))
# clips (30 fps)
def mp4(name, args): subprocess.run(['ffmpeg', '-v', 'error', '-y'] + args + ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', os.path.join(OUT, name)], check=True)
px, py = cx * K - 300, cy * K - 240
mp4('1_placement_pop.mp4', ['-framerate', '30', '-i', os.path.join(CAP, 'clip_pop', '%04d.png'), '-vf', 'crop=1200:700:%d:%d' % (max(0, px - 200), max(0, py - 100))])
mp4('2_corruption_glitch.mp4', ['-framerate', '30', '-i', os.path.join(CAP, 'clip_glitch', '%04d.png'), '-vf', 'scale=1248:-2:flags=neighbor'])
kp, kf = kills['kp'], kills['kf']
mp4('4_kill_punch_vs_flash.mp4', ['-framerate', '10', '-i', os.path.join(CAP, 'clip_punch', '%04d.png'), '-framerate', '10', '-i', os.path.join(CAP, 'clip_flash', '%04d.png'), '-filter_complex',
    '[0]crop=640:480:%d:%d[a];[1]crop=640:480:%d:%d[b];[a][b]hstack' % (max(0, kp[0] * K - 320), max(0, (HUD + kp[1]) * K - 240), max(0, kf[0] * K - 320), max(0, (HUD + kf[1]) * K - 240))])
print(sorted(os.listdir(OUT)))

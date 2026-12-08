# c5 port: small per-scene PNGs (top: before c5, bottom: the game now) from tools/c5/capture_port.js output, at 2x game px.
# usage: python3 tools/c5/assemble_port.py <cap dir> <out dir>
import sys, os
from PIL import Image, ImageDraw, ImageFont
CAP, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
FONT = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 24)
def im(n): return Image.open(os.path.join(CAP, n)).convert('RGB')
def half(i): return i.resize((i.width // 2, i.height // 2), Image.NEAREST)
def label(img, text):
    d = ImageDraw.Draw(img); w = d.textlength(text, font=FONT)
    d.rectangle((0, 0, w + 16, 34), fill=(0, 0, 0)); d.text((8, 4), text, fill=(255, 255, 255), font=FONT); return img
def pair(scene, top, bottom, out):
    a, b = label(half(im(scene + '_now.png')), top), label(half(im(scene + '_new.png')), bottom)
    o = Image.new('RGB', (a.width, a.height * 2 + 10), (24, 24, 24)); o.paste(a, (0, 0)); o.paste(b, (0, a.height + 10)); o.save(os.path.join(OUT, out))
pair('take1', 'BEFORE: takeover 0.3 s (nothing)', 'NOW C: tendrils crawl in, creep grows', '1_takeover_0.3s.png')
pair('take2', 'BEFORE: takeover 0.6 s', 'NOW C: tendrils wrap the lanterns', '2_takeover_0.6s.png')
pair('take3', 'BEFORE: takeover flash', 'NOW C: flash in his colour', '3_takeover_flash.png')
pair('lantern', 'BEFORE: corrupted lanterns look like hers', 'NOW A+B: his colours, his creep', '4_his_colours.png')
pair('warn', 'BEFORE: his beat coming, no sign', 'NOW A: light outline = his beat coming', '5_his_beat_warn.png')
for i, k in enumerate(['tesla', 'turret', 'laser', 'saw', 'spike', 'tar', 'glyph', 'skeleton']):
    pair('kinds_' + k, 'BEFORE: corrupted ' + k, 'NOW: corrupted ' + k, '%d_%s.png' % (6 + i, k))
print('ok')

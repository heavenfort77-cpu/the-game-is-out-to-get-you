# Thrown bone, 12x12, 8 directions, skeleton palette (owner 2026-12-03 10:30 "range attack"; sample for approval).
# Usage: python3 bone.py <assets dir> <out dir>. Writes bone_8dir.png (96x12) and bone_sample_3x.png (play-size mock).
import sys, json
from PIL import Image
PAL = {'O': (0x20, 0x14, 0x24), 'S': (0x8a, 0x7a, 0x64), 'B': (0xd8, 0xcc, 0xb0), 'L': (0xf3, 0xea, 0xd2)}
H = ["............",
     "............",
     "............",
     ".OO......OO.",
     "OLBO....OLBO",
     "OBBOOOOOOBBO",
     ".OBLLLLLLBO.",
     "OBSSSSSSSSBO",
     "OSSO....OSSO",
     ".OO......OO.",
     "............",
     "............"]
# diagonal: built from the shape (shaft 2 wide, a 2-lobed knob at each end), then a 1 px outline; lit on the upper-right edge, shade lower-left
def diag():
    body = set()
    for t in range(3, 8): body |= {(t, t), (t + 1, t)}
    body |= {(2, 2), (3, 2), (1, 3), (2, 3), (3, 1), (4, 1)}          # top-left knob: lobes down-left and up-right
    body |= {(8, 8), (9, 8), (7, 9), (8, 9), (9, 7), (10, 7)}         # bottom-right knob
    rows = [['.'] * 12 for _ in range(12)]
    for (x, y) in body:
        up_r = (x + 1, y - 1) not in body and ((x, y - 1) not in body or (x + 1, y) not in body)
        dn_l = (x - 1, y + 1) not in body and ((x, y + 1) not in body or (x - 1, y) not in body)
        rows[y][x] = 'L' if up_r and not dn_l else ('S' if dn_l and not up_r else 'B')
    for (x, y) in body:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            q = (x + dx, y + dy)
            if q not in body and 0 <= q[0] < 12 and 0 <= q[1] < 12: rows[q[1]][q[0]] = 'O'
    return [''.join(r) for r in rows]
D = diag()
def img(rows):
    im = Image.new('RGBA', (12, 12), (0, 0, 0, 0))
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in PAL: im.putpixel((x, y), PAL[ch] + (255,))
    return im
h, d = img(H), img(D)
# direction 0 = east, then 45 degree steps clockwise (screen y down); a bone looks the same turned 180 degrees
frames = [h, d, h.rotate(90), d.transpose(Image.FLIP_LEFT_RIGHT), h, d, h.rotate(90), d.transpose(Image.FLIP_LEFT_RIGHT)]
sheet = Image.new('RGBA', (96, 12), (0, 0, 0, 0))
for i, f in enumerate(frames): sheet.paste(f, (i * 12, 0))
assets, out = sys.argv[1], sys.argv[2]
sheet.save(out + '/bone_8dir.png')
# play-size mock: approved floor tiles, the approved skeleton sprite (S, frame 0), a bone in flight per direction, at 3x
floor = Image.open(assets + '/floor_tiles_1x.png').convert('RGBA')
fig = Image.open(assets + '/figures_atlas.png').convert('RGBA')
idx = json.load(open(assets + '/figures_atlas.json'))['index']
x0, y0, w0, h0 = idx['skeleton_S_0']
skel = fig.crop((x0, y0, x0 + w0, y0 + h0))
W, Hh = 160, 64
scene = Image.new('RGBA', (W, Hh))
fw, fh = floor.size
for yy in range(0, Hh, 16):
    for xx in range(0, W, 16): scene.paste(floor.crop((0, 0, 16, 16)), (xx, yy))
scene.alpha_composite(skel, (4, 16))
for i, f in enumerate(frames): scene.alpha_composite(f, (44 + (i % 4) * 28, 10 + (i // 4) * 26))
scene.resize((W * 3, Hh * 3), Image.NEAREST).save(out + '/bone_sample_3x.png')
cols = set(); [cols.add(sheet.getpixel((x, y))[:3]) for x in range(96) for y in range(12) if sheet.getpixel((x, y))[3]]
print('colours', len(cols), 'semi-alpha', sum(1 for x in range(96) for y in range(12) if 0 < sheet.getpixel((x, y))[3] < 255))

# Side-by-side sprite sheet at play-size multiples: one row per source (png + json atlas), the same keys in columns, on the game's floor.
# Usage: python3 tools/art1/sheet.py <out.png> <scale> <keys,comma> <png:json> [<png:json> ...]   ("<png:json>@<prefix map a=b>" not needed)
import json, sys
from PIL import Image
out, sc, keys = sys.argv[1], int(sys.argv[2]), sys.argv[3].split(',')
src = [a.split(':') for a in sys.argv[4:]]
J = [(Image.open(p).convert('RGBA'), json.load(open(j))) for p, j in src]
cw = max(max(j[k][2] for k in keys if k in j) for _, j in J) + 4; ch = max(max(j[k][3] for k in keys if k in j) for _, j in J) + 4
im = Image.new('RGBA', (cw * len(keys), ch * len(J)), (27, 22, 36, 255))
for r, (a, j) in enumerate(J):
    for c, k in enumerate(keys):
        if k not in j: continue
        x, y, w, h = j[k][:4]; im.alpha_composite(a.crop((x, y, x + w, y + h)), (c * cw + 2, r * ch + 2))
im.resize((im.width * sc, im.height * sc), Image.NEAREST).convert('RGB').save(out)

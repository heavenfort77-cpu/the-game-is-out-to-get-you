# Art pass atlas (batch C): packs the art pass pieces into builds/e4b/assets/dungeon2_atlas.png and writes the "d2" entry (and the file
# name) into index.html's ART-INDEX block. Pieces: standing traps (traps32), floor traps (floor24, floor16), effects (fx), room art (room).
# Each entry: [x, y, w, h, ox, oy]: ox / oy = draw offset added at the sprite's usual draw point (the old sprite's top left).
#   standing traps: drawn at tile centre - 8; the 32 px cell's ground row 29 goes 6 px below the centre: ox -8, oy -15
#   floor traps: 16 x 24 cells, tile = rows 8-23: oy -8.  sparks 6 x 6 at s - 2: ox -1, oy -1.  gate 16 x 48: oy -8
# Usage: python3 tools/art1/bake_dungeon2.py <traps dir> <floor dir> <fx dir> <room dir>
import json, os, re, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/builds/e4b/'
T, F, X, R = [d.rstrip('/') + '/' for d in sys.argv[1:5]]
W = 512
S = {}


def load(png, js, off):
    a, j = np.array(Image.open(png).convert('RGBA')), json.load(open(js))
    for k, v in j.items():
        x, y, w, h = v[:4]; im = a[y:y + h, x:x + w].copy(); im[im[:, :, 3] == 0] = 0; S[k] = (im, off(k))


load(T + 'traps32.png', T + 'traps32.json', lambda k: (-8, -15))
load(F + 'floor24.png', F + 'floor24.json', lambda k: (0, -8))
load(F + 'floor16.png', F + 'floor16.json', lambda k: (0, 0))
load(X + 'fx.png', X + 'fx.json', lambda k: (-1, -1) if k.startswith('spark') else (0, 0))
load(R + 'room.png', R + 'room.json', lambda k: (0, -8) if k.startswith('gate') else (0, 0))
# the gate takes the exit's names, so every place that draws the exit draws it
S['exit_open'], S['exit_shut'] = S.pop('gate_open'), S.pop('gate_shut')
# identical sprites share one place (the tar's and walls' repeated masks)
keys = sorted(S, key=lambda k: (-S[k][0].shape[0], -S[k][0].shape[1], k)); x = y = rh = 0; pos, seen = {}, {}
for k in keys:
    im = S[k][0]; h, w = im.shape[:2]; b = (h, w, im.tobytes())
    if b in seen: pos[k] = pos[seen[b]]; continue
    seen[b] = k
    if x + w > W: x, y, rh = 0, y + rh, 0
    pos[k] = (x, y); x += w; rh = max(rh, h)
A = np.zeros((y + rh, W, 4), np.uint8); J = {}
for k in S:
    im, (ox, oy) = S[k]; h, w = im.shape[:2]; px, py = pos[k]; A[py:py + h, px:px + w] = im
    J[k] = [px, py, w, h] + ([ox, oy] if ox or oy else [])
assert A.shape[0] <= 1024, A.shape
Image.fromarray(A).save(ROOT + 'assets/dungeon2_atlas.png', optimize=True)
src = open(ROOT + 'index.html', encoding='utf-8').read()
a, b = src.index('/*ART-INDEX-START*/'), src.index('/*ART-INDEX-END*/'); blk = src[a:b]
if 'dungeon2_atlas' not in blk: blk = blk.replace('"assets/figures_baked.png"]', '"assets/figures_baked.png","assets/dungeon2_atlas.png"]')
line = '    "d2": ' + json.dumps(J, separators=(',', ':')) + ',\n'
blk = re.sub(r'    "d2": .*\n', '', blk); blk = blk.replace('    "spr": {', line + '    "spr": {', 1)
open(ROOT + 'index.html', 'w', encoding='utf-8').write(src[:a] + blk + src[b:])
print('dungeon2_atlas %d x %d, %d sprites (%d unique), %d bytes' % (A.shape[1], A.shape[0], len(S), len(seen), os.path.getsize(ROOT + 'assets/dungeon2_atlas.png')))

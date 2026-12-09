# VFX pass 1: warning-dot contrast per spike tile (90th-pct luminance of the dots vs the socket's dark pixels), bare vs decorated.
# Usage: python3 tools/vfx1/tell_contrast.py <probeDir> [<probeDir> ...]   (tiles: 3x3 at cols 8-10 rows 4-6, room top y = 32 game px)
import sys
from PIL import Image
def L(c):
    f = lambda v: (v / 255) / 12.92 if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])
def tile(px, cx, cy, OY=32):
    ls = sorted(L(px[x, y]) for x in range(cx * 48 + 6, cx * 48 + 42) for y in range((OY + cy * 16) * 3 + 6, (OY + cy * 16) * 3 + 42))
    return (sum(ls[-60:]) / 60 + 0.05) / (sum(ls[:400]) / 400 + 0.05)
for d in sys.argv[1:]:
    im = {m: Image.open(d + '/tellA_' + m + '.png').convert('RGB').load() for m in ('bare', 'deco', 'top')}
    tiles = [(x, y) for x in range(8, 11) for y in range(4, 7) if tile(im['bare'], x, y) > 2]
    v = {m: sum(tile(im[m], *t) for t in tiles) / len(tiles) for m in im}
    print(d, 'tiles', len(tiles), ' '.join('%s %.2f' % (m, v[m]) for m in v), '| kept: under decoration %d%%, above %d%%' % (round(100 * v['deco'] / v['bare']), round(100 * v['top'] / v['bare'])))

# Floor trap round 8 sample (2026-12-09): today's atlas cells (top) vs art/traps/floor3d.py output (bottom) composited on the game's own
# floor tiles with Kaymuse and the Red Ranger for scale. A composite from the atlases, not a game capture (the in-game check comes with
# the integration batch: 16 x 24 cells drawn at tile y - 8).
# Usage: python3 tools/vfx1/floor_sample.py <floor3d out dir> [scale]
import re, json, sys
from PIL import Image
W = sys.argv[1].rstrip('/') + '/'; SC = int(sys.argv[2]) if len(sys.argv) > 2 else 3
src = open('builds/e4b/index.html').read().split('\n')
atl = lambda line: {k: list(map(int, v.split(','))) for k, v in re.findall(r'"([A-Za-z0-9_]+)":\[([0-9,]+)\]', line)}
a, b = atl(src[5149]), atl(src[5150])
L = lambda p: Image.open('builds/e4b/assets/' + p).convert('RGBA')
A, B, FA, SP = L('tiles_a_atlas.png'), L('tiles_b_atlas.png'), L('floor_atlas.png'), L('sprites_atlas.png')
N24, J24 = Image.open(W + 'floor24.png'), json.load(open(W + 'floor24.json')); N16, J16 = Image.open(W + 'floor16.png'), json.load(open(W + 'floor16.json'))
C, R = 20, 6
ITEMS = [(4, 1, 'socket', 'spikeA_up'), (5, 1, 'socket', 'spikeA_up'), (4, 2, 'socket', 'spikeA_tell'), (5, 2, 'socket', 'spikeA_tell'),
         (7, 1, 'socket', 'spikeB_up'), (7, 2, 'socket', 'spikeB_tell'), (9, 1, 'socket', 'ring_up'), (9, 2, 'socket', 'ring_tell'),
         (11, 1, 'jet', 'jet_up0'), (11, 2, 'jet', 'jet_tell0'), (13, 1, 'rod', 'rod_up0'), (13, 2, 'rod', 'rod_tell4'),
         (5, 4, 'pad', 'gust0_active'), (7, 4, 'pad', 'gust1_tell'), (9, 4, 'drain', 'rip0_active4'), (11, 4, 'drain', 'rip3_active1'), (13, 4, 'drain', 'rip0_idle')]


def room(new):
    im = Image.new('RGBA', (C * 16, R * 16 + 8))
    for r in range(R):
        for c in range(C):
            k = (c * 7 + r * 3) % 8; im.alpha_composite(FA.crop((k * 16, 0, k * 16 + 16, 16)), (c * 16, 8 + r * 16))
    def old(k, c, r):
        s, box = (A, a[k]) if k in a else (B, b[k]); x, y, w, h = box[:4]; im.alpha_composite(s.crop((x, y, x + w, y + h)), (c * 16, 8 + r * 16))
    def nw(k, c, r):
        x, y, w, h = J24[k][:4]; im.alpha_composite(N24.crop((x, y, x + w, y + h)), (c * 16, 8 + r * 16 - 8))
    def n16(k, c, r):
        x, y, w, h = J16[k]; im.alpha_composite(N16.crop((x, y, x + w, y + h)), (c * 16, 8 + r * 16))
    pool = {(c, r) for c in range(0, 3) for r in range(3, 5)}
    for (c, r) in sorted(pool, key=lambda t: t[1]):
        mk = ((c, r - 1) in pool) | ((c + 1, r) in pool) << 1 | ((c, r + 1) in pool) << 2 | ((c - 1, r) in pool) << 3
        (n16 if new else old)('tar%d_%02d' % ((c + 2 * r) % 3, mk), c, r)
    for i in range(3):
        for j in range(3): (n16 if new else old)('glyph%d%d' % (i, j), 16 + i, 1 + j)
    for c, r, base, st in ITEMS: (nw if new else old)(base, c, r)
    for c, r, base, st in sorted(ITEMS, key=lambda t: t[1]): (nw if new else old)(st, c, r)
    for row, c, r in ((0, 15, 4), (2, 14, 1)): im.alpha_composite(SP.crop((0, row * 32, 32, row * 32 + 32)), (c * 16 - 8, 8 + r * 16 + 16 - 28))
    return im


o, n = room(False), room(True)
pair = Image.new('RGBA', (o.width, o.height * 2 + 4), (40, 40, 40, 255)); pair.paste(o, (0, 0)); pair.paste(n, (0, o.height + 4))
pair.resize((pair.width * SC, pair.height * SC), Image.NEAREST).save(W + 'art16_today_round8_%dx.png' % SC)
print(W + 'art16_today_round8_%dx.png' % SC)

# hook1 (owner 2026-12-10 20:53): the art of the five visual fixes. Writes <out>/hook.png + hook.json (name: [x, y, w, h]).
# 1 "h_": the powers she took back, edited from the approved trap pixels: violet ramp, her own pale rim (CROWD.RIM). 2 "t_": the betrayal.
# 3 "r_": the rangers' moves. 4 "c_": the take-back and death cards. 5 "f<theme>_<a|b><0-3>" floors, "d<theme>_<0-2>" wall dressing.
# Usage: python3 hook_px.py <out dir>   (numpy + Pillow only)
import json, math, os, re, sys
import numpy as np
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))) + '/builds/e4b/'
OUT = sys.argv[1].rstrip('/') + '/'
S = {}


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)


def blank(w, h): return np.zeros((h, w, 4), np.uint8)


def put(a, x, y, c):
    if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]: a[y, x] = rgb(c) if isinstance(c, str) else c


def rect(a, x, y, w, h, c):
    for j in range(h):
        for i in range(w): put(a, x + i, y + j, c)


def rows(txt, pal):
    t = [r for r in txt.strip('\n').split('\n')]
    a = blank(max(len(r) for r in t), len(t))
    for y, r in enumerate(t):
        for x, ch in enumerate(r):
            if ch in pal: a[y, x] = rgb(pal[ch])
    return a


def outline(a, col, diag=False):
    m = a[:, :, 3] > 0; p = np.pad(m, 1); n = p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
    if diag: n = n | p[:-2, :-2] | p[2:, 2:] | p[:-2, 2:] | p[2:, :-2]
    b = a.copy(); b[n & ~m] = rgb(col); return b


index = open(ROOT + 'index.html', encoding='utf-8').read()
D2 = json.loads(re.search(r'"d2": (\{.*\}),\n', index).group(1)); DIM = np.array(Image.open(ROOT + 'assets/dungeon2_atlas.png').convert('RGBA'))
FIG = np.array(Image.open(ROOT + 'assets/figures_baked.png').convert('RGBA')); SPR = np.array(Image.open(ROOT + 'assets/sprites_atlas.png').convert('RGBA'))


def d2(k, pad=0):
    x, y, w, h = D2[k][:4]; a = blank(w + 2 * pad, h + 2 * pad); a[pad:pad + h, pad:pad + w] = DIM[y:y + h, x:x + w]; return a


# ---------- 1. hers: the trap's own pixels on her violet ramp, her pale rim outside ----------
RIM = '#ffecc8'
HERS = ['#1e0a2a', '#4a1a63', '#8a34a6', '#cc62dc', '#ffc4f6']
CUT = [0.13, 0.3, 0.52, 0.8]


def hers(a, rim=True):
    b = a.copy(); m = a[:, :, 3] > 0
    L = (a[:, :, 0] * .3 + a[:, :, 1] * .55 + a[:, :, 2] * .15) / 255.0
    q = np.zeros(L.shape, int)
    for c in CUT: q += L > c
    for i, h in enumerate(HERS): b[m & (q == i)] = rgb(h)
    return outline(b, RIM) if rim else b


for f in range(2): S['h_saw%d' % f] = hers(d2('saw%d' % f))
for f in range(2): S['h_tur%d' % f] = hers(d2('tur_yours_2_%d' % f))
S['h_spk'] = hers(d2('spikeA_up', 1))
for d in range(8): S['h_bul%d' % d] = hers(d2('b_fireball_yours_%d' % d, 1))
for d in range(8):
    for f in range(7): S['h_pal%d_%d' % (d, f)] = hers(FIG[0:32, (d * 7 + f) * 32:(d * 7 + f) * 32 + 32])
for f in range(2): S['h_drone%d' % f] = hers(FIG[288:320, f * 2 * 32:f * 2 * 32 + 32])


def disc(a, cx, cy, rx, ry, c):
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if ((x + .5 - cx) / rx) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1: put(a, x, y, c)


# the ring on the floor under what fights for her
for f in range(2):
    a = blank(24, 10)
    for y in range(10):
        for x in range(24):
            v = ((x + .5 - 12) / 12) ** 2 + ((y + .5 - 5) / 5) ** 2
            if v <= 1 and v > 0.66 and (int(math.atan2((y - 4.5) * 2.4, x - 11.5) / math.pi * 8 + 16 + f) % 4): put(a, x, y, HERS[3] if v > .82 else HERS[1])
    S['h_ring%d' % f] = a
# beam: a bead of light, overlapped along the line (outer pass, core pass)
a = blank(9, 9); disc(a, 4.5, 4.5, 4.5, 4.5, HERS[2]); disc(a, 4.5, 4.5, 3.4, 3.4, HERS[3]); S['h_beam0'] = a
a = blank(5, 5); disc(a, 2.5, 2.5, 2.5, 2.5, HERS[4]); disc(a, 2.5, 2.5, 1.5, 1.5, '#fffbee'); S['h_beam1'] = a
S['h_star0'] = rows('''
....r....
....p....
...rpr...
..rpwpr..
rppwwwppr
..rpwpr..
...rpr...
....p....
....r....''', {'r': HERS[3], 'p': HERS[4], 'w': '#fffbee'})
S['h_star1'] = rows('''
r.......r
.r..p..r.
..p.p.p..
...pwp...
.ppwwwpp.
...pwp...
..p.p.p..
.r..p..r.
r.......r''', {'r': HERS[2], 'p': HERS[3], 'w': HERS[4]})
# the arc's link
S['h_arc0'] = rows('''
.vv.
vwwv
vwwv
.vv.''', {'v': HERS[3], 'w': '#fff6ff'})
# the Lantern's shield: a bubble, two frames, and its shards
for f in range(2):
    a = blank(40, 44); rx, ry = 19.5, 21.5
    for y in range(44):
        for x in range(40):
            v = math.hypot((x + .5 - 20) / rx, (y + .5 - 22) / ry); an = (math.atan2(y - 21.5, x - 19.5) / math.pi * 12 + 24 + f * 1.5) % 6
            if v <= 1 and v > .945: put(a, x, y, RIM if an < 3.6 else HERS[3])
            elif v <= .945 and v > .89 and an < 2.4: put(a, x, y, HERS[3])
    for x, y in [(8, 11), (9, 10), (10, 9), (7, 12), (11, 8), (7, 13)]: put(a, x, y, '#fffbee')
    S['h_shield%d' % f] = a
S['h_shard'] = rows('''
...r..
..rpr.
.rpwpr
rpwpr.
.rpr..
..r...''', {'r': HERS[2], 'p': HERS[3], 'w': HERS[4]})
# puddle, three sizes
for i, (w, h) in enumerate([(18, 11), (28, 17), (38, 23)]):
    a = blank(w, h)
    for y in range(h):
        for x in range(w):
            an = math.atan2((y + .5 - h / 2) * w / h, x + .5 - w / 2); wob = 1 + .07 * math.sin(an * 3 + i) + .05 * math.sin(an * 7 + 2)
            v = math.hypot((x + .5 - w / 2) / (w / 2), (y + .5 - h / 2) / (h / 2)) * wob + .07
            if v <= 1: put(a, x, y, HERS[2] if v > .86 and y < h / 2 else HERS[0] if v > .9 else HERS[1] if v > .72 else '#2c0f3d')
    for (x, y, l) in [(w * .3, h * .35, 4), (w * .55, h * .6, 5), (w * .42, h * .28, 2)]:
        for k in range(l): put(a, int(x) + k, int(y), HERS[3] if k < l - 1 else HERS[4])
    S['h_tar%d' % i] = a
# a curse flame for the cursed slash, wraith smoke for the dash
S['h_curse0'] = rows('''
...r...
...p...
..rpr..
..ppr..
.rpwpr.
rpwwwpr
rpwwwpr
.rpppr.
..rrr..''', {'r': HERS[2], 'p': HERS[3], 'w': HERS[4]})
S['h_curse1'] = rows('''
..r....
...r...
..rpr..
.rpp...
.rpwpr.
rppwwpr
rpwwwpr
.rpppr.
..rrr..''', {'r': HERS[2], 'p': HERS[3], 'w': HERS[4]})
for i, r in enumerate([7, 5, 3]):
    a = blank(16, 16)
    for (ox, oy, k) in [(0, 0, 1), (-.45, .35, .62), (.5, .3, .55), (.1, -.5, .6)]: disc(a, 8 + ox * r, 8 + oy * r, r * k * .75, r * k * .75, HERS[1])
    for (ox, oy, k) in [(0, 0, 1), (-.4, .3, .6), (.1, -.45, .6)]: disc(a, 7.4 + ox * r, 7.4 + oy * r, r * k * .5, r * k * .5, HERS[2])
    disc(a, 6.6, 6.6, r * .26, r * .26, HERS[3]); S['h_smoke%d' % i] = a
SK = '''
..oooooo..
.owwwwwwo.
owwwwwwwwo
owkkwwkkwo
owkrwwkrwo
owwwkkwwwo
.owwwwwwo.
..owowwo..
..okokko..'''
P = {'o': RIM, 'w': HERS[4], 'k': HERS[0], 'r': HERS[3]}
S['h_skull0'] = rows(SK, P); S['h_skull1'] = rows(SK.replace('..okokko..', '.o.o.oo...'), P)

# ---------- 3. the rangers' moves ----------
# the wave: 40 wide (the hurting part is the middle 16), 32 tall, repeats down the room; front on the left (dir 0: it runs left) or right
WAVE = {'b': ['#0f2a78', '#1d4fc4', '#3a7bff', '#8ab8ff', '#dff1ff', '#ffffff'], 'r': ['#5c0d14', '#a81e1c', '#f04a24', '#ff9a3c', '#ffd98a', '#fffbe6']}
N = 32


def wave(pal, f):
    c = WAVE[pal]; a = blank(40, N); ph = f / 4 * 2 * math.pi
    for y in range(N):
        yy = y / N * 2 * math.pi
        fr = 9 + 1.6 * math.sin(yy + ph) + 1.3 * math.sin(2 * yy - ph) + .9 * math.sin(4 * yy + ph)
        bk = 29 + 1.4 * math.sin(yy * 2 + ph + 1) + 1.6 * math.sin(yy * 3 - ph)
        lip = 4.2 + 1.2 * math.sin(yy * 2 + ph + .8)
        for x in range(40):
            s = x + .5 - fr
            if s < 0 or x + .5 > bk: continue
            if s < 1: q = 5
            elif s < lip: q = 4 if (s > 1.9 or (y + f * 2) % 5) else 5
            elif s < lip + 1: q = 0
            elif s < lip + 3: q = 2
            elif s < lip + 9: q = 2 if (y * 2 + int(s * 3) + f * 8) % 16 < 10 else 1
            else: q = 1
            if x + .5 > bk - 2.2: q = 0
            a[y, x] = rgb(c[q])
        # flow lines: long arcs along the swell
        for k, (off, col, ln) in enumerate([(8.5, 3, 18), (13, 2, 22), (16, 0, 12)]):
            xx = int(fr + lip + off - 4 + 1.5 * math.sin(yy + ph + k))
            if (y + f * 8 + k * 11) % N < ln and xx < bk - 2: put(a, xx, y, c[col])
    # foam bubbles on the lip and spray off the front and the tail
    r = np.random.RandomState(11)
    for k in range(7):
        y = (int(r.randint(N)) + f * 8) % N; fr = 9 + 1.6 * math.sin(y / N * 2 * math.pi + ph) + 1.3 * math.sin(4 * math.pi * y / N - ph); x = int(fr - 2 - ((k * 3 + f * 2) % 7))
        put(a, x, y, c[4]); put(a, x + 1, y, c[3])
        if k % 2: put(a, x, (y + 1) % N, c[3])
    for k in range(6):
        y = (int(r.randint(N)) + 32 - f * 8) % N; x = 31 + ((k * 5 + f * 2) % 8)
        put(a, x, y, c[2]); put(a, x + 1, y, c[1])
    return a


def cap(pal, f, top):
    # the curl that ends the wall of water at the gap: foam lip, rounded
    c = WAVE[pal]; a = blank(40, 8)
    for y in range(8):
        w = math.sqrt(max(0, 1 - ((y + .5) / 8) ** 2))
        x0, x1 = 19 - 10 * w, 19 + 10 * w
        for x in range(40):
            if x0 <= x + .5 <= x1:
                e = min(x + .5 - x0, x1 - x - .5, (8 - y) * 1.0)
                a[y, x] = rgb(c[5] if e < 1.1 else c[4] if e < 2.6 + ((x + f) % 3 == 0) else c[3] if e < 3.6 else c[2])
    return a if top else a[::-1]


for p in 'br':
    for f in range(4):
        w = wave(p, f); S['r_wave_%s0_%d' % (p, f)] = w; S['r_wave_%s1_%d' % (p, f)] = w[:, ::-1]
    for f in range(2):
        for t in range(2): q = cap(p, f, t == 1); S['r_cap_%s0_%d%d' % (p, t, f)] = q; S['r_cap_%s1_%d%d' % (p, t, f)] = q[:, ::-1]
    c = WAVE[p]
    for f in range(2):
        a = blank(12, 32)
        for y in range(32):
            h = 4 + 2.2 * math.sin(y / 32 * 4 * math.pi + f * 3.14) + 1.6 * math.sin(y / 32 * 10 * math.pi + f * 2)
            for x in range(12):
                if x < h: a[y, x] = rgb(c[5] if x > h - 1.2 else c[4] if x > h - 2.4 else c[2] if x > 1 else c[1])
        for k in range(5): put(a, 7 + (k * 2 + f) % 5, (k * 7 + f * 4) % 32, c[4])
        S['r_boil_%s0_%d' % (p, f)] = a[:, ::-1]; S['r_boil_%s1_%d' % (p, f)] = a
    ch = rows('''
....ok
...owk
..owwk
.owwk.
owwk..
.owwk.
..owwk
...owk
....ok''', {'o': c[5], 'w': c[3], 'k': c[0]})
    S['r_chev_%s0' % p] = ch; S['r_chev_%s1' % p] = ch[:, ::-1]
# water drops (Blue's jets): head and tail, two frames
for f in range(2):
    a = blank(13, 13); c = WAVE['b']; disc(a, 6.5, 6.5, 5.5, 5.5, c[0]); disc(a, 6.5, 6.5, 4.6, 4.6, c[2]); disc(a, 5.6, 5.6, 2.6, 2.6, c[3]); disc(a, 5, 5, 1.2, 1.2, c[5])
    for (x, y) in ([(0, 3), (12, 9), (3, 12)] if f else [(1, 10), (11, 2), (9, 12)]): put(a, x, y, c[3])
    S['r_drop%d' % f] = a
a = blank(5, 5); disc(a, 2.5, 2.5, 2.3, 2.3, WAVE['b'][2]); put(a, 1, 1, WAVE['b'][4]); S['r_droplet'] = a
# lightning: the mark (3 sizes x 2), the bolt (2), the burst (2), the lash (2 links, tip, warning bead)
ZC = ['#5a3c08', '#c8941e', '#f2d23c', '#fff7c2', '#ffffff']
for i, r in enumerate([8, 11.5, 15]):
    for f in range(2):
        a = blank(32, 32)
        for y in range(32):
            for x in range(32):
                d = math.hypot(x + .5 - 16, y + .5 - 16); an = (math.atan2(y - 15.5, x - 15.5) / math.pi * 8 + 16 + f * 2) % 4
                if r - 2 < d <= r and an < 2.7: put(a, x, y, ZC[3 if f else 2])
                elif r - 3.2 < d <= r - 2 and an < 2.7: put(a, x, y, ZC[0])
                elif r < d <= r + .9 and r < 15 and an < 2.7: put(a, x, y, ZC[0])
        for k in range(4):
            an = k * math.pi / 2 + (f * .4); x, y = int(16 + math.cos(an) * (r - 4)), int(16 + math.sin(an) * (r - 4)); put(a, x, y, ZC[3]); put(a, x - 1, y, ZC[1])
        b = rows('''
....yy
...yw.
..yw..
.ywyyy
...wy.
..wy..
.wy...
.y....''', {'y': ZC[2], 'w': ZC[4] if f else ZC[3]})
        a[12:20, 13:19][b[:, :, 3] > 0] = b[b[:, :, 3] > 0]
        S['r_zap%d_%d' % (i, f)] = a
for f in range(2):
    a = blank(24, 64); r = np.random.RandomState(3 + f); pts = [(12, 0)]
    for y in range(8, 64, 8): pts.append((int(12 + (7 if (y // 8 + f) % 2 else -7) * (.5 + r.rand() * .5)), y))
    pts.append((12, 64))
    for (t, col) in [(4, ZC[1]), (3, ZC[2]), (1, ZC[4])]:
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            for k in range(33):
                u = k / 32; x, y = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u; rect(a, int(x - t / 2), int(y - t / 4), t, max(1, t // 2 + 1), col)
    for k in (2, 5):
        x, y = pts[k]; sx = 1 if x > 12 else -1
        for j in range(5): put(a, x + sx * j, y + j + 1, ZC[2 if j < 3 else 1])
    S['r_bolt%d' % f] = a
    a = blank(44, 28)
    for k in range(11):
        an = k / 11 * 2 * math.pi + f * .3; L = (20 if k % 2 else 13)
        for j in range(4, L):
            x, y = 22 + math.cos(an) * j, 14 + math.sin(an) * j * .6; put(a, int(x), int(y), ZC[4] if j < 8 else ZC[3] if j < 12 else ZC[2] if j < 16 else ZC[1])
            if j < 11: put(a, int(x), int(y) + 1, ZC[2])
    disc(a, 22, 14, 8, 5, ZC[2]); disc(a, 22, 14, 6.4, 3.8, ZC[3]); disc(a, 22, 14, 4, 2.2, ZC[4]); S['r_burst%d' % f] = a
a = blank(6, 6); disc(a, 3, 3, 3, 3, ZC[1]); disc(a, 3, 3, 2.2, 2.2, ZC[2]); S['r_lash0'] = a
a = blank(4, 4); disc(a, 2, 2, 1.8, 1.8, ZC[4]); S['r_lash1'] = a
S['r_bead'] = rows('''
.yy.
ywwy
ywwy
.yy.''', {'y': ZC[1], 'w': ZC[3]})
# Green's thorns: two woven canes with barbs; three tiles, one row, the sprouts that warn
GC = ['#0c2a16', '#17552a', '#2f9e4a', '#7be08a', '#f3ead2', '#c0283a']


def thorns(w, seed):
    a = blank(w, 24); r = np.random.RandomState(seed)
    for k, (amp, base, pha, th) in enumerate([(3.2, 17, 0, 3), (3.6, 14, math.pi, 3), (2.4, 19, 1.4, 2)]):
        for x in range(w):
            y = base + amp * math.sin(x / 16 * 2 * math.pi + pha + seed)
            for j in range(th): put(a, x, int(y) + j, GC[[3, 2, 1][j]] if k < 2 else GC[[2, 1][j]])
            put(a, x, int(y) + th, GC[0])
    for x0 in range(2, w, 5):
        h = 7 + (x0 * 7 + seed * 3) % 6; y0 = 16 + (x0 + seed) % 4; lean = (-1, 0, 1)[(x0 // 5 + seed) % 3]
        for j in range(h):
            ww = 3 if j < h * .35 else 2 if j < h * .7 else 1; xx = x0 + int(lean * j / h * 2)
            for i in range(ww): put(a, xx + i, y0 - j, GC[4] if j >= h - 2 else GC[3] if i == 0 else GC[2])
        if (x0 // 5 + seed) % 4 == 1: put(a, x0 + int(lean * (h - 1) / h * 2), y0 - h + 1, GC[5])
    for x0 in range(0, w, 8):
        y0 = 18 + (x0 // 8 + seed) % 3
        for (i, j, c) in [(0, 0, 2), (1, 0, 3), (2, 0, 2), (1, -1, 3), (2, -1, 2), (1, 1, 1)]: put(a, (x0 + i + 4) % w, y0 + j, GC[c])
    return outline(np.pad(a, ((0, 0), (0, 0), (0, 0))), GC[0])


for i in range(3): S['r_thorn%d' % i] = thorns(16, i)
S['r_thornrow'] = np.concatenate([S['r_thorn%d' % [0, 2, 1, 0, 1, 2, 0, 2][i % 8]] for i in range(24)], axis=1)
for f in range(2):
    a = blank(16, 16)
    for (x, y) in [(2, 9), (3, 10), (4, 9), (5, 9), (6, 10), (7, 11), (8, 10), (9, 9), (10, 10), (11, 10), (12, 9), (13, 10), (7, 12), (6, 13), (10, 11), (11, 12)]: put(a, x, y, GC[0])
    for (x, h) in [(4, 5 + f), (8, 7 - f), (12, 4 + f)]:
        for j in range(h): put(a, x, 9 - j, GC[4] if j == h - 1 else GC[3]); put(a, x + 1, 9 - j, GC[1]) if j < h - 2 else None
    S['r_sprout%d' % f] = a
S['r_sproutrow0'] = np.concatenate([S['r_sprout%d' % (i % 2)] for i in range(24)], axis=1); S['r_sproutrow1'] = np.concatenate([S['r_sprout%d' % ((i + 1) % 2)] for i in range(24)], axis=1)
FL = '''
.......oooo.......
.....oopppooo.....
....oplllpopppo...
..ooplllpoplllpo..
.oppollpoopllppo..
opllpoopyyopppooo.
opllppyyyyyooppllo
oplllpoyyyyoplllpo
.oplpopyyyopplllpo
..ooopllooopplppo.
....opllpoplloooo.
....oplllpopllpo..
.....oppo.oplpo...
......oo.gg.oo....
........ogG.......
...oo...oG...oo...
..oggo..oG..oggo..
..ogGgo.oG.oggGo..
...ogGgooGogGgo...
....ooggGGGgoo....
......oogGoo......'''
PF = {'o': '#4a0f30', 'p': '#d8418c', 'l': '#ff8fc0', 'y': '#fff3b0', 'g': '#7be08a', 'G': '#2f9e4a'}
S['r_bloom0'] = rows(FL, PF); t = FL.strip('\n').split('\n'); S['r_bloom1'] = rows('\n'.join(['..................'] + t[:13] + t[14:]), PF)
H = '''
.ooo.ooo.
opppopppo
opwpppppo
opppppppo
.opppppo.
..opppo..
...opo...
....o....'''
S['r_heart0'] = rows(H, {'o': '#7a1448', 'p': '#ff6fb5', 'w': '#ffe0f0'}); S['r_heart1'] = rows(H, {'o': '#a8286c', 'p': '#ff9ad0', 'w': '#ffffff'})

# ---------- 2. the betrayal: the hole a trap leaves on her build grid (14 px tiles), the ranger's white glove ----------
a = blank(14, 14); rect(a, 0, 0, 14, 14, '#0c0910')
for (x, y, w, h) in [(0, 0, 14, 1), (0, 0, 1, 14)]: rect(a, x, y, w, h, '#2b2337')
for (x, y) in [(1, 1), (2, 1), (1, 2), (5, 1), (9, 1), (10, 1), (12, 2), (1, 6), (1, 9), (12, 7), (12, 12), (11, 12), (4, 12), (2, 12), (1, 11), (7, 12)]: put(a, x, y, '#211a2b')
for (x, y) in [(4, 4), (5, 5), (6, 6), (7, 6), (8, 5), (9, 4), (6, 7), (7, 8), (8, 9), (5, 8), (4, 9), (3, 10)]: put(a, x, y, '#2e1520')
S['t_hole'] = a
S['t_glove'] = rows('''
..oo..............
.owwo.............
.owwwo............
..owwwo...........
...owwwo..........
....owwwooo.......
.....owwwwwoo.....
....oowwwwwwwo....
...owwowwwwwwwo...
...owwwwwwwwwwo...
....oowwwwwwwso...
.....owwwwwwsso...
......ooowwssoo...
.........ooookko..
..........occcko..
...........occko..
............ooo...''', {'o': '#120d17', 'w': '#ffffff', 's': '#b8c4dc', 'k': '#ffffff', 'c': '#ff00ff'})
for i, c in enumerate(['#3a7bff', '#f2d23c', '#3ecf5e', '#ff6fb5', '#f0402c']):
    a = S['t_glove'].copy(); a[(a[:, :, 0] == 255) & (a[:, :, 1] == 0)] = rgb(c); S['t_glove%d' % i] = a
del S['t_glove']

# ---------- 4. cards ----------
# the take card: 120 x 132 slab, an arched niche on top (its inside 104 x 58); idle and picked
for s in range(2):
    w, h = 120, 132; a = blank(w, h)
    st = ['#17101f', '#221830', '#2e2240', '#463659'] if not s else ['#240a14', '#3a0f1e', '#541626', '#7c2236']; edge = ['#5c4e70', '#8a78a4'] if not s else ['#a86a28', '#ffd977']
    for y in range(h):
        for x in range(w):
            cx, cy = min(x, w - 1 - x), min(y, h - 1 - y)
            if cx + cy < 5: continue
            e = min(cx, cy, cx + cy - 4)
            a[y, x] = rgb('#0c0910' if e < 1 else edge[1] if e < 2 and (y < h // 2) else edge[0] if e < 3 else '#0c0910' if e < 4 else st[1])
    # the niche: bricks, then the arch, then light from the floor
    nx, ny, nw, nh = 8, 8, 104, 58
    for y in range(nh):
        for x in range(nw):
            dx = abs(x + .5 - nw / 2); arch = dx <= 34 and (y >= 24 or ((dx / 34) ** 2 + ((24 - y) / 20) ** 2 <= 1)); ring = dx <= 38 and (y >= 24 or ((dx / 38) ** 2 + ((24 - y) / 24) ** 2 <= 1))
            r0 = y // 8; br = (x + (r0 % 2) * 8) % 16
            if arch:
                d = math.hypot((x + .5 - nw / 2) / 34, (y + .5 - 50) / 48); q = 0 if d > .95 else 1 if d > .72 else 2 if d > .5 else 3
                v = ['#130a1c', '#23103a', '#381858', '#52247c'][q]
            elif ring: v = edge[1] if (x + y) % 9 < 7 and (dx > 37 or y < 2) else st[3]
            elif y % 8 == 7 or br == 15: v = st[0]
            elif y % 8 == 0 or br == 0: v = st[2]
            else: v = st[1]
            put(a, nx + x, ny + y, v)
    # floor of the niche and a plinth
    rect(a, nx + 18, ny + 50, 68, 8, st[0]); rect(a, nx + 18, ny + 50, 68, 1, edge[0])
    rect(a, nx, ny + nh, nw, 1, '#0c0910'); rect(a, nx, ny + nh + 1, nw, 1, edge[0])
    # horns at the top corners, a drop of crimson at the foot
    for m in range(2):
        for (x, y) in [(2, 5), (2, 4), (3, 3), (3, 2), (4, 1), (5, 0), (3, 5), (4, 4), (4, 3), (5, 2)]: put(a, (x if m == 0 else w - 1 - x), y, '#efe2c8' if (x + y) % 2 == 0 else '#c8b89a')
    rect(a, w // 2 - 2, h - 5, 4, 4, '#0c0910'); rect(a, w // 2 - 1, h - 4, 2, 2, '#ff5a6e' if s else '#8a1e2e')
    S['c_card%d' % s] = a
# what stands in the niche, drawn at 2x by the game: her own sprites (h_*); these three have none
S['c_glyph'] = hers(np.concatenate([np.concatenate([d2('glyph%d%d' % (i, j)) for i in range(3)], axis=1) for j in range(3)], axis=0)[::1, ::1], False)
S['c_lantern'] = hers(d2('lantern0')); S['c_tesla'] = hers(d2('tesla0')); S['c_laser'] = hers(d2('laser1'))
S['c_wraith'] = hers(FIG[96:128, 0:32]); S['c_summoner'] = hers(FIG[192:224, 0:32])
# pips for how many she built
S['c_pip0'] = rows('.o.\noso\n.o.', {'o': '#3d3150', 's': '#17101f'}); S['c_pip1'] = rows('.o.\noso\n.o.', {'o': '#f0b848', 's': '#fff2a8'})
# her, fallen: the walk sprite seen from the side, turned a quarter (no resampling), and the blood
k = SPR[0:32, 14 * 32:15 * 32]; S['c_fallen'] = outline(np.rot90(k, 1).copy(), RIM)
a = blank(44, 14); disc(a, 22, 7, 22, 7, '#34101c'); disc(a, 20, 7, 17, 5, '#5c1626'); disc(a, 15, 5, 5, 1.5, '#8a1e2e'); S['c_blood'] = a
S['c_crown'] = rows('''
g...g...g
gg.ggg.gg
ggggrgggg
.ooooooo.''', {'g': '#f0b848', 'r': '#ff3355', 'o': '#a86a28'})

# ---------- 5. floors and wall dressing, one set per room she builds (room 1 keeps the approved floor) ----------
R5 = np.random.RandomState(5)


def base(c, e): a = blank(16, 16); rect(a, 0, 0, 16, 16, c); return a


def wear(a, cols, v, seed):
    r = np.random.RandomState(seed)
    if v == 1:
        for _ in range(9): put(a, 2 + r.randint(12), 2 + r.randint(12), cols[0])
    if v == 2:
        x, y = 3 + r.randint(5), 2
        while y < 13:
            put(a, x, y, cols[1]); x = max(1, min(14, x + r.randint(-1, 2))); y += 1
            if r.rand() < .3: put(a, x + 1, y, cols[1])
    if v == 3:
        for j in range(4): rect(a, 3 + j * 2, 5, 1, 5, cols[0])
        for j in range(8): put(a, 2 + j, 9 - j // 2, cols[0])
    return a


def floor_set(t, dark, a0, b0, hi, lo, fn):
    for ch, body in (('a', a0), ('b', b0)):
        for v in range(4): S['f%d_%s%d' % (t, ch, v)] = wear(fn(dark, body, hi, lo, ch == 'b', v), (hi, dark), v, t * 31 + v * 7 + (ch == 'b'))


# ossuary: cobbles of old bone-stone
def f_cobble(dark, body, hi, lo, odd, v):
    a = base(dark, 0)
    for (x, y, w, h) in ([(0, 0, 7, 7), (8, 0, 8, 5), (0, 8, 5, 8), (6, 8, 5, 7), (8, 6, 8, 2), (12, 9, 4, 7)] if not odd else [(0, 0, 9, 6), (10, 0, 6, 8), (0, 7, 6, 9), (7, 7, 3, 4), (7, 12, 9, 4), (11, 9, 5, 2)]):
        rect(a, x, y, w - 1, h - 1, body); rect(a, x + 1, y, w - 3, 1, hi); rect(a, x, y + h - 2, w - 1, 1, lo)
        if w > 4 and h > 4:
            for (i, j) in [(0, 0), (w - 2, 0), (0, h - 2), (w - 2, h - 2)]: put(a, x + i, y + j, dark)
    return a


# cistern: small wet tiles, a drain in some
def f_tiles(dark, body, hi, lo, odd, v):
    a = base(dark, 0)
    for j in range(2):
        for i in range(2):
            x, y = i * 8, j * 8; rect(a, x, y, 7, 7, body if (i + j + odd) % 2 else lo); rect(a, x, y, 7, 1, hi if (i + j) % 2 else body)
    if v == 1: rect(a, 4, 5, 7, 1, hi); rect(a, 6, 6, 8, 1, hi); rect(a, 3, 10, 4, 1, hi)
    return a


# foundry: iron plates, rivets
def f_plates(dark, body, hi, lo, odd, v):
    a = base(body, 0); rect(a, 0, 0, 16, 1, hi); rect(a, 0, 0, 1, 16, hi); rect(a, 0, 15, 16, 1, dark); rect(a, 15, 0, 1, 16, dark)
    for (x, y) in [(2, 2), (12, 2), (2, 12), (12, 12)]: put(a, x, y, hi); put(a, x + 1, y + 1, dark); put(a, x + 1, y, lo)
    if odd:
        for k in range(4): rect(a, 4 + k * 2, 5, 1, 6, dark); rect(a, 5 + k * 2, 5, 1, 6, lo)
    return a


# cellar: planks
def f_planks(dark, body, hi, lo, odd, v):
    a = base(body, 0)
    for k in range(4):
        y = k * 4; rect(a, 0, y + 3, 16, 1, dark); rect(a, 0, y, 16, 1, lo if k % 2 else hi); sx = (5 + k * 7 + odd * 4) % 16; rect(a, sx, y, 1, 3, dark)
        put(a, (sx + 2) % 16, y + 1, dark); rect(a, (sx + 6) % 13, y + 2, 3, 1, lo)
    return a


# chapel: long slabs laid in a herringbone
def f_herring(dark, body, hi, lo, odd, v):
    a = base(dark, 0)
    for y in range(16):
        for x in range(16):
            yy = y if not odd else y; u, w = (x + yy) % 16, (x - yy) % 16
            if u % 8 == 7 or w % 16 == 0: continue
            a[y, x] = rgb(hi if u % 8 == 0 else body if w < 8 else lo)
    return a


floor_set(1, '#15110f', '#211b17', '#251e19', '#2e2620', '#1b1613', f_cobble)
floor_set(2, '#0b1215', '#121e23', '#142228', '#1d3038', '#101a1f', f_tiles)
floor_set(3, '#0b0a0c', '#1f1c20', '#231f23', '#39333a', '#171518', f_plates)
floor_set(4, '#0d0806', '#24160f', '#281911', '#38241a', '#1c110b', f_planks)
floor_set(5, '#0c0814', '#1d1430', '#221838', '#352752', '#160f26', f_herring)


# wall dressing on a wall's front, 16 x 16, three a theme (0 = crypt)
def deco(fn): a = blank(16, 16); fn(a); return outline(a, '#0c0910')


def sk(a, x, y, b='#b8a88c', d='#6e6050'):
    for (i, j, w) in [(1, 0, 4), (0, 1, 6), (0, 2, 6), (1, 3, 4), (1, 4, 4)]: rect(a, x + i, y + j, w, 1, b)
    for (i, j) in [(1, 2), (4, 2), (2, 4), (4, 4)]: put(a, x + i, y + j, '#120d10')
    rect(a, x + 1, y + 3, 1, 1, d)


def bone(a, x, y): rect(a, x, y, 7, 1, '#b8a88c'); put(a, x, y - 1, '#b8a88c'); put(a, x + 6, y + 1, '#b8a88c')


def d_candle(a): rect(a, 7, 6, 2, 5, '#d8c8a8'); put(a, 7, 4, '#ffd977'); put(a, 7, 3, '#ff9a3c'); put(a, 8, 5, '#ffd977'); rect(a, 5, 11, 6, 1, '#5c4e70')
def d_chain(a): [rect(a, 4 + (k % 2), 1 + k * 2, 2, 2, '#8a78a4' if k % 2 else '#5c4e70') for k in range(5)]; [rect(a, 10 + (k % 2), 1 + k * 2, 2, 2, '#5c4e70') for k in range(4)]
def d_plaque(a): rect(a, 3, 3, 10, 8, '#463659'); rect(a, 3, 3, 10, 1, '#6e5a8a'); [rect(a, 5, 5 + k * 2, 6 - k, 1, '#221830') for k in range(3)]
def d_skulls(a): sk(a, 1, 6); sk(a, 9, 6); sk(a, 5, 1)
def d_bones(a): bone(a, 2, 4); bone(a, 7, 7); bone(a, 3, 10)
def d_niche(a): rect(a, 4, 2, 8, 9, '#0a0707'); rect(a, 5, 1, 6, 1, '#0a0707'); sk(a, 5, 5, '#d8c8a8')
def d_vine(a): [put(a, x, y, c) for (x, y, c) in [(4, 0, '#2f7a5a'), (4, 1, '#2f7a5a'), (5, 2, '#2f7a5a'), (5, 3, '#1f5a44'), (4, 4, '#2f7a5a'), (4, 5, '#2f7a5a'), (3, 6, '#4fb088'), (5, 6, '#4fb088'), (10, 0, '#2f7a5a'), (10, 1, '#1f5a44'), (11, 2, '#2f7a5a'), (11, 3, '#2f7a5a'), (12, 4, '#4fb088'), (10, 4, '#4fb088'), (6, 3, '#4fb088'), (3, 2, '#4fb088'), (4, 8, '#1f5a44'), (4, 7, '#2f7a5a')]]
def d_pipe(a): rect(a, 5, 4, 6, 6, '#3a5a64'); rect(a, 6, 5, 4, 4, '#0a1418'); rect(a, 5, 4, 6, 1, '#6a98a4'); rect(a, 7, 9, 2, 5, '#5ac8d8'); put(a, 7, 11, '#c8f4ff')
def d_moss(a): [rect(a, x, 12 - h, 2, h, c) for (x, h, c) in [(1, 3, '#1f5a44'), (3, 5, '#2f7a5a'), (5, 2, '#1f5a44'), (8, 4, '#2f7a5a'), (10, 6, '#1f5a44'), (13, 3, '#2f7a5a')]]
def d_vent(a): rect(a, 2, 3, 12, 8, '#4a4248'); [rect(a, 3, 4 + k * 2, 10, 1, '#ff7a3c' if k == 2 else '#b8441c' if k == 1 else '#120d10') for k in range(3)]; rect(a, 2, 3, 12, 1, '#7a6e76')
def d_gear(a): disc(a, 8, 7, 5, 5, '#6e626a'); disc(a, 8, 7, 2, 2, '#120d10'); [rect(a, x, y, 2, 2, '#6e626a') for (x, y) in [(7, 0), (7, 12), (1, 6), (13, 6)]]; disc(a, 7, 6, 1.6, .8, '#8f828a')
def d_steam(a): rect(a, 0, 5, 16, 3, '#5a5058'); rect(a, 0, 5, 16, 1, '#8f828a'); rect(a, 6, 4, 4, 5, '#7a6e76'); rect(a, 6, 4, 4, 1, '#b0a4ac')
def d_barrel(a): rect(a, 4, 2, 8, 10, '#6a4326'); rect(a, 4, 4, 8, 1, '#8a8078'); rect(a, 4, 9, 8, 1, '#8a8078'); rect(a, 6, 2, 1, 10, '#83552f'); rect(a, 10, 2, 1, 10, '#4a2d18')
def d_shelf(a): rect(a, 1, 9, 14, 2, '#6a4326'); [rect(a, x, 9 - h, w, h, c) for (x, w, h, c) in [(2, 2, 6, '#8a2e3a'), (4, 2, 5, '#3a5a6a'), (6, 3, 4, '#83552f'), (10, 2, 6, '#5a3a6a'), (12, 2, 5, '#6a6a3a')]]
def d_web(a): [put(a, x, y, '#8f8278') for (x, y) in [(0, 0), (1, 1), (2, 2), (3, 3), (4, 4), (5, 0), (4, 1), (3, 2), (0, 5), (1, 4), (2, 3), (8, 0), (6, 2), (5, 3), (3, 5), (2, 6), (0, 8)]]
def d_rose(a): disc(a, 8, 6.5, 6, 6, '#463070'); disc(a, 8, 6.5, 4.6, 4.6, '#1c0f38'); [put(a, int(8 + math.cos(k * .785) * 3.2), int(6.5 + math.sin(k * .785) * 3.2), ['#c8408c', '#5a8aff'][k % 2]) for k in range(8)]; rect(a, 7, 6, 2, 2, '#ffd977')
def d_idol(a): rect(a, 6, 2, 4, 3, '#6a5290'); rect(a, 5, 5, 6, 5, '#54407a'); rect(a, 4, 10, 8, 2, '#6a5290'); put(a, 5, 1, '#8a72b4'); put(a, 10, 1, '#8a72b4'); put(a, 7, 3, '#ff3355'); put(a, 8, 3, '#ff3355')
def d_eye(a): disc(a, 8, 6.5, 6.5, 3.6, '#6a5290'); disc(a, 8, 6.5, 5, 2.4, '#efe2c8'); disc(a, 8, 6.5, 1.8, 2.3, '#8a1e5a'); rect(a, 7, 6, 2, 1, '#120d10')


for t, fs in enumerate([(d_candle, d_chain, d_plaque), (d_skulls, d_bones, d_niche), (d_vine, d_pipe, d_moss), (d_vent, d_gear, d_steam), (d_barrel, d_shelf, d_web), (d_rose, d_idol, d_eye)]):
    for i, fn in enumerate(fs): S['d%d_%d' % (t, i)] = deco(fn)

# ---------- pack: 512 wide, shelves by height ----------
W = 512; keys = sorted(S, key=lambda k: (-S[k].shape[0], -S[k].shape[1], k)); x = y = rh = 0; J = {}; seen = {}
for k in keys:
    a = S[k]; a[a[:, :, 3] == 0] = 0; h, w = a.shape[:2]; b = (h, w, a.tobytes())
    if b in seen: J[k] = J[seen[b]]; continue
    seen[b] = k
    if x + w > W: x, y, rh = 0, y + rh, 0
    J[k] = [x, y, w, h]; x += w; rh = max(rh, h)
A = np.zeros((y + rh, W, 4), np.uint8)
for k in seen.values():
    px, py, w, h = J[k]; A[py:py + h, px:px + w] = S[k]
assert A.shape[0] <= 1024, A.shape
os.makedirs(OUT, exist_ok=True); Image.fromarray(A).save(OUT + 'hook.png', optimize=True); json.dump(J, open(OUT + 'hook.json', 'w'), separators=(',', ':'))
print('hook %d x %d, %d sprites, %d bytes' % (W, A.shape[0], len(J), os.path.getsize(OUT + 'hook.png')))

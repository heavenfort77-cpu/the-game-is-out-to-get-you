# cards1 art samples (owner 2026-12-13 20:55 plan): the map table (keep, take) and the four pact floor tiles, drawn pixel by pixel
# in the throne room's own 38-colour palette (assets/scene/throne_room.png). Outputs play-size PNGs and an in-room preview at 3x.
# Usage: python3 art/cards1/samples.py  (writes art/cards1/out/)
import os
from PIL import Image
ROOT = os.path.dirname(os.path.abspath(__file__)); B = os.path.join(ROOT, '..', '..', 'builds', 'e4b')
OUT = os.path.join(ROOT, 'out'); os.makedirs(OUT, exist_ok=True)
def h(s): return (int(s[1:3], 16), int(s[3:5], 16), int(s[5:7], 16), 255)
K = h('#0c0910'); K2 = h('#120d17'); ST = h('#1b1624'); ST2 = h('#241c2e'); ST3 = h('#2e2438'); ST4 = h('#3a2e48'); ST5 = h('#4a3a4c')
WD = h('#6b4a1c'); WL = h('#a86a28'); GD = h('#f0b848'); GL = h('#ffe08a')
P0 = h('#b49c80'); P1 = h('#d8cbbd'); P2 = h('#efe2c8'); P3 = h('#f3ead2')
RD = h('#a01e32'); RD2 = h('#6e1422'); RL = h('#c0283a'); OR = h('#ff7a3c'); YE = h('#ffd040'); WX = h('#fff6ee')
def img(w, hh): return Image.new('RGBA', (w, hh), (0, 0, 0, 0))
def px(im, x, y, c):
    if 0 <= x < im.width and 0 <= y < im.height: im.putpixel((x, y), c)
def rect(im, x, y, w, hh, c):
    for j in range(hh):
        for i in range(w): px(im, x + i, y + j, c)

# ---- map table, 64 x 30: parchment top (3/4 view), wooden rim, apron, two legs, a candle ----
def table(mode):
    W, H = 64, 30; t = img(W, H)
    # top: rim 64 x 14 (rows 4-17), parchment inset
    rect(t, 0, 4, W, 14, K)
    rect(t, 1, 5, W - 2, 12, WD); rect(t, 1, 5, W - 2, 1, WL)
    rect(t, 4, 6, W - 8, 10, P0); rect(t, 5, 6, W - 10, 9, P1); rect(t, 5, 6, W - 10, 1, P2)
    # parchment curl at the corners
    px(t, 4, 6, WD); px(t, W - 5, 6, WD); px(t, 4, 15, WD); px(t, W - 5, 15, WD)
    # apron (front face) rows 17-21 with a gold trim and studs
    rect(t, 0, 17, W, 6, K); rect(t, 1, 18, W - 2, 4, WD); rect(t, 1, 18, W - 2, 1, WL)
    for x in (3, W - 4, W // 2): px(t, x, 20, GD)
    # legs
    for lx in (3, W - 7):
        rect(t, lx, 22, 4, 8, K); rect(t, lx + 1, 22, 2, 7, WD); px(t, lx + 1, 22, WL)
    # contact shadow
    rect(t, 2, 29, 7, 1, K2); rect(t, W - 8, 29, 7, 1, K2)
    if mode == 'keep':
        # the dungeon on the map: room boxes in faded ink, her red route through them, a gold pin at the throne end
        for rx in (8, 20, 32, 44):
            rect(t, rx, 8, 9, 6, P0); rect(t, rx + 1, 9, 7, 4, P1)
        for x, y in ((9, 11), (12, 10), 15, 12) if False else ((9, 11), (12, 10), (15, 12), (18, 11), (21, 10), (24, 12), (27, 11), (30, 10), (33, 12), (36, 11), (39, 10), (42, 12), (45, 11), (48, 10), (51, 11)):
            px(t, x, y, RD)
        px(t, 54, 10, GD); px(t, 54, 11, WD); px(t, 53, 9, GL)
    # candle at the back right corner (stands on the rim)
    rect(t, W - 10, 1, 3, 4, K); px(t, W - 9, 2, P2); px(t, W - 9, 3, P2); px(t, W - 9, 1, YE); px(t, W - 9, 0, OR)
    return t

# ---- the four pact floor tiles, 16 x 16 each: carved sigils, dark (off) or burning (on) ----
SIG = [
    # 0 more sidekicks: two little hooded heads
    ['.###..###.', '#####.####', '##.##.#.##', '#####.####', '.###..###.', '#####.####', '#####.####', '#####.####', '#####.####', '.#.#...#.#'],
    # 1 a hotter bonfire: a flame
    ['....#.....', '....##....', '...###....', '...####...', '..##.###..', '..#..###..', '.##...##..', '.##...###.', '..######..', '...####...'],
    # 2 fewer hearts: a cracked heart
    ['..........', '.##...##..', '####.####.', '###.#####.', '####.####.', '.###.###..', '..##.##...', '...#.#....', '....#.....', '..........'],
    # 3 let him heal: a cross
    ['..........', '....##....', '....##....', '....##....', '.########.', '.########.', '....##....', '....##....', '....##....', '..........'],
]
def tile(k, on):
    t = img(16, 16)
    rect(t, 0, 0, 16, 16, K); rect(t, 1, 1, 14, 14, ST3 if not on else ST4); rect(t, 2, 2, 12, 12, ST2 if not on else ST3)
    rect(t, 1, 1, 14, 1, ST4 if not on else GD); rect(t, 1, 14, 14, 1, K2)
    for c in ((1, 1), (14, 1), (1, 14), (14, 14)): px(t, c[0], c[1], GD if on else ST5)
    s = SIG[k]
    for j, row in enumerate(s):
        for i, ch in enumerate(row):
            if ch != '#': continue
            x, y = 3 + i, 3 + j
            if on:
                px(t, x, y, OR if (i + j) % 3 else YE); px(t, x, y + 1, RD2) if y + 1 < 13 and s[j + 1 if j + 1 < len(s) else j][i] != '#' else None
            else:
                px(t, x, y, K); px(t, x + 1, y + 1, ST4) if (x + 1 < 13 and y + 1 < 13 and (j + 1 >= len(s) or i + 1 >= len(row) or s[j + 1][i + 1] != '#')) else None
    return t

ui = Image.open(os.path.join(B, 'assets', 'ui_atlas.png')).convert('RGBA')
ICON = {'spike': (240, 15, 14, 14), 'turret': (0, 44, 14, 14), 'skeleton': (60, 44, 14, 14)}
def take_table():
    t = table('take')
    for n, k in enumerate(('spike', 'turret', 'skeleton')):
        x0 = 8 + n * 17; r = ICON[k]
        rect(t, x0 + 1, 15, 13, 1, P0)  # its shadow on the parchment
        ic = ui.crop((r[0], r[1], r[0] + r[2], r[1] + r[3]))
        t.alpha_composite(ic, (x0, 2))
    return t

keep_t = table('keep'); take_t = take_table(); tiles_off = [tile(k, False) for k in range(4)]; tiles_on = [tile(k, True) for k in range(4)]
keep_t.save(os.path.join(OUT, 'map_table_keep_64x30.png')); take_t.save(os.path.join(OUT, 'map_table_take_64x30.png'))
strip = img(16 * 4 + 6, 34)
for k in range(4): strip.alpha_composite(tiles_off[k], (k * 18, 0)); strip.alpha_composite(tiles_on[k], (k * 18, 18))
strip.save(os.path.join(OUT, 'pact_tiles_off_on_16x16.png'))

# ---- in-room previews (native 416 x 208), the play-size picture, then 3x ----
room = Image.open(os.path.join(B, 'assets', 'scene', 'throne_room.png')).convert('RGBA')
sit = Image.open(os.path.join(B, 'assets', 'scene', 'kaymuse_sit.png')).convert('RGBA')
side = Image.open(os.path.join(B, 'assets', 'scene', 'kaymuse_side.png')).convert('RGBA')
def her(im, x, feet):
    im.alpha_composite(side.crop((0, 0, 32, 32)), (x - 16, feet - 31))
a = room.copy(); a.alpha_composite(keep_t, (26, 158)); her(a, 208, 186)
b = room.copy(); b.alpha_composite(take_t, (26, 158)); her(b, 120, 186)
c = room.copy()
for k, x in enumerate((112, 144, 256, 288)): c.alpha_composite(tiles_on[k] if k in (1, 2) else tiles_off[k], (x, 170))
her(c, 208, 186)
for nm, im in (('keep', a), ('take', b), ('pact', c)):
    im.save(os.path.join(OUT, 'room_' + nm + '_1x.png'))
    im.resize((im.width * 3, im.height * 3), Image.NEAREST).save(os.path.join(OUT, 'room_' + nm + '_3x.png'))
# palette check: every pixel of the new art is a throne room colour
pal = set(room.getdata())
bad = [p for im in [keep_t, take_t] + tiles_off + tiles_on for p in im.getdata() if p[3] and p not in pal]
print('outside the room palette:', len(set(bad)), 'colours (the trap icons are the game\'s own)')

# ---- approved 2026-12-13 22:35 ("yes"): the game's props sheet assets/scene/cards1_props.png, 128 x 46 ----
# (0, 0) the keep table (her route on the map), (64, 0) the take table (bare map: the offered pieces are drawn on it in the game),
# row 30: the four pact tiles dark (x 0, 16, 32, 48) then burning (x 64, 80, 96, 112)
sheet = img(128, 46)
sheet.alpha_composite(keep_t, (0, 0)); sheet.alpha_composite(table('take'), (64, 0))
for k in range(4): sheet.alpha_composite(tiles_off[k], (k * 16, 30)); sheet.alpha_composite(tiles_on[k], (64 + k * 16, 30))
sheet.save(os.path.join(B, 'assets', 'scene', 'cards1_props.png'))
print('props sheet', sheet.size)

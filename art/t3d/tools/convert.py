# 4x render passes -> 32 px sprite on the approved palette (game-pixel-art 16.12 converter route).
# usage: python3 convert.py <who> <tag e.g. S or S_walk06> -> px32/<who>_<tag>.json + .png
import sys, json, os
import numpy as np
from PIL import Image
WHO, TAG = sys.argv[1], sys.argv[2]
WHO_P = 'crusader' if WHO == 'crusaderb' else WHO   # the broken-shield Crusader uses the Crusader's palette
if WHO == 'kaymusesit': WHO_P = 'kaymuse'   # E4c1: the seated Kaymuse uses Kaymuse's palette (HANDOFF note)
if WHO == 'rangersit': WHO_P = 'ranger'   # E4d-prep: the seated Ranger uses the Ranger's palette
IN, OUT = os.environ.get('PX4', 'px4'), os.environ.get('PX32', 'px32'); os.makedirs(OUT, exist_ok=True)
# ---------------------------------------------------------------- CONFIG
# a 4x4 block is figure when at least this many of its 16 pixels are figure
KEEP = 7
# small feature materials win a block when they cover at least this many of its pixels
FEATURE_MIN = 3
# thin parts that win with fewer pixels
FEATURE_MIN_THIN = {'ember': 2, 'eye': 2, 'lens': 2, 'gem': 2, 'teeth': 2, 'fang': 2, 'hole': 2, 'heart': 2, 'wood': 2, 'claw': 2, 'blade': 2, 'bladecore': 2, 'glint': 2, 'chev': 2, 'steel': 2, 'visor': 2, 'cross': 2, 'scross': 2}
# light thresholds (0-1 of the studio pass): below LO = shade tone, above HI = lit tone
LO, HI = 0.45, 0.70
# palettes copied from the approved sprites (ranger_v8, kaymuse_black_v7)
HERO = {'K': '#2b1620', 'r': '#8e1d2c', 'R': '#e2432a', 'L': '#ff8456', 'W': '#f6f2ea', 'w': '#c9c3d0', 'v': '#7c7690', 'V': '#1f1c2c', 'b': '#4a5a9a', 'c': '#9fd8ff'}
HERO_R = {'suit': 'rRL', 'white': 'wWW', 'visor': 'VVb', 'glint': 'ccc', 'silver': 'vww'}
PALS = {
 'skeleton': {'K': '#201810', 'a': '#8a7a64', 'A': '#d8ccb0', 'L': '#f3ead2', 'p': '#201424', 'P': '#3a2840', 'Q': '#5a4060', 'k': '#2a1530', 'e': '#e8283a', 'E': '#ff9a8a'},
 'wraith': {'K': '#201810', 'g': '#7a5ac8', 'G': '#a88ae0', 'H': '#e0d4ff', 'k': '#2a1530', 'W': '#fff6ee'},
 'summoner': {'K': '#201810', 'v': '#7a48e8', 'V': '#9a62ff', 'U': '#c9a6ff', 't': '#4a2a8a', 'a': '#b49c80', 'A': '#efe2c8', 'W': '#fff6ee', 'k': '#2a1530', 'g': '#a86a28', 'G': '#f0b848', 'e': '#e8283a', 'E': '#ff9a8a'},
 'drone': {'K': '#201810', 'd': '#174a46', 'T': '#3ad1c4', 'U': '#9cf2e8', 's': '#5a5068', 'S': '#a59cb8', 'X': '#e6e0f0', 'V': '#1f1c2c', 'e': '#ff2e6b', 'E': '#ffb0c8'},
 'imp': {'K': '#201810', 'c': '#6e1422', 'C': '#d4303e', 'D': '#ff5a6a', 'a': '#b49c80', 'A': '#efe2c8', 'w': '#432452', 'W': '#6e3a7a', 'Q': '#a8689a', 'y': '#ffd040', 'F': '#fff6ee'},
 'shieldwall': dict(HERO), 'grabber': dict(HERO), 'herder': dict(HERO, n='#5a3418', N='#8a5a2a', O='#b8843c'), 'charm': dict(HERO, p='#ff6fb5', P='#ffb3d9'),
 'ranger': {'K': '#2b1620', 'r': '#8e1d2c', 'R': '#e2432a', 'L': '#ff8456', 'W': '#f6f2ea', 'w': '#c9c3d0', 'v': '#7c7690',
            'V': '#1f1c2c', 'b': '#4a5a9a', 'c': '#9fd8ff', 'Y': '#ffd040', 'y': '#b8781c', 'f': '#4a4658'},
 'crusader': {'K': '#2b1620', 'y': '#a86a28', 'Y': '#e8c24a', 'L': '#fff2a8', 'c': '#6e1422', 'C': '#c0283a', 'D': '#ff7a5c',
              'W': '#f3ead2', 'w': '#c9c3d0', 'v': '#7c7690', 's': '#e6e0f0', 'V': '#1f1c2c', 'b': '#5a3418'},
 'kaymuse': {'K': '#201810', 'H': '#2a1530', 'h': '#4e2650', 'i': '#8a3c6a', 'A': '#efe2c8', 'a': '#b49c80', 'S': '#f8d4b8',
             's': '#e09a80', 't': '#a85a5a', 'e': '#e8283a', 'W': '#fff6ee', 'c': '#6e1422', 'C': '#c0283a', 'D': '#ff7a5c',
             'B': '#2e2430', 'b': '#4a3a4c', 'G': '#f0b848', 'g': '#a86a28', 'Q': '#e9e0d2', 'O': '#a898b4', 'P': '#2e2430',
             'p': '#201810', 'Z': '#ff7a5c'}}
# material -> (shade, base, lit) letters
RAMPS = {
 'skeleton': {'bone': 'aAL', 'rag': 'pPQ', 'socket': 'kkk', 'ember': 'eEE', 'teeth': 'LLL'},
 'wraith': {'ghost': 'gGH', 'ghostlit': 'HHW', 'hollow': 'kkk', 'eye': 'WWW'},
 'summoner': {'robe': 'vVU', 'robetrim': 'ttv', 'mask': 'aAW', 'hole': 'kkk', 'gold': 'gGG', 'gem': 'eEE'},
 'drone': {'teal': 'dTU', 'steel': 'sSX', 'lensring': 'VVV', 'lens': 'eEE'},
 'imp': {'imp': 'cCD', 'horn': 'aAA', 'wing': 'wWQ', 'eye': 'yyy', 'grin': 'www', 'fang': 'FFF'},
 'shieldwall': dict(HERO_R, band='rRL', rim='vww'), 'grabber': dict(HERO_R, claw='vwW'), 'herder': dict(HERO_R, wood='nNO'), 'charm': dict(HERO_R, heart='pPP'),
 'ranger': {'suit': 'rRL', 'white': 'wWW',   # boots and gloves read white (owner design); was vwW = grey
                 'chev': 'wWW', 'gold': 'yYY', 'visor': 'VVb', 'silver': 'vww', 'glint': 'ccc'},
 'crusader': {'armor': 'yYL', 'trim': 'yyY', 'cloth': 'cCD', 'ivory': 'wWW', 'steel': 'vws', 'visor': 'VVV', 'leather': 'bbb',
              'cross': 'WWW', 'scross': 'CCC'},
 'kaymuse': {'skin': 'sSS', 'hair': 'Hhi', 'horn': 'aAA', 'cloak': 'pPP', 'lining': 'cCD', 'dress': 'BBb', 'skirt': 'cCD',
             'gold': 'gGG', 'boots': 'cCC', 'eyewhite': 'QWW', 'iris': 'eee', 'line': 'KKK', 'blade': 'CDD', 'bladecore': 'cCC',
             'mouth': 'ttt'}}
# small parts that must survive the 4x4 vote, highest first
FEATURES = {'skeleton': ['ember', 'socket', 'teeth'], 'wraith': ['eye', 'hollow', 'ghostlit'], 'summoner': ['gem', 'hole', 'gold'],
            'drone': ['lens', 'lensring', 'steel'], 'imp': ['eye', 'fang', 'grin', 'horn'], 'shieldwall': ['glint', 'silver', 'visor', 'band'],
            'grabber': ['glint', 'silver', 'visor', 'claw'], 'herder': ['glint', 'silver', 'visor', 'wood'], 'charm': ['glint', 'visor', 'heart'],
            'ranger': ['glint', 'chev', 'gold', 'silver'], 'crusader': ['visor', 'cross', 'scross', 'steel', 'trim'],
            'kaymuse': ['iris', 'eyewhite', 'line', 'mouth', 'blade', 'bladecore', 'horn', 'gold']}
OUTLINE = 'K'
# inner lines from the depth pass (scene units): a pixel behind its neighbour by more than LINE_SOFT gets its material's
# darkest tone, by more than LINE_HARD the outline colour (arm over torso, head over collar)
LINE_SOFT, LINE_HARD = 0.05, 0.14
# cloth folding over itself draws no lines (fold steps made a K/p checkerboard on the cloak)
CLOTH = {'cloak', 'lining', 'skirt', 'hair', 'cape', 'cloth', 'ivory', 'ghost', 'robe', 'robetrim', 'rag'}
# depth pass mapping, same as dirs.py
DEPTH_NEAR, DEPTH_FAR = 5.4, 6.6

ids = json.load(open(f'{IN}/{WHO}_ids.json'))
names = list(ids)
def srgb(c):
    c = c / 255.0; return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055) * 255
idcol = np.array([srgb(np.array(ids[n], float)) for n in names])
im = np.array(Image.open(f'{IN}/{WHO}_{TAG}_id.png').convert('RGBA')).astype(float)
lit = np.array(Image.open(f'{IN}/{WHO}_{TAG}_lit.png').convert('L')).astype(float) / 255
fig = im[..., 3] > 127
dep = DEPTH_NEAR + (DEPTH_FAR - DEPTH_NEAR) * np.array(Image.open(f'{IN}/{WHO}_{TAG}_depth.png').convert('RGB'))[..., 0] / 255.0
Z = np.full((32, 32), 99.0); MAT = [['' for _ in range(32)] for _ in range(32)]
d = ((im[..., None, :3] - idcol[None, None]) ** 2).sum(-1)
mid = np.where(fig, d.argmin(-1), -1)
rows = []
for by in range(32):
    row = ''
    for bx in range(32):
        m = mid[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4]; L = lit[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4]
        if (m >= 0).sum() < KEEP: row += '.'; continue
        counts = {names[k]: int((m == k).sum()) for k in np.unique(m[m >= 0])}
        pick = next((f for f in FEATURES[WHO_P] if counts.get(f, 0) >= FEATURE_MIN_THIN.get(f, FEATURE_MIN)), None) or max(counts, key=counts.get)
        lv = L[m == names.index(pick)].mean()
        tone = 0 if lv < LO else (2 if lv > HI else 1)
        row += RAMPS[WHO_P][pick][tone]
        Z[by, bx] = np.median(dep[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4][m == names.index(pick)]); MAT[by][bx] = pick
    rows.append(row)
# inner contact lines from depth (only the pixel that is behind gets the line); small features keep their colour
FEAT = set(FEATURES[WHO_P])
g = [list(r) for r in rows]
for y in range(32):
    for x in range(32):
        if rows[y][x] == '.' or MAT[y][x] in FEAT: continue
        gap = max((Z[y][x] - Z[ny][nx] for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1))
                   if 0 <= nx < 32 and 0 <= ny < 32 and rows[ny][nx] != '.'
                   and not (MAT[ny][nx] in CLOTH - {'hair'} and MAT[y][x] in CLOTH - {'hair'}) and not (MAT[ny][nx] == MAT[y][x] == 'hair')), default=0)
        if gap > LINE_HARD: g[y][x] = OUTLINE
        elif gap > LINE_SOFT: g[y][x] = RAMPS[WHO_P][MAT[y][x]][0]
rows = [''.join(r) for r in g]
# outline: transparent pixels touching the figure (4-neighbour), except below the soles
g = [list(r) for r in rows]
for y in range(32):
    for x in range(32):
        if rows[y][x] != '.': continue
        nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, -1)) if 0 <= x + dx < 32 and 0 <= y + dy < 32]
        if y < 31 and rows[y + 1][x] != '.' : nb.append((x, y + 1))
        if any(rows[ny][nx] != '.' for nx, ny in nb) and y <= 30: g[y][x] = OUTLINE
rows = [''.join(r) for r in g]
# ranger boots: white with grey soles as drawn (the lowest white pixel of each column on the floor rows becomes v)
if WHO == 'ranger':
    g = [list(r) for r in rows]
    for x in range(32):
        for y in range(31, 25, -1):
            if rows[y][x] in 'Ww':
                if y >= 29: g[y][x] = 'v'
                break
            if rows[y][x] not in '.K': break
    rows = [''.join(r) for r in g]
# rim light as in the approved sprite: cloak edge pixels take O on the left (key light) and Z on the right (crimson rim)
RIM = {'kaymuse': ('PpO', 'O', 'Z')}.get(WHO_P)   # E4c1 lead decision: rim keyed on the palette name so the seated Kaymuse keeps the approved rim
def outer(x, y):
    """outside, or the outer outline (an outline pixel touching outside); inner depth lines do not count"""
    if rows[y][x] == '.': return True
    return rows[y][x] == OUTLINE and any(0 <= x + dx < 32 and 0 <= y + dy < 32 and rows[y + dy][x + dx] == '.' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
if RIM:
    g = [list(r) for r in rows]
    for y in range(32):
        for x in range(32):
            if rows[y][x] not in RIM[0][:2]: continue
            if x > 0 and outer(x - 1, y): g[y][x] = RIM[1]
            elif x < 31 and outer(x + 1, y): g[y][x] = RIM[2]
    rows = [''.join(r) for r in g]
pal = PALS[WHO_P]
json.dump({'rows': rows, 'pal': pal}, open(f'{OUT}/{WHO}_{TAG}.json', 'w'))
img = Image.new('RGBA', (32, 32), (0, 0, 0, 0)); px = img.load()
for y, r in enumerate(rows):
    for x, ch in enumerate(r):
        if ch != '.': h = pal[ch]; px[x, y] = (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)
img.save(f'{OUT}/{WHO}_{TAG}_1x.png')
print('\n'.join(rows))

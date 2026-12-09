# Cocolito style study of the game's approved art (2026-12-09): per sprite, native size, colours, isolated pixels, construction numbers
# (row run length, share in runs of 4+, 2x2 same-colour block share, brightness slope across / down, bbox fill), outline colours.
# Usage: python3 measure.py <assets dir> <out json>
import json, sys
import numpy as np
from PIL import Image

def lum(c):
    c = c / 255.0
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]

def measure(a):
    m = a[:, :, 3] > 0
    if m.sum() < 8: return None
    ys, xs = np.nonzero(m); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    a = a[y0:y1 + 1, x0:x1 + 1]; m = m[y0:y1 + 1, x0:x1 + 1]; h, w = m.shape
    rgb = a[:, :, :3].astype(int); key = rgb[..., 0] * 65536 + rgb[..., 1] * 256 + rgb[..., 2]
    cols = np.unique(key[m])
    iso = 0; n = int(m.sum())
    for y in range(h):
        for x in range(w):
            if not m[y, x]: continue
            same = False
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < w and 0 <= yy < h and m[yy, xx] and key[yy, xx] == key[y, x]: same = True; break
            if not same: iso += 1
    runs = []
    for y in range(h):
        x = 0
        while x < w:
            if not m[y, x]: x += 1; continue
            k = x
            while k + 1 < w and m[y, k + 1] and key[y, k + 1] == key[y, x]: k += 1
            runs.append(k - x + 1); x = k + 1
    runs = np.array(runs); r4 = runs[runs >= 4].sum() / max(1, runs.sum())
    blk = 0
    for y in range(h - 1):
        for x in range(w - 1):
            if m[y:y + 2, x:x + 2].all() and (key[y:y + 2, x:x + 2] == key[y, x]).all(): blk += 1
    L = lum(rgb.astype(float)); L[~m] = np.nan
    lr = np.nanmean(L[:, :w // 2]) - np.nanmean(L[:, w - w // 2:]); tb = np.nanmean(L[:h // 2]) - np.nanmean(L[h - h // 2:])
    edge = []
    for y in range(h):
        for x in range(w):
            if m[y, x] and any(not (0 <= x + dx < w and 0 <= y + dy < h and m[y + dy, x + dx]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))): edge.append(key[y, x])
    eu, ec = np.unique(edge, return_counts=True); top = eu[np.argsort(-ec)][:3]
    dark = float(np.nanmean(np.where(m, (L < 0.05), np.nan)))
    return {"size": [int(w), int(h)], "colours": int(len(cols)), "isolated": round(100 * iso / n, 1), "run": round(float(runs.mean()), 2),
            "run4": round(100 * float(r4), 1), "block2": round(100 * blk / n, 1), "slope_lr": round(float(lr), 3), "slope_tb": round(float(tb), 3),
            "fill": round(n / (w * h), 2), "dark": round(100 * dark, 1), "outline": ['#%06x' % int(k) for k in top],
            "outline_share": round(100 * float(ec.max()) / len(edge), 1)}

def cells(img, js):
    out = {}
    for k, (x, y, w, h) in js.items():
        out[k] = np.array(img.crop((x, y, x + w, y + h)).convert('RGBA'))
    return out

A = sys.argv[1]; R = {}
spr = Image.open(A + '/sprites_atlas.png').convert('RGBA'); sj = json.load(open(A + '/sprites_atlas.json'))
cell = sj['cell'] if isinstance(sj['cell'], int) else sj['cell'][0]
rows = sj['rows']; rows = rows if isinstance(rows, list) else list(rows)
for ri, rn in enumerate(rows):
    if rn in ('kaymuse', 'red', 'blue'):
        for d in (0, 2, 4):
            R['char_%s_d%d' % (rn, d)] = measure(np.array(spr.crop((d * 7 * cell, ri * cell, d * 7 * cell + cell, ri * cell + cell))))
fj = json.load(open(A + '/figures_atlas.json')); fa = Image.open(A + '/figures_atlas.png').convert('RGBA')
figs = fj.get('cells', fj) if isinstance(fj, dict) else fj
R['_figures_json_keys'] = list(fj.keys())[:12] if isinstance(fj, dict) else 'list'
for atl in ('a', 'b', 'c'):
    j = json.load(open(A + '/tiles_%s_atlas.json' % atl)); im = Image.open(A + '/tiles_%s_atlas.png' % atl)
    for k, a in cells(im, j).items():
        if any(k.startswith(p) for p in ('wall05', 'wall15', 'tar0_15', 'glyph11', 'socket', 'spikeA_up', 'spikeB_up', 'spikeA_tell', 'tur_yours_1_0', 'tur_yours_1_1', 'tur_hero_1_0', 'lantern0', 'tesla0', 'laser0', 'saw0', 'ring_up', 'jet_up0', 'rod_up0', 'gust0_active', 'rip0_active0', 'exit_shut', 'vines', 'pad', 'jet', 'rod')):
            R['tile_' + k] = measure(a)
fl = Image.open(A + '/floor_tiles_1x.png').convert('RGBA')
for i in range(fl.width // 16): R['floor_%d' % i] = measure(np.array(fl.crop((i * 16, 0, i * 16 + 16, 16))))
json.dump(R, open(sys.argv[2], 'w'), indent=1)
for k, v in R.items():
    if isinstance(v, dict): print('%-22s %-8s col %2d iso %4.1f run %.2f r4 %4.1f blk %4.1f lr %+.3f tb %+.3f fill %.2f dark %4.1f out %s %s%%' % (k, 'x'.join(map(str, v['size'])), v['colours'], v['isolated'], v['run'], v['run4'], v['block2'], v['slope_lr'], v['slope_tb'], v['fill'], v['dark'], v['outline'][0], v['outline_share']))
    else: print(k, v)

# klad touch-up (owner 2026-12-09 21:06 "let klad touch up"): klad 1.0.2 has no automatic fix (check lists places to look at), so every
# MAJOR finding gets one written rule, applied with `klad pixel` in the sprite's own bundle and exported by klad:
#   stray (single pixel)  -> its commonest 4-neighbour colour, or erased when it lies outside the shape (no opaque neighbour of its own)
#   doubled corner (an L) -> the corner pixel takes the colour of its neighbour on the inner side (the turret's round 5 hand rule)
#   banding (1 px band)   -> the band joins its darker side (each band pixel takes the darker of the two colours beside it)
#   jagged                -> left as found (a rhythm call, not a rule)
# Skipped by design: the Flame Jet's embers above the tips (meant sparks), the tar pit's lip / foot / side lines (row 0 to TAR_DEPTH, the last row, the first and last column) and 1 px chevron
# lines on the gust and riptide pads (bands across the chevron, not along an edge).
# State sprites are touched as drawn in the game (on their base), then cut back to the pixels that differ from the touched base; the glyph
# is touched whole (48 x 48) and cut into its 9 tiles. Two passes (a fix can leave a new finding).
# Usage: python3 tools/vfx1/klad_touchup.py <floor3d out dir> <touched out dir>
#        python3 tools/vfx1/klad_touchup.py --fx <fx_px out dir> <touched out dir>   (effects: fx.png / fx.json)
#   then: python3 art/traps/floor3d.py <final out dir> <touched out dir>   (gates, sheets and atlases on the touched sprites)
import json, os, subprocess, sys
import numpy as np
from PIL import Image
K = '/home/claude/klad/target/linux/release/klad'
# --sheet <dir> <name> <out dir> <key prefixes,comma>: any sheet <dir>/<name>.png + .json; only sprites whose key starts with a prefix
MODE = 'fx' if sys.argv[1] == '--fx' else 'sheet' if sys.argv[1] == '--sheet' else 'floor'
if MODE != 'floor': sys.argv.pop(1)
SHEET, PRE = (sys.argv.pop(2), tuple(sys.argv.pop().split(','))) if MODE == 'sheet' else ('', ())
SRC, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/'
import tempfile
os.makedirs(OUT, exist_ok=True); WK = tempfile.mkdtemp(prefix='work_', dir=OUT) + '/'  # fresh: klad import will not overwrite a bundle
TAR_DEPTH = 3


def run(*a):
    return subprocess.run([K, *a], capture_output=True, text=True)


def hexc(c): return '#%02x%02x%02x' % tuple(int(v) for v in c[:3])


def lum(c):
    c = np.array(c[:3], float) / 255; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def touch(name, img, kind):
    """One sprite through klad: import, check, fix the MAJOR findings by rule, export. Returns (image, fixes, skipped)."""
    fixes, skipped = [], []
    for _ in range(2):
        p = WK + name + '.png'; b = WK + name + '.klad'
        Image.fromarray(img).save(p)
        run('import', p, '-o', b)
        fs = json.loads(run('check', b, '--json').stdout or '{}').get('findings', [])
        H, W = img.shape[:2]; cmds = []
        for f in fs:
            if f.get('minor'): continue
            (x0, y0), (x1, y1) = f['at'], f.get('to', f['at'])
            if kind == 'tar' and (min(y0, y1) <= TAR_DEPTH or max(y0, y1) >= H - 1 or min(x0, x1) == 0 or max(x0, x1) >= W - 1):
                skipped.append((f['kind'], f['at'], 'tar pit edge')); continue
            if kind == 'pad' and f['kind'] == 'banding':
                skipped.append((f['kind'], f['at'], 'chevron / ring line')); continue
            if name == 'spikeA_up' and f['kind'] == 'banding':
                skipped.append((f['kind'], f['at'], 'needle face column (joining it to the outline thins the spike)')); continue
            if kind == 'fx' and f['kind'] == 'stray' and name.startswith(('b_prismball', 'b_drone')):
                skipped.append((f['kind'], f['at'], 'trailing spark / dash (meant)')); continue
            if kind == 'fx' and f['kind'] == 'banding' and name.startswith('slash'):
                skipped.append((f['kind'], f['at'], 'slash edge band: fixed at the source, joining would drop the side colour')); continue
            if name.startswith('jet_up') and f['kind'] == 'stray' and max(y0, y1) < 6:
                skipped.append((f['kind'], f['at'], 'ember above the flame (a meant spark)')); continue
            if f['kind'] == 'jagged':
                skipped.append((f['kind'], f['at'], 'rhythm call')); continue
            px = [(x, y) for x in range(min(x0, x1), max(x0, x1) + 1) for y in range(min(y0, y1), max(y0, y1) + 1)]
            for x, y in px:
                nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < H]
                cur = tuple(img[y, x, :3])
                if f['kind'] == 'stray':
                    op = [tuple(img[yy, xx, :3]) for xx, yy in nb if img[yy, xx, 3]]
                    if not op: cmds.append(('erase', x, y)); continue
                    cmds.append((hexc(max(set(op), key=op.count)), x, y))
                elif f['kind'] == 'corner':
                    # inner side: the neighbour that is opaque and not the corner's own colour, most common first
                    inner = [tuple(img[yy, xx, :3]) for xx, yy in nb if img[yy, xx, 3] and tuple(img[yy, xx, :3]) != cur]
                    if inner: cmds.append((hexc(max(set(inner), key=inner.count)), x, y))
                    else: cmds.append(('erase', x, y))
                elif f['kind'] == 'banding':
                    side = [tuple(img[yy, xx, :3]) for xx, yy in nb if img[yy, xx, 3] and tuple(img[yy, xx, :3]) != cur]
                    if side: cmds.append((hexc(min(side, key=lum)), x, y))
            fixes += [(f['kind'], f['at'])]
        if not cmds: break
        for c, x, y in cmds:
            if c == 'erase': run('pixel', b, 'l1', '--erase', '--cells', '%d,%d' % (x, y))
            else:
                r = run('pixel', b, 'l1', '--color', c, '--cells', '%d,%d' % (x, y))
                if r.returncode: print(name, 'klad pixel failed', c, x, y, r.stderr[:120])
        e = run('export', b, '-o', WK + name + '_t.png')
        img = np.array(Image.open(WK + name + '_t.png').convert('RGBA'))
        img[:, :, 3] = np.where(img[:, :, 3] >= 128, 255, 0)
    return img, fixes, skipped


if MODE == 'sheet':
    FA, FJ = np.array(Image.open(SRC + SHEET + '.png').convert('RGBA')), json.load(open(SRC + SHEET + '.json')); NF = FA.copy(); log = {}
    for k, v in FJ.items():
        x, y, w, h = v[:4]
        if not k.startswith(PRE): continue
        t, fx, sk = touch(k, FA[y:y + h, x:x + w].copy(), 'plate'); log[k] = (fx, sk); NF[y:y + h, x:x + w] = t
    Image.fromarray(NF).save(OUT + SHEET + '.png'); json.dump(FJ, open(OUT + SHEET + '.json', 'w'))
    json.dump({k: {'fixed': v[0], 'skipped': v[1]} for k, v in log.items()}, open(OUT + 'touchup_log.json', 'w'), indent=0)
    print('klad touch-up (%s): %d fixed by rule, %d skipped, in %d sprites' % (SHEET, sum(len(v[0]) for v in log.values()), sum(len(v[1]) for v in log.values()), len(log)))
    for k, v in log.items(): print('  ', k, v[0], '| skipped', v[1]) if v[0] or v[1] else None
    sys.exit(0)
if MODE == 'fx':
    # effects sheet (art/traps/fx_px.py): each sprite on its own; skipped by design: prismball and drone trailing sparks / dashes
    FA, FJ = np.array(Image.open(SRC + 'fx.png')), json.load(open(SRC + 'fx.json')); NF = FA.copy(); log = {}
    for k, (x, y, w, h) in FJ.items():
        t, fx, sk = touch(k, FA[y:y + h, x:x + w].copy(), 'fx'); log[k] = (fx, sk); NF[y:y + h, x:x + w] = t
    Image.fromarray(NF).save(OUT + 'fx.png'); json.dump(FJ, open(OUT + 'fx.json', 'w'))
    json.dump({k: {'fixed': v[0], 'skipped': v[1]} for k, v in log.items()}, open(OUT + 'touchup_log.json', 'w'), indent=0)
    print('klad touch-up (fx): %d fixed by rule, %d skipped by design, in %d sprites' % (sum(len(v[0]) for v in log.values()), sum(len(v[1]) for v in log.values()), len(log)))
    sys.exit(0)
A, J = np.array(Image.open(SRC + 'floor24.png')), json.load(open(SRC + 'floor24.json'))
A2, J2 = np.array(Image.open(SRC + 'floor16.png')), json.load(open(SRC + 'floor16.json'))
base_of = lambda k: ('socket' if k.startswith(('spike', 'ring')) else 'jet' if k.startswith('jet') else 'rod' if k.startswith('rod') else
                     'pad' if k.startswith('gust') else 'drain' if k.startswith('rip') else None)
cell = lambda k: A[J[k][1]:J[k][1] + 24, J[k][0]:J[k][0] + 16].copy()
log, NA, NA2 = {}, A.copy(), A2.copy()
bases = {}
for k in ('socket', 'jet', 'rod', 'pad', 'drain'):
    bases[k], fx, sk = touch(k, cell(k), 'pad' if k in ('pad', 'drain') else 'plate'); log[k] = (fx, sk)
    NA[J[k][1]:J[k][1] + 24, J[k][0]:J[k][0] + 16] = bases[k]
for k in J:
    if k in bases: continue
    b = base_of(k); comp = bases[b].copy(); st = cell(k); m = st[:, :, 3] > 0; comp[m] = st[m]
    t, fx, sk = touch(k, comp, 'pad' if b in ('pad', 'drain') else 'plate'); log[k] = (fx, sk)
    out = t.copy(); same = (t == bases[b]).all(2) & (t[:, :, 3] > 0); out[same] = 0
    NA[J[k][1]:J[k][1] + 24, J[k][0]:J[k][0] + 16] = out
for k, (x, y, w, h) in J2.items():
    if not k.startswith('tar'): continue
    t, fx, sk = touch(k, A2[y:y + h, x:x + w].copy(), 'tar'); log[k] = (fx, sk); NA2[y:y + h, x:x + w] = t
G, fx, sk = touch('glyph48', np.array(Image.open(SRC + 'glyph48.png').convert('RGBA')), 'glyph'); log['glyph48'] = (fx, sk)
for i in range(3):
    for j in range(3):
        x, y = J2['glyph%d%d' % (i, j)][:2]; NA2[y:y + 16, x:x + 16] = G[j * 16:(j + 1) * 16, i * 16:(i + 1) * 16]
Image.fromarray(NA).save(OUT + 'floor24.png'); Image.fromarray(NA2).save(OUT + 'floor16.png'); Image.fromarray(G).save(OUT + 'glyph48.png')
json.dump(J, open(OUT + 'floor24.json', 'w')); json.dump(J2, open(OUT + 'floor16.json', 'w'))
json.dump({k: {'fixed': v[0], 'skipped': v[1]} for k, v in log.items()}, open(OUT + 'touchup_log.json', 'w'), indent=0)
nf = sum(len(v[0]) for v in log.values()); ns = sum(len(v[1]) for v in log.values())
print('klad touch-up: %d findings fixed by rule, %d skipped by design, in %d sprites (log %s)' % (nf, ns, len(log), OUT + 'touchup_log.json'))

#!/bin/bash
# klad check of every round 8 sprite (state sprites composited on their base; the glyph whole at 48 x 48). Usage: kcheck.sh <floor3d out>
K=/home/claude/klad/target/linux/release/klad; W=$1; D=$W/klad; rm -rf $D; mkdir -p $D; cd $D
python3 - "$W" <<'PY'
import json, sys
from PIL import Image
W = sys.argv[1] + '/'
A, J = Image.open(W + 'floor24.png'), json.load(open(W + 'floor24.json')); A2, J2 = Image.open(W + 'floor16.png'), json.load(open(W + 'floor16.json'))
base = lambda k: ('socket' if k.startswith(('spike', 'ring')) else 'jet' if k.startswith('jet') else 'rod' if k.startswith('rod') else 'pad' if k.startswith('gust') else 'drain' if k.startswith('rip') else None)
for k, (x, y, w, h, _) in J.items():
    im = Image.new('RGBA', (w, h)); b = base(k)
    if b and k != b: bx, by = J[b][:2]; im.alpha_composite(A.crop((bx, by, bx + w, by + h)))
    im.alpha_composite(A.crop((x, y, x + w, y + h))); im.save(k + '.png')
for k, (x, y, w, h) in J2.items():
    if k.startswith('tar'): A2.crop((x, y, x + w, y + h)).save(k + '.png')
Image.open(W + 'glyph48.png').save('glyph48.png')
PY
for f in *.png; do k=${f%.png}; $K import $f -o $k.klad >/dev/null 2>&1 && $K check $k.klad --json > $k.json 2>/dev/null; done
python3 - <<'PY'
import json, glob, collections
tot = collections.Counter(); groups = collections.defaultdict(collections.Counter); nmaj = 0; n = 0
for f in sorted(glob.glob('*.json')):
    k = f[:-5]; fs = json.load(open(f)).get('findings', []); n += 1
    g = next((p for p in ('spikeA', 'spikeB', 'ring', 'jet_up', 'jet_tell', 'rod_up', 'rod_tell', 'gust', 'rip', 'tar', 'glyph') if k.startswith(p)), k)
    c = collections.Counter((x['kind'], 'minor' if x.get('minor') else 'MAJOR') for x in fs); tot.update(c); groups[g].update(c)
    nmaj += any(not x.get('minor') for x in fs)
print("klad 1.0.2 check:", n, "sprites,", nmaj, "with major findings; totals", dict(tot))
for g, c in groups.items(): print(" ", g, dict(c))
PY

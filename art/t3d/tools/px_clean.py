# Clean-up of the converted 32 px frames, driven by klad's own check (stray pixels, doubled corners).
# usage: python3 px_clean.py <who> <tags comma-separated>   (edits $PX32/<who>_<tag>.json and _1x.png in place)
import json, subprocess, sys, collections, os
from PIL import Image
WHO = sys.argv[1]
PX32 = os.environ.get('PX32', 'px32')
K_BIN = os.environ.get('KLAD', '/home/claude/klad/target/linux/release/klad')
DIRS = tuple(sys.argv[2].split(',')) if len(sys.argv) > 2 else ('SE', 'E', 'NE', 'N', 'NW', 'W', 'SW')
# ---------------------------------------------------------------- CONFIG
# rounds of check -> fix
PASSES = 4
# details that are meant to be single pixels (eyes, mouth, visor glint): never "fixed"
PROTECT = {'kaymuse': set('eWQt'), 'ranger': set('c'), 'crusader': set('V'), 'crusaderb': set('V'), 'skeleton': set('eEk'), 'wraith': set('W'), 'summoner': set('eEk'),
           'drone': set('eE'), 'imp': set('yF'), 'shieldwall': set('c'), 'grabber': set('c'), 'herder': set('c'), 'charm': set('cp')}[WHO]
OUTLINE = 'K'
os.makedirs('klad', exist_ok=True)

def load(d): return json.load(open(f'{PX32}/{WHO}_{d}.json'))
def save(d, j):
    json.dump(j, open(f'{PX32}/{WHO}_{d}.json', 'w'))
    img = Image.new('RGBA', (32, 32)); px = img.load()
    for y, r in enumerate(j['rows']):
        for x, ch in enumerate(r):
            if ch != '.': h = j['pal'][ch]; px[x, y] = (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255)
    img.save(f'{PX32}/{WHO}_{d}_1x.png')
RUN = 0
def findings(grids, pal):
    global RUN
    RUN += 1; f = f'klad/{WHO}_clean_{os.getpid()}_{RUN}.klad'
    subprocess.run([K_BIN, 'new', f, '--pixel', '32x32', '--frames', str(len(grids))], check=True, capture_output=True)
    for k, h in pal.items(): subprocess.run([K_BIN, 'palette', f, '--add', h, '--name', f'c{ord(k)}'], capture_output=True)
    ops = []
    for i, rows in enumerate(grids):
        if i: ops.append({'op': 'cel', 'new': 'l1', 'frame': i, 'hold': 1})
        ops.append({'op': 'pixel', 'layer': 'l1', 'frame': i, 'rows': rows, 'legend': {k: f'c{ord(k)}' for k in pal}, 'at': [0, 0]})
    open(f'klad/{WHO}_clean.jsonl', 'w').write('\n'.join(json.dumps(o) for o in ops))
    subprocess.run([K_BIN, 'apply', f, '--file', f'klad/{WHO}_clean.jsonl'], check=True, capture_output=True)
    out = subprocess.run([K_BIN, 'check', f, '--all', '--json'], capture_output=True, text=True).stdout
    return json.loads(out)['findings']
def nb(g, x, y, diag=True):
    ds = [(1, 0), (-1, 0), (0, 1), (0, -1)] + ([(1, 1), (1, -1), (-1, 1), (-1, -1)] if diag else [])
    return [g[y + dy][x + dx] for dx, dy in ds if 0 <= x + dx < 32 and 0 <= y + dy < 32]

js = {d: load(d) for d in DIRS}; pal = js[DIRS[0]]['pal']
def outer_k(g, x, y):
    return g[y][x] == OUTLINE and any(0 <= x + dx < 32 and 0 <= y + dy < 32 and g[y + dy][x + dx] == '.' for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
doubles = 0
for d in DIRS:
    g = [list(r) for r in js[d]['rows']]; src = [r[:] for r in g]
    for y in range(32):
        for x in range(32):
            if src[y][x] != OUTLINE or outer_k(src, x, y): continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                ox, oy = x - dx, y - dy
                if 0 <= x + dx < 32 and 0 <= y + dy < 32 and 0 <= ox < 32 and 0 <= oy < 32 and outer_k(src, x + dx, y + dy) \
                        and src[oy][ox] not in '.' + OUTLINE:
                    c = collections.Counter(c for c in nb(src, x, y) if c not in '.' + OUTLINE and c not in PROTECT)
                    if c: g[y][x] = c.most_common(1)[0][0]; doubles += 1
                    break
    js[d]['rows'] = [''.join(r) for r in g]
before = None
for p in range(PASSES):
    grids = [js[d]['rows'] for d in DIRS]
    fs = findings(grids, pal)
    counts = collections.Counter(f['kind'] for f in fs)
    if before is None: before = dict(counts)
    changed = 0
    for f in fs:
        if f['kind'] not in ('stray', 'corner'): continue
        d = DIRS[f['frame']]; x, y = f['at']; g = [list(r) for r in js[d]['rows']]; ch = g[y][x]
        if ch in PROTECT or ch == '.': continue
        if ch == OUTLINE:
            n4 = nb(g, x, y, diag=False)
            if '.' in n4 and all(c in '.' + OUTLINE for c in n4): new = '.'
            elif '.' not in n4:
                c = collections.Counter(c for c in nb(g, x, y) if c not in '.' + OUTLINE and c not in PROTECT)
                new = c.most_common(1)[0][0] if c else ch
            else: new = ch
        else:
            c = collections.Counter(c for c in nb(g, x, y) if c not in '.' + OUTLINE + ch and c not in PROTECT)
            new = c.most_common(1)[0][0] if c else ch
        if new != ch:
            g[y][x] = new; js[d]['rows'] = [''.join(r) for r in g]; changed += 1
    if not changed: break
fs = findings([js[d]['rows'] for d in DIRS], pal)
after = dict(collections.Counter(f['kind'] for f in fs))
for d in DIRS: save(d, js[d])
print('klad findings before', before, 'after', after)

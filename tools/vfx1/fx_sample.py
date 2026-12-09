# Effects sample (2026-12-09 round 11): today's shots / slash / muzzle flash / sparks (top) vs art/traps/fx_px.py output (bottom) in a small
# room on the game's floor with the round 7 turrets and Kaymuse. A composite from the atlases, not a game capture.
# Usage: python3 tools/vfx1/fx_sample.py <fx dir (fx.png, fx.json)> <out png> [scale]
import json, re, sys
from PIL import Image
F = sys.argv[1].rstrip('/') + '/'; OUTP = sys.argv[2]; SC = int(sys.argv[3]) if len(sys.argv) > 3 else 4
A, J = Image.open(F + 'fx.png'), json.load(open(F + 'fx.json'))
src = open('builds/e4b/index.html').read().split('\n')
c = {k: list(map(int, v.split(','))) for k, v in re.findall(r'"([A-Za-z0-9_]+)":\[([0-9,]+)\]', [l for l in src if l.strip().startswith('"c":')][0])}
L = lambda p: Image.open(p).convert('RGBA')
C, FA, SP = L('builds/e4b/assets/tiles_c_atlas.png'), L('builds/e4b/assets/floor_atlas.png'), L('builds/e4b/assets/sprites_atlas.png')
T, TJ = Image.open('docs/art1/round7/traps32.png'), json.load(open('docs/art1/round7/traps32.json'))


def scene(new):
    im = Image.new('RGBA', (14 * 16, 5 * 16))
    for r in range(5):
        for cc in range(14):
            k = (cc * 7 + r * 3) % 8; im.alpha_composite(FA.crop((k * 16, 0, k * 16 + 16, 16)), (cc * 16, r * 16))
    get = (lambda k: A.crop((J[k][0], J[k][1], J[k][0] + J[k][2], J[k][1] + J[k][3]))) if new else (lambda k: C.crop((c[k][0], c[k][1], c[k][0] + c[k][2], c[k][1] + c[k][3])))
    for key, (tx, ty) in (('tur_yours_1_0', (2, 2)), ('tur_hero_3_0', (11, 1))):
        x, y, w, h, g = TJ[key]; im.alpha_composite(T.crop((x, y, x + w, y + h)), (tx * 16 + 8 - 16, ty * 16 + 8 + 6 - g))
    im.alpha_composite(get('flash_yours_0'), (2 * 16 + 12, 2 * 16 + 2)); im.alpha_composite(get('flash_hero_1'), (11 * 16 - 4, 1 * 16 + 2))
    for k, (x, y) in (('b_fireball_yours_0', (70, 40)), ('b_prismball_hero_4', (150, 24)), ('b_drone_yours_2', (40, 56)),
                      ('b_drone_hero_3', (170, 50)), ('b_fireball_hero_4', (130, 24)), ('b_prismball_yours_1', (60, 70))):
        im.alpha_composite(get(k), (x - 6, y - 6))
    im.alpha_composite(SP.crop((0, 0, 32, 32)), (6 * 16 + 8 - 16, 2 * 16 + 8 + 6 - 28))
    im.alpha_composite(get('slash0_0'), (6 * 16 + 8 - 20, 2 * 16 + 8 - 20)); im.alpha_composite(get('slash4_1'), (8 * 16 + 8 - 20, 3 * 16 + 8 - 20))
    for k, (x, y) in (('spark_yours', (150, 60)), ('spark_hero', (156, 64))): im.alpha_composite(get(k), (x - 2, y - 2))
    return im


o, n = scene(False), scene(True)
p = Image.new('RGBA', (o.width, o.height * 2 + 3), (255, 255, 255, 255)); p.paste(o, (0, 0)); p.paste(n, (0, o.height + 3))
p.resize((p.width * SC, p.height * SC), Image.NEAREST).save(OUTP); print(OUTP)

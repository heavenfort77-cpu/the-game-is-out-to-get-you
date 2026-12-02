# Floor tile sample (batch 9b), Tilt-20 chibi style. Run: python3 floor.py  (needs Pillow, numpy, sprites20.json beside it)
# Output: floor/ (tiles at 1x, sheet, mock beside Kaymuse and the rangers at scale B) and pass/fail lines.
import json, os, colorsys
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
CONFIG = {
    # tile size in game pixels (room tile T)
    "T": 16,
    # floor ramp, plum stone, darkest first. Ramp rule: shade moves hue toward red/purple and darker, lit toward warm and lighter.
    # D seam between stones (deepest, right and bottom edge), s stone shade (bottom bevel row), a stone base on even tiles, b stone base on odd tiles (keeps the game's checker),
    # w worn tone (left edge and worn patches), L lit bevel on the top edge (key light upper left)
    "PAL": {"D": "#0c0910", "s": "#120d17", "a": "#17121e", "b": "#1b1624", "w": "#211a2b", "L": "#2b2337"},
    # share of tiles that get the crack, tally-scratch and worn variants picked by a fixed hash of column and row
    # (round 1: 18% cracks, 7% tallies and a worn patch on every tile read as a rivet grid; round 3: 2% tallies still read as wallpaper)
    "CRACK_SHARE": 0.06,
    "TALLY_SHARE": 0.006,
    "WORN_SHARE": 0.15,
    # mock room size in tiles (columns, rows) and display zoom for the enlarged copy
    "MOCK": (12, 6),
    "ZOOM": 3,
    # gates: colours per tile (16 px rung cap), orphan share cap, max contrast inside the floor (keeps it quieter than the figures)
    "CAP_COLOURS": 8, "CAP_ORPHANS": 0.18, "CAP_FLOOR_CONTRAST": 1.6,
    # figure edge-contrast target (share of outline pixels where the outline or the pixel inside it reaches 3:1 against the floor under it)
    "EDGE_TARGET": 0.50,
}
# ==================================================

T = CONFIG["T"]
PAL = {k: tuple(int(v[i:i + 2], 16) for i in (1, 3, 5)) for k, v in CONFIG["PAL"].items()}

# Stone face details as grids ('.' = base). Pixel-perfect 1 px lines (no L-corners), clusters of 3+ px.
WEAR = [  # worn rise in the upper-left quarter, where the key light catches it (round 2 centre dot read as a rivet)
    "................",
    "................",
    "................",
    "...ww...........",
    "..wwww..........",
    "...www..........",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
]
CRACK = [  # a hairline crack from the upper edge, deep tone with its lit lip on the upper-left side
    "................",
    "....D...........",
    "....LD..........",
    ".....D..........",
    ".....LD.........",
    "......D.........",
    "......D.........",
    "......LD........",
    "........D.......",
    "........D.......",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
]
TALLY = [  # five scratches, the fifth across: someone counted the days. Again.
    "................",
    "................",
    "................",
    "................",
    "....D.D.D.D.....",
    "....D.D.D.DD....",
    "....D.D.DDD.....",
    "....D.DDD.D.....",
    "....DDD.D.D.....",
    "...DD.D.D.D.....",
    "....D.D.D.D.....",
    "................",
    "................",
    "................",
    "................",
    "................",
]


def tile(parity, variant):
    g = [["a" if parity == 0 else "b"] * T for _ in range(T)]
    for y in range(T):
        for x in range(T):
            if x == T - 1 or y == T - 1:
                g[y][x] = "D"
            elif y == T - 2:
                g[y][x] = "s"
            elif y == 0:
                g[y][x] = "L"
            elif x == 0:
                g[y][x] = "w"
    over = {"plain": None, "worn": WEAR, "crack": CRACK, "tally": TALLY}[variant]
    if over is None:
        return g
    for y in range(T):
        for x in range(T):
            ch = over[y][x]
            if ch != "." and 0 < x < T - 2 and 0 < y < T - 2:
                g[y][x] = ch
    return g


def to_img(g):
    a = np.zeros((len(g), len(g[0]), 4), np.uint8)
    for y, row in enumerate(g):
        for x, ch in enumerate(row):
            if ch != ".":
                a[y, x, :3] = PAL[ch] if ch in PAL else ch
                a[y, x, 3] = 255
    return a


def h(c, r):  # fixed 32-bit integer hash, same in the game (Math.imul). Round 2 used a xor of products: crack and tally tiles fell in visible rows.
    M = 0xFFFFFFFF
    v = (c * 374761393 + r * 668265263 + 1013904223) & M
    v = ((v ^ (v >> 13)) * 1274126177) & M
    v ^= v >> 16
    return (v & 1023) / 1024


def variant_at(c, r):
    v = h(c, r)
    t, c, w = CONFIG["TALLY_SHARE"], CONFIG["CRACK_SHARE"], CONFIG["WORN_SHARE"]
    return "tally" if v < t else ("crack" if v < t + c else ("worn" if v < t + c + w else "plain"))


def lum(c):
    def ch(v):
        v /= 255
        return v / 12.92 if v <= 0.03928 else ((v + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(c[0]) + 0.7152 * ch(c[1]) + 0.0722 * ch(c[2])


def contrast(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


# ---------- sprites ----------
S = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sprites20.json")))


def sprite(who, key, palname=None):
    grid = S["frames"][who][key]
    pal = S["pal"][palname or who]
    a = np.zeros((32, 32, 4), np.uint8)
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != ".":
                hx = pal[ch]
                a[y, x, :3] = [int(hx[i:i + 2], 16) for i in (1, 3, 5)]
                a[y, x, 3] = 255
    return a


def floor_old(c, r):
    col = "#1a1621" if (c + r) % 2 else "#16121c"
    t = np.zeros((T, T, 4), np.uint8)
    t[:, :, :3] = [int(col[i:i + 2], 16) for i in (1, 3, 5)]
    t[:, :, 3] = 255
    return t


def floor_new(c, r):
    return to_img(tile((c + r) % 2, variant_at(c, r)))


def room(floorfn, cols, rows):
    im = np.zeros((rows * T, cols * T, 4), np.uint8)
    for r in range(rows):
        for c in range(cols):
            im[r * T:(r + 1) * T, c * T:(c + 1) * T] = floorfn(c, r)
    return im


def paste(dst, src, x, y):
    m = src[:, :, 3] > 0
    dst[y:y + 32, x:x + 32][m] = src[m]


def edge_share(spr, floor_img, ox, oy):
    """Outline pixels (opaque with a clear 4-neighbour): pass if the pixel or one opaque 4-neighbour inside reaches 3:1 vs the floor pixel beside it."""
    al = spr[:, :, 3] > 0
    tot = ok = 0
    for y in range(32):
        for x in range(32):
            if not al[y, x]:
                continue
            outs = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if not (0 <= x + dx < 32 and 0 <= y + dy < 32 and al[y + dy, x + dx])]
            if not outs:
                continue
            tot += 1
            ins = [spr[y + dy, x + dx, :3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < 32 and 0 <= y + dy < 32 and al[y + dy, x + dx]]
            good = False
            for (fx, fy) in outs:
                fx2, fy2 = min(max(ox + fx, 0), floor_img.shape[1] - 1), min(max(oy + fy, 0), floor_img.shape[0] - 1)
                bg = floor_img[fy2, fx2, :3]
                if contrast(spr[y, x, :3], bg) >= 3 or any(contrast(p, bg) >= 3 for p in ins):
                    good = True
            ok += good
    return ok / max(tot, 1)


def main():
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "floor")
    os.makedirs(out, exist_ok=True)
    fails = []
    # ---- tiles ----
    tiles = {}
    for p in (0, 1):
        for v in ("plain", "worn", "crack", "tally"):
            a = to_img(tile(p, v))
            tiles[(p, v)] = a
            Image.fromarray(a).save(f"{out}/floor_{'ab'[p]}_{v}_1x.png")
    sheet = np.zeros((T, T * 8 + 7, 4), np.uint8)
    for i, k in enumerate(tiles):
        sheet[:, i * (T + 1):i * (T + 1) + T] = tiles[k]
    Image.fromarray(sheet).save(f"{out}/floor_tiles_1x.png")
    Image.fromarray(sheet).resize((sheet.shape[1] * 8, T * 8), Image.NEAREST).save(f"{out}/floor_tiles_8x.png")
    # ---- gates ----
    allc = set()
    for k, a in tiles.items():
        cols = {tuple(px) for px in a.reshape(-1, 4)[:, :3]}
        allc |= cols
        if (a[:, :, 3] % 255).any():
            fails.append(f"{k}: semi-transparent pixels")
        if len(cols) > CONFIG["CAP_COLOURS"]:
            fails.append(f"{k}: {len(cols)} colours > {CONFIG['CAP_COLOURS']}")
    # orphans on a tiled 3x3 patch (inner tile), so edges count against their real neighbours
    patch = room(floor_new, 8, 8)
    rgb = patch[:, :, :3].astype(int)
    orph = 0
    n = 0
    for y in range(1, patch.shape[0] - 1):
        for x in range(1, patch.shape[1] - 1):
            n += 1
            c = rgb[y, x]
            if not any((rgb[y + dy, x + dx] == c).all() for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                orph += 1
    orph_share = orph / n
    if orph_share > CONFIG["CAP_ORPHANS"]:
        fails.append(f"orphans {orph_share:.1%} > {CONFIG['CAP_ORPHANS']:.0%}")
    pal = list(PAL.values())
    fc = max(contrast(a, b) for a in pal for b in pal)
    if fc > CONFIG["CAP_FLOOR_CONTRAST"]:
        fails.append(f"floor inner contrast {fc:.2f} > {CONFIG['CAP_FLOOR_CONTRAST']}")
    # L-corners in the detail lines (pixel-perfect lines)
    lc = 0
    m = np.array([[ch == "D" for ch in row] for row in CRACK])
    for y in range(1, T - 1):
        for x in range(1, T - 1):
            if m[y, x]:
                v = int(m[y - 1, x]) + int(m[y + 1, x]); hz = int(m[y, x - 1]) + int(m[y, x + 1])
                if v == 1 and hz == 1:
                    lc += 1
    if lc:
        fails.append(f"crack: {lc} L-corners")
    # ---- figure edge contrast, every sub-tile offset, old floor vs new floor ----
    big_old, big_new = room(floor_old, 4, 4), room(floor_new, 4, 4)
    figs = [("Kaymuse black", sprite("kaymuse", "S")), ("Kaymuse E", sprite("kaymuse", "E"))]
    for nm in ("ranger", "blue", "yellow", "green", "pink"):
        figs.append((("Red" if nm == "ranger" else nm.capitalize()) + " S", sprite("ranger", "S", nm)))
    rows = []
    for nm, spr in figs:
        so = sn = 0
        k = 0
        for oy in range(0, 16, 3):
            for ox in range(0, 16, 3):
                so += edge_share(spr, big_old, ox + 8, oy + 8)
                sn += edge_share(spr, big_new, ox + 8, oy + 8)
                k += 1
        so, sn = so / k, sn / k
        rows.append((nm, so, sn))
        if sn + 1e-9 < so - 0.01:
            fails.append(f"{nm}: edge contrast {sn:.0%} on the new floor < {so:.0%} on the old floor")
    # ---- mock: old floor vs new floor, same figures, scale B (sprite pixel = game pixel) ----
    cols, rws = CONFIG["MOCK"]
    panels = []
    for fn in (floor_old, floor_new):
        im = room(fn, cols, rws)
        paste(im, sprite("kaymuse", "S"), 2 * T + 6, 1 * T + 10)
        paste(im, sprite("kaymuse", "SE"), 5 * T + 2, 3 * T + 4)
        paste(im, sprite("ranger", "SW"), 8 * T + 4, 1 * T + 6)
        paste(im, sprite("ranger", "S", "blue"), 9 * T + 8, 3 * T + 10)
        panels.append(im)
    gap = np.zeros((rws * T, 4, 4), np.uint8); gap[:, :, 3] = 255
    mock = np.concatenate([panels[0], gap, panels[1]], 1)
    Image.fromarray(mock).save(f"{out}/floor_mock_scaleB_1x.png")
    z = CONFIG["ZOOM"]
    Image.fromarray(mock).resize((mock.shape[1] * z, mock.shape[0] * z), Image.NEAREST).save(f"{out}/floor_mock_scaleB_{z}x.png")
    # ---- report ----
    print(f"colours: set {len(allc)} (cap {CONFIG['CAP_COLOURS']} per tile)")
    print(f"crack L-corners: {lc}")
    print(f"orphans on an 8x8 tiled patch: {orph_share:.1%} (cap {CONFIG['CAP_ORPHANS']:.0%})")
    print(f"max contrast inside the floor: {fc:.2f}:1 (cap {CONFIG['CAP_FLOOR_CONTRAST']})")
    for nm, so, sn in rows:
        print(f"edge >=3:1  {nm:14s} old {so:5.1%}  new {sn:5.1%}  target {CONFIG['EDGE_TARGET']:.0%}")
    print("variant mix in a 26x12 room:", {v: sum(variant_at(c, r) == v for c in range(26) for r in range(12)) for v in ("plain", "worn", "crack", "tally")})
    print("FAIL" if fails else "PASS", *fails, sep="\n  ")


if __name__ == "__main__":
    main()

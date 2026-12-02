# Batch A tiles (assets 2-10 of claude/art/asset-list.md), Tilt-20 chibi style. Run: python3 tiles_a.py  (needs floor.py and sprites20.json beside it)
# Output: tiles_a/ (each asset at 1x, the game atlas tiles_a_atlas.png + tiles_a_atlas.json, an 8x sheet) and pass/fail lines.
import json, math, os
import numpy as np
from PIL import Image
import floor as FL

# ===================== CONFIG =====================
CONFIG = {
    # wall top face: base, lit rim (edge facing the key light), seam between top stones, shade rim (edge away from the light)
    "WALL_TOP": {"base": "#362c42", "rim": "#504363", "seam": "#2c2437", "shade": "#221b2b"},
    # wall front face (5 px tall, shown where the tile below is not wall): lip, brick face, brick joint, foot shade (= joint, keeps 8 colours), contact line on the floor
    # (round 1: wall top #2c2436 was 1.19:1 against the floor, it did not read raised)
    "WALL_FRONT": {"lip": "#43384f", "face": "#2a2335", "joint": "#1b1622", "foot": "#1b1622", "contact": "#0c0910"},
    # height of the wall front face in px (20-degree camera: about 5 px per 16 px of height)
    "FRONT_H": 5,
    # exit stairs, open (green = the game's exit cue #5ee08a kept): nearest step to deepest, plus the lit tread edge
    "EXIT_OPEN": ["#5ee08a", "#2f8a52", "#1c4a30", "#0e2418"], "EXIT_EDGE": "#b8ffd0",
    # exit shut: steps in dull red (#4a2a2a = the game's shut colour kept), portcullis iron lit / base / stud
    "EXIT_SHUT": ["#6e3a32", "#4a2a2a", "#2e1a1c", "#1a0e12"], "IRON": ["#8e84a0", "#5a5068", "#c9c3d0"],
    # tar: deep, base, slick, gloss, highlight (round 1 was lighter: Kaymuse side view fell to 47% edge contrast on it)
    "TAR": ["#0d0c06", "#171609", "#22210e", "#33311a", "#5e5a2e"],
    # tar pit far wall face (faces the camera and the key light; >= 1.3:1 against the tar base)
    "PIT_FACE": "#3b3147",
    # plum outline for props and traps (same as the rangers' K)
    "PLUM": "#2b1620",
    # trap socket plate: lit, base, shade, hole
    "PLATE": ["#52495f", "#3a3346", "#2a2433", "#0c0910"],
    # flame jet vent: ember dark, ember, glow
    "EMBER": ["#3a1d14", "#6e2a16", "#b8441c"],
    # lightning rod stud: gold lit, base, shade (Kaymuse's gold ramp + the game's rodBase)
    "GOLD": ["#f0b848", "#a86a28", "#6b5a1a"],
    # pad / riptide grate: ring lit, ring, ring shade, dark inside, blade, hub
    "PAD": ["#7c9cc0", "#4a6a8a", "#2d4560", "#0c1018", "#3a5470", "#cfeaff"],
    # vines: outline (darkest green), dark, base, lit, highlight, thorn. Owner 07:42: round 4 vines (lit #3ccf5a, highlight #9cf2a8) were the brightest thing on the floor
    "VINE": ["#0a160d", "#14301c", "#1f4f2c", "#2e7a3e", "#5fae74", "#b9b0a2"],
    # curse glyph (3x3 tiles = one 48 px circle): carved groove, dim line, glow (= the game's mystic), hot spark
    "GLYPH": ["#1a0f2e", "#3a2466", "#8a4dff", "#c9a6ff"],
    # gates: colour caps (16 px rung 8; exit is a 32 px piece: minor-figure cap 13), orphan cap, figure edge target, wall top vs floor contrast floor
    "CAP16": 8, "CAP32": 13, "CAP_ORPHANS": 0.18, "EDGE_TARGET": 0.50, "WALL_RAISED": 1.3,
    # warning colours the decoration must never use
    "WARN": ["#ff7a3c", "#fff2a8", "#ff2e6b", "#ff9ab6", "#ff3355", "#e8c24a", "#c0283a"],
}
# ==================================================

T = 16


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def blank(w=T, h=T):
    return np.zeros((h, w, 4), np.uint8)


def put(a, x, y, h):
    if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]:
        a[y, x, :3] = rgb(h)
        a[y, x, 3] = 255


def from_grid(rows, legend, w=None, h=None, ox=0, oy=0, a=None):
    a = blank(w or T, h or T) if a is None else a
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                put(a, ox + x, oy + y, legend[ch])
    return a


def over(dst, src):
    m = src[:, :, 3] > 0
    dst[m] = src[m]
    return dst


# ---------- 2 wall (autotile on 4 neighbours: N, E, S, W are wall) ----------
def wall(n, e, s, w):
    WT, WF = CONFIG["WALL_TOP"], CONFIG["WALL_FRONT"]
    a = blank()
    fh = 0 if s else CONFIG["FRONT_H"]
    top = T - fh
    for y in range(top):
        for x in range(T):
            c = WT["base"]
            course = y // 8
            if y % 8 == 7:
                c = WT["seam"]
            elif (x + (4 if course % 2 else 0)) % 8 == 7:
                c = WT["seam"]
            put(a, x, y, c)
    for y in range(top):
        if not w:
            put(a, 0, y, WT["rim"])
        if not e:
            put(a, T - 1, y, WT["shade"])
    if not n:
        for x in range(T):
            put(a, x, 0, WT["rim"])
        if not e:
            put(a, T - 1, 0, WT["shade"])
    if fh:
        # front face: lip, two brick rows with joints every 8 px (offset from the top courses), foot, contact line
        for x in range(T):
            put(a, x, top, WF["lip"])
            for y in (top + 1, top + 2):
                put(a, x, y, WF["joint"] if (x + 2) % 8 == 7 else WF["face"])
            put(a, x, top + 3, WF["foot"])
            put(a, x, top + 4, WF["contact"])
        if not e:
            for y in range(top, T):
                put(a, T - 1, y, WF["contact"] if y == T - 1 else WF["joint"])
        if not w:
            put(a, 0, top, WT["rim"])
    return a


# floor overlays next to walls: contact shade under a wall to the north, cast shadow from a wall to the west (key light upper left)
def floor_ao_n():
    a = blank()
    for x in range(T):
        put(a, x, 0, FL.CONFIG["PAL"]["D"])
    return a


def floor_sh_w():
    a = blank()
    for y in range(T):
        put(a, 0, y, FL.CONFIG["PAL"]["D"])
        put(a, 1, y, FL.CONFIG["PAL"]["s"])
    return a


# ---------- 3 exit (16x32, steps down to the east; open = green cue, shut = dull red + portcullis) ----------
def exit_sprite(open_):
    WT = CONFIG["WALL_TOP"]
    a = blank(T, 32)
    ramp = CONFIG["EXIT_OPEN"] if open_ else CONFIG["EXIT_SHUT"]
    for y in range(32):
        for x in range(T):
            if y < 2 or y > 29:  # door jambs (wall stone)
                put(a, x, y, WT["rim"] if (y == 0 or (y == 30 and x == 0)) else (WT["shade"] if y in (1, 31) else WT["base"]))
                continue
            k = min(x // 4, 3)
            c = ramp[k]
            if y == 2:  # lintel shadow over the top of the opening
                c = ramp[min(k + 1, 3)]
            put(a, x, y, c)
            if x % 4 == 0 and 2 < y < 29 and k < 3:
                put(a, x, y, CONFIG["EXIT_EDGE"] if (open_ and k == 0) else ramp[max(k - 1, 0)] if k else ramp[0])
    if not open_:
        I = CONFIG["IRON"]
        for y in range(2, 30):
            put(a, 1, y, I[0])
            put(a, 2, y, I[1])
            put(a, 3, y, CONFIG["PLUM"])
            if y % 4 == 3:
                put(a, 1, y, I[2])
                put(a, 2, y, I[0])
    return a


# ---------- 4 tar pit (autotile: edges where the neighbour is not tar; variant by hash: 2 = no bubble on most tiles, 0 and 1 bubbles) ----------
TAR_BASE = [
    [
        "1111111111111111",
        "1111222111111111",
        "1112333221111111",
        "1112342222111111",
        "1111222221111111",
        "1111112211111111",
        "1111111111111111",
        "1111111111222111",
        "1111111111343111",
        "1111111111333211",
        "1111111111122111",
        "1112211111111111",
        "1122221111111111",
        "1111111111111111",
        "1111111111111111",
        "1111111111111111",
    ],
    [
        "1111111111111111",
        "1111111111111111",
        "1111111112221111",
        "1111111123332111",
        "1111111123422211",
        "1111111112222111",
        "1112221111111111",
        "1113431111111111",
        "1113332111111111",
        "1111221111111111",
        "1111111111111111",
        "1111111111122111",
        "1111111111222211",
        "1111111111111111",
        "1111111111111111",
        "1111111111111111",
    ],
]


TAR_BASE.append([row.replace("4", "2").replace("3", "2") for row in TAR_BASE[0]])  # variant 2: slick patches only, no bubble


def tar(v, n, e, s, w):
    TR = CONFIG["TAR"]
    a = from_grid(TAR_BASE[v], {str(i): TR[i] for i in range(5)})
    P = FL.CONFIG["PAL"]
    if not n:  # far pit wall seen from 20 degrees, facing the camera: lit lip, stone face, dark foot into the tar (owner 07:42: round 4 barely showed)
        for x in range(T):
            put(a, x, 0, P["L"])
            put(a, x, 1, CONFIG["PIT_FACE"])
            put(a, x, 2, CONFIG["PIT_FACE"] if x % 6 != 5 else P["D"])
            put(a, x, 3, P["D"])
    if not w:
        for y in range(4 if not n else 0, T):
            put(a, 0, y, P["D"])
    if not s:  # near lip catches the light
        for x in range(T):
            put(a, x, T - 1, P["L"])
    if not e:
        for y in range(4 if not n else 0, T - (0 if s else 1)):
            put(a, T - 1, y, P["D"])
    return a


# ---------- 5 trap socket plate (12x12 at +2), 7 flame jet vent, 8 lightning rod stud ----------
SOCKET = [
    ".OOOOOOOOOO.",
    "OLLLLLLLLLSO",
    "OLHHBHHBHHSO",
    "OLHHBHHBHHSO",
    "OLBBBBBBBBSO",
    "OLHHBHHBHHSO",
    "OLHHBHHBHHSO",
    "OLBBBBBBBBSO",
    "OLHHBHHBHHSO",
    "OLHHBHHBHHSO",
    "OSSSSSSSSSSO",
    ".OOOOOOOOOO.",
]
VENT = [
    "OOOOOO",
    "OLLLLO",
    "OEEEEO",
    "OBBBBO",
    "OeeeeO",
    "OBBBBO",
    "OeggeO",
    "OBBBBO",
    "OeggeO",
    "OBBBBO",
    "OeeeeO",
    "OBBBBO",
    "OEEEEO",
    "OOOOOO",
]
STUD = [
    ".OOOO.",
    "OGGggO",
    "OGggyO",
    "OggyyO",
    "OgyyyO",
    ".OOOO.",
]


def legend_plate():
    L, B, S, H = CONFIG["PLATE"]
    E, e, g = CONFIG["EMBER"]
    G, gg, y = CONFIG["GOLD"]
    return {"O": CONFIG["PLUM"], "L": L, "B": B, "S": S, "H": H, "E": E, "e": e, "g": g, "G": G, "y": y, "Gg": gg}


def socket():
    lg = legend_plate()
    return from_grid(SOCKET, lg, ox=2, oy=2)


def jet_vent():
    lg = legend_plate()
    return from_grid(VENT, lg, ox=5, oy=1)


def rod_stud():
    lg = legend_plate()
    lg["g"] = CONFIG["GOLD"][1]
    return from_grid(STUD, lg, ox=5, oy=5)


# ---------- 6 pad / riptide grate (14x14 at +1) ----------
def pad():
    R, r, q, D, b, hub = CONFIG["PAD"]
    a = blank()
    cx = cy = 7.5
    for y in range(1, 15):
        for x in range(1, 15):
            dx, dy = x - cx + 0.5 - 0.5, y - cy + 0.5 - 0.5
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if d > 6.9:
                continue
            if d > 6.0:
                put(a, x, y, CONFIG["PLUM"])
            elif d > 4.4:
                lit = (-(x + 0.5 - cx) - (y + 0.5 - cy)) / max(d, 1e-6)
                put(a, x, y, R if lit > 0.55 else (q if lit < -0.55 else r))
            else:
                put(a, x, y, D)
    # four fan blades on the diagonals and a hub
    for t in range(2, 5):
        for sx, sy in ((1, 1), (-1, 1), (1, -1), (-1, -1)):
            put(a, int(7 + sx * t + (1 if sx > 0 else 0) - (0 if sx > 0 else 0)), int(7 + sy * t + (1 if sy > 0 else 0)), b)
    for x, y in ((7, 7), (8, 7), (7, 8), (8, 8)):
        put(a, x, y, b)
    put(a, 7, 7, hub)
    return a


# ---------- 9 vines (stems, leaves, thorns; transparent gaps show the floor) ----------
def vines(v=0):
    o, d, m, l, h, t = CONFIG["VINE"]
    mask = np.zeros((T, T), np.int8)  # 0 empty, 1 stem, 2 leaf
    tone = {}
    # stems: 2 px thick, lit side toward the key light (top of the flat stem, left of the upright stem)
    stem1 = [(x, 3 + x // 2) for x in range(0, 16)]
    stem2 = [(10 - y // 3, y) for y in range(0, 16)]
    for x, y in stem1:
        for yy, c in ((y, l), (y + 1, m)):
            if 0 <= yy < T:
                tone[(x, yy)] = c
    for x, y in stem2:
        for xx, c in ((x, l), (x + 1, m)):
            if 0 <= xx < T:
                tone[(xx, y)] = c
    # leaves: plus-shaped 5 px blobs in the base green, one lit pixel on the upper left (single = catchlight rule); round 2 had a dark lower-right pair: 28% orphans
    leaves = [[(3, 1), (12, 5), (6, 9), (1, 11), (13, 12), (9, 14)], [(1, 2), (6, 6), (13, 3), (3, 13), (12, 10), (14, 14)]][v]
    for lx, ly in leaves:
        for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            x, y = lx + dx, ly + dy
            if 0 <= x < T and 0 <= y < T:
                tone[(x, y)] = m
        if 0 <= lx - 1 < T and 0 <= ly - 1 < T:
            tone[(lx - 1, ly - 1)] = h
    a = blank()
    for (x, y), c in tone.items():
        put(a, x, y, c)
    # outline in the darkest green, outside the shapes, inside the tile only; 8-neighbour growth so diagonal edges stay one connected line (4-neighbour growth: 21% orphans)
    filled = a[:, :, 3] > 0
    for y in range(T):
        for x in range(T):
            if filled[y, x]:
                continue
            if any(0 <= x + dx < T and 0 <= y + dy < T and filled[y + dy, x + dx] for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                put(a, x, y, o)
    # thorns: pale single pixels on the stems (catchlight rule: allowed singles)
    for x, y in ((4, 5), (11, 8), (9, 6), (14, 10)):
        if filled[y, x]:
            put(a, x, y, t)
    return a


# ---------- 10 curse glyph (one 48x48 circle over a 3x3 block; centre eye) ----------
def glyph48():
    k, dm, g, hot = CONFIG["GLYPH"]
    a = blank(48, 48)
    pts = set()

    def circ(cx, cy, r):
        x, y, err = r, 0, 1 - r
        while x >= y:
            for px, py in ((x, y), (y, x), (-y, x), (-x, y), (-x, -y), (-y, -x), (y, -x), (x, -y)):
                pts.add((cx + px, cy + py))
            y += 1
            if err < 0:
                err += 2 * y + 1
            else:
                x -= 1
                err += 2 * (y - x) + 1

    def line(x0, y0, x1, y1):
        dx, dy = abs(x1 - x0), -abs(y1 - y0)
        sx, sy = (1 if x0 < x1 else -1), (1 if y0 < y1 else -1)
        err = dx + dy
        while True:
            pts.add((x0, y0))
            if x0 == x1 and y0 == y1:
                break
            e2 = 2 * err
            if e2 >= dy:
                err += dy
                x0 += sx
            if e2 <= dx:
                err += dx
                y0 += sy

    C = 23
    circ(C, C, 21)
    circ(C, C, 17)
    # seven rune ticks between the two rings
    for i in range(7):
        ang = -math.pi / 2 + i * 2 * math.pi / 7
        x0, y0 = C + round(math.cos(ang) * 18), C + round(math.sin(ang) * 18)
        x1, y1 = C + round(math.cos(ang) * 20), C + round(math.sin(ang) * 20)
        line(x0, y0, x1, y1)
    # triangle (point down: the floor is looking up at you)
    tri = [(C + round(math.cos(a_) * 16), C + round(math.sin(a_) * 16)) for a_ in (math.pi / 2, math.pi / 2 + 2 * math.pi / 3, math.pi / 2 + 4 * math.pi / 3)]
    for i in range(3):
        line(*tri[i], *tri[(i + 1) % 3])
    # the eye
    eye = []
    for x in range(-6, 7):
        hh = round(2.6 * math.sqrt(max(0, 1 - (x / 6.5) ** 2)))
        pts.add((C + x, C - hh))
        pts.add((C + x, C + hh))
    for p in pts:
        x, y = p
        if 0 <= x < 48 and 0 <= y < 48:
            # groove depth: dark one pixel down-right of every line pixel
            if (x + 1, y + 1) not in pts:
                put(a, x + 1, y + 1, k) if a[min(y + 1, 47), min(x + 1, 47), 3] == 0 else None
    for x, y in pts:
        put(a, x, y, g)
    # iris and pupil
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            put(a, C + dx, C + dy, dm)
    put(a, C, C, k)
    put(a, C - 1, C - 1, hot)
    # dim glow inside the outer ring on the lit side (upper left), two hot sparks on the ring
    for x, y in ((C - 15, C - 15), (C + 14, C + 15)):
        put(a, x, y, hot)
    return a


def glyph_part(i, j):
    return glyph48()[j * T:(j + 1) * T, i * T:(i + 1) * T].copy()


# ---------- gates ----------
def colours(a):
    return {tuple(p[:3]) for p in a.reshape(-1, 4) if p[3]}


def orphan_share(a):
    al = a[:, :, 3] > 0
    tot = orp = 0
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if not al[y, x]:
                continue
            tot += 1
            c = a[y, x, :3]
            if not any(0 <= x + dx < a.shape[1] and 0 <= y + dy < a.shape[0] and al[y + dy, x + dx] and (a[y + dy, x + dx, :3] == c).all() for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                orp += 1
    return orp / max(tot, 1)


def on_floor(ov, c=0, r=0):
    f = FL.floor_new(c, r).copy()
    return over(f, ov)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "tiles_a")
    os.makedirs(out, exist_ok=True)
    fails, notes = [], []
    A = {}
    # wall: 16 neighbour masks, bit order N1 E2 S4 W8
    for m in range(16):
        A[f"wall{m:02d}"] = wall(m & 1, m & 2, m & 4, m & 8)
    A["ao_n"], A["sh_w"] = floor_ao_n(), floor_sh_w()
    for v in (0, 1, 2):
        for m in range(16):
            A[f"tar{v}_{m:02d}"] = tar(v, m & 1, m & 2, m & 4, m & 8)
    A["socket"], A["jet"], A["rod"], A["pad"], A["vines"], A["vines1"] = socket(), jet_vent(), rod_stud(), pad(), vines(0), vines(1)
    for j in range(3):
        for i in range(3):
            A[f"glyph{i}{j}"] = glyph_part(i, j)
    EX = {"exit_open": exit_sprite(True), "exit_shut": exit_sprite(False)}
    # ---- atlas: 16 px cells in one row block of 16 columns; exits appended as two 16x32 cells ----
    keys = list(A)
    cols = 16
    rows_n = (len(keys) + cols - 1) // cols
    atlas = blank(cols * T, rows_n * T + 32)
    index = {}
    for i, k in enumerate(keys):
        x, y = (i % cols) * T, (i // cols) * T
        atlas[y:y + T, x:x + T] = A[k]
        index[k] = [x, y, T, T]
    for i, k in enumerate(EX):
        x, y = i * T, rows_n * T
        atlas[y:y + 32, x:x + T] = EX[k]
        index[k] = [x, y, T, 32]
    Image.fromarray(atlas).save(f"{out}/tiles_a_atlas.png")
    json.dump(index, open(f"{out}/tiles_a_atlas.json", "w"))
    # ---- gates per asset ----
    groups = {"wall": [k for k in A if k.startswith("wall")], "tar": [k for k in A if k.startswith("tar")], "glyph": [k for k in A if k.startswith("glyph")],
              "socket": ["socket"], "jet vent (on socket)": None, "rod stud (on socket)": None, "pad": ["pad"], "vines": ["vines", "vines1"], "floor shade": ["ao_n", "sh_w"]}
    combo = {"jet vent (on socket)": over(socket(), jet_vent()), "rod stud (on socket)": over(socket(), rod_stud())}
    warn = {rgb(h) for h in CONFIG["WARN"]}
    report = []
    for g, ks in groups.items():
        imgs = [combo[g]] if ks is None else [A[k] for k in ks]
        cs = set().union(*[colours(i) for i in imgs])
        semi = any(((i[:, :, 3] > 0) & (i[:, :, 3] < 255)).any() for i in imgs)
        orph = max(orphan_share(i) for i in imgs)
        if g == "glyph":
            orph = orphan_share(glyph48())
        cap = CONFIG["CAP16"]
        st = []
        if len(cs) > cap:
            st.append(f"colours {len(cs)} > {cap}")
        if semi:
            st.append("semi-transparent pixels")
        if orph > CONFIG["CAP_ORPHANS"]:
            st.append(f"orphans {orph:.1%}")
        if cs & warn:
            st.append("uses a warning colour")
        report.append((g, len(cs), orph, st))
        fails += [f"{g}: {s}" for s in st]
    for k, im in EX.items():
        cs = colours(im)
        orph = orphan_share(im)
        st = []
        if len(cs) > CONFIG["CAP32"]:
            st.append(f"colours {len(cs)} > {CONFIG['CAP32']}")
        if orph > CONFIG["CAP_ORPHANS"]:
            st.append(f"orphans {orph:.1%}")
        report.append((k, len(cs), orph, st))
        fails += [f"{k}: {s}" for s in st]
    if rgb("#5ee08a") not in colours(EX["exit_open"]):
        fails.append("exit_open lost the green exit cue #5ee08a")
    lo = np.mean([FL.lum(p[:3]) for p in EX["exit_open"][2:30].reshape(-1, 4)])
    ls = np.mean([FL.lum(p[:3]) for p in EX["exit_shut"][2:30].reshape(-1, 4)])
    exit_ratio = (lo + 0.05) / (ls + 0.05)
    if exit_ratio < 1.5:
        fails.append(f"open vs shut exit too alike ({exit_ratio:.2f}:1)")
    def mean_lum(im):
        px = [FL.lum(p[:3]) for p in im.reshape(-1, 4) if p[3]]
        return sum(px) / len(px)
    bright = {"vines": mean_lum(A["vines"]), "glyph": mean_lum(glyph48()), "pad": mean_lum(A["pad"]), "socket": mean_lum(A["socket"]), "tar": mean_lum(A["tar2_15"])}
    if bright["vines"] >= max(v for k, v in bright.items() if k != "vines"):
        fails.append(f"vines are the brightest floor hazard ({bright})")
    pit = FL.contrast(rgb(CONFIG["PIT_FACE"]), rgb(CONFIG["TAR"][1]))
    if pit < 1.3:
        fails.append(f"tar pit wall face vs tar {pit:.2f}:1 < 1.3")
    wr = FL.contrast(rgb(CONFIG["WALL_TOP"]["base"]), rgb(FL.CONFIG["PAL"]["b"]))
    if wr < CONFIG["WALL_RAISED"]:
        fails.append(f"wall top vs floor {wr:.2f}:1 < {CONFIG['WALL_RAISED']}")
    # ---- figure edge contrast standing on each walkable tile (4x4 tiles of it, 36 offsets) ----
    figs = [("Kaymuse S", FL.sprite("kaymuse", "S")), ("Kaymuse E", FL.sprite("kaymuse", "E")), ("Red S", FL.sprite("ranger", "S")), ("Green S", FL.sprite("ranger", "S", "green"))]

    def field(fn):
        im = blank(64, 64)
        for r in range(4):
            for c in range(4):
                im[r * T:(r + 1) * T, c * T:(c + 1) * T] = fn(c, r)
        return im

    fields = {
        "floor": field(lambda c, r: FL.floor_new(c, r)),
        "tar": field(lambda c, r: on_floor(tar((c + r) % 2, r > 0, c < 3, r < 3, c > 0), c, r)),
        "socket": field(lambda c, r: on_floor(socket(), c, r)),
        "pad": field(lambda c, r: on_floor(pad(), c, r)),
        "vines": field(lambda c, r: on_floor(vines(), c, r)),
        "glyph": field(lambda c, r: on_floor(glyph_part(min(c, 2), min(r, 2)), c, r)),
    }
    edge = {}
    for fn_, fimg in fields.items():
        for nm, spr in figs:
            s = k = 0
            for oy in range(0, 16, 3):
                for ox in range(0, 16, 3):
                    s += FL.edge_share(spr, fimg, ox + 8, oy + 8)
                    k += 1
            edge[(fn_, nm)] = s / k
            if fn_ != "floor" and s / k < CONFIG["EDGE_TARGET"]:
                fails.append(f"{nm} on {fn_}: edge {s / k:.0%} < {CONFIG['EDGE_TARGET']:.0%}")
    # ---- sheet at 8x: wall masks, tar, props, glyph, exits ----
    sheet = blank(16 * 17 + 2, 3 * 17 + 34)
    for i in range(16):
        sheet[0:T, i * 17:i * 17 + T] = on_floor(A[f"wall{i:02d}"]) if False else A[f"wall{i:02d}"]
    row2 = [on_floor(A[f"tar0_{m:02d}"]) for m in (0, 5, 10, 15)] + [on_floor(A["tar1_15"]), on_floor(A["socket"]), on_floor(over(socket(), jet_vent())), on_floor(over(socket(), rod_stud())), on_floor(A["pad"]), on_floor(A["vines"]), on_floor(A["ao_n"]), on_floor(A["sh_w"])]
    for i, im in enumerate(row2):
        sheet[17:17 + T, i * 17:i * 17 + T] = im
    g48 = glyph48()
    gf = blank(48, 48)
    for r in range(3):
        for c in range(3):
            gf[r * T:(r + 1) * T, c * T:(c + 1) * T] = FL.floor_new(c, r)
    over(gf, g48)
    sheet[34:82, 0:48] = gf
    sheet[34:66, 51:67] = EX["exit_open"]
    sheet[34:66, 68:84] = EX["exit_shut"]
    Image.fromarray(sheet).save(f"{out}/tiles_a_sheet_1x.png")
    Image.fromarray(sheet).resize((sheet.shape[1] * 6, sheet.shape[0] * 6), Image.NEAREST).save(f"{out}/tiles_a_sheet_6x.png")
    # ---- report ----
    for g, n, o, st in report:
        print(f"{g:22s} colours {n:2d}  orphans {o:5.1%}  {'ok' if not st else 'FAIL ' + '; '.join(st)}")
    print("mean luminance of hazard tiles:", "  ".join(f"{k} {v:.3f}" for k, v in sorted(bright.items(), key=lambda t: -t[1])), f"| tar pit wall face vs tar {pit:.2f}:1")
    print(f"exit open vs shut brightness {exit_ratio:.2f}:1 (min 1.5); wall top vs floor {wr:.2f}:1 (min {CONFIG['WALL_RAISED']})")
    for fn_ in fields:
        print(f"edge >=3:1 on {fn_:7s}", "  ".join(f"{nm} {edge[(fn_, nm)]:.0%}" for nm, _ in figs))
    print("FAIL" if fails else "PASS", *fails, sep="\n  ")
    return A, EX


if __name__ == "__main__":
    main()

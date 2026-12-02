# Batch C pieces and effects (assets 20-24, 26-29 of claude/art/asset-list.md), Tilt-20 chibi style. Run: python3 tiles_c.py
# Needs floor.py, tiles_a.py, tiles_b.py, sprites20.json beside it. Output: tiles_c/ (atlas png + json, 6x sheet) and pass/fail lines.
# Hand-drawn in code on the game grid (pixelfx read: its slash and spark effects are 80-270 px with translucent glow; the slash here is a 40 px arc).
import json, math, os
import numpy as np
from PIL import Image
import floor as FL
import tiles_a as TA
import tiles_b as TB

# ===================== CONFIG =====================
CONFIG = {
    # your pieces (crimson, C.you) and the Hero's (gold, C.hero): highlight, lit, base, shade, deep; warn glow (C.youWarn / C.heroWarn)
    "YOURS": ["#ffd0c0", "#ff7a5c", "#c0283a", "#6e1422", "#3a0c16"], "YOURS_GLOW": "#ff7a3c",
    "HEROS": ["#fffbe0", "#ffe27a", "#e8c24a", "#a86a28", "#5a3a14"], "HEROS_GLOW": "#fff2a8",
    # iron for turret bases and the saw rail: lit, base, shade (round 1 #8e84a0/#5a5068/#3a3346 failed the edge rule on the floor)
    "IRON": ["#b0a8c4", "#7a7090", "#5a5068"],
    # saw blade steel: lit, base, shade (round 1 iron ramp: 38% edge contrast on the floor)
    "STEEL": ["#e6e0f0", "#a59cb8", "#6a6080"],
    # mystic (lantern): glass lit, glass (= C.mystic), glass dim (= C.mysticDim), core when charging (= C.ivory), frame gold
    "MYSTIC": ["#c9a6ff", "#8a4dff", "#3a2466", "#f3ead2"], "MYSTIC_FRAME": ["#f0b848", "#a86a28"],
    # tech (laser, tesla, saw): lit, base (= C.tech), dim (= C.techDim), deep; laser red (= C.laser), laser warn (= C.laserWarn), laser core
    "TECH": ["#9cf2e8", "#3ad1c4", "#174a46", "#0c2624"], "LASER": ["#ff2e6b", "#ff9ab6", "#ffe0ea"],
    # copper rings on the tesla coil
    "COPPER": ["#ffb07a", "#c0683a", "#6e3418"],
    # slash: core, edge, trailing crimson (her blade's lining)
    "SLASH": ["#fff6ee", "#c9c3d0", "#c0283a"],
    # slash geometry (game: radius 18 px, half-angle SLASH_ARC 1.1 rad); inner / outer radius of the drawn arc
    "SLASH_R": (14, 20), "SLASH_HALF": 1.1,
    # gates: colour caps, orphan cap, share of the edge reaching 3:1 on the floor (study rule, target 50%), glow brighter than idle by this factor, yours vs Hero's turret shape overlap cap
    "CAP16": 8, "CAP_SMALL": 6, "CAP_ORPHANS": 0.18, "READ_MIN": 0.5, "GLOW_GAIN": 1.25, "OWNER_IOU": 0.9,
}
# ==================================================

T = 16
rgb, blank, put, over = TA.rgb, TA.blank, TA.put, TA.over
PLUM = TB.CONFIG["PLUM"]


def outline(a, col=PLUM, eight=False):
    """1 px outline outside the opaque pixels (4-neighbour growth unless eight)."""
    m = a[:, :, 3] > 0
    h, w = m.shape
    nb = ((1, 0), (-1, 0), (0, 1), (0, -1)) + (((1, 1), (-1, 1), (1, -1), (-1, -1)) if eight else ())
    for y in range(h):
        for x in range(w):
            if not m[y, x] and any(0 <= x + dx < w and 0 <= y + dy < h and m[y + dy, x + dx] for dx, dy in nb):
                put(a, x, y, col)
    return a


def disc(a, cx, cy, r, ramp, ry=None):
    """Shaded ellipse lit from the upper left: lit / base / shade bands by the light dot."""
    ry = ry or r
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            dx, dy = (x + 0.5 - cx) / r, (y + 0.5 - cy) / ry
            d = dx * dx + dy * dy
            if d <= 1:
                l_ = -(dx + dy) * 0.7
                put(a, x, y, ramp[0] if l_ > 0.45 else (ramp[1] if l_ > -0.15 else ramp[2]))


# ---------- 20 turret (yours with horns, the Hero's with a crest), 4 directions + all-round, idle and glow ----------
def turret(owner, d, glow):
    R = CONFIG["YOURS"] if owner == "yours" else CONFIG["HEROS"]
    I = CONFIG["IRON"]
    a = blank()
    if owner == "yours":
        disc(a, 8, 11.5, 6, I, 3)                  # round iron plate (yours)
    else:
        for y in range(9, 15):                     # square plate with a lit rim (the Hero's)
            for x in range(2, 14):
                put(a, x, y, I[0] if y == 9 or x == 2 else (I[2] if y == 14 or x == 13 else I[1]))
    body = R[1:4] if not glow else [CONFIG["YOURS_GLOW"] if owner == "yours" else CONFIG["HEROS_GLOW"], R[1], R[2]]
    disc(a, 8, 8 if owner == "yours" else 7, 4.6 if owner == "yours" else 3.8, body, 4.2 if owner == "yours" else 5)  # dome (the Hero's narrower and taller)
    if owner == "yours":                           # small horns (Kaymuse's), bone colour
        for x, y in ((4, 3), (4, 4), (11, 3), (11, 4)):
            put(a, x, y, "#efe2c8")
        put(a, 5, 4, I[0]); put(a, 10, 4, I[0])
    else:                                          # three-point crest (the Hero's)
        for x, y in ((8, 2), (7, 3), (8, 3), (5, 4), (11, 4)):
            put(a, x, y, R[0])
    # barrel by direction (DX/DY order E, S, W, N); -1 = all-round: four short stubs
    dirs = [d] if d >= 0 else [0, 1, 2, 3]
    ln = 5 if d >= 0 else 2
    for dd in dirs:
        dx, dy = [(1, 0), (0, 1), (-1, 0), (0, -1)][dd]
        for k in range(3, 3 + ln):
            x, y = 8 + dx * k - (1 if dx < 0 else 0), 8 + dy * k - (1 if dy < 0 else 0)
            for w_ in (0, 1):
                px, py = (x, y + w_ - 1) if dx else (x + w_ - 1, y)
                put(a, px, py, I[0] if w_ == 0 else I[1])
        mx, my = 8 + dx * (3 + ln - 1) - (1 if dx < 0 else 0), 8 + dy * (3 + ln - 1) - (1 if dy < 0 else 0)
        put(a, mx, my, PLUM)                       # muzzle hole
    return outline(a)


# ---------- 21 lantern (charging: bright core; else dim glass) ----------
def lantern(charging):
    lit, glass, dim, core = CONFIG["MYSTIC"]
    G, g = CONFIG["MYSTIC_FRAME"]
    a = blank()
    for x in range(4, 12):                         # gold cap and foot (8 px wide: round 1 at 6 px read small beside the old 12 px box)
        put(a, x, 2, G if x < 8 else g); put(a, x, 14, g)
    put(a, 7, 1, G); put(a, 8, 1, g)
    for y in range(3, 14):
        for x in range(4, 12):
            edge = x in (4, 11)
            c = (g if edge else ((lit if x < 7 else glass) if charging else (glass if x < 7 else dim)))
            put(a, x, y, c)
    for y in (6, 7, 8, 9, 10):                     # flame core
        for x in (7, 8):
            put(a, x, y, core if charging else lit)
    if charging:
        put(a, 7, 5, core); put(a, 8, 5, core)
    return outline(a)


# ---------- 22 laser emitter (4 directions) ----------
def laser_emitter(d):
    lit, base, dim, deep = CONFIG["TECH"]
    red = CONFIG["LASER"][0]
    a = blank()
    for y in range(2, 14):
        for x in range(2, 14):
            c = dim
            if y == 2 or x == 2:
                c = lit
            elif y == 13 or x == 13:
                c = base  # rim stays light on all sides so the box reads on the dark floor (round 1 dim rim: 46%)
            put(a, x, y, c)
    for x, y in ((4, 4), (11, 4), (4, 11), (11, 11)):
        put(a, x, y, lit)                          # bolts
    disc(a, 8, 8, 3, [lit, base, dim])             # lens housing
    dx, dy = [(1, 0), (0, 1), (-1, 0), (0, -1)][d]
    for k in (0, 1):
        for w_ in (0, 1):
            x, y = 8 + dx * (3 + k) - (1 if dx < 0 else 0), 8 + dy * (3 + k) - (1 if dy < 0 else 0)
            put(a, x if dx else x - 1 + w_, y if dy else y - 1 + w_, red)
    return outline(a)


# ---------- 23 tesla coil (charging: bright ball) ----------
def tesla(charging):
    lit, base, dim, deep = CONFIG["TECH"]
    C = CONFIG["COPPER"][:2] + [CONFIG["TECH"][3]]  # copper lit, copper, then the tech deep tone (8-colour cap)
    a = blank()
    disc(a, 8, 13, 5, [lit, base, dim], 2)         # base (lit ramp: round 2 dim base failed the edge rule)
    for y in range(5, 13):
        put(a, 7, y, deep); put(a, 8, y, deep)
    for y in (6, 7, 9, 10, 12):                    # copper rings, 8 px wide (round 1: 6 px read small)
        for x in range(4, 12):
            put(a, x, y, C[0] if x < 7 else (C[1] if x < 10 else C[2]))
    disc(a, 8, 3.2, 3.2, ([CONFIG["MYSTIC"][3], lit, base] if charging else [lit, base, dim]))
    return outline(a)


# ---------- 24 saw blade (2 frames, teeth turned 45 degrees) ----------
def saw(frame):
    lit, base, dim, deep = CONFIG["TECH"]
    I = CONFIG["STEEL"]
    a = blank()
    cx = cy = 7.5
    for y in range(T):
        for x in range(T):
            dx, dy = x + 0.5 - cx, y + 0.5 - cy
            r = math.hypot(dx, dy)
            ang = math.atan2(dy, dx) + (math.pi / 8 if frame else 0)
            tooth = 5.2 + 1.6 * (0.5 + 0.5 * math.cos(ang * 8))
            if r <= tooth:
                l_ = -(dx + dy) / max(r, 1e-6)
                c = I[0] if l_ > 0.5 else (I[1] if l_ > -0.4 else I[2])
                if r < 2.2:
                    c = deep
                elif r < 3.2:
                    c = base
                put(a, x, y, c)
    return outline(a)


# ---------- 26 bullets: three kinds (fireball, prismball, drone bolt) x owner x 8 directions, drawn along the flight angle; muzzle flash ----------
def bullet_ramp(owner):
    # head highlight, hot, body, tail, edge (yours: fire; the Hero's: holy gold)
    return ["#fff6ee", "#ffd56a", "#ff7a3c", "#c0283a", "#5a1410"] if owner == "yours" else ["#fffbe0", "#fff2a8", "#e8c24a", "#a86a28", "#5a3a14"]


PRISM_E = [  # prism shard flying east: tail 3, body 1, tip 0 (hand-placed: computed diagonals left 23% orphans)
    "............",
    "............",
    "............",
    "............",
    ".....11.....",
    "..33111100..",
    "..33111100..",
    ".....11.....",
    "............",
    "............",
    "............",
    "............",
]
PRISM_SE = [
    "............",
    "............",
    "............",
    "..33........",
    "..331.......",
    "...1111.....",
    "....1111....",
    ".....1100...",
    "......000...",
    "............",
    "............",
    "............",
]


DRONE_E = [  # drone bolt flying east: detached trail segment, body 2, bright tip 0 (hand-placed: computed diagonals broke up)
    "............",
    "............",
    "............",
    "............",
    "............",
    ".22..222200.",
    ".22..222200.",
    "............",
    "............",
    "............",
    "............",
    "............",
]
DRONE_SE = [
    "............",
    "............",
    ".22.........",
    "..22........",
    "............",
    ".....22.....",
    "......22....",
    ".......200..",
    "........00..",
    "............",
    "............",
    "............",
]


def bullet(kind, owner, d8):
    R = bullet_ramp(owner)
    if kind == "drone":
        g = TA.from_grid(DRONE_E if d8 % 2 == 0 else DRONE_SE, {"0": R[0], "2": R[2]}, 12, 12)
        return np.rot90(g, -(d8 // 2)).copy()
    if kind == "prismball":
        g = TA.from_grid(PRISM_E if d8 % 2 == 0 else PRISM_SE, {"0": R[0], "1": R[1], "3": R[3]}, 12, 12)
        return np.rot90(g, -(d8 // 2)).copy()
    a = blank(12, 12)
    ang = d8 * math.pi / 4
    ux, uy = math.cos(ang), math.sin(ang)
    c = 5.5
    for y in range(12):
        for x in range(12):
            px, py = x + 0.5 - c, y + 0.5 - c
            along = px * ux + py * uy          # + toward the flight direction
            side = abs(-px * uy + py * ux)
            if kind == "fireball":             # round head + tapering tail behind it
                head = math.hypot(px - ux * 1.2, py - uy * 1.2)
                if head <= 3.0:
                    put(a, x, y, R[0] if (head < 1.3 and (px - ux * 1.2) * ux + (py - uy * 1.2) * uy > -0.3) else (R[1] if head < 2.2 else R[2]))
                elif -4.4 <= along < 0 and side <= 2.2 * (along + 4.4) / 4.4:
                    put(a, x, y, R[3])
            elif kind == "prismball":          # a long faceted shard: two facet halves split along the flight line, bright tip (round 1: 27-35% orphans)
                if abs(along - 0.3) / 4.8 + side / 1.35 <= 1:
                    put(a, x, y, R[0] if along > 2.4 else (R[1] if along > -0.6 else R[3]))
            else:                              # drone bolt: a 2 px dart with a bright tip (round 1 1.5 px dart: 44% edge contrast on diagonals)
                if side <= 1.05 and (-1.0 <= along <= 3.2 or -4.6 <= along <= -3.0):  # dashed: bolt plus a detached trail segment (round 3 too like the prism shard)
                    put(a, x, y, R[0] if along > 1.4 else R[2])
    # glowing projectiles: no outline (round 2 with a dark outline: diagonal drone darts at 44% edge contrast); orphan merge for the diagonals
    for _ in range(6):
        b = TB.clean_orphans(a)
        if (b == a).all():
            break
        a = b
    return a


def muzzle_flash(owner, frame):
    R = bullet_ramp(owner)
    a = blank(8, 8)
    pts = [(3, 3), (4, 3), (3, 4), (4, 4)]
    rays = [(3, 1), (4, 1), (1, 3), (1, 4), (6, 3), (6, 4), (3, 6), (4, 6)] if frame == 0 else [(2, 2), (5, 2), (2, 5), (5, 5), (3, 0), (4, 7), (0, 4), (7, 3)]
    for x, y in rays:
        put(a, x, y, R[2])
    for x, y in pts:
        put(a, x, y, R[0] if frame == 0 else R[1])
    return a


# ---------- 27 slash arc (40x40, centre = player; 8 directions, 2 frames) ----------
def slash(d8, frame):
    core, edge, trail = CONFIG["SLASH"]
    r0, r1 = CONFIG["SLASH_R"]
    half = CONFIG["SLASH_HALF"]
    a0 = d8 * math.pi / 4
    a = blank(40, 40)
    c = 19.5
    for y in range(40):
        for x in range(40):
            dx, dy = x + 0.5 - c, y + 0.5 - c
            r = math.hypot(dx, dy)
            da = math.atan2(math.sin(math.atan2(dy, dx) - a0), math.cos(math.atan2(dy, dx) - a0))
            if abs(da) > half:
                continue
            # crescent: thick in the middle of the swing, thin at the ends; frame 0 leading half only
            t = 1 - abs(da) / half
            if frame == 0 and da < -0.2:
                continue
            thick = 1.2 + 4.8 * t
            if r1 - thick <= r <= r1:
                k = r1 - r
                put(a, x, y, core if k < thick * 0.45 else (edge if k < thick * 0.8 else trail))
    return a


# ---------- 28 sparks (3x3 plus, 2 owners) ----------
def spark(hero):
    R = CONFIG["HEROS"] if hero else CONFIG["YOURS"]
    a = blank(4, 4)
    for x, y in ((1, 0), (0, 1), (1, 1), (2, 1), (1, 2)):
        put(a, x, y, R[1] if (x, y) != (1, 1) else R[0])
    return a


# ---------- 29 pillar (build screen, 14x14, top view of the wall stone) ----------
def pillar():
    WT = TA.CONFIG["WALL_TOP"]
    a = blank(14, 14)
    for y in range(14):
        for x in range(14):
            c = WT["base"]
            if y == 0 or x == 0:
                c = WT["rim"]
            elif y == 13 or x == 13:
                c = WT["shade"]
            elif y == 6:
                c = WT["seam"]
            elif x == (6 if y < 6 else 3) or x == (6 if y < 6 else 10):
                c = WT["seam"]
            put(a, x, y, c)
    return a


def mean_lum(im):
    px = [FL.lum(p[:3]) for p in im.reshape(-1, 4) if p[3]]
    return sum(px) / max(len(px), 1)


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "tiles_c")
    os.makedirs(out, exist_ok=True)
    S16, OTHER = {}, {}
    for owner in ("yours", "hero"):
        for d in (-1, 0, 1, 2, 3):
            for g in (0, 1):
                S16[f"tur_{owner}_{d + 1}_{g}"] = turret(owner, d, g)
    S16["lantern0"], S16["lantern1"] = lantern(False), lantern(True)
    for d in range(4):
        S16[f"laser{d}"] = laser_emitter(d)
    S16["tesla0"], S16["tesla1"] = tesla(False), tesla(True)
    S16["saw0"], S16["saw1"] = saw(0), saw(1)
    for kind in ("fireball", "prismball", "drone"):
        for owner in ("yours", "hero"):
            for d8 in range(8):
                OTHER[f"b_{kind}_{owner}_{d8}"] = bullet(kind, owner, d8)
    for owner in ("yours", "hero"):
        for f in (0, 1):
            OTHER[f"flash_{owner}_{f}"] = muzzle_flash(owner, f)
    OTHER["spark_hero"], OTHER["spark_yours"] = spark(True), spark(False)
    OTHER["pillar"] = pillar()
    for d8 in range(8):
        for f in (0, 1):
            OTHER[f"slash{d8}_{f}"] = slash(d8, f)
    # ---- atlas: 16 px row block, then 40 px slash cells, then the small pieces ----
    cols = 16
    rows_n = (len(S16) + cols - 1) // cols
    atlas = blank(cols * T, rows_n * T + 40 * 2 + 16)
    index = {}
    for i, (k, im) in enumerate(S16.items()):
        x, y = (i % cols) * T, (i // cols) * T
        atlas[y:y + T, x:x + T] = im
        index[k] = [x, y, T, T]
    y0 = rows_n * T
    for i, k in enumerate([k for k in OTHER if k.startswith("slash")]):
        x, y = (i % 6) * 40, y0 + (i // 6) * 40
        if y + 40 > atlas.shape[0]:
            atlas = np.concatenate([atlas, blank(atlas.shape[1], 40)], 0)
        atlas[y:y + 40, x:x + 40] = OTHER[k]
        index[k] = [x, y, 40, 40]
    bkeys = [k for k in OTHER if k.startswith(("b_", "flash_"))]
    yb = atlas.shape[0]
    per_row = atlas.shape[1] // 12
    nrows = (len(bkeys) + per_row - 1) // per_row
    atlas = np.concatenate([atlas, blank(atlas.shape[1], nrows * 12)], 0)
    for i, k in enumerate(bkeys):
        im = OTHER[k]
        x, y = (i % per_row) * 12, yb + (i // per_row) * 12
        atlas[y:y + im.shape[0], x:x + im.shape[1]] = im
        index[k] = [x, y, im.shape[1], im.shape[0]]
    y1 = atlas.shape[0]
    atlas = np.concatenate([atlas, blank(atlas.shape[1], 16)], 0)
    x = 0
    for k in ("spark_hero", "spark_yours", "pillar"):
        im = OTHER[k]
        atlas[y1:y1 + im.shape[0], x:x + im.shape[1]] = im
        index[k] = [x, y1, im.shape[1], im.shape[0]]
        x += im.shape[1] + 1
    Image.fromarray(atlas).save(f"{out}/tiles_c_atlas.png")
    json.dump(index, open(f"{out}/tiles_c_atlas.json", "w"))
    # ---- gates ----
    fails, rep = [], []
    for k, im in list(S16.items()) + list(OTHER.items()):
        cs = TA.colours(im)
        cap = CONFIG["CAP_SMALL"] if k.startswith(("b_", "flash_", "spark")) else CONFIG["CAP16"]
        if len(cs) > cap:
            fails.append(f"{k}: {len(cs)} colours > {cap}")
        if ((im[:, :, 3] > 0) & (im[:, :, 3] < 255)).any():
            fails.append(f"{k}: semi-transparent pixels")
        if not k.startswith(("spark", "flash_")):
            o = TA.orphan_share(im)
            rep.append((k, len(cs), o))
            if o > CONFIG["CAP_ORPHANS"]:
                fails.append(f"{k}: orphans {o:.1%}")
    # pieces read on the floor (style study rule for objects): share of outer edge pixels where the edge pixel or the pixel inside it reaches 3:1
    fl = FL.floor_new(0, 0)
    def read(im):
        m = im[:, :, 3] > 0
        h, w = m.shape
        tot = ok = 0
        for y, x in zip(*np.nonzero(m)):
            outs = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if not (0 <= x + dx < w and 0 <= y + dy < h and m[y + dy, x + dx])]
            if not outs:
                continue
            tot += 1
            ins = [im[y + dy, x + dx, :3] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < w and 0 <= y + dy < h and m[y + dy, x + dx]]
            bg = fl[y % T, x % T, :3]
            ok += FL.contrast(im[y, x, :3], bg) >= 3 or any(FL.contrast(p, bg) >= 3 for p in ins)
        return ok / max(tot, 1)
    reads = {k: read(v) for k, v in S16.items() if k.endswith("_0") or k.startswith(("lantern", "tesla", "laser", "saw"))}
    reads.update({k: read(OTHER[k]) for k in ("slash0_1", "spark_hero", "spark_yours")})
    reads.update({k: read(v) for k, v in OTHER.items() if k.startswith("b_")})
    # bullets: the three kinds differ by shape (same owner and direction), and the bright head leads the flight direction
    kind_iou = max(TB.iou(OTHER[f"b_{a}_{o}_{d}"], OTHER[f"b_{b}_{o}_{d}"]) for a, b in (("fireball", "prismball"), ("fireball", "drone"), ("prismball", "drone")) for o in ("yours", "hero") for d in range(8))
    if kind_iou > 0.6:
        fails.append(f"bullet kinds share shape (IoU {kind_iou:.2f})")
    lead_bad = []
    for k, im in OTHER.items():
        if not k.startswith("b_"):
            continue
        d8 = int(k.split("_")[-1])
        ux, uy = math.cos(d8 * math.pi / 4), math.sin(d8 * math.pi / 4)
        m = im[:, :, 3] > 0
        lum = np.array([[FL.lum(im[y, x, :3]) if m[y, x] else 0 for x in range(im.shape[1])] for y in range(im.shape[0])])
        ys, xs = np.nonzero(m)
        cx, cy = xs.mean(), ys.mean()
        hy, hx = np.unravel_index(np.argmax(lum), lum.shape)
        if (hx - cx) * ux + (hy - cy) * uy <= 0:
            lead_bad.append(k)
    if lead_bad:
        fails.append(f"bullet head not leading on {len(lead_bad)}: {lead_bad[:4]}")
    for k, v in reads.items():
        if v < CONFIG["READ_MIN"]:
            fails.append(f"{k}: only {v:.0%} of its edge reaches 3:1 on the floor")
    # warn glow is brighter than idle; charging brighter than dim
    gains = {}
    for owner in ("yours", "hero"):
        for d in range(5):
            gains[f"tur_{owner}_{d}"] = mean_lum(S16[f"tur_{owner}_{d}_1"]) / mean_lum(S16[f"tur_{owner}_{d}_0"])
    gains["lantern"] = mean_lum(S16["lantern1"]) / mean_lum(S16["lantern0"])
    gains["tesla"] = mean_lum(S16["tesla1"]) / mean_lum(S16["tesla0"])
    for k, v in gains.items():
        if v < CONFIG["GLOW_GAIN"]:
            fails.append(f"{k}: glow only {v:.2f}x idle brightness")
    # footprint: each piece keeps at least 85% of the old box's area (owner 07:53 on the needles: small at 1x)
    OLD = {"tur_yours_1_0": 144, "tur_hero_1_0": 144, "lantern0": 144, "laser0": 196, "tesla0": 168, "saw0": 100}
    foot = {}
    for k, area in OLD.items():
        ys, xs = np.nonzero(S16[k][:, :, 3] > 0)
        foot[k] = (xs.max() - xs.min() + 1) * (ys.max() - ys.min() + 1) / area
        if foot[k] < 0.85:
            fails.append(f"{k}: footprint {foot[k]:.0%} of the old box")
    # yours vs the Hero's turret differ by shape too
    oi = max(TB.iou(S16[f"tur_yours_{d}_0"], S16[f"tur_hero_{d}_0"]) for d in range(5))
    if oi > CONFIG["OWNER_IOU"]:
        fails.append(f"yours vs Hero's turret shape overlap {oi:.2f}")
    # ---- sheet (6x) on floor ----
    order = [f"tur_yours_{d}_0" for d in range(5)] + ["tur_yours_1_1"] + [f"tur_hero_{d}_0" for d in range(5)] + ["tur_hero_1_1",
             "lantern0", "lantern1", "laser0", "laser1", "laser2", "laser3", "tesla0", "tesla1", "saw0", "saw1"]
    sheet = blank(4 * 41 + 60, 2 * 17 + 44)
    for i, k in enumerate(order):
        x, y = (i % 11) * 17, (i // 11) * 17
        sheet[y:y + T, x:x + T] = over(FL.floor_new(i, 0).copy(), S16[k])
    for i, k in enumerate(["slash0_1", "slash2_1", "slash3_0", "slash3_1"]):
        bg = blank(40, 40)
        for r in range(3):
            for c in range(3):
                bg[r * T:min((r + 1) * T, 40), c * T:min((c + 1) * T, 40)] = FL.floor_new(c, r)[:min(T, 40 - r * T), :min(T, 40 - c * T)]
        over(bg, OTHER[k])
        sheet[34:74, i * 41:i * 41 + 40] = bg
    x = 4 * 41 + 2
    for k in ("spark_hero", "spark_yours", "pillar"):
        im = OTHER[k]
        bg = FL.floor_new(0, 0)[:im.shape[0], :im.shape[1]].copy()
        sheet[40:40 + im.shape[0], x:x + im.shape[1]] = over(bg, im)
        x += im.shape[1] + 2
    # bullet strip: 3 kinds x 2 owners, 8 directions each, plus muzzle flashes
    bs = blank(8 * 13 + 2 * 9 + 4, 6 * 13)
    for r, (kind, owner) in enumerate([(k, o) for k in ("fireball", "prismball", "drone") for o in ("yours", "hero")]):
        for d8 in range(8):
            bg = FL.floor_new(d8, r)[:12, :12].copy()
            bs[r * 13:r * 13 + 12, d8 * 13:d8 * 13 + 12] = over(bg, OTHER[f"b_{kind}_{owner}_{d8}"])
    for r, owner in enumerate(("yours", "hero")):
        for f in (0, 1):
            bg = FL.floor_new(f, r)[:8, :8].copy()
            bs[r * 13:r * 13 + 8, 8 * 13 + 4 + f * 9:8 * 13 + 4 + f * 9 + 8] = over(bg, OTHER[f"flash_{owner}_{f}"])
    Image.fromarray(bs).resize((bs.shape[1] * 6, bs.shape[0] * 6), Image.NEAREST).save(f"{out}/bullets_6x.png")
    Image.fromarray(sheet).save(f"{out}/tiles_c_sheet_1x.png")
    Image.fromarray(sheet).resize((sheet.shape[1] * 6, sheet.shape[0] * 6), Image.NEAREST).save(f"{out}/tiles_c_sheet_6x.png")
    # ---- report ----
    worst = sorted(rep, key=lambda t: -t[2])[:5]
    print("highest orphan shares:", "  ".join(f"{k} {o:.1%}" for k, n, o in worst))
    print("max colours:", max(n for k, n, o in rep))
    print("edge >=3:1 on floor (lowest 6):", "  ".join(f"{k} {v:.0%}" for k, v in sorted(reads.items(), key=lambda t: t[1])[:6]))
    print("glow vs idle (lowest 4):", "  ".join(f"{k} {v:.2f}x" for k, v in sorted(gains.items(), key=lambda t: t[1])[:4]))
    print("footprint vs old box:", "  ".join(f"{k} {v:.0%}" for k, v in foot.items()))
    print(f"yours vs Hero's turret shape overlap (max over directions) {oi:.2f}")
    print(f"bullet kinds shape overlap (max) {kind_iou:.2f}; head leads the flight on {sum(1 for k in OTHER if k.startswith('b_')) - len(lead_bad)} of {sum(1 for k in OTHER if k.startswith('b_'))}")
    print(f"sprites {len(S16) + len(OTHER)}")
    print("FAIL" if fails else "PASS", *fails, sep="\n  ")
    return S16, OTHER


if __name__ == "__main__":
    main()

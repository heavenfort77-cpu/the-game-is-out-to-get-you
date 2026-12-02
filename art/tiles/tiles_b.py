# Batch B hazards (assets 11-19 and 25 of claude/art/asset-list.md), Tilt-20 chibi style. Run: python3 tiles_b.py
# Needs floor.py, tiles_a.py and sprites20.json beside it. Output: tiles_b/ (atlas png + json, 6x sheet on socket/floor) and pass/fail lines.
# Hand-drawn in code on the 16 px tile grid (pixelfx effects are 80-270 px with translucent glow: not used here).
import json, math, os
import numpy as np
from PIL import Image
import floor as FL
import tiles_a as TA

# ===================== CONFIG =====================
CONFIG = {
    # your spikes (crimson, C.you): tip highlight, lit, base (= C.you), shade; tell colour (= C.youWarn, the game's cue)
    "SPIKE_A": ["#ffd0c0", "#ff7a5c", "#c0283a", "#6e1422"], "TELL_A": "#ff7a3c",
    # the Hero's spikes and ring (gold, C.hero): tip, lit, base (= C.hero), shade; tell (= C.heroWarn)
    "SPIKE_B": ["#fffbe0", "#ffe27a", "#e8c24a", "#a86a28"], "TELL_B": "#fff2a8",
    # fire (flame jet, bonfire wall, pincer): core, hot, flame, deep, ember edge, smoke
    "FIRE": ["#fff2c0", "#ffd56a", "#ff9a3c", "#e2532a", "#a8281a", "#5a1410"],
    # fire wall texture (owner 07:53: 8 px tongues read as a regular pattern): width before it repeats, room height (192), frames, tongues, seed
    "FIRE_W": 64, "FIRE_H": 192, "FIRE_FRAMES": 4, "FIRE_TONGUES": 200, "FIRE_SEED": 7,
    # tongue height and half-width ranges in px
    "TONGUE_H": (7, 15), "TONGUE_HW": (2.0, 4.2),
    # riptide drain socket (owner 07:53: with the Blue Ranger the riptide sat on a blue grate): rim lit, rim, rim shade, water, ripple
    "DRAIN": ["#504363", "#362c42", "#221b2b", "#0c0f16", "#1a2230"],
    # riptide colours must stay this far (OKLab distance) from every drain colour, for all five rangers
    "DRAIN_DE": 0.15,
    # opaque share of the bonfire fill tile: figures and traps stay readable inside the fire (old fire was 55% alpha)
    "FIRE_COVER": (0.40, 0.75),
    # lightning: bolt core, bolt edge (= C.heroWarn); glow uses the ranger's colour (C.rangers order: Blue, Yellow, Green, Pink, Red)
    "BOLT": ["#fff6ee", "#fff2a8"], "RANGERS": ["#3a7bff", "#f2d23c", "#3ccf5a", "#ff6fb5", "#ff5a36"],
    # gust pad (C.pad, C.padWarn) and riptide water (flow lines take the ranger's colour when active)
    "GUST": ["#7cc7ff", "#cfeaff", "#f6f2ea"], "WATER": ["#cfeaff", "#7cc7ff"],
    # soul orb (C.orb): highlight, lit, base (= C.orb), shade; plum outline
    "ORB": ["#f0e2ff", "#c9a6ff", "#9b5cff", "#5a2ea8"],
    "PLUM": "#2b1620",
    # gates: colour caps (16 px rung 8, orb 6), orphan cap on solid sprites, tell vs active shape overlap cap (IoU), min opaque pixels in a tell
    "CAP16": 8, "CAP_ORB": 6, "CAP_ORPHANS": 0.18, "TELL_IOU": 0.6, "TELL_MIN_PX": 4,
}
# ==================================================

T = 16
rgb, blank, put, over = TA.rgb, TA.blank, TA.put, TA.over
HOLES = [(x, y) for y in (4, 7, 10) for x in (4, 7, 10)]  # top-left pixel of each 2x2 socket hole, in tile pixels


# ---------- 11 / 12 spikes: needles (yours, 9) and blades (the Hero's, 5 in an X); tell = tips in the holes ----------
def needle(a, hx, hy, R):
    tip, lit, base, sh = R
    # 3 px wide, 5 px tall (owner 07:53: 2x3 needles were small at 1x); lit left face with the point, base right face, shade foot
    for x, y in ((hx + 1, hy - 3), (hx + 1, hy - 2), (hx, hy - 1), (hx + 1, hy - 1), (hx, hy)):
        put(a, x, y, lit)
    for x, y in ((hx + 2, hy - 2), (hx + 2, hy - 1), (hx + 1, hy), (hx + 2, hy)):
        put(a, x, y, base)
    for x in (hx, hx + 1, hx + 2):
        put(a, x, hy + 1, sh)


def blade(a, hx, hy, R):
    tip, lit, base, sh = R
    # 4 px wide gold blade, 5 px tall, flat-ground edge on the lit side
    put(a, hx, hy - 3, tip)
    put(a, hx + 1, hy - 3, lit)
    for y in (hy - 2, hy - 1):
        put(a, hx - 1, y, lit); put(a, hx, y, tip if y == hy - 2 else lit); put(a, hx + 1, y, base); put(a, hx + 2, y, sh)
    for y in (hy, hy + 1):
        put(a, hx - 1, y, base); put(a, hx, y, base); put(a, hx + 1, y, sh); put(a, hx + 2, y, sh)


def spikes(kind, state):
    a = blank()
    if kind == "A":
        R, tell, holes = CONFIG["SPIKE_A"], CONFIG["TELL_A"], [HOLES[i] for i in (1, 3, 5, 7)]  # 4 needles in a diamond (the Hero's 5 blades are an X)
    else:
        R, tell, holes = CONFIG["SPIKE_B"], CONFIG["TELL_B"], [HOLES[i] for i in (0, 2, 4, 6, 8)]
    for hx, hy in holes:  # back rows first, nearer rows overlap
        if state == "tell":
            put(a, hx, hy, tell); put(a, hx + 1, hy, tell)
            if kind == "B":
                put(a, hx, hy + 1, R[2]); put(a, hx + 1, hy + 1, R[3])
            else:
                put(a, hx, hy + 1, R[2])
        else:
            (needle if kind == "A" else blade)(a, hx, hy, R)
    return a


# ---------- 13 ring trap (the Hero's): idle stud, tell ring, up = 8 blades around ----------
def ring(state):
    tip, lit, base, sh = CONFIG["SPIKE_B"]
    a = blank()
    cx, cy = 7.5, 7.5
    if state == "idle":
        for x, y in ((7, 7), (8, 7), (7, 8), (8, 8)):
            put(a, x, y, base)
        put(a, 7, 7, lit)
        return a
    if state == "tell":
        for y in range(T):
            for x in range(T):
                d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
                if 4.5 <= d < 5.5:
                    put(a, x, y, CONFIG["TELL_B"] if (x + y) % 3 else base)
        for x, y in ((7, 7), (8, 7), (7, 8), (8, 8)):
            put(a, x, y, base)
        return a
    # up: a connected ring (radius 3-4) and 8 two-by-two blades at radius 5-6, tip row on top (round 1 radiating 1 px lines: 59% orphans)
    for y in range(T):
        for x in range(T):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if 3.0 <= d < 4.2:
                put(a, x, y, lit if (x + 0.5 - cx) + (y + 0.5 - cy) < 0 else sh)
    for i in range(8):
        ang = i * math.pi / 4
        bx, by = int(round(cx - 1 + math.cos(ang) * 5.6)), int(round(cy - 1 + math.sin(ang) * 5.6))
        put(a, bx, by, tip); put(a, bx + 1, by, tip); put(a, bx, by + 1, base); put(a, bx + 1, by + 1, base)
    for x, y in ((7, 7), (8, 7), (7, 8), (8, 8)):
        put(a, x, y, base)
    return a


# ---------- fire: flame jet column, bonfire fill / front, ember tell ----------
def fire_field(w, h, phase, cover, seed, rise=True):
    """Value-noise flames: columns of tongues rising; returns an index map (-1 clear, 0 core .. 5 smoke)."""
    rng = np.random.RandomState(seed)
    base = rng.rand(h // 4 + 3, w // 4 + 3)
    out = -np.ones((h, w), int)
    for y in range(h):
        for x in range(w):
            gx, gy = x / 4, (y + phase * 3) / 4
            x0, y0 = int(gx), int(gy) % (base.shape[0] - 1)
            fx, fy = gx - x0, gy - int(gy)
            v = (base[y0, x0] * (1 - fx) * (1 - fy) + base[y0, x0 + 1] * fx * (1 - fy) + base[y0 + 1, x0] * (1 - fx) * fy + base[y0 + 1, x0 + 1] * fx * fy)
            tongue = 0.5 + 0.5 * math.sin((x + phase * 2) * 1.3)
            val = 0.55 * v + 0.45 * tongue
            if val < 1 - cover:
                continue
            k = (val - (1 - cover)) / cover
            out[y, x] = 4 if k < 0.18 else (3 if k < 0.42 else (2 if k < 0.68 else (1 if k < 0.88 else 0)))
    return out


def from_idx(m, ramp):
    a = blank(m.shape[1], m.shape[0])
    for y in range(m.shape[0]):
        for x in range(m.shape[1]):
            if m[y, x] >= 0:
                put(a, x, y, ramp[m[y, x]])
    return a


def clean_orphans(a):
    """Orphan merge: a pixel with no same-colour 4-neighbour takes the most common colour of its opaque neighbours."""
    b = a.copy()
    h, w = a.shape[:2]
    for y in range(h):
        for x in range(w):
            if not a[y, x, 3]:
                continue
            c = tuple(a[y, x, :3])
            nb = [tuple(a[y + dy, x + dx, :3]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < w and 0 <= y + dy < h and a[y + dy, x + dx, 3]]
            if nb and c not in nb:
                b[y, x, :3] = max(set(nb), key=nb.count)
    return b


def merge_orphans_wrap(m):
    """Index-map orphan merge with wrap-around neighbours (tileable textures); -1 = clear."""
    for _ in range(12):
        nb = [np.roll(m, sh, ax) for sh, ax in ((1, 0), (-1, 0), (1, 1), (-1, 1))]
        same = np.zeros(m.shape, bool)
        for n_ in nb:
            same |= (n_ == m)
        orph = (m >= 0) & ~same
        if not orph.any():
            break
        m2 = m.copy()
        for y, x in zip(*np.nonzero(orph)):
            vals = [int(n_[y, x]) for n_ in nb if n_[y, x] >= 0]
            if vals:
                m2[y, x] = max(set(vals), key=vals.count)
        if (m2 == m).all():
            break
        m = m2
    return m


def fire_big(frame):
    """Fire wall texture FIRE_W x FIRE_H, made once (shader-style noise baked to the fire ramp): tongues of random size and place,
    rising 3 px per frame, heights flickering per frame. Repeats only every FIRE_W px across and never within the room height."""
    W, H = CONFIG["FIRE_W"], CONFIG["FIRE_H"]
    rng = np.random.RandomState(CONFIG["FIRE_SEED"])
    tongues = [(rng.randint(W), rng.randint(H), rng.uniform(*CONFIG["TONGUE_H"]), rng.uniform(*CONFIG["TONGUE_HW"]), rng.rand()) for _ in range(CONFIG["FIRE_TONGUES"])]
    m = -np.ones((H, W), int)
    for tx, ty, th, hw, ph in tongues:
        th = th * (0.85 + 0.3 * abs(math.sin(ph * 6.28 + frame * 1.7)))
        by = (ty - frame * 3) % H
        for dy in range(int(th) + 1):
            f = dy / th  # 0 tip .. 1 base
            half = hw * f ** 0.7
            for dx in range(-int(half) - 1, int(half) + 2):
                d = abs(dx) / max(half, 0.5)
                if d > 1:
                    continue
                k = 4 if d > 0.8 or f < 0.15 else (3 if d > 0.55 or f < 0.35 else (2 if d > 0.3 or f < 0.6 else (1 if f < 0.85 else 0)))
                X, Y = (tx + dx) % W, (by - int(th) + dy) % H
                if m[Y, X] < 0 or k < m[Y, X]:
                    m[Y, X] = k
    return merge_orphans_wrap(m)


def fire_front(frame, side):
    """Leading edge strip 16 x FIRE_H: the wall texture cut to a ragged edge (reach from smooth noise, not a sine), ember rim."""
    m = fire_big(frame)[:, :16].copy()
    rng = np.random.RandomState(CONFIG["FIRE_SEED"] + 1)
    ctrl = rng.randint(5, 12, CONFIG["FIRE_H"] // 8 + 2)
    for y in range(CONFIG["FIRE_H"]):
        i, f = y // 8, (y % 8) / 8
        reach = int(round(ctrl[i] * (1 - f) + ctrl[i + 1] * f + (1 if (y + frame) % 5 == 0 else 0)))
        m[y, reach:] = -1
        if m[y, reach - 1] >= 0:
            m[y, reach - 1] = 4
    a = from_idx(m, CONFIG["FIRE"])
    a = clean_orphans(clean_orphans(a))
    return a if side == "R" else a[:, ::-1].copy()


def ember_column(frame):
    """Warn column strip 16 x FIRE_H: scattered embers rising 3 px per frame, scorch-red trail under each."""
    F = CONFIG["FIRE"]
    H = CONFIG["FIRE_H"]
    a = blank(16, H)
    rng = np.random.RandomState(CONFIG["FIRE_SEED"] + 2)
    for i in range(H // 5):
        x, y = rng.randint(1, 15), rng.randint(H)
        yy = (y - frame * 3) % H
        put(a, x, yy, F[1] if (i + frame) % 2 else F[2])
        put(a, x, (yy + 1) % H, F[4])
    return a


def jet(state, frame):
    F = CONFIG["FIRE"]
    a = blank()
    if state == "tell":  # sparks spitting from the vent, 2 frames
        for x, y in ([(7, 6), (9, 3), (6, 1), (8, 9)] if frame == 0 else [(8, 5), (6, 2), (9, 0), (7, 10)]):
            put(a, x, y, F[1]); put(a, x, y + 1, F[3])
        return a
    # burst: a flame column from the vent, widest at the base, tip at the top of the tile
    for y in range(T):
        half = 1 + (y * 6) // T + (1 if (y + frame) % 3 == 0 else 0)
        for x in range(8 - half, 8 + half):
            d = abs(x + 0.5 - 8) / half
            k = 0 if d < 0.25 and y > 4 else (1 if d < 0.5 else (2 if d < 0.8 else 3))
            if y < 3:
                k = min(k + 1, 3)
            put(a, x, y, F[k])
        put(a, 8 - half - 1, y, F[4]) if y > 5 else None
        put(a, 8 + half, y, F[4]) if y > 5 else None
    for _ in range(10):
        b = clean_orphans(a)
        if (b == a).all():
            break
        a = b
    return a


# ---------- 15 lightning rod: tell = ranger-coloured charge around the stud; strike = bolt + flash ----------
def rod(state, ri):
    col = CONFIG["RANGERS"][ri]
    core, edge = CONFIG["BOLT"]
    a = blank()
    if state == "tell":
        for x, y in ((4, 4), (11, 4), (4, 11), (11, 11), (7, 3), (3, 8), (12, 7), (8, 12)):
            put(a, x, y, col)
        for x, y in ((5, 5), (10, 5), (5, 10), (10, 10)):
            put(a, x, y, edge)
        return a
    path = [(9, 0), (9, 1), (8, 2), (8, 3), (7, 4), (9, 5), (10, 6), (9, 7), (8, 8)]
    for x, y in path:
        put(a, x - 1, y, col); put(a, x + 1, y, col)
    for x, y in path:
        put(a, x, y, core)
    for i in range(8):  # flash star around the stud
        ang = i * math.pi / 4
        for r_ in (3, 4, 5):
            put(a, int(round(7.5 - 0.5 + math.cos(ang) * r_)), int(round(8 + math.sin(ang) * r_)), edge if r_ < 5 else col)
    return a


# ---------- 16 riptide and 17 gust pad: drawn facing east, turned in 90-degree steps ----------
def flow(kind, state, ri=0):
    a = blank()
    if kind == "gust":
        lit, pale, white = CONFIG["GUST"]
        chev = lit if state == "active" else (pale if state == "tell" else "#3a5470")
        for k, ox in enumerate((5, 9)):  # two chevrons pointing east
            if state == "idle" and k == 0:
                continue
            for d in range(3):
                put(a, ox + d, 6 + d, chev); put(a, ox + d, 10 - d, chev)
        if state == "active":
            for y, x0, ln in ((3, 2, 6), (12, 3, 5), (8, 1, 3)):  # straight wind streaks
                for x in range(x0, x0 + ln):
                    put(a, x, y, white if x == x0 + ln - 1 else pale)
        return a
    pale, mid = CONFIG["WATER"]
    col = CONFIG["RANGERS"][ri] if state == "active" else (pale if state == "tell" else "#2d4560")
    for k, ox in enumerate((5, 9)):
        if state == "idle" and k == 0:
            continue
        for d in range(3):
            put(a, ox + d, 6 + d, col); put(a, ox + d, 10 - d, col)
    if state == "active":
        for y0 in (3, 12):  # wavy flow lines (water), not straight streaks; tell = chevrons only
            for x in range(2, 14):
                put(a, x, y0 + (1 if (x // 2) % 2 else 0), mid if state == "active" else pale)
    return a


def drain():
    """Riptide socket 14x14 at +1: round stone drain with dark water, no blue, so every ranger colour reads on it."""
    lit, rim, sh, water, ripple = CONFIG["DRAIN"]
    a = blank()
    cx = cy = 7.5
    for y in range(1, 15):
        for x in range(1, 15):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if d > 6.9:
                continue
            if d > 6.0:
                put(a, x, y, CONFIG["PLUM"])
            elif d > 4.6:
                l_ = (-(x + 0.5 - cx) - (y + 0.5 - cy)) / max(d, 1e-6)
                put(a, x, y, lit if l_ > 0.55 else (sh if l_ < -0.55 else rim))
            else:
                put(a, x, y, ripple if 2.6 < d < 3.5 else water)
    return a


def turn(a, d):
    """d: 0 east, 1 south, 2 west, 3 north (the game's DX/DY order)."""
    return [a, np.rot90(a, -1), a[:, ::-1], np.rot90(a, 1)][d].copy()


# ---------- 25 soul orb (8x8 with outline, 2 frames) ----------
def orb(frame):
    hi, lit, base, sh = CONFIG["ORB"]
    g = [
        "..OOOO..",
        ".OllbbO.",
        "OlhlbbsO",
        "OllbbbsO",
        "ObbbbssO",
        "ObbbsssO",
        ".OsssSO.",
        "..OOOO..",
    ]
    if frame:
        g = [r.replace("h", "l") for r in g]
        g[1] = ".OlhbbO."
    return TA.from_grid(g, {"O": CONFIG["PLUM"], "h": hi, "l": lit, "b": base, "s": sh, "S": sh}, 8, 8)


# ---------- gates ----------
def iou(a, b):
    ma, mb = a[:, :, 3] > 0, b[:, :, 3] > 0
    return (ma & mb).sum() / max((ma | mb).sum(), 1)


def repeat_period(mask, axis):
    """Smallest shift (px, 4 .. size-4, so near neighbours do not count) at which the opaque mask matches itself on >= 90% of pixels; the size if none."""
    n = mask.shape[axis]
    for sh in range(4, n - 3):
        if (np.roll(mask, sh, axis) == mask).mean() >= 0.90:
            return sh
    return n


def oklab(h):
    c = np.array(rgb(h)) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    l = 0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]
    m = 0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]
    s_ = 0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]
    l, m, s_ = np.cbrt([l, m, s_])
    return np.array([0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s_, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s_, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s_])


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "tiles_b")
    os.makedirs(out, exist_ok=True)
    S = {}
    for k in ("A", "B"):
        for st in ("tell", "up"):
            S[f"spike{k}_{st}"] = spikes(k, st)
    for st in ("idle", "tell", "up"):
        S[f"ring_{st}"] = ring(st)
    for f in (0, 1):
        S[f"jet_tell{f}"], S[f"jet_up{f}"] = jet("tell", f), jet("up", f)
    for ri in range(5):
        S[f"rod_tell{ri}"], S[f"rod_up{ri}"] = rod("tell", ri), rod("up", ri)
    for d in range(4):
        for st in ("idle", "tell", "active"):
            S[f"gust{d}_{st}"] = turn(flow("gust", st), d)
        for st in ("idle", "tell"):
            S[f"rip{d}_{st}"] = turn(flow("rip", st), d)
        for ri in range(5):
            S[f"rip{d}_active{ri}"] = turn(flow("rip", "active", ri), d)
    S["drain"] = drain()
    orbs = {f"orb{f}": orb(f) for f in (0, 1)}
    # fire wall: big textures (64 x 192 fill, 16 x 192 fronts and ember column), FIRE_FRAMES frames each, in their own atlas
    NF, FH, FW = CONFIG["FIRE_FRAMES"], CONFIG["FIRE_H"], CONFIG["FIRE_W"]
    BIG = {}
    for f in range(NF):
        BIG[f"fire{f}"] = from_idx(fire_big(f), CONFIG["FIRE"])
        BIG[f"fireR{f}"], BIG[f"fireL{f}"], BIG[f"ember{f}"] = fire_front(f, "R"), fire_front(f, "L"), ember_column(f)
    # ---- atlases ----
    keys = list(S)
    cols = 16
    rows_n = (len(keys) + cols - 1) // cols
    atlas = blank(cols * T, rows_n * T + 8)
    index = {}
    for i, k in enumerate(keys):
        x, y = (i % cols) * T, (i // cols) * T
        atlas[y:y + T, x:x + T] = S[k]
        index[k] = [x, y, T, T]
    for i, k in enumerate(orbs):
        atlas[rows_n * T:rows_n * T + 8, i * 8:i * 8 + 8] = orbs[k]
        index[k] = [i * 8, rows_n * T, 8, 8]
    Image.fromarray(atlas).save(f"{out}/tiles_b_atlas.png")
    json.dump(index, open(f"{out}/tiles_b_atlas.json", "w"))
    fatlas = blank(NF * FW + 3 * NF * 16, FH)
    findex, x = {}, 0
    for k, im in BIG.items():
        fatlas[:, x:x + im.shape[1]] = im
        findex[k] = [x, 0, im.shape[1], FH]
        x += im.shape[1]
    Image.fromarray(fatlas).save(f"{out}/tiles_b_fire.png")
    json.dump(findex, open(f"{out}/tiles_b_fire.json", "w"))
    # ---- gates ----
    fails, rep = [], []
    solid = [k for k in S if any(k.startswith(p) for p in ("spikeA_up", "spikeB_up", "ring_up", "jet_up"))]
    for k, im in list(S.items()) + list(orbs.items()) + list(BIG.items()):
        cs = TA.colours(im)
        cap = CONFIG["CAP_ORB"] if k.startswith("orb") else CONFIG["CAP16"]
        if len(cs) > cap:
            fails.append(f"{k}: {len(cs)} colours > {cap}")
        if ((im[:, :, 3] > 0) & (im[:, :, 3] < 255)).any():
            fails.append(f"{k}: semi-transparent pixels")
        if k in solid or k.startswith(("orb", "fire")) or k == "drain":
            o = TA.orphan_share(im)
            rep.append((k, len(cs), o))
            if o > CONFIG["CAP_ORPHANS"]:
                fails.append(f"{k}: orphans {o:.1%}")
    # tell vs active: different shape, and the tell is visible
    pairs = [("spikeA_tell", "spikeA_up"), ("spikeB_tell", "spikeB_up"), ("ring_tell", "ring_up"), ("jet_tell0", "jet_up0"), ("rod_tell0", "rod_up0"), ("gust0_tell", "gust0_active"), ("rip0_tell", "rip0_active0")]
    tells = []
    for tk, ak in pairs:
        v, npx = iou(S[tk], S[ak]), int((S[tk][:, :, 3] > 0).sum())
        tells.append((tk, ak, v, npx))
        if v > CONFIG["TELL_IOU"] or npx < CONFIG["TELL_MIN_PX"]:
            fails.append(f"tell {tk} vs {ak}: IoU {v:.2f}, {npx} px")
    v, npx = iou(BIG["ember0"], BIG["fireR0"]), int((BIG["ember0"][:, :, 3] > 0).sum())
    tells.append(("ember0", "fireR0", v, npx))
    if v > CONFIG["TELL_IOU"]:
        fails.append(f"tell ember0 vs fireR0: IoU {v:.2f}")
    ab = iou(S["spikeA_up"], S["spikeB_up"])
    if ab > CONFIG["TELL_IOU"]:
        fails.append(f"your spikes and the Hero's spikes share shape (IoU {ab:.2f})")
    # your needles: every needle at least 3 px wide and 5 px tall (owner 07:53: small at 1x)
    m = S["spikeA_up"][:, :, 3] > 0
    lab = np.zeros(m.shape, int)
    n_ = 0
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]:
            continue
        n_ += 1
        st = [(y0, x0)]
        lab[y0, x0] = n_
        while st:
            y, x = st.pop()
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < T and 0 <= xx < T and m[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n_
                    st.append((yy, xx))
    sizes = []
    for i in range(1, n_ + 1):
        ys, xs = np.nonzero(lab == i)
        sizes.append((xs.max() - xs.min() + 1, ys.max() - ys.min() + 1))
    if not sizes or min(w for w, h in sizes) < 3 or min(h for w, h in sizes) < 5:
        fails.append(f"your needles too small: {sizes}")
    # active hazard reads on its socket: share of hazard pixels >= 3:1 against the pixel under them
    sock = TA.on_floor(TA.socket())
    dr = TA.on_floor(S["drain"])
    def read_share(im, under):
        mm = im[:, :, 3] > 0
        ok = sum(FL.contrast(im[y, x, :3], under[y, x, :3]) >= 3 for y, x in zip(*np.nonzero(mm)))
        return ok / max(mm.sum(), 1)
    reads = {k: read_share(S[k], sock if not k.startswith(("gust", "rip")) else (dr if k.startswith("rip") else TA.on_floor(TA.pad()))) for k in ("spikeA_up", "spikeB_up", "ring_up", "jet_up0", "rod_up0", "gust0_active", "spikeA_tell", "spikeB_tell")}
    for ri in range(5):
        reads[f"rip0_active{ri}"] = read_share(S[f"rip0_active{ri}"], dr)
    for k, v in reads.items():
        if v < 0.5:
            fails.append(f"{k}: only {v:.0%} of its pixels reach 3:1 on its socket")
    # riptide colour vs its socket, all five rangers: OKLab distance to the nearest socket colour (old blue grate for comparison)
    pad_cols = ["#%02x%02x%02x" % c for c in TA.colours(TA.pad())]
    drain_cols = ["#%02x%02x%02x" % c for c in TA.colours(S["drain"])]
    de_new = {CONFIG["RANGERS"][ri]: min(np.linalg.norm(oklab(CONFIG["RANGERS"][ri]) - oklab(c)) for c in drain_cols) for ri in range(5)}
    de_old = {CONFIG["RANGERS"][ri]: min(np.linalg.norm(oklab(CONFIG["RANGERS"][ri]) - oklab(c)) for c in pad_cols) for ri in range(5)}
    for c, v in de_new.items():
        if v < CONFIG["DRAIN_DE"]:
            fails.append(f"riptide {c} too close to the drain (OKLab {v:.3f})")
    # fire: cover and repetition (owner 07:53: 8 px tongues looked regular)
    cov = [(BIG[f"fire{f}"][:, :, 3] > 0).mean() for f in range(NF)]
    lo, hi = CONFIG["FIRE_COVER"]
    for f, c in enumerate(cov):
        if not lo <= c <= hi:
            fails.append(f"fire{f}: cover {c:.0%} outside {lo:.0%}-{hi:.0%}")
    fm = BIG["fire0"][:, :, 3] > 0
    px_, py_ = repeat_period(fm, 1), repeat_period(fm, 0)
    if px_ < FW or py_ < FH:
        fails.append(f"fire repeats every {px_} px across / {py_} px down (want {FW} / {FH})")
    # ---- figures inside the fire: Kaymuse edge contrast over fire on floor ----
    fld = blank(64, 64)
    for r in range(4):
        for c in range(4):
            fld[r * T:(r + 1) * T, c * T:(c + 1) * T] = FL.floor_new(c, r)
    over(fld, BIG["fire0"][64:128, :64].copy())
    k_fire = np.mean([FL.edge_share(FL.sprite("kaymuse", "S"), fld, ox + 8, oy + 8) for oy in range(0, 16, 4) for ox in range(0, 16, 4)])
    # ---- sheet (6x): each state on its socket / pad / drain / floor ----
    show = [("spikeA_tell", "s"), ("spikeA_up", "s"), ("spikeB_tell", "s"), ("spikeB_up", "s"), ("ring_idle", "s"), ("ring_tell", "s"), ("ring_up", "s"), ("jet_tell0", "j"), ("jet_up0", "j"), ("jet_up1", "j"),
            ("rod_tell0", "r"), ("rod_up0", "r"), ("rod_up4", "r"), ("gust0_idle", "p"), ("gust0_tell", "p"), ("gust0_active", "p"), ("rip1_idle", "d"), ("rip1_tell", "d")] + [(f"rip0_active{ri}", "d") for ri in range(5)]
    under = {"s": TA.on_floor(TA.socket()), "j": TA.on_floor(over(TA.socket(), TA.jet_vent())), "r": TA.on_floor(over(TA.socket(), TA.rod_stud())), "p": TA.on_floor(TA.pad()), "d": dr}
    sheet = blank(13 * 17, 2 * 17)
    for i, (k, u) in enumerate(show):
        x, y = (i % 13) * 17, (i // 13) * 17
        sheet[y:y + T, x:x + T] = over(under[u].copy(), S[k])
    for i in range(2):
        o = FL.floor_new(0, 0)[:8, :8].copy()
        sheet[17 + 4:17 + 12, 12 * 17 + i * 9 - 8:12 * 17 + i * 9] = over(o, orbs[f"orb{i}"])
    Image.fromarray(sheet).save(f"{out}/tiles_b_sheet_1x.png")
    Image.fromarray(sheet).resize((sheet.shape[1] * 6, sheet.shape[0] * 6), Image.NEAREST).save(f"{out}/tiles_b_sheet_6x.png")
    # fire wall preview: 6 tiles wide (fill + front) x room height on floor, all frames side by side, 3x
    fw = []
    for f in range(NF):
        im = blank(7 * T, FH)
        for r in range(FH // T):
            for c in range(7):
                im[r * T:(r + 1) * T, c * T:(c + 1) * T] = FL.floor_new(c, r)
        fill = np.concatenate([BIG[f"fire{f}"]] * 2, 1)[:, :6 * T]
        over(im[:, :6 * T], fill.copy())
        over(im[:, 6 * T:], BIG[f"fireR{f}"])
        fw.append(im)
        fw.append(blank(4, FH))
    fwi = np.concatenate(fw, 1)
    Image.fromarray(fwi).resize((fwi.shape[1] * 3, fwi.shape[0] * 3), Image.NEAREST).save(f"{out}/fire_wall_3x.png")
    # ---- report ----
    for k, n, o in rep:
        print(f"{k:12s} colours {n}  orphans {o:5.1%}")
    for tk, ak, v, npx in tells:
        print(f"tell {tk:12s} vs {ak:13s} shape overlap {v:.2f} (cap {CONFIG['TELL_IOU']}), {npx} px")
    print(f"your spikes vs the Hero's spikes shape overlap {ab:.2f}; your needles w x h {sizes}")
    print("reads >=3:1 on its socket:", "  ".join(f"{k} {v:.0%}" for k, v in reads.items()))
    print("riptide colour vs socket, OKLab (old blue grate -> new drain):", "  ".join(f"{c} {de_old[c]:.3f}->{de_new[c]:.3f}" for c in de_new))
    print(f"fire cover {' / '.join(f'{c:.0%}' for c in cov)} (target {lo:.0%}-{hi:.0%}); repeats every {px_} px across, {py_} px down; Kaymuse edge contrast standing in fire {k_fire:.0%}")
    print(f"sprites {len(S) + len(orbs) + len(BIG)}")
    print("FAIL" if fails else "PASS", *fails, sep="\n  ")
    return S, orbs, BIG


if __name__ == "__main__":
    main()

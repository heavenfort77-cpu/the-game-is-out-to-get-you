# Batch E3 sample: build screen and UI (#40-46) in the approved style, on the game's real layout (layout.json dumped from the live
# core logic), the "Kaymuse" piece tab, and the attack-pattern preview for the selected piece (the game's markThreat tiles + a
# pattern strip). Layout coordinates are the game's (layoutBuild). usage: python3 build_ui.py <layout.json> <outdir>
import json, math, os, sys, glob
import numpy as np
from PIL import Image
sys.path.insert(0, '/home/claude/art9')
import floor as FL
LAY, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
J = json.load(open(LAY))
# ===================== CONFIG =====================
CONFIG = {
    "W": 416, "H": 208,
    # build grid (game CONFIG: BUILD_TILE 14, BUILD_X 2, BUILD_Y 27, BUILD_C0 2, BUILD_R0 1, 22 x 10)
    "BT": 14, "GX": 2, "GY": 27, "C0": 2, "R0": 1, "BC": 22, "BR": 10,
    # stone UI (menu slabs): stone ramp, gold rim, idle rim, outline
    "STONE": ["#1a1422", "#2e2430", "#4a3a4c", "#6e5a78"], "GOLD": ["#6b4a1c", "#a86a28", "#f0b848", "#ffe08a"],
    "IDLE_RIM": ["#2b2337", "#3d3150", "#4a3a4c", "#6e5a78"], "OUTLINE": "#0c0910",
    # wall tile (batch A colours), reserved hatch, exit / entry
    "WALL": {"top": "#362c42", "lit": "#4a3d58", "shade": "#241c2e", "seam": "#17121e", "face": "#2b2337"},
    "RESERVED_HATCH": "#120d17", "EXIT": ["#2e7a4a", "#5ee08a", "#b8f5c8"], "ENTRY": ["#2b2337", "#4a3a4c"],
    # markers: gate corners (gold), route dots (shown only while a piece is red), red-piece frame, ghost corners ok / bad
    "GATE": "#f0b848", "ROUTE": "#a898b4", "BAD": "#ff3355", "OK": "#5ee08a",
    # category colours (Kaymuse = her crimson, Myst violet, Tech teal) and the tab labels (owner 10:20: Base -> Kaymuse)
    "CAT_COL": ["#c0283a", "#8a4dff", "#3ad1c4"], "CATS": ["Kaymuse", "Myst", "Tech"],
    # attack-pattern preview: tile overlay colours per category (bright on the beat, dim between beats)
    "PAT": [("#ff7a3c", "#7a1e34"), ("#c9a6ff", "#4a2a8a"), ("#9cf2e8", "#174a46")],
    # pattern lines for the strip (draft, owner to approve)
    "PATTERN_TEXT": {
        "spike": "3x3 patch. Stabs every beat.", "turret": "Shoots its line every beat.", "skeleton": "Hunts within 3 tiles. Club.",
        "tar": "3x3 bog. Half speed in it.", "lantern": "Soulfire ring, 4 tiles out.", "glyph": "3x3 curse. Hits cost 2 hearts.",
        "wraith": "Fades, drifts, strikes solid.", "summoner": "Raises skeletons, up to 3.", "laser": "Warns, then burns its line.",
        "tesla": "Arcs 3 tiles round each beat.", "saw": "Rides a 5-tile rail.", "drone": "Hovers by the route. Shoots."},
    # widest pattern line that fits the strip (px)
    "PATTERN_W": 150,
    # beat length for the preview animation (game BEAT 2.4 s)
    "BEAT": 2.4,
}
# ==================================================
C = CONFIG; W, H, BT = C["W"], C["H"], C["BT"]
COLS, ROWS = J["COLS"], J["ROWS"]
OX, OY = C["GX"] - C["C0"] * BT, C["GY"] - C["R0"] * BT
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
def put(a, x, y, c):
    if 0 <= x < a.shape[1] and 0 <= y < a.shape[0]: a[y, x, :3] = rgb(c) if isinstance(c, str) else c; a[y, x, 3] = 255
def rect(a, x, y, w, h, c):
    for yy in range(y, y + h):
        for xx in range(x, x + w): put(a, xx, yy, c)
def outline(img, col=None):
    col = col or C["OUTLINE"]; m = img[:, :, 3] > 0; o = img.copy()
    for y in range(img.shape[0]):
        for x in range(img.shape[1]):
            if not m[y, x] and any(0 <= y + dy < img.shape[0] and 0 <= x + dx < img.shape[1] and m[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                put(o, x, y, col)
    return o
def paste(dst, src, x, y):
    m = src[:, :, 3] > 0; h, w = src.shape[:2]
    ys, xs = np.nonzero(m)
    for yy, xx in zip(ys, xs):
        if 0 <= y + yy < dst.shape[0] and 0 <= x + xx < dst.shape[1]: dst[y + yy, x + xx] = src[yy, xx]
# ---- Ark Pixel Font 10 px (OFL 1.1) ----
GL = {}
for p in glob.glob("/home/claude/art9/fonts/ark10/*.png"):
    GL[chr(int(os.path.basename(p)[:4], 16))] = np.array(Image.open(p).convert("RGBA"))[:, :, 3] > 0
def tw(s): return sum(GL.get(ch, GL["?"]).shape[1] for ch in s)
def text(a, s, x, y, col, shadow="#0c0910", align="left"):
    if align == "center": x -= tw(s) // 2
    elif align == "right": x -= tw(s)
    for ch in s:
        g = GL.get(ch, GL["?"])
        for yy, xx in zip(*np.nonzero(g)):
            if shadow: put(a, x + xx + 1, y + yy + 1, shadow)
        for yy, xx in zip(*np.nonzero(g)): put(a, x + xx, y + yy, col)
        x += g.shape[1]
def text_mid(a, s, cx, cy, col, **k): text(a, s, cx, cy - 8, col, align="center", **k)
# ---- stone slab (menu style, smaller corners) ----
def slab(a, x0, y0, w, h, on=False, rim=None, corner=2, face=None):
    S = C["STONE"]; G = rim or (C["GOLD"] if on else C["IDLE_RIM"])
    for y in range(h):
        for x in range(w):
            dx, dy = min(x, w - 1 - x), min(y, h - 1 - y)
            if dx + dy < corner: continue
            if dx == 0 or dy == 0 or dx + dy == corner: put(a, x0 + x, y0 + y, C["OUTLINE"]); continue
            if dx == 1 or dy == 1 or dx + dy == corner + 1: put(a, x0 + x, y0 + y, G[2] if (y < h / 2) else G[1]); continue
            c = (face or S)[3] if y == 2 else (face or S)[2] if (y < 5) else (face or S)[0] if y >= h - 3 else (face or S)[1]
            put(a, x0 + x, y0 + y, c)
# ---- 14 px tiles ----
PAL = {k: v for k, v in FL.CONFIG["PAL"].items()}
def floor14(c, r):
    t = np.zeros((BT, BT, 4), np.uint8); base = PAL["a"] if (c + r) % 2 == 0 else PAL["b"]; v = FL.variant_at(c, r)
    for y in range(BT):
        for x in range(BT):
            col = PAL["D"] if (x == BT - 1 or y == BT - 1) else PAL["s"] if y == BT - 2 else PAL["L"] if y == 0 else PAL["w"] if x == 0 else base
            put(t, x, y, col)
    if v == "worn":
        for x, y in ((3, 3), (4, 3), (2, 4), (3, 4), (4, 4), (5, 4), (3, 5), (4, 5)): put(t, x, y, PAL["w"])
    if v in ("crack", "tally"):
        for i, (x, y) in enumerate(((4, 1), (4, 2), (5, 2), (5, 3), (5, 4), (6, 4), (6, 5), (6, 6), (7, 7))): put(t, x, y, PAL["D"] if i % 3 else PAL["L"])
    return t
def wall14(c, r, solid):
    t = np.zeros((BT, BT, 4), np.uint8); Wc = C["WALL"]
    below = solid(c, r + 1); face_h = 0 if below else 4
    for y in range(BT):
        for x in range(BT):
            if y >= BT - face_h:
                fy = y - (BT - face_h); col = C["OUTLINE"] if fy == face_h - 1 else (Wc["seam"] if (x + (fy // 2) * 3) % 7 == 0 else Wc["face"])
            else:
                row = y // 4; off = (row % 2) * 3
                col = Wc["seam"] if ((x + off) % 7 == 6 or y % 4 == 3) else Wc["top"]
                if y == 0 and not solid(c, r - 1): col = Wc["lit"]
                if x == 0 and not solid(c - 1, r): col = Wc["lit"]
                if x == BT - 1 and not solid(c + 1, r): col = Wc["shade"]
            put(t, x, y, col)
    return t
# ---- piece icons, 14 px (12 x 12 inside a 1 px outline) ----
def disc(t, cx, cy, r, cols, light=(-1, -1)):
    for y in range(BT):
        for x in range(BT):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if d <= r:
                l = ((x + 0.5 - cx) * light[0] + (y + 0.5 - cy) * light[1]) / max(r, 1)
                put(t, x, y, cols[2] if l > 0.35 else cols[1] if l > -0.3 else cols[0])
def icon(kind, d=0):
    t = np.zeros((BT, BT, 4), np.uint8)
    DXY = [(1, 0), (0, 1), (-1, 0), (0, -1)][d % 4]
    if kind == "spike":
        rect(t, 1, 1, 12, 12, "#231b29"); rect(t, 2, 2, 10, 10, "#2e2438")
        for cx, cy in ((7, 3), (3, 7), (11, 7), (7, 11)):
            put(t, cx, cy - 1, "#ffc0b8"); put(t, cx, cy, "#ff3355"); put(t, cx, cy + 1, "#c0283a"); put(t, cx - 1, cy + 1, "#6e1422"); put(t, cx + 1, cy + 1, "#6e1422")
    elif kind == "turret":
        disc(t, 7, 7.5, 5.5, ["#2b2337", "#4a3a4c", "#6e5a78"])
        disc(t, 7, 7, 3.6, ["#6e1422", "#c0283a", "#ff7a5c"])
        for s in (-1, 1): put(t, 7 + s * 3, 3, "#efe2c8"); put(t, 7 + s * 4, 2, "#efe2c8")
        for k in range(3, 7): put(t, 7 + DXY[0] * k, 7 + DXY[1] * k, "#f0b848" if k > 4 else "#a86a28")
    elif kind == "skeleton":
        disc(t, 7, 6, 4.6, ["#8a7a64", "#d8ccb0", "#f3ead2"])
        rect(t, 5, 9, 5, 3, "#d8ccb0"); rect(t, 5, 11, 5, 1, "#8a7a64")
        for x in (5, 9): put(t, x, 6, "#e8283a"); put(t, x, 5, "#2a1530")
        put(t, 7, 8, "#2a1530")
        for k in range(5): put(t, 11 - k // 2, 12 - k, "#d8ccb0")
    elif kind == "tar":
        rect(t, 1, 1, 12, 12, "#2b2a12"); rect(t, 1, 1, 12, 2, "#3d3b1a")
        for cx, cy in ((4, 6), (9, 9), (10, 4)): put(t, cx, cy, "#5a5726"); put(t, cx, cy - 1, "#7a7636"); put(t, cx - 1, cy, "#3d3b1a")
    elif kind == "lantern":
        rect(t, 4, 1, 6, 2, "#a86a28"); rect(t, 3, 3, 8, 8, "#f0b848"); rect(t, 4, 4, 6, 6, "#4a2a8a"); rect(t, 6, 5, 2, 4, "#c9a6ff"); put(t, 6, 6, "#fff6ee")
        rect(t, 4, 11, 6, 2, "#6b4a1c")
    elif kind == "glyph":
        for y in range(BT):
            for x in range(BT):
                dd = math.hypot(x + 0.5 - 7, y + 0.5 - 7)
                if 5.3 < dd <= 6.3: put(t, x, y, "#8a4dff")
                elif dd <= 5.3: put(t, x, y, "#3a2466")
        for x in range(4, 10): put(t, x, 7, "#c9a6ff")
        put(t, 7, 6, "#c9a6ff"); put(t, 7, 8, "#c9a6ff"); put(t, 7, 7, "#fff6ee"); put(t, 6, 7, "#2a1530"); put(t, 8, 7, "#2a1530")
    elif kind == "wraith":
        for y in range(2, 13):
            for x in range(2, 12):
                dx = abs(x - 6.5); top = 2 + dx * 0.9
                if y >= top and not (y == 12 and x % 3 == 0): put(t, x, y, "#e0d4ff" if x < 6 and y < 7 else "#a88ae0" if y < 10 else "#7a5ac8")
        rect(t, 5, 5, 4, 3, "#2a1530"); put(t, 5, 6, "#fff6ee"); put(t, 8, 6, "#fff6ee")
    elif kind == "summoner":
        for y in range(1, 13):
            for x in range(2, 12):
                if y < 3 and abs(x - 8) > 1: continue
                if abs(x - 6.5) <= (y + 2) * 0.45: put(t, x, y, "#9a62ff" if x < 7 else "#7a48e8")
        rect(t, 5, 4, 4, 4, "#efe2c8"); put(t, 6, 5, "#2a1530"); put(t, 8, 5, "#2a1530")
        for y in range(2, 13): put(t, 11, y, "#f0b848")
        put(t, 11, 1, "#e8283a")
    elif kind == "laser":
        rect(t, 2, 2, 10, 10, "#174a46"); rect(t, 3, 3, 8, 8, "#2e6e66"); rect(t, 3, 3, 8, 1, "#3ad1c4")
        disc(t, 7, 7, 2.2, ["#1f1c2c", "#3a7b8a", "#9cf2e8"])
        put(t, 7 + DXY[0] * 4, 7 + DXY[1] * 4, "#ff2e6b"); put(t, 7 + DXY[0] * 5, 7 + DXY[1] * 5, "#ff9ab6")
    elif kind == "tesla":
        rect(t, 5, 4, 4, 8, "#5a3418")
        for y in (5, 7, 9): rect(t, 4, y, 6, 1, "#c9833c")
        rect(t, 3, 11, 8, 2, "#4a3a4c")
        disc(t, 7, 3, 2.2, ["#9cf2e8", "#e6f9ff", "#fff6ee"])
    elif kind == "saw":
        for y in range(BT):
            for x in range(BT):
                dd = math.hypot(x + 0.5 - 7, y + 0.5 - 7); ang = math.atan2(y + 0.5 - 7, x + 0.5 - 7)
                if dd <= 4.2 + (0.9 if int((ang + math.pi) / (math.pi / 4)) % 2 else 0): put(t, x, y, "#e6e0f0" if (x < 7 and y < 7) else "#a59cb8")
        disc(t, 7, 7, 1.5, ["#4a3a4c", "#5a5068", "#7c7690"])
    elif kind == "drone":
        disc(t, 7, 8, 4.5, ["#174a46", "#3ad1c4", "#9cf2e8"])
        rect(t, 2, 2, 10, 1, "#a59cb8"); put(t, 7, 3, "#a59cb8")
        disc(t, 7, 8.5, 1.6, ["#ff2e6b", "#ff2e6b", "#ffb0c8"])
    elif kind == "pillar":
        rect(t, 2, 1, 10, 12, "#4a3a4c"); rect(t, 2, 1, 10, 2, "#6e5a78"); rect(t, 9, 3, 3, 10, "#2e2430"); rect(t, 2, 11, 10, 2, "#2e2430")
        rect(t, 4, 5, 1, 4, "#6e5a78")
    return outline(t)
DX, DY = J["DX"], J["DY"]
# ---- the layout ----
mask = J["mask"]; gate = J["gate"]; route = J["route"]; inb = J["inBuild"]
def solid(c, r):
    if c < 0 or r < 0 or c >= COLS or r >= ROWS: return True
    return c == 0 or r == 0 or c == COLS - 1 or r == ROWS - 1 or mask[r * COLS + c] == 1
pill = {(p["c"], p["r"]) for p in J["pillars"]}
SOLIDP = {"turret", "laser", "tesla", "lantern"}
def blocked(c, r, pieces):
    if solid(c, r) or (c, r) in pill: return True
    return any(p["c"] == c and p["r"] == r and p["type"] in SOLIDP for p in pieces)
def threat_tiles(p, pieces):
    """port of the game's markThreat: the tiles this piece can hurt"""
    t, out = p["type"], set()
    if t in ("spike", "tar", "glyph"):
        for dr in (-1, 0, 1):
            for dc in (-1, 0, 1): out.add((p["c"] + dc, p["r"] + dr))
    elif t in ("turret", "laser", "saw"):
        c, r, n = p["c"] + DX[p["dir"]], p["r"] + DY[p["dir"]], 0
        mx = J["SAW_LEN"] if t == "saw" else 99
        while n < mx and 0 < c < COLS - 1 and 0 < r < ROWS - 1 and not blocked(c, r, pieces):
            out.add((c, r)); c += DX[p["dir"]]; r += DY[p["dir"]]; n += 1
        if t == "saw": out.add((p["c"], p["r"]))
    else:
        k = J["LANTERN_R"] if t == "lantern" else J["TESLA_R"] if t == "tesla" else J["GUARD"]; rnd = t in ("lantern", "tesla")
        for dr in range(-k, k + 1):
            for dc in range(-k, k + 1):
                if rnd and dc * dc + dr * dr > k * k: continue
                c, r = p["c"] + dc, p["r"] + dr
                if 0 < c < COLS - 1 and 0 < r < ROWS - 1: out.add((c, r))
    return out
CAT_OF = {t: i // 4 for i, t in enumerate(J["tools"][:12])}
def draw_grid(a, pieces, show_route=False):
    c0, c1, r0, r1 = C["C0"], C["C0"] + C["BC"] - 1, C["R0"], C["R0"] + C["BR"] - 1
    for r in range(r0, r1 + 1):
        for cc in range(c0, c1 + 1):
            x, y = OX + cc * BT, OY + r * BT
            if solid(cc, r): tile = wall14(cc, r, solid)
            else:
                tile = floor14(cc, r)
                if not inb[r * COLS + cc]:
                    for yy in range(BT):
                        for xx in range(BT):
                            if (xx + yy) % 4 == 0: put(tile, xx, yy, C["RESERVED_HATCH"])
            paste(a, tile, x, y)
            if gate[r * COLS + cc] and not solid(cc, r):
                for (px, py, sx, sy) in ((x + 1, y + 1, 1, 1), (x + BT - 2, y + 1, -1, 1), (x + 1, y + BT - 2, 1, -1), (x + BT - 2, y + BT - 2, -1, -1)):
                    put(a, px, py, C["GATE"]); put(a, px + sx, py, C["GATE"]); put(a, px, py + sy, C["GATE"])
            if show_route and route[r * COLS + cc]:
                put(a, x + 6, y + 7, C["ROUTE"]); put(a, x + 7, y + 6, C["ROUTE"]); put(a, x + 7, y + 7, C["ROUTE"]); put(a, x + 8, y + 7, C["ROUTE"]); put(a, x + 7, y + 8, C["ROUTE"])
    # exit (right edge, rows 5-6) as green stairs, entry (left) as a dark arch
    ex, ey = OX + c1 * BT, OY + 5 * BT
    for y in range(2 * BT):
        for x in range(BT):
            step = (x // 3); col = C["EXIT"][2] if y % 6 == 0 else C["EXIT"][1] if (y + step) % 6 < 3 else C["EXIT"][0]
            put(a, ex + x, ey + y, C["OUTLINE"] if x == 0 or y in (0, 2 * BT - 1) else col)
    nx = OX + c0 * BT
    for y in range(2 * BT):
        for x in range(BT):
            put(a, nx + x, ey + y, C["OUTLINE"] if x == BT - 1 or y in (0, 2 * BT - 1) else C["ENTRY"][(x + y) % 5 == 0])
    for (pc, pr) in pill: paste(a, icon("pillar"), OX + pc * BT, OY + pr * BT)
    for p in pieces:
        rad = 1 if p["type"] in ("spike", "tar", "glyph") else 0
        x, y = OX + (p["c"] - rad) * BT, OY + (p["r"] - rad) * BT
        if rad:
            for dr in range(3):
                for dc in range(3): paste(a, icon(p["type"]), x + dc * BT, y + dr * BT)
        else:
            if p["type"] in ("turret", "laser", "saw"):
                for (tc, tr) in threat_tiles(p, pieces):
                    if (tc, tr) == (p["c"], p["r"]): continue
                    cx, cy = OX + tc * BT + 7, OY + tr * BT + 7; col = {"turret": "#ff7a3c", "laser": "#ff2e6b", "saw": "#9cf2e8"}[p["type"]]
                    put(a, cx, cy, col); put(a, cx + DX[p["dir"]], cy + DY[p["dir"]], col)
            paste(a, icon(p["type"], p["dir"]), x, y)
        if not p.get("ok", True):
            w = (2 * rad + 1) * BT
            for k in range(w + 2):
                if k % 3 != 2:
                    put(a, x - 1 + k, y - 1, C["BAD"]); put(a, x - 1 + k, y + w, C["BAD"]); put(a, x - 1, y - 1 + k, C["BAD"]); put(a, x + w, y - 1 + k, C["BAD"])
def preview(a, p, pieces, ok, beat_ph):
    """attack pattern of the piece under the ghost: every tile it can hurt, bright on the beat, dim between; ghost corners ok / bad"""
    cat = CAT_OF[p["type"]]; hi, lo = C["PAT"][cat]
    on = beat_ph < 0.35
    for (tc, tr) in threat_tiles(p, pieces):
        x, y = OX + tc * BT, OY + tr * BT
        if not (C["C0"] <= tc < C["C0"] + C["BC"] and C["R0"] <= tr < C["R0"] + C["BR"]) or solid(tc, tr) or (tc, tr) in pill: continue
        col = hi if on else lo
        for k in range(1, BT - 1):
            if k % 2: put(a, x + k, y + 1, col); put(a, x + k, y + BT - 2, col); put(a, x + 1, y + k, col); put(a, x + BT - 2, y + k, col)
        if on:
            for k in range(3, BT - 3, 3): put(a, x + k, y + k, hi); put(a, x + BT - 1 - k, y + k, hi)
    rad = 1 if p["type"] in ("spike", "tar", "glyph") else 0
    x, y, w = OX + (p["c"] - rad) * BT, OY + (p["r"] - rad) * BT, (2 * rad + 1) * BT
    if rad:
        for dr in range(3):
            for dc in range(3): paste(a, icon(p["type"]), x + dc * BT, y + dr * BT)
    else: paste(a, icon(p["type"], p.get("dir", 0)), x, y)
    col = C["OK"] if ok else C["BAD"]
    for (px, py, sx, sy) in ((x, y, 1, 1), (x + w - 1, y, -1, 1), (x, y + w - 1, 1, -1), (x + w - 1, y + w - 1, -1, -1)):
        for k in range(4): put(a, px + sx * k, py, col); put(a, px, py + sy * k, col)
def pattern_strip(a, tool, beat_ph, sel_cat):
    """info strip (bottom middle): the selected piece's pattern on a 7 x 5 mini grid of 5 px cells, plus one line"""
    x0, y0, w, h = 106, 171, 204, 35
    slab(a, x0, y0, w, h, rim=C["IDLE_RIM"])
    mx, my, cs = x0 + 6, y0 + 5, 4
    p = {"type": tool, "c": 3, "r": 2, "dir": 0}
    hi, lo = C["PAT"][CAT_OF[tool]]
    tiles = set()
    if tool in ("spike", "tar", "glyph"): tiles = {(3 + dc, 2 + dr) for dc in (-1, 0, 1) for dr in (-1, 0, 1)}
    elif tool in ("turret", "laser"): tiles = {(c, 2) for c in range(4, 7)}
    elif tool == "saw": tiles = {(c, 2) for c in range(3, 7)}
    else:
        k = {"lantern": 2, "tesla": 2}.get(tool, 2); rnd = tool in ("lantern", "tesla")
        tiles = {(3 + dc, 2 + dr) for dc in range(-k, k + 1) for dr in range(-k, k + 1) if not rnd or dc * dc + dr * dr <= k * k}
    for r in range(5):
        for c in range(7):
            col = (hi if beat_ph < 0.35 else lo) if (c, r) in tiles else ("#1b1624" if (c + r) % 2 else "#17121e")
            rect(a, mx + c * (cs + 1), my + r * (cs + 1), cs, cs, col)
    ic = icon(tool); small = ic[::1, ::1]
    paste(a, ic, mx + 3 * (cs + 1) - 5, my + 2 * (cs + 1) - 5)
    text(a, J["text"]["tools"][tool].rsplit(" ", 1)[0], x0 + 46, y0 + 2, C["CAT_COL"][CAT_OF[tool]] if CAT_OF[tool] else "#ff7a5c")
    text(a, C["PATTERN_TEXT"][tool], x0 + 46, y0 + 16, "#efe2c8")
def screen(sel_tool=0, ghost=None, beat_ph=0.0, show_route=False, pieces=None):
    pieces = pieces if pieces is not None else J["pieces"]
    a = np.zeros((H, W, 4), np.uint8); a[..., :3] = rgb("#0b0910"); a[..., 3] = 255
    # top bar: room tabs (stone), cycle + cruelty with a crimson skull pip
    for i in range(J["nRooms"]):
        x = 2 + i * 43; on = i == 0
        slab(a, x, 1, 40, 24, on=on)
        text_mid(a, f"{J['text']['room']} {i + 1}", x + 20, 13, "#fff6ee" if on else "#a898b4")
        good = i != 0 or all(p.get("ok", True) for p in pieces)
        put(a, x + 35, 5, "#5ee08a" if good else "#ff3355"); put(a, x + 36, 5, "#5ee08a" if good else "#ff3355")
        put(a, x + 35, 6, "#2e7a4a" if good else "#a01e32"); put(a, x + 36, 6, "#2e7a4a" if good else "#a01e32")
    s = f"C1  {J['text']['budget']} {J['cruelty']}/{J['budget']}"
    text(a, s, W - 4, 4, "#efe2c8", align="right")
    bw = 90; bx = W - 4 - bw; frac = J["cruelty"] / J["budget"]
    rect(a, bx, 18, bw, 4, C["OUTLINE"]); rect(a, bx + 1, 19, bw - 2, 2, "#2e2430"); rect(a, bx + 1, 19, int((bw - 2) * frac), 2, "#c0283a"); rect(a, bx + 1, 19, int((bw - 2) * frac), 1, "#ff7a5c")
    # grid frame + grid
    rect(a, C["GX"] - 1, C["GY"] - 1, C["BC"] * BT + 2, C["BR"] * BT + 2, C["OUTLINE"])
    draw_grid(a, pieces, show_route)
    if ghost: preview(a, ghost[0], pieces, ghost[1], beat_ph)
    # right panel: category tabs, tools, pillar / erase, Lock & Arm
    cw = [42, 28, 26]; cx = 314
    cat = sel_tool // 4 if sel_tool < 12 else 0
    for i in range(3):
        slab(a, cx, 27, cw[i], 24, on=i == cat, face=None)
        rect(a, cx + 3, 47, cw[i] - 6, 1, C["CAT_COL"][i] if i == cat else "#2e2430")
        text_mid(a, C["CATS"][i], cx + cw[i] // 2, 38, "#fff6ee" if i == cat else "#a898b4")
        cx += cw[i] + 1
    for i in range(4):
        ti = cat * 4 + i; t = J["tools"][ti]; y = 52 + i * 25; on = ti == sel_tool
        slab(a, 314, y, 98, 24, on=on)
        if on: rect(a, 316, y + 3, 2, 18, C["CAT_COL"][cat])
        paste(a, icon(t), 320, y + 5)
        nm, cost = J["text"]["tools"][t].rsplit(" ", 1)
        text(a, f"{i + 1}", 335, y + 4, "#7c7690"); text(a, nm, 342, y + 4, "#fff6ee" if on else "#a898b4"); text(a, cost, 406, y + 4, "#f0b848", align="right")
    for i, (nm, x) in enumerate((("pillar", 314), ("erase", 364))):
        slab(a, x, 152, 48, 24, on=sel_tool == 12 + i)
        text_mid(a, J["text"]["tools"][nm], x + 24, 164, "#a898b4")
    lock_ok = all(p.get("ok", True) for p in pieces)
    slab(a, 314, 180, 98, 26, on=lock_ok, face=["#4a0f1c", "#6e1422", "#a01e32", "#c0283a"] if lock_ok else None)
    text_mid(a, J["text"]["lock"], 363, 193, "#ffe08a" if lock_ok else "#7c7690")
    # Test on Hero (the Hero's gold), pattern strip
    slab(a, 2, 171, 100, 30, rim=C["GOLD"], face=["#3a2a14", "#4a3a20", "#6b5530", "#8a7040"])
    text_mid(a, J["text"]["testBtn"], 52, 186, "#fff2a8")
    pattern_strip(a, J["tools"][sel_tool], beat_ph, cat)
    return a
# ---- outputs: still (spikes selected, ghost on a legal spot), GIF cycling the 12 pieces with their patterns ----
ghosts = {"spike": (8, 7, 0), "turret": (12, 8, 0), "skeleton": (11, 7, 0), "tar": (14, 8, 0), "lantern": (13, 7, 0), "glyph": (9, 8, 0),
          "wraith": (12, 7, 0), "summoner": (15, 8, 0), "laser": (4, 8, 0), "tesla": (13, 8, 0), "saw": (10, 8, 0), "drone": (12, 8, 0)}
frames = []
still = None
for ti, t in enumerate(J["tools"][:12]):
    gc, gr, gd = ghosts[t]; p = {"type": t, "c": gc, "r": gr, "dir": gd}
    for k in range(8):
        ph = (k / 8.0 + 0.0) % 1.0
        fr = screen(ti, (p, True), ph)
        frames.append(fr[:, :, :3])
        if ti == 0 and k == 0: still = fr
Image.fromarray(still[:, :, :3]).resize((W * 3, H * 3), Image.NEAREST).save(f"{OUT}/build_ui_3x.png")
ims = [Image.fromarray(f).resize((W * 2, H * 2), Image.NEAREST) for f in frames]
ims[0].save(f"{OUT}/build_ui_patterns_2x.gif", save_all=True, append_images=ims[1:], duration=150, loop=0)
# old vs new at the same size: the live build screen is drawn by the game; here only the new one. Red-piece state sample:
bad = [dict(p) for p in J["pieces"]]; bad[0] = dict(bad[0], ok=False)
red = screen(0, None, 0.5, show_route=True, pieces=bad)
Image.fromarray(red[:, :, :3]).resize((W * 3, H * 3), Image.NEAREST).save(f"{OUT}/build_ui_red_3x.png")
# gates: 44 CSS px touch targets on a 390 px tall phone landscape (scale 390/208), text contrast on slabs, no semi-alpha
def lum(c): return FL.lum(rgb(c))
def cr(x, y): a_, b_ = lum(x), lum(y); return (max(a_, b_) + 0.05) / (min(a_, b_) + 0.05)
fails = []
scale = 390 / 208
for nm, h_ in (("room tabs", 24), ("category tabs", 24), ("tools", 24), ("pillar/erase", 24), ("lock", 26), ("test", 30)):
    if h_ * scale < 44: fails.append(f"{nm}: {h_ * scale:.0f} CSS px tall < 44")
tile_css = BT * scale
for t, line in C["PATTERN_TEXT"].items():
    if tw(line) > C["PATTERN_W"]: fails.append(f"pattern line for {t} is {tw(line)} px > {C['PATTERN_W']}")
for t in J["tools"][:12]:
    nm, cost = J["text"]["tools"][t].rsplit(" ", 1)
    if 342 + tw(nm) + 3 > 406 - tw(cost): fails.append(f"tool label {t} runs into its cost")
cw_ = [42, 28, 26]
for i, lab in enumerate(C["CATS"]):
    if tw(lab) + 4 > cw_[i]: fails.append(f"category tab {lab}: text {tw(lab)} px in a {cw_[i]} px tab")
for nm, fg, bg in (("idle text", "#a898b4", "#2e2430"), ("on text", "#fff6ee", "#2e2430"), ("cost", "#f0b848", "#2e2430"), ("lock text", "#ffe08a", "#6e1422"),
                   ("test text", "#fff2a8", "#4a3a20"), ("pattern text", "#efe2c8", "#2e2430")):
    v = cr(fg, bg)
    if v < 4.5: fails.append(f"{nm} contrast {v:.1f}:1 < 4.5")
print(json.dumps({"frames": len(frames), "grid_tile_css_px_phone": round(tile_css, 1), "colours_still": len({tuple(p) for p in still[:, :, :3].reshape(-1, 3)})}))
print("FAIL" if fails else "PASS", *fails, sep="\n  ")
# ---- #43 HUD and #45 touch stick sample, over the approved floor (climb screen) ----
def heart(a, x, y, full=True):
    g = [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."]
    for yy, row in enumerate(g):
        for xx, ch in enumerate(row):
            if ch == "#":
                col = ("#ff7a5c" if (yy == 1 and xx in (1, 4)) else "#c0283a" if yy < 3 else "#6e1422") if full else ("#2e2430" if yy < 3 else "#1a1422")
                put(a, x + xx, y + yy, col)
    for yy in range(-1, 7):
        for xx in range(-1, 8):
            inside = 0 <= yy < 6 and 0 <= xx < 7 and g[yy][xx] == "#"
            if not inside and any(0 <= yy + dy < 6 and 0 <= xx + dx < 7 and g[yy + dy][xx + dx] == "#" for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                put(a, x + xx, y + yy, C["OUTLINE"])
hud = np.zeros((H, W, 4), np.uint8); hud[..., 3] = 255
hud[:, :, :] = FL.room(FL.floor_new, W // 16 + 1, H // 16 + 1)[:H, :W]
rect(hud, 0, 0, W, 16, "#0b0910"); rect(hud, 0, 16, W, 1, "#a86a28"); rect(hud, 0, 17, W, 1, C["OUTLINE"])
for i in range(4): heart(hud, 4 + i * 10, 5, full=i < 3)
text(hud, "Dash", 48, 2, "#a898b4")
rect(hud, 74, 6, 42, 5, C["OUTLINE"]); rect(hud, 75, 7, 40, 3, "#2e2430"); rect(hud, 75, 7, 28, 3, "#3ad1c4"); rect(hud, 75, 7, 28, 1, "#9cf2e8")
text(hud, "Blue Ranger", 150, 2, "#8ab4ff")
rect(hud, 206, 5, 122, 7, C["OUTLINE"]); rect(hud, 207, 6, 120, 5, "#3a2a14"); rect(hud, 207, 6, 84, 5, "#e8c24a"); rect(hud, 207, 6, 84, 1, "#fff2a8"); rect(hud, 207, 10, 84, 1, "#a86a28")
for k in range(1, 5): rect(hud, 207 + k * 24, 6, 1, 5, C["OUTLINE"])
text(hud, "Chamber 2", 336, 2, "#efe2c8")
slab(hud, 396, 1, 18, 14, rim=C["IDLE_RIM"]); rect(hud, 402, 4, 2, 8, "#efe2c8"); rect(hud, 406, 4, 2, 8, "#efe2c8")
cx, cy = 52, 158
for y in range(cy - 36, cy + 37):
    for x in range(cx - 36, cx + 37):
        d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
        if 33 <= d < 36: put(hud, x, y, C["OUTLINE"] if d >= 35 else ("#6e5a78" if y < cy else "#4a3a4c"))
        elif 31.5 <= d < 33 and (int(math.degrees(math.atan2(y - cy, x - cx))) % 45) < 6: put(hud, x, y, "#a86a28")
kx, ky = cx + 12, cy - 8
for y in range(ky - 13, ky + 14):
    for x in range(kx - 13, kx + 14):
        d = math.hypot(x + 0.5 - kx, y + 0.5 - ky)
        if d < 13: put(hud, x, y, C["OUTLINE"] if d >= 12 else ("#ffe08a" if (x - kx) + (y - ky) < -8 else "#f0b848" if (x - kx) + (y - ky) < 2 else "#a86a28"))
for i, (lab, x) in enumerate((("SLASH", 360), ("DASH", 310))):
    for y in range(-22, 23):
        for xx in range(-22, 23):
            d = math.hypot(xx, y)
            if d < 22: put(hud, x + xx, 160 + y, C["OUTLINE"] if d >= 21 else ("#6e1422" if i == 0 else "#174a46") if d >= 18 else ("#a01e32" if i == 0 else "#2e6e66"))
    text_mid(hud, lab, x, 160, "#fff6ee")
paste(hud, FL.sprite("kaymuse", "E"), 190, 110)
Image.fromarray(hud[:, :, :3]).resize((W * 3, H * 3), Image.NEAREST).save(f"{OUT}/hud_touch_3x.png")
touch = {"stick_d_css": round(72 * scale), "button_d_css": round(44 * scale), "pause_css": round(14 * scale)}
print(json.dumps(touch))
if touch["pause_css"] < 44: print("NOTE pause icon is", touch["pause_css"], "CSS px: its touch area must be padded to 44 in the game")

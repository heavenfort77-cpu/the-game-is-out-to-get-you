# Floor traps round 8 (art pass item 1, owner 2026-12-09 20:02 "use the updated turret as standard"; 19:52 "ask yourself": the team
# judges each sample and goes on). Cocolito method 2 as on the approved Hellfire Turret (art/approved/hellfire_turret_2026-12-09): each
# floor trap is a small 3D model ray-cast one ray per pixel centre with the turret's key light (upper left front) and ramps. The floor is
# seen top-down with heights going up the screen (oblique: screen row = 16 + z - h), so a plate fills its 16 px tile and raised parts
# (spikes, ring teeth, rod, fire) stand up to 8 px above it.
# Style study rules for the 16 rung (art/style_study/Dungeon-Tilt20-Study.md): plate 16 x 16, raised parts up to 8 px above, 4-9 colours,
# no outline on plates, 1 px outline on raised parts in the side's colour; warn state on the side's warn ramp.
# Cell: 16 wide x 24 tall, tile = rows 8-23 (draw at tile y - 8). Tar and the curse glyph are flat: 16 x 16 (glyph 48 x 48, 3 x 3 tiles).
# States are drawn as the game layers them: the base (socket, vent, rod, pad, drain) in the room layer, the state sprite on top; a state
# sprite is the full model minus the base (only the pixels that change).
# Run: python3 floor3d.py <out dir>  ->  floor24.png + floor24.json (16 x 24 cells), floor16.png + floor16.json (tar, glyph), 6x sheet,
# gates (the tiles_b.py gates kept: colour cap, no semi-alpha, tell vs active, your vs his spikes, needle size, 3:1 read on the socket,
# riptide colours away from the drain) and the study numbers.
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from traps3d import box, ball, cyl, RAMP as TR, OUTLINE, hexrgb

# ===================== CONFIG =====================
CONFIG = {
    # cell width / height, tile top row in the cell, the turret's key light (world: x right, y up, z toward the camera)
    "W": 16, "H": 24, "TOP": 8, "LIGHT": (-0.55, 0.75, 0.45),
    # band cuts on the light value for floor pieces (deep < c0 <= shade < c1 <= base < c2 <= lit): tops land on base, fronts on shade,
    # right faces deep (the turret's 0.05 / 0.24 / 0.6 put every plate top on lit and the plates glared against the floor)
    # (round 8g at play size: base-tone tops made light grey squares that read as buttons; tops now land on shade, the front edge deep)
    "CUTS": (0.45, 0.8, 0.95),
    # raised parts (spikes, teeth, rod, shards) keep the approved turret's cuts, so they stand out from the plate like the turret does
    "CUTS_RAISED": (0.05, 0.24, 0.6),
    # contact line: a neighbour nearer by more than this (px of depth) darkens the pixel behind to deep
    "CONTACT": 1.2,
    # gates kept from art/tiles/tiles_b.py (CAP16 8, TELL_IOU 0.6, TELL_MIN_PX 4, DRAIN_DE 0.15, 3:1 on the socket for half the pixels)
    "CAP16": 8, "TELL_IOU": 0.6, "TELL_MIN_PX": 4, "DRAIN_DE": 0.15, "READ": 0.5,
    # study targets at the 16 rung: colours per sprite, raised height above the tile top
    "TARGET": {"colours": (4, 9), "raise": 8},
    # ranger colours in loop order (Blue, Yellow, Green, Pink, Red; the game's PAL.rangers)
    "RANGERS": ["#3a7bff", "#f2d23c", "#3ccf5a", "#ff6fb5", "#ff5a36"],
    # floor palette (art/tiles/floor.py PAL): seam, dark, tile a, tile b, worn, lit
    "FLOOR": {"D": "#0c0910", "s": "#120d17", "a": "#17121e", "b": "#1b1624", "w": "#211a2b", "L": "#2b2337"},
    # tar pit: depth of the tar surface below the floor (px), the pit's far wall seen from above, tar ramp (deep, shade, base, gloss)
    "TAR_DEPTH": 3, "TAR": ["#141308", "#2b2a12", "#3d3b1a", "#8a8450"],
    # curse glyph: groove width (px); colours: lip lit, groove shadow, glow floor, glow hot (soul ramp, dim so it reads as carved light)
    "GLYPH_W": 2, "GLYPH": ["#2b2337", "#07050a", "#a88ae0", "#e0d4ff"],
}
FIRE = ["#b8441c", "#ff7a3c", "#ffc08a", "#fff6ee"]
RAMP = dict(TR)
RAMP.update({
    # drain (tiles_b DRAIN kept, owner 07:53: not blue, so every ranger colour reads on it): rim lit, rim, rim shade, water, ripple
    "drainR": ["#221b2b", "#362c42", "#504363", "#6e5a72"], "water": ["#0c0f16", "#0c0f16", "#1a2230", "#1a2230"],
    "fire": FIRE, "hot": ["#ff7a3c", "#ffc08a", "#fff6ee", "#fff6ee"], "ember": ["#ff7a3c", "#ff7a3c", "#ffc08a", "#ffc08a"],
    # (round 12) his shards and hoop: the gold ramp without its deep tone (10-11 colours with the plate -> 9)
    "goldS": ["#c98a2e", "#c98a2e", "#f0b848", "#ffe08a"],
    # (round 12) the plate's bolts: steel whose contact tone is the plate's own (one colour less under a raised state)
    "bolt": ["#2e2430", "#5a5068", "#a59cb8", "#a59cb8"],
    "cap": TR["gold"], "goldD": ["#5a3418", "#5a3418", "#7a4a1c", "#7a4a1c"], "pale": ["#c9a640", "#c9a640", "#fff2a8", "#fff2a8"],
})
for i, c in enumerate(CONFIG["RANGERS"]):
    rgb = np.array(hexrgb(c), float)
    mix = lambda t, to: "#%02x%02x%02x" % tuple(int(round(v)) for v in rgb + (np.array(to, float) - rgb) * t)
    RAMP["r%d" % i] = [mix(0.55, (12, 9, 16)), mix(0.25, (12, 9, 16)), c, mix(0.6, (255, 255, 255))]
    RAMP["rb%d" % i] = [c, c, mix(0.6, (255, 255, 255)), "#ffffff"]
# ==================================================


LAST = {}


def ramp_of(mat):
    return RAMP[mat]


def render(parts, outline="#201810"):
    """parts: (hit, mat, raised). Oblique view: pixel (x, y) sees the floor point (x, z) at row 16 + z - h."""
    W, H = CONFIG["W"], CONFIG["H"]
    xs, ys = np.meshgrid(np.arange(W) + 0.5 - W / 2, np.arange(H) + 0.5 - (CONFIG["TOP"] + 8))
    sx, sy = xs.ravel(), ys.ravel(); Z = 60.0
    o = np.stack([sx, np.full_like(sx, Z), sy + Z], 1); d = np.tile([0.0, -1.0, -1.0], (len(sx), 1)) / math.sqrt(2)
    best = np.full(len(sx), np.inf); pid = -np.ones(len(sx), int); nrm = np.zeros((len(sx), 3))
    for i, p in enumerate(parts):
        t, n = p[0](o, d)
        closer = t < best
        best = np.where(closer, t, best); pid = np.where(closer, i, pid); nrm[closer] = n[closer]
    L = np.array(CONFIG["LIGHT"], float); L /= np.linalg.norm(L)
    lam = np.clip(nrm @ L, 0, 1)
    bands = lambda cut: np.where(lam < cut[0], 0, np.where(lam < cut[1], 1, np.where(lam < cut[2], 2, 3))).reshape(H, W)
    pid, depth = pid.reshape(H, W), (-best).reshape(H, W)
    rz = np.vectorize(lambda i: i >= 0 and parts[i][2])(pid)
    # contact lines only between separate pieces: parts that share a group (4th field; a stacked needle, a fanned shard) never darken each other
    grp = np.vectorize(lambda i: (parts[i][3] if len(parts[i]) > 3 else ("p", i)) if i >= 0 else None, otypes=[object])(pid)
    band = np.where(rz, bands(CONFIG["CUTS_RAISED"]), bands(CONFIG["CUTS"]))
    LAST["pid"] = pid
    img = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            i = pid[y, x]
            if i < 0: continue
            b = band[y, x]
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and 0 <= yy < H and pid[yy, xx] >= 0 and grp[yy, xx] != grp[y, x] and depth[yy, xx] - depth[y, x] > CONFIG["CONTACT"]:
                    b = 0
            img[y, x, :3] = hexrgb(ramp_of(parts[i][1])[b]); img[y, x, 3] = 255
    raised = np.vectorize(lambda i: i >= 0 and parts[i][2])(pid)
    # rim: a raised part's pixel with open space above or left takes its lit tone (light from the upper left); plates keep long runs
    for y in range(H):
        for x in range(W):
            if raised[y, x] and ((y == 0 or pid[y - 1, x] < 0) or (x == 0 or pid[y, x - 1] < 0)):
                img[y, x, :3] = hexrgb(ramp_of(parts[pid[y, x]][1])[3])
    # 1 px outline outside raised parts only (study: none on plates)
    oc = hexrgb(outline); m = img[:, :, 3] > 0
    for y in range(H):
        for x in range(W):
            if not m[y, x] and any(0 <= x + dx < W and 0 <= y + dy < H and raised[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                img[y, x, :3] = oc; img[y, x, 3] = 255
    return img


def minus(full, base):
    """State sprite: the pixels of the full model that differ from the base drawn under it."""
    out = full.copy(); same = (full == base).all(2) & (full[:, :, 3] > 0)
    out[same] = 0
    return out


DIRS = ((1, 0), (0, 1), (-1, 0), (0, -1))  # 0 E, 1 S, 2 W, 3 N (game DX / DY); +z is south (down the screen)


def rot(p, d):
    """A floor point (x, z) authored facing east, turned to direction d."""
    fx, fz = DIRS[d]; x, z = p
    return (x * fx - z * fz, x * fz + z * fx)


def pyramid(c, w, h, lean, mat):
    """A diamond pyramid (4 flat faces) standing at c, half-width w at the foot, height h, the tip leaning by lean px in x per px of height.
    Ray-marched (0.04 px steps) on |x| + |z| <= w (1 - y / h); normals from the field's gradient. Round 9: stacked slices showed each
    slice's top as a lit row (a checker, 13-15% isolated on his shards)."""
    c = np.array(c, float)
    def f(q):
        y = q[:, 1] - c[1]; x = q[:, 0] - c[0] - lean * y; z = q[:, 2] - c[2]
        return np.maximum(np.abs(x) + np.abs(z) - w * (1 - y / h), np.maximum(-y, y - h))
    def hit(o, d):
        t0 = 30.0; tt = np.full(len(o), np.inf)
        ts = np.arange(t0, t0 + 120, 0.04)
        for t in ts:
            q = o + d * t; inside = (f(q) <= 0) & ~np.isfinite(tt)
            tt[inside] = t
        p = o + d * np.where(np.isfinite(tt), tt, 0)[:, None]; e = 0.02; n = np.zeros_like(p)
        for a in range(3):
            dv = np.zeros(3); dv[a] = e; n[:, a] = f(p + dv) - f(p - dv)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        return tt, n
    return hit, mat


# ---------------- bases (drawn in the room layer) ----------------
# spike holes in a square (round 8d: staggered holes made the plate a face); the front needles stand 2 px shorter so the back ones show
# (round 12: rows further apart, 8 px, so the front needles stand clear under the back ones; the bolts moved to the mid edges)
# (12c: in a field of plates straight columns fused into one blade per column: the front pair steps 3 px to the right)
HOLES = ((-5.0, -3.0), (2.0, -3.0), (-2.0, 5.0), (5.0, 5.0))


def socket():
    """Spike / ring socket: a bolted iron plate, four spike holes (2 x 2, the needles' 4 per tile)."""
    P = [(*box((0, 0.6, 0), (14, 1.2, 14), "iron"), False)]
    for x, z in ((5.6, -5.6), (-5.6, 5.6)):
        P.append((*ball((x, 1.2, z), (0.8, 0.6, 0.8), "bolt"), False))
    for x, z in HOLES:
        P.append((*box((x, 1.22, z), (2, 0.1, 2), "hole"), False))
    return P


def jet_vent():
    """Flame Jet vent (his): iron plate, a long slot along the tile with three steel bars, gold end caps."""
    P = [(*box((0, 0.6, 0), (12, 1.2, 14), "iron"), False), (*box((0, 1.22, 0), (3, 0.1, 10), "hole"), False)]
    for z in (-3, 0, 3):
        P.append((*box((0, 1.3, z), (3.4, 0.3, 0.9), "steel"), False))
    for z in (-6, 6):
        P.append((*box((0, 1.35, z), (4, 0.4, 1.2), "gold"), False))
    return P


def rod_base():
    """Lightning Rod (his): iron foot, iron rod standing 8 px, a gold ball on top (raised: outlined)."""
    return [(*cyl((0, 0.5, 0), 4.0, 1.0, 1, "iron", sides=8), False), (*cyl((0, 1.3, 0), 2.2, 0.8, 1, "iron", sides=8), False),
            (*cyl((0, 5.0, 0), 0.8, 7.0, 1, "iron", sides=6), True), (*ball((0, 9.0, 0), 1.5, "cap"), True)]


def pad_base():
    """Gust Repulsor Pad (his): a round iron vent with a gold rim and a dark fan well."""
    return [(*cyl((0, 0.5, 0), 7.0, 1.0, 1, "gold", sides=16), False), (*cyl((0, 0.6, 0), 6.0, 1.2, 1, "iron", sides=16), False),
            (*cyl((0, 0.68, 0), 4.6, 1.2, 1, "hole", sides=16), False), (*cyl((0, 1.0, 0), 1.2, 0.8, 1, "steel", sides=8), False)]


def drain_base():
    """Riptide drain (his): an iron ring round dark water; no blue (riptide flow takes the ranger's colour)."""
    return [(*cyl((0, 0.5, 0), 7.0, 1.0, 1, "drainR", sides=16), False), (*cyl((0, 0.55, 0), 5.6, 1.1, 1, "water", sides=16), False),
            (*cyl((0, 0.6, 0), 1.4, 1.1, 1, "hole", sides=8), False)]


# ---------------- states ----------------
def spikes(side, up):
    """Yours: four steel needles with crimson collars (min 3 x 5 px each). His: two gold blades across the tile (a different shape)."""
    P = socket()
    warm = "warnY" if side == "yours" else "warnH"
    if not up:
        for x, z in HOLES:
            P.append((*box((x, 1.24, z), (2, 0.1, 2), warm), False))
        return P
    if side == "yours":
        pass  # needles() draws them as pixels (round 12: ray-cast cylinders 2-3 px wide lost their taper and merged into two knives)
    else:
        # his: three gold shards fanned out from the middle (a holy crystal cluster, not four needles)
        # (round 9: stacked slices made a lit / base checker; one diamond pyramid per shard, flat faces)
        for (x, z, lean, hh, w) in ((0.0, 0.5, 0.0, 11.0, 2.8), (-3.6, 1.5, -0.45, 7.5, 2.2), (3.6, 1.5, 0.45, 7.5, 2.2)):
            P.append((*pyramid((x, 1.2, z), w, hh, lean, "goldS"), True, "shards"))
    return P


def needles(img):
    """Your four steel spikes, one pixel map per spike: a 1 px tip widening to 4 px at a crimson collar; left column lit, right column in
    shade (key light upper left), the 1 px outline in your colour. Back pair 10 rows, front pair 8."""
    out = img.copy(); lit, base, sh = (hexrgb(TR["steel"][k]) for k in (3, 2, 1)); c0, c1 = hexrgb(TR["crimson"][2]), hexrgb(TR["crimson"][1])
    oc = hexrgb(OUTLINE["yours"])
    for x, z in HOLES:
        foot, cx = int(16 + z - 1.2) + 1, int(8 + x)          # foot: the collar's row, cx: the pixel right of the hole's middle
        wid = (1, 1, 2, 2, 2, 2, 3, 3, 4, 4) if z < 0 else (1, 1, 2, 2, 3, 3, 4)
        m = {}
        for i, w in enumerate(wid + (4,)):
            y = foot - len(wid) + i; x0 = cx - (w + 1) // 2
            for k in range(w):
                if i == len(wid): col = c0 if k < 2 else c1
                else: col = lit if k < (w + 1) // 2 else (sh if k == 3 else base)
                m[(x0 + k, y)] = col
        for (px, py) in m:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                q = (px + dx, py + dy)
                if q not in m and 0 <= q[0] < 16 and 0 <= q[1] < 24: out[q[1], q[0], :3] = oc; out[q[1], q[0], 3] = 255
        for (px, py), col in m.items(): out[py, px, :3] = col; out[py, px, 3] = 255
    return out


def plate_rim(im):
    """Fresh-player round (2026-12-10): at rest the plates sank into the dark floor; their top and left edges take the iron's base tone."""
    c = hexrgb(TR["iron"][2])
    ys, xs = np.nonzero(im[:, :, 3]); y0, x0, x1, y1 = ys.min(), xs.min(), xs.max(), ys.max()
    for x in range(x0, x1 + 1): im[y0, x, :3] = c
    for y in range(y0, y1): im[y, x0, :3] = c
    return im


def tell_tips(base, side):
    """Spike tell (round 12b, seen in the game: the ray-cast holes lit to the ramp's shade tone were dimmer than the old tell): the needle
    tips peek out of each hole, hot: a pale top row, two bright rows, a dim glow under them."""
    out = base.copy(); R = [hexrgb(c) for c in TR["warnY" if side == "yours" else "warnH"]]
    for x, z in HOLES:
        y0, x0 = int(16 + z - 1.2) - 2, int(8 + x) - 1
        for dy, c in enumerate((R[3], R[2], R[2], R[1])):
            for dx in (0, 1): out[y0 + dy, x0 + dx, :3] = c; out[y0 + dy, x0 + dx, 3] = 255
    return out


def ring(state):
    """Sacred Sabotage ring (his) on the socket: idle a gold stud, tell a glowing inlaid circle, up eight gold teeth rising on a band."""
    P = socket()
    if state == "idle":
        P.append((*cyl((0, 1.4, 0), 1.2, 0.6, 1, "gold", sides=8), False))
    elif state == "tell":
        for k in range(16):
            a = k * math.pi / 8; P.append((*box((math.cos(a) * 5, 1.25, math.sin(a) * 5), (1.2, 0.1, 1.2), "warnH"), False))
    else:
        for k in range(20):
            a = k * math.pi / 10
            P.append((*box((math.cos(a) * 5, 3.2, math.sin(a) * 5), (1.6, 1.6, 1.6), "goldS"), True, "hoop"))
        P.append((*cyl((0, 1.6, 0), 1.2, 1.0, 1, "goldS", sides=8), True, "hoop"))
    return P


def jet(state, f):
    """Flame Jet: tell = the slot glows and embers rise (2 frames); up = a fire column out of the slot (2 frames)."""
    P = jet_vent()
    if state == "tell":
        P.append((*box((0, 1.24, 0), (3, 0.1, 10), "ember"), False))
        for x, h, z in (((-0.8, 3.5, -2), (0.9, 5.5, 2), (0.2, 7.5, -0.5)), ((0.8, 4.5, 1), (-0.9, 6.5, -2.5), (0.3, 2.6, 3)))[f]:
            P.append((*ball((x, h, z), 0.55, "ember"), True))
    else:
        P.append((*box((0, 1.24, 0), (3, 0.1, 10), "hot"), False))
    return P


def flame(img, f):
    """Fire column for the Flame Jet (drawn as pixel tongues, VFX rules: the fire ramp, his outline): three tongues out of the slot,
    the middle one tallest, swaying a step between the two frames; bands from the edge in: red edge, orange, pale, white core."""
    # (round 9: round 8 read as a candle at phone size, 0.9% isolated) five tongues across 12 px, zone edges waver by row, a narrow white
    # core low down, two embers above the tips
    H, W = CONFIG["H"], CONFIG["W"]; m = np.zeros((H, W), bool)
    yb = 20
    tongues = ((3.5, 9 + f, 1.6, 0.4), (5.8, 3 + 2 * f, 2.2, 1.9), (8.0, 1 - f + 1, 2.6, 3.3), (10.3, 4 - f, 2.2, 0.9), (12.5, 8 + (1 - f), 1.6, 2.6))
    for cx, tip, w0, ph in tongues:
        for y in range(tip, yb + 1):
            t = (y - tip) / (yb - tip); hw = w0 * t ** 0.55 + 0.3
            cxx = cx + 1.0 * math.sin(t * math.pi * 1.8 + ph + f * 2.4) * (1 - t)
            for x in range(W):
                if abs(x + 0.5 - cxx) <= hw: m[y, x] = True
    dist = np.where(m, 99, 0)
    for _ in range(3):
        sh = np.minimum.reduce([np.pad(dist, 1, constant_values=0)[1 + dy:H + 1 + dy, 1 + dx:W + 1 + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))])
        dist = np.where(m, np.minimum(dist, sh + 1), 0)
    top = np.nonzero(m.any(1))[0].min()
    out = img.copy()
    for y, x in zip(*np.nonzero(m)):
        v = (y - top) / max(yb - top, 1) + 0.08 * math.sin(x * 1.9 + y * 0.7 + f * 3)
        k = 0 if v < 0.3 else 1 if v < 0.62 else 2
        if k == 2 and dist[y, x] >= 3 and abs(x - 7.5) < 2.5: k = 3
        out[y, x, :3] = hexrgb(FIRE[k]); out[y, x, 3] = 255
    for ex, ey in (((5, 2 + f), (11, 1 + 2 * f)), ((4, 3 - f), (12, 3)))[f]:
        if not m[ey, ex]: out[ey, ex, :3] = hexrgb(FIRE[1]); out[ey, ex, 3] = 255; m[ey, ex] = True
    oc = hexrgb(OUTLINE["hero"])
    for y in range(H):
        for x in range(W):
            if not m[y, x] and any(0 <= x + dx < W and 0 <= y + dy < H and m[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                if y < CONFIG["TOP"] + 2 or not img[y, x, 3] or True: out[y, x, :3] = oc; out[y, x, 3] = 255
    return out


def rod(state, ri):
    """Lightning Rod: tell = the cap and eight charge studs round the foot in the ranger's colour; up = a bolt from the top of the cell
    to the cap and a flash ring on the floor."""
    P = rod_base()
    if state == "tell":
        P[-1] = (*ball((0, 9.0, 0), 1.5, "rb%d" % ri), True)
        for k in range(8):
            # (klad round 8i: 1 px studs were strays) 2 x 2 studs
            a = k * math.pi / 4; P.append((*box((math.cos(a) * 5.6, 1.1, math.sin(a) * 5.6), (1.9, 0.2, 1.9), "rb%d" % ri), False))
    else:
        P[-1] = (*ball((0, 9.0, 0), 1.7, "rb%d" % ri), True)
        pts = [(0, 16.4, -2.0), (-1.6, 14.6, -1.5), (1.0, 13.0, -1.0), (-0.8, 11.6, -0.5), (0, 10.4, 0)]
        for a_, b_ in zip(pts, pts[1:]):
            for t in np.linspace(0, 1, 5):
                P.append((*ball(tuple(np.array(a_) + (np.array(b_) - np.array(a_)) * t), 0.6, "rb%d" % ri), True))
        # (klad round 8h: a dotted ring was 8 strays per sprite) one closed ring
        for k in range(40):
            a = k * math.pi / 20; P.append((*box((math.cos(a) * 6, 1.1, math.sin(a) * 6), (1.2, 0.2, 1.2), "r%d" % ri), False))
    return P


def chevrons(d, n, mat, y=1.3, z0=0.0, size=2.6):
    """n chevrons pointing toward d, inlaid in a flat top at height y."""
    P = []
    for c in range(n):
        tip = {1: 1.7, 2: -1.5 + 3.4 * c, 3: -3.4 + 3.4 * c}[n]
        for t in np.linspace(-size, size, 9):
            x, z = rot((tip - abs(t) * 0.9, t + z0), d)
            P.append((*box((x, y, z), (1.0, 0.1, 1.0), mat), False))
    return P


def gust(d, state):
    P = pad_base()
    if state == "idle":
        P += chevrons(d, 1, "goldD", y=1.32)
    elif state == "tell":
        P += chevrons(d, 2, "pale", y=1.32)
    else:
        # (round 9: round 8's bright chevrons + light ring read as cream speckle) the well lights up, two dark chevrons cut across it
        P.append((*cyl((0, 0.72, 0), 4.6, 1.2, 1, "pale", sides=16), False))
        P += chevrons(d, 2, "goldD", y=1.34)
    return P


def rip(d, state, ri=0):
    P = drain_base()
    if state == "idle":
        P += chevrons(d, 1, "drainR", y=1.12, size=2.2)
    elif state == "tell":
        P += chevrons(d, 2, "pale", y=1.12, size=2.2)
    else:
        P += chevrons(d, 2, "rb%d" % ri, y=1.12, size=2.2)
        for t in np.linspace(-5.5, 5.5, 12):
            for off in (-5.0, 5.0):
                x, z = rot((t, off + 0.6 * math.sin(t * 1.3)), d); P.append((*box((x, 1.15, z), (1.0, 0.1, 1.0), "r%d" % ri), False))
    return P


# ---------------- flat pieces: tar (16 autotiles x 3 variants) and the curse glyph (3 x 3) ----------------
def shade_field(hgt, ramp):
    """Heightfield to ramp tones with the key light (gradient normals)."""
    gy, gx = np.gradient(hgt)
    n = np.stack([-gx, np.ones_like(hgt), -gy], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
    L = np.array(CONFIG["LIGHT"], float); L /= np.linalg.norm(L); lam = np.clip(n @ L, 0, 1)
    c = (0.62, 0.74, 0.86)
    idx = np.where(lam < c[0], 0, np.where(lam < c[1], 1, np.where(lam < c[2], 2, 3)))
    return idx


def clean_orphans(img):
    out = img.copy(); H, W = img.shape[:2]
    for y in range(H):
        for x in range(W):
            if not img[y, x, 3]: continue
            nb = [tuple(img[y + dy, x + dx, :3]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < H and img[y + dy, x + dx, 3]]
            if nb and tuple(img[y, x, :3]) not in nb: out[y, x, :3] = max(set(nb), key=nb.count)
    return out


TAR_NX, TAR_NY = 3, 3  # the seamless tar field in tiles (48 x 48): variant v = column % 3 + 3 * (row % 3), so swells cross tile edges
_TF = []


def tar_field():
    """One 48 x 48 tone field that wraps (round 12: three lone tiles repeated in a small pool and every swell stopped at its tile's edge):
    the pool's flat shade tone with seven pixel swells and five bubbles."""
    if _TF: return _TF[0]
    W, H = TAR_NX * 16, TAR_NY * 16; out = np.ones((H, W), int)
    # (12b: a heightfield gave shark fins; 12c: eleven short ripples read as grass) few, long, flat swells drawn as pixels: a lens of the
    # base tone 2 px thick, a short hard gloss on the side toward the light, one deep line under its right half
    def put(x, y, k): out[y % H, x % W] = k
    for cx, cy, ln in ((4, 6, 15), (30, 3, 9), (22, 17, 18), (46, 20, 10), (7, 29, 11), (31, 34, 14), (14, 43, 10)):
        for i in range(ln):
            u = i / (ln - 1)
            if 0.12 <= u <= 0.8: put(cx + i, cy, 3 if 0.2 <= u <= 0.2 + 3 / ln else 2)
            put(cx + i, cy + 1, 2 if u < 0.62 else 0)
    for bx, by in ((26, 10), (10, 20), (42, 30), (25, 40), (44, 10)):
        for px, py, k in ((bx, by, 0), (bx + 1, by, 0), (bx, by - 1, 3), (bx + 1, by - 1, 2), (bx - 1, by, 1), (bx + 2, by, 1)): put(px, py, k)
    _TF.append(out); return out


def tar(v, mask):
    """A sunken tar pool: the far (north) pit wall shows where the tile above is not tar, a lit lip where the tile below is not, dark side
    edges; the surface is a slow heightfield (variant v) with glossy highlights on the lit side of each swell."""
    n, e, s, w = [(mask >> k) & 1 for k in range(4)]
    T, D = 16, CONFIG["TAR_DEPTH"]; F = {k: hexrgb(c) for k, c in CONFIG["FLOOR"].items()}
    f = tar_field(); ox, oy = (v % TAR_NX) * T, (v // TAR_NX) * T
    img = np.zeros((T, T, 4), np.uint8)
    for y in range(T):
        for x in range(T):
            img[y, x, :3] = hexrgb(CONFIG["TAR"][f[oy + y, ox + x]]); img[y, x, 3] = 255
    if not n:  # far pit wall: lit floor lip, stone face, dark foot into the tar
        for x in range(T):
            img[0, x, :3] = F["L"]
            for k in range(1, D): img[k, x, :3] = F["w"] if (x + k) % 7 else F["s"]
            img[D, x, :3] = F["D"]
    if not w:
        for y in range(0 if n else D, T): img[y, 0, :3] = F["D"]
    if not e:
        for y in range(0 if n else D, T): img[y, T - 1, :3] = F["s"]
    if not s:
        for x in range(T): img[T - 1, x, :3] = F["L"]
    return img


def glyph48():
    """The curse glyph carved into the floor (same design as today's: two rings, seven rune ticks, a down triangle, the eye). A groove
    2 px wide: the up-left side is the shadowed wall (light from the upper left), the far wall holds a dim soul light; the floor lip just
    outside the up-left edge catches the light."""
    N = 48; C = 23.5; m = np.zeros((N, N), bool)
    yy, xx = np.mgrid[0:N, 0:N] + 0.5
    rr = np.hypot(xx - C - 0.5, yy - C - 0.5)
    m |= (np.abs(rr - 20.5) < 0.6) | (np.abs(rr - 16.5) < 0.6)

    def seg(a, b, wdt=0.7):
        a, b = np.array(a, float), np.array(b, float); ab = b - a
        t = np.clip(((xx - a[0]) * ab[0] + (yy - a[1]) * ab[1]) / (ab @ ab), 0, 1)
        return np.hypot(xx - a[0] - t * ab[0], yy - a[1] - t * ab[1]) < wdt
    c0 = C + 0.5
    for i in range(7):
        a = -math.pi / 2 + i * 2 * math.pi / 7
        m |= seg((c0 + math.cos(a) * 17, c0 + math.sin(a) * 17), (c0 + math.cos(a) * 20, c0 + math.sin(a) * 20))
    tri = [(c0 + math.cos(a) * 15.5, c0 + math.sin(a) * 15.5) for a in (math.pi / 2, math.pi / 2 + 2 * math.pi / 3, math.pi / 2 + 4 * math.pi / 3)]
    for i in range(3): m |= seg(tri[i], tri[(i + 1) % 3])
    ex = (xx - c0) / 6.5; eye = 2.7 * np.sqrt(np.clip(1 - ex ** 2, 0, 1))
    m |= (np.abs(np.abs(yy - c0) - eye) < 0.75) & (np.abs(ex) <= 1)
    iris = np.hypot(xx - c0, yy - c0) < 1.6
    lip, sh, glow, hot = [hexrgb(c) for c in CONFIG["GLYPH"]]
    img = np.zeros((N, N, 4), np.uint8)
    # (round 9: shadow and glow alternated along curves and the rings looked dashed) the line itself is one continuous glow; the pixel
    # outside it toward the upper left is the shadowed wall, toward the lower right the floor lip catching the light
    g = m | iris
    for y in range(N):
        for x in range(N):
            if g[y, x]:
                img[y, x, :3] = glow; img[y, x, 3] = 255
            elif (y + 1 < N and g[y + 1, x]) or (x + 1 < N and g[y, x + 1]):
                img[y, x, :3] = sh; img[y, x, 3] = 255
    for y in range(N):
        for x in range(N):
            if not img[y, x, 3] and ((y > 0 and g[y - 1, x]) or (x > 0 and g[y, x - 1])):
                img[y, x, :3] = lip; img[y, x, 3] = 255
    for x, y in ((int(c0), int(c0)), (int(c0) - 15, int(c0) - 13), (int(c0) + 13, int(c0) + 14)):
        if img[y, x, 3]: img[y, x, :3] = hot
    return img


# ---------------- measure, gates, sheets ----------------
def colours(im):
    m = im[:, :, 3] > 0
    return {tuple(int(v) for v in p) for p in im[m][:, :3]}


def iou(a, b):
    ma, mb = a[:, :, 3] > 0, b[:, :, 3] > 0
    return (ma & mb).sum() / max((ma | mb).sum(), 1)


def lum(c):
    c = np.array(c, float) / 255; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    la, lb = lum(a), lum(b); return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


def over(dst, src):
    m = src[:, :, 3] > 0; dst[m] = src[m]; return dst


def floor24():
    f = np.zeros((24, 16, 4), np.uint8); f[:, :, :3] = hexrgb(CONFIG["FLOOR"]["a"]); f[:, :, 3] = 255; return f


def oklab(h):
    c = np.array(hexrgb(h) if isinstance(h, str) else h, float) / 255
    c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    l = 0.4122214708 * c[0] + 0.5363325363 * c[1] + 0.0514459929 * c[2]; m = 0.2119034982 * c[0] + 0.6806995451 * c[1] + 0.1073969566 * c[2]
    s = 0.0883024619 * c[0] + 0.2817188376 * c[1] + 0.6299787005 * c[2]; l, m, s = np.cbrt([l, m, s])
    return np.array([0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * l + 0.7827717528 * m - 0.8086757660 * s])


def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    RAW = render(socket())  # states are cut against the plate without its rim, so the rim stays the base's
    B = {"socket": plate_rim(render(socket())), "jet": render(jet_vent(), OUTLINE["hero"]), "rod": render(rod_base(), OUTLINE["hero"]),
         "pad": render(pad_base()), "drain": render(drain_base())}
    S = {}
    for side, tag in (("yours", "A"), ("hero", "B")):
        S["spike%s_tell" % tag] = minus(tell_tips(B["socket"], side), B["socket"])
        up = render(spikes(side, True), OUTLINE[side])
        S["spike%s_up" % tag] = minus(needles(up) if side == "yours" else up, RAW)
    for st in ("idle", "tell", "up"):
        S["ring_" + st] = minus(render(ring(st), OUTLINE["hero"]), RAW)
    for f in (0, 1):
        for st in ("tell", "up"):
            im = render(jet(st, f), OUTLINE["hero"])
            S["jet_%s%d" % (st, f)] = minus(flame(im, f) if st == "up" else im, B["jet"])
    for ri in range(5):
        for st in ("tell", "up"):
            S["rod_%s%d" % (st, ri)] = minus(render(rod(st, ri), OUTLINE["hero"]), B["rod"])
    for d in range(4):
        for st in ("idle", "tell", "active"):
            S["gust%d_%s" % (d, st)] = minus(render(gust(d, st), OUTLINE["hero"]), B["pad"])
        for st in ("idle", "tell"):
            S["rip%d_%s" % (d, st)] = minus(render(rip(d, st)), B["drain"])
        for ri in range(5):
            S["rip%d_active%d" % (d, ri)] = minus(render(rip(d, "active", ri)), B["drain"])
    T16 = {"tar%d_%02d" % (v, m): tar(v, m) for v in range(TAR_NX * TAR_NY) for m in range(16)}
    G = glyph48()
    for i in range(3):
        for j in range(3):
            T16["glyph%d%d" % (i, j)] = G[j * 16:(j + 1) * 16, i * 16:(i + 1) * 16].copy()
    # klad touch-up (owner 21:06): a second argument loads the touched sprites (tools/vfx1/klad_touchup.py) in place of the renders, so
    # the same gates, numbers and sheets run on what ships
    if len(sys.argv) > 2:
        TD = sys.argv[2].rstrip('/') + '/'
        TA, TJ = np.array(Image.open(TD + 'floor24.png')), json.load(open(TD + 'floor24.json'))
        TA2, TJ2 = np.array(Image.open(TD + 'floor16.png')), json.load(open(TD + 'floor16.json'))
        for k, (x, y, w, h, _) in TJ.items():
            (B if k in B else S)[k] = TA[y:y + h, x:x + w].copy()
        for k, (x, y, w, h) in TJ2.items(): T16[k] = TA2[y:y + h, x:x + w].copy()
        G = np.array(Image.open(TD + 'glyph48.png'))
    # atlases
    allc = dict(B); allc.update(S); keys = list(allc)
    A = np.zeros((((len(keys) + 15) // 16) * 24, 256, 4), np.uint8); idx = {}
    for i, k in enumerate(keys):
        x, y = (i % 16) * 16, (i // 16) * 24; A[y:y + 24, x:x + 16] = allc[k]; idx[k] = [x, y, 16, 24, 8]
    Image.fromarray(A).save(os.path.join(out, "floor24.png")); json.dump(idx, open(os.path.join(out, "floor24.json"), "w"))
    k16 = list(T16); A2 = np.zeros((((len(k16) + 15) // 16) * 16, 256, 4), np.uint8); idx2 = {}
    for i, k in enumerate(k16):
        x, y = (i % 16) * 16, (i // 16) * 16; A2[y:y + 16, x:x + 16] = T16[k]; idx2[k] = [x, y, 16, 16]
    Image.fromarray(A2).save(os.path.join(out, "floor16.png")); json.dump(idx2, open(os.path.join(out, "floor16.json"), "w"))
    Image.fromarray(G).save(os.path.join(out, "glyph48.png"))
    # ---- gates (tiles_b.py's, on the new cells) ----
    fails, rep = [], []
    for k, im in list(allc.items()) + list(T16.items()):
        n = len(colours(im))
        if n > CONFIG["CAP16"]: fails.append("%s: %d colours > %d" % (k, n, CONFIG["CAP16"]))
        if ((im[:, :, 3] > 0) & (im[:, :, 3] < 255)).any(): fails.append("%s: semi-transparent pixels" % k)
    for tk, ak in (("spikeA_tell", "spikeA_up"), ("spikeB_tell", "spikeB_up"), ("ring_tell", "ring_up"), ("jet_tell0", "jet_up0"),
                   ("rod_tell0", "rod_up0"), ("gust0_tell", "gust0_active"), ("rip0_tell", "rip0_active0")):
        v, npx = iou(S[tk], S[ak]), int((S[tk][:, :, 3] > 0).sum())
        if v > CONFIG["TELL_IOU"] or npx < CONFIG["TELL_MIN_PX"]: fails.append("tell %s vs %s: IoU %.2f, %d px" % (tk, ak, v, npx))
    ab = iou(S["spikeA_up"], S["spikeB_up"])
    if ab > CONFIG["TELL_IOU"]: fails.append("your and his spikes share shape (IoU %.2f)" % ab)
    # your needles: each standing needle (rows above the plate top) at least 3 px wide and 5 px tall
    m = S["spikeA_up"][:, :, 3] > 0; up_rows = m.copy(); up_rows[CONFIG["TOP"] + 2:] = False
    cols = [x for x in range(16) if up_rows[:, x].any()]
    groups, g = [], []
    for x in cols:
        if g and x != g[-1] + 1: groups.append(g); g = []
        g.append(x)
    if g: groups.append(g)
    sizes = [(len(gr), int(m[:, gr].any(1).sum())) for gr in groups]
    if not sizes or min(w for w, h in sizes) < 3 or min(h for w, h in sizes) < 5: fails.append("your needles too small: %s" % sizes)
    # reads (gate corrected 2026-12-09 round 8, the art changed on purpose: the approved standard adds a 1 px outline and contact
    # shadows on the plate, which the old 2-5 colour dot sprites never had): the hazard's own body (pixels of the state's parts, outline
    # excluded) must reach 3:1 against the floor + base under it for at least half of its pixels; limit unchanged (50%, 3:1). The old
    # all-pixel share is printed beside it.
    nb = {"socket": len(socket()), "jet": len(jet_vent()), "rod": len(rod_base()), "pad": len(pad_base()), "drain": len(drain_base())}
    build = {"spikeA_up": lambda: spikes("yours", True), "spikeB_up": lambda: spikes("hero", True), "ring_up": lambda: ring("up"),
             "jet_up0": lambda: jet("up", 0), "rod_up0": lambda: rod("up", 0), "gust0_active": lambda: gust(0, "active"),
             "spikeA_tell": lambda: spikes("yours", False), "spikeB_tell": lambda: spikes("hero", False), "ring_tell": lambda: ring("tell")}
    build.update({"rip0_active%d" % ri: (lambda ri=ri: rip(0, "active", ri)) for ri in range(5)})
    reads, reads_all = {}, {}
    for k, base in (("spikeA_up", "socket"), ("spikeB_up", "socket"), ("ring_up", "socket"), ("jet_up0", "jet"), ("rod_up0", "rod"),
                    ("gust0_active", "pad"), ("spikeA_tell", "socket"), ("spikeB_tell", "socket"), ("ring_tell", "socket")) + tuple(("rip0_active%d" % ri, "drain") for ri in range(5)):
        u = over(floor24(), B[base]); im = S[k]; mm = im[:, :, 3] > 0
        render(build[k]()); body = mm & (LAST["pid"] >= nb[base])
        if k.startswith("jet_up") or k in ("spikeA_up", "spikeA_tell", "spikeB_tell"):
            body = mm & ~(im[:, :, :3] == hexrgb(OUTLINE["hero"])).all(2)
        body &= ~((im[:, :, :3] == hexrgb(OUTLINE["yours"])).all(2) | (im[:, :, :3] == hexrgb(OUTLINE["hero"])).all(2))
        ok = lambda msk: sum(contrast(im[y, x, :3], u[y, x, :3]) >= 3 for y, x in zip(*np.nonzero(msk))) / max(msk.sum(), 1)
        reads[k], reads_all[k] = ok(body), ok(mm)
        if reads[k] < CONFIG["READ"]: fails.append("%s: only %.0f%% of its body reaches 3:1 on its base" % (k, 100 * reads[k]))
    dcols = ["#%02x%02x%02x" % c for c in colours(B["drain"])]
    for c in CONFIG["RANGERS"]:
        de = min(np.linalg.norm(oklab(c) - oklab(x)) for x in dcols)
        if de < CONFIG["DRAIN_DE"]: fails.append("riptide %s too close to the drain (OKLab %.3f)" % (c, de))
    # study numbers: colours per sprite and the raise above the tile top
    tgt = CONFIG["TARGET"]
    for k in ("socket", "jet", "rod", "pad", "drain", "spikeA_up", "spikeB_up", "ring_up", "jet_up0", "rod_up0", "gust0_active", "rip0_active0"):
        im = allc[k]; full = over(over(np.zeros_like(im), B.get({"spikeA_up": "socket", "spikeB_up": "socket", "ring_up": "socket", "jet_up0": "jet", "rod_up0": "rod", "gust0_active": "pad", "rip0_active0": "drain"}.get(k, k), im)), im)
        ys = np.nonzero(full[:, :, 3] > 0)[0]; rise = CONFIG["TOP"] - ys.min() if len(ys) else 0
        rep.append("%s: %d colours with its base (%d-%d), raise %d px (max %d)" % (k, len(colours(full)), *tgt["colours"], rise, tgt["raise"]))
    print("\n".join(rep))
    print("reads (body / all pixels):", ", ".join("%s %.0f/%.0f%%" % (k, 100 * v, 100 * reads_all[k]) for k, v in reads.items()))
    print("GATES: %s" % ("PASS" if not fails else "FAIL %d" % len(fails)))
    for f in fails: print("  " + f)
    # sheet 6x: every base and state over the floor
    order = ["socket", "spikeA_tell", "spikeA_up", "spikeB_tell", "spikeB_up", "ring_idle", "ring_tell", "ring_up",
             "jet", "jet_tell0", "jet_tell1", "jet_up0", "jet_up1", "rod", "rod_tell0", "rod_up0",
             "rod_tell2", "rod_up2", "rod_up4", "pad", "gust0_idle", "gust0_tell", "gust0_active", "gust1_active",
             "drain", "rip0_idle", "rip0_tell", "rip0_active0", "rip0_active2", "rip0_active4", "rip3_active1", "gust3_active"]
    base_of = lambda k: ("socket" if k.startswith(("spike", "ring")) else "jet" if k.startswith("jet") else "rod" if k.startswith("rod")
                         else "pad" if k.startswith("gust") else "drain" if k.startswith("rip") else None)
    SC = 6; sheet = Image.new("RGBA", (8 * 18 * SC, 4 * 26 * SC), (40, 40, 40, 255))
    for i, k in enumerate(order):
        cell = floor24(); bk = base_of(k)
        if bk and k not in B: over(cell, B[bk])
        over(cell, allc[k])
        sheet.paste(Image.fromarray(cell).resize((16 * SC, 24 * SC), Image.NEAREST), ((i % 8) * 18 * SC, (i // 8) * 26 * SC))
    sheet.save(os.path.join(out, "floor_round8_6x.png"))
    # tar + glyph sheet: a 4 x 3 tar pool and the 3 x 3 glyph on the floor, 6x
    fl = np.zeros((48, 112, 4), np.uint8); fl[:, :, :3] = hexrgb(CONFIG["FLOOR"]["a"]); fl[:, :, 3] = 255
    pool = [[1, 1, 1, 0], [1, 1, 1, 1], [0, 1, 1, 1]]
    for r in range(3):
        for c in range(4):
            if not pool[r][c]: continue
            on = lambda cc, rr: 0 <= rr < 3 and 0 <= cc < 4 and pool[rr][cc]
            mk = on(c, r - 1) | on(c + 1, r) << 1 | on(c, r + 1) << 2 | on(c - 1, r) << 3
            fl[r * 16:(r + 1) * 16, c * 16:(c + 1) * 16] = T16["tar%d_%02d" % ((r + 2 * c) % 3, mk)]
    over(fl[:, 64:112], G)
    Image.fromarray(fl).resize((112 * SC, 48 * SC), Image.NEAREST).save(os.path.join(out, "tar_glyph_round8_6x.png"))
    for k, im in allc.items(): Image.fromarray(im).save(os.path.join(out, "1x_%s.png" % k)) if k in order[:8] else None


if __name__ == "__main__":
    main()

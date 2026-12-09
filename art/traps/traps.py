# Trap redraw sample (T1 art pass, owner 2026-12-09 "the art is lacking for the traps ... do it"): spike grid (socket, tell A/B, up A/B)
# and turret (yours / his, 5 aims, glow off / on) made the way the approved figures were (claude/art/tiles/figures.py): small 3D models
# as surface point samples, rendered 4x, a 4x4 vote to 16x16, per-material 3-band ramps from one key light (upper left front), contact
# lines from depth, a 1 px outline in the side's colour. Floor pieces use a steeper camera (they lie on top-down tiles); standing pieces
# use the figures' 20 degrees. Numpy + Pillow only. Run: python3 traps.py <assets dir> <out dir>
# Output: traps_16.png + traps.json (sprite name -> x, y, w, h), a 6x sheet, and gate lines (colours, orphans, pieces, edge on the floor).
import json, math, os, sys
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
CONFIG = {
    # frame (game px), render scale, key light (world x right, y up, z toward the camera) and bands: the figures' values
    "F": 16, "SS": 4, "LIGHT": (-0.55, 0.75, 0.45), "BAND_LIT": 0.62, "BAND_SHADE": 0.18,
    # camera tilt in degrees: floor pieces (spike plate seen from above, 3/4), standing pieces (the figures' 20)
    "TILT_FLOOR": 58, "TILT_STAND": 20,
    # surface sample spacing (final px) and the 4x4 vote's coverage (of 16)
    "SPACING": 0.06, "COVER": 6,
    # contact lines: a nearer neighbour of another part by more than this (px of depth) shades / outlines the pixel behind
    "LINE_SHADE": 0.7, "LINE_OUTLINE": 1.8,
    # gates: colours per sprite, orphan share, edge contrast share on the floor tiles (figures.py: 13, 0.18, 0.50)
    "CAP": 13, "CAP_ORPHANS": 0.18, "EDGE_TARGET": 0.50,
}
# material ramps: shade, base, lit (figures.py MAT where the name is shared; iron and hole are new, darker than the floor's lit tone)
MAT = {
    "iron": ["#1e1824", "#3a3044", "#5e5270"], "hole": ["#0c0910", "#0c0910", "#17121e"], "steel": ["#5a5068", "#a59cb8", "#e6e0f0"],
    "crimson": ["#6e1422", "#c0283a", "#ff7a5c"], "gold": ["#a86a28", "#f0b848", "#ffe08a"], "ember": ["#8e1d2c", "#e8283a", "#ff9a8a"],
    "warnY": ["#b8441c", "#ff7a3c", "#ffc08a"], "warnH": ["#c9a640", "#fff2a8", "#fffbe0"], "ivory": ["#b49c80", "#efe2c8", "#fff6ee"],
    # the tell's peeking tips: one flat glow colour each (2-3 px blobs, no lone shade pixels)
    "tellY": ["#ff7a3c", "#ff7a3c", "#ff7a3c"], "tellH": ["#fff2a8", "#fff2a8", "#fff2a8"],
}
OUTLINE = {"yours": "#201810", "hero": "#2b1620"}
# ==================================================
F, SS = CONFIG["F"], CONFIG["SS"]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def nrmz(v):
    return v / np.linalg.norm(v, axis=1, keepdims=True)


def ell(c, r, mat, part):
    c, r = np.array(c, float), np.array(r, float)
    n = int(4 * math.pi * max(r) ** 2 / CONFIG["SPACING"] ** 2) + 200
    u = np.random.RandomState(part).rand(n, 2)
    th, ph = 2 * math.pi * u[:, 0], np.arccos(1 - 2 * u[:, 1])
    d = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1)
    return c + d * r, nrmz(d / r), mat, part


def cap(a, b, r0, r1, mat, part, ends=True):
    a, b = np.array(a, float), np.array(b, float)
    ax = b - a; L = np.linalg.norm(ax); ax /= L
    tmp = np.array([1, 0, 0]) if abs(ax[0]) < 0.9 else np.array([0, 1, 0])
    e1 = np.cross(ax, tmp); e1 /= np.linalg.norm(e1); e2 = np.cross(ax, e1)
    n = int(2 * math.pi * max(r0, r1, 0.3) * L / CONFIG["SPACING"] ** 2) + 200
    u = np.random.RandomState(part).rand(n, 2)
    t, th = u[:, 0], 2 * math.pi * u[:, 1]
    rr = r0 + (r1 - r0) * t
    radial = np.cos(th)[:, None] * e1 + np.sin(th)[:, None] * e2
    P, N = [a + t[:, None] * L * ax + rr[:, None] * radial], [nrmz(radial + ((r0 - r1) / L) * ax)]
    if ends:
        for cc, rad, s in ((a, r0, -1), (b, r1, 1)):
            if rad > 0.15:
                q, qn = disc(cc, rad, ax * s, part + 500)
                P.append(q); N.append(qn)
    return np.concatenate(P), np.concatenate(N), mat, part


def disc(c, r, normal, part):
    normal = np.array(normal, float) / np.linalg.norm(normal)
    tmp = np.array([1, 0, 0]) if abs(normal[0]) < 0.9 else np.array([0, 1, 0])
    e1 = np.cross(normal, tmp); e1 /= np.linalg.norm(e1); e2 = np.cross(normal, e1)
    n = int(math.pi * r * r / CONFIG["SPACING"] ** 2) + 60
    u = np.random.RandomState(part).rand(n, 2)
    rad, th = r * np.sqrt(u[:, 0]), 2 * math.pi * u[:, 1]
    p = np.array(c, float) + (rad * np.cos(th))[:, None] * e1 + (rad * np.sin(th))[:, None] * e2
    return p, np.tile(normal, (n, 1))


def box(c, s, mat, part, bevel=0.0):
    """Axis box centre c, size s (x, y, z); a bevel tilts the edge normals (lit rim)."""
    c, s = np.array(c, float), np.array(s, float)
    P, N = [], []
    for ax in range(3):
        for sg in (-1, 1):
            o = [i for i in range(3) if i != ax]
            n = int(s[o[0]] * s[o[1]] / CONFIG["SPACING"] ** 2) + 40
            u = np.random.RandomState(part * 7 + ax * 2 + (sg > 0)).rand(n, 2) - 0.5
            p = np.zeros((n, 3)); p[:, ax] = sg * s[ax] / 2; p[:, o[0]] = u[:, 0] * s[o[0]]; p[:, o[1]] = u[:, 1] * s[o[1]]
            nn = np.zeros((n, 3)); nn[:, ax] = sg
            if bevel:
                for k in (0, 1):
                    edge = np.abs(u[:, k]) > 0.5 - bevel / s[o[k]]
                    nn[edge, o[k]] += np.sign(u[edge, k]) * 0.9
            P.append(c + p); N.append(nrmz(nn))
    return np.concatenate(P), np.concatenate(N), mat, part


def render(parts, tilt_deg, ground_row, yaw_deg=0):
    """parts: (points, normals, mat, part). Ground point (0, 0, 0) at column F/2, row ground_row. Returns mat / band / depth / part grids."""
    yaw, tilt = math.radians(yaw_deg), math.radians(tilt_deg)
    cy, sy = math.cos(yaw), math.sin(yaw)
    Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    L = np.array(CONFIG["LIGHT"], float); L /= np.linalg.norm(L)
    N = F * SS
    names, allp, alln, allm, alli = [], [], [], [], []
    for p, n, m, i in parts:
        if m not in names:
            names.append(m)
        allp.append(p @ Ry.T); alln.append(n @ Ry.T); allm.append(np.full(len(p), names.index(m))); alli.append(np.full(len(p), i))
    P, Nn, M, I = map(np.concatenate, (allp, alln, allm, alli))
    up = P[:, 1] * math.cos(tilt) - P[:, 2] * math.sin(tilt)
    depth = P[:, 2] * math.cos(tilt) + P[:, 1] * math.sin(tilt)
    view = np.array([0, math.sin(tilt), math.cos(tilt)])
    front = Nn @ view > -0.05
    px = np.floor((P[:, 0] + F / 2) * SS).astype(int); py = np.floor((ground_row - up) * SS).astype(int)
    ok = front & (px >= 0) & (px < N) & (py >= 0) & (py < N)
    o = np.argsort(depth[ok])
    px, py, d, nn, mm, ii = px[ok][o], py[ok][o], depth[ok][o], Nn[ok][o], M[ok][o], I[ok][o]
    lam = nn @ L
    b = np.where(lam > CONFIG["BAND_LIT"], 2, np.where(lam > CONFIG["BAND_SHADE"], 1, 0))
    zb, mid, band, pid = np.full((N, N), -1e9), -np.ones((N, N), int), np.zeros((N, N), int), -np.ones((N, N), int)
    zb[py, px] = d; mid[py, px] = mm; band[py, px] = b; pid[py, px] = ii
    mg = np.full((F, F), None, object); bg = np.zeros((F, F), int); dg = np.full((F, F), -1e9); ig = -np.ones((F, F), int)
    for y in range(F):
        for x in range(F):
            blk = mid[y * SS:(y + 1) * SS, x * SS:(x + 1) * SS].ravel()
            hit = blk[blk >= 0]
            if len(hit) < CONFIG["COVER"]:
                continue
            win = np.bincount(hit).argmax(); sel = blk == win
            mg[y, x] = names[win]
            bg[y, x] = np.bincount(band[y * SS:(y + 1) * SS, x * SS:(x + 1) * SS].ravel()[sel], minlength=3).argmax()
            dg[y, x] = zb[y * SS:(y + 1) * SS, x * SS:(x + 1) * SS].ravel()[sel].mean()
            ig[y, x] = np.bincount(pid[y * SS:(y + 1) * SS, x * SS:(x + 1) * SS].ravel()[sel]).argmax()
    return mg, bg, dg, ig


def compose(mg, bg, dg, ig, pal, outline_col, outline=True):
    a = np.zeros((F, F, 4), np.uint8)
    tone = {}
    for y in range(F):
        for x in range(F):
            m = mg[y, x]
            if m is None:
                continue
            b = bg[y, x]
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < F and 0 <= yy < F and mg[yy, xx] is not None and ig[yy, xx] != ig[y, x]:
                    gap = dg[yy, xx] - dg[y, x]
                    if gap > CONFIG["LINE_OUTLINE"]:
                        b = -1
                    elif gap > CONFIG["LINE_SHADE"]:
                        b = min(b, 0)
            tone[(x, y)] = (m, b)
    for _ in range(2):
        new = dict(tone)
        for (x, y), (m, b) in tone.items():
            if b < 0:
                continue
            nb = [tone.get((x + dx, y + dy)) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            same = [t[1] for t in nb if t and t[0] == m and t[1] >= 0]
            if same and b not in same:
                new[(x, y)] = (m, max(set(same), key=same.count))
        tone = new
    for (x, y), (m, b) in tone.items():
        a[y, x, :3] = rgb(outline_col if b < 0 else pal[m][b]); a[y, x, 3] = 255
    if outline:
        msk = a[:, :, 3] > 0
        for y in range(F):
            for x in range(F):
                if not msk[y, x] and any(0 <= x + dx < F and 0 <= y + dy < F and msk[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    a[y, x, :3] = rgb(outline_col); a[y, x, 3] = 255
    return a


# ---------------- models (units = final px; y up, +z toward the camera) ----------------
HOLES = [(-3.6, -3.6), (0, -3.6), (3.6, -3.6), (-3.6, 0), (0, 0), (3.6, 0), (-3.6, 3.6), (0, 3.6), (3.6, 3.6)]


def spike_socket():
    """Sunken iron plate: bevelled rim, 9 holes, 4 rivets (lies in the floor: drawn into the room layer)."""
    P = [box((0, -0.4, 0), (14.4, 1.2, 14.4), "iron", 1, bevel=1.4)]
    for k, (x, z) in enumerate(HOLES):
        q, qn = disc((x, 0.25, z), 1.15, (0, 1, 0), 20 + k); P.append((q, qn, "hole", 20 + k))
    for k, (x, z) in enumerate(((-6, -6), (6, -6), (-6, 6), (6, 6))):
        P.append(ell((x, 0.3, z), (0.7, 0.45, 0.7), "steel", 40 + k))
    return P


def spike_tips(height, mat):
    """Spikes out of the 9 holes: height 1.2 = the tell (tips peeking), 5.5 = up."""
    P = []
    for k, (x, z) in enumerate(HOLES):
        P.append(cap((x, 0.2, z), (x, 0.2 + height, z), 1.05, 0.08, mat, 60 + k, ends=False))
    return P


def turret(owner, aim, glow):
    """Squat mortar: iron foot, round body in the side's colour with a steel band, a barrel per aim (0 = four short stubs), an ember
    slit that lights on the wind-up (glow)."""
    body = "crimson" if owner == "yours" else "gold"
    P = [cap((0, 0, 0), (0, 2.2, 0), 5.4, 4.6, "iron", 1)]
    P.append(ell((0, 6.0, 0), (4.4, 4.0, 4.4), body, 2))
    P.append(cap((0, 5.0, 0), (0, 5.9, 0), 4.6, 4.6, "steel", 3, ends=False))
    dirs = {1: (1, 0), 2: (0, 1), 3: (-1, 0), 4: (0, -1)}
    stubs = [dirs[aim]] if aim else [(0.72, 0.72), (-0.72, 0.72), (0.72, -0.72), (-0.72, -0.72)]
    ln = 7.0 if aim else 5.6
    for k, (dx, dz) in enumerate(stubs):
        P.append(cap((dx * 2.5, 6.4, dz * 2.5), (dx * ln, 6.8, dz * ln), 1.6, 1.4, "steel", 10 + k))
        q, qn = disc((dx * (ln + 0.05), 6.8, dz * (ln + 0.05)), 1.0, (dx, 0.05, dz), 20 + k)
        P.append((q, qn, ("warnY" if owner == "yours" else "warnH") if glow else "hole", 20 + k))
    slit = ("warnY" if owner == "yours" else "warnH") if glow else "hole"
    P.append(ell((0, 7.4, 3.7), (2.2, 0.55, 0.8), slit, 30))
    return P


def make(assets):
    out, meta = {}, {}
    # spikes: the socket (yours: drawn in the room layer), tell and up overlays per side (A yours, B his)
    mg = render(spike_socket(), CONFIG["TILT_FLOOR"], 9.0)
    out["socket"] = compose(*mg, MAT, OUTLINE["yours"], outline=False)
    for side, k, warn, upm in (("yours", "A", "tellY", "crimson"), ("hero", "B", "tellH", "gold")):
        out["spike" + k + "_tell"] = compose(*render(spike_tips(1.3, warn), CONFIG["TILT_FLOOR"], 9.0), MAT, OUTLINE[side], outline=False)
        out["spike" + k + "_up"] = compose(*render(spike_tips(5.6, upm), CONFIG["TILT_FLOOR"], 9.0), MAT, OUTLINE[side])
    for o, own in enumerate(("yours", "hero")):
        for aim in range(5):
            for g in range(2):
                out["tur_%s_%d_%d" % (own, aim, g)] = compose(*render(turret(own, aim, g), CONFIG["TILT_STAND"], 13.0), MAT, OUTLINE[own])
    return out


def colours(a):
    m = a[:, :, 3] > 0
    return {tuple(c) for c in a[m][:, :3]}


def orphans(a):
    m = a[:, :, 3] > 0; n = o = 0
    for y in range(F):
        for x in range(F):
            if not m[y, x]:
                continue
            n += 1
            if all(not (0 <= x + dx < F and 0 <= y + dy < F and m[y + dy, x + dx] and (a[y + dy, x + dx, :3] == a[y, x, :3]).all()) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                o += 1
    return o / max(1, n)


def lum(c):
    f = lambda v: (v / 255) / 12.92 if v / 255 <= 0.04045 else ((v / 255 + 0.055) / 1.055) ** 2.4
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2])


def edge_share(a, floor):
    """floor.py edge_share at 16 px: outline pixels (opaque with a clear 4-neighbour) pass when the pixel or one opaque 4-neighbour
    inside reaches 3:1 against the floor pixel beside it."""
    m = a[:, :, 3] > 0; n = ok = 0
    cr = lambda p, q: (max(lum(p), lum(q)) + 0.05) / (min(lum(p), lum(q)) + 0.05)
    for y in range(F):
        for x in range(F):
            if not m[y, x]:
                continue
            nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
            outs = [(xx, yy) for xx, yy in nb if not (0 <= xx < F and 0 <= yy < F and m[yy, xx])]
            if not outs:
                continue
            n += 1
            ins = [a[yy, xx, :3] for xx, yy in nb if 0 <= xx < F and 0 <= yy < F and m[yy, xx]] + [a[y, x, :3]]
            if any(cr(c, floor[min(max(yy, 0), F - 1), min(max(xx, 0), F - 1), :3]) >= 3 for xx, yy in outs for c in ins):
                ok += 1
    return ok / max(1, n)


def main():
    assets, outd = sys.argv[1], sys.argv[2]
    os.makedirs(outd, exist_ok=True)
    S = make(assets)
    keys = list(S)
    atlas = np.zeros((((len(keys) + 15) // 16) * F, 16 * F, 4), np.uint8); idx = {}
    for i, k in enumerate(keys):
        x, y = (i % 16) * F, (i // 16) * F
        atlas[y:y + F, x:x + F] = S[k]; idx[k] = [x, y, F, F]
    Image.fromarray(atlas).save(os.path.join(outd, "traps_16.png")); json.dump(idx, open(os.path.join(outd, "traps.json"), "w"))
    fl = np.array(Image.open(os.path.join(assets, "floor_tiles_1x.png")).convert("RGBA"))
    floors = [fl[:, i * 16:(i + 1) * 16] for i in range(fl.shape[1] // 16)]
    fails = []
    print("sprite              colours orphans edge")
    for k in keys:
        a = S[k]; nc = len(colours(a)); orp = orphans(a)
        e = min(edge_share(a, f) for f in floors) if not k.startswith(("socket", "spike")) else None
        print("%-19s %2d      %4.0f%%  %s" % (k, nc, orp * 100, "-" if e is None else "%3.0f%%" % (e * 100)))
        if nc > CONFIG["CAP"]: fails.append("%s: %d colours" % (k, nc))
        if orp > CONFIG["CAP_ORPHANS"]: fails.append("%s: orphans %.0f%%" % (k, orp * 100))
        if e is not None and e < CONFIG["EDGE_TARGET"]: fails.append("%s: edge %.0f%%" % (k, e * 100))
    print("FAIL" if fails else "PASS", *fails, sep="\n  ")


if __name__ == "__main__":
    main()

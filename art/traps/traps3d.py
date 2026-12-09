# Round 6e (team, same review): 6d's swept horns still made a crested bird in profile; at 32 px a round head + horns + snout in pure
# profile reads as a bird whatever the horns do. Side aims now turn the face three-quarters (50 degrees from facing the camera), so the
# brow, both eyes, the open maw and both horns show and it reads as the same demon turned toward its aim.
# Round 6d (owner 19:52 "ask yourself": the team judges; panel: front / back pass, side views read as a duck, crest and beak, worst on
# his gold one): horns sweep up and BACK from the top of the head with a thick root (a demon profile), the jaw juts 1 px less and is an
# open maw (upper snout, dark gap, lower jaw), so the side view shows a mouth, not a beak.
# Round 6 (owner 19:33 "go ahead" on the 19:32 review: round 5 read as an oil drum, not a Hellfire Turret): an iron gargoyle head on a
# squat plinth, horns, the muzzle is its jaw; eyes and maw glow dim at rest and flare on the wind-up. Size, ramps, rim, outline kept.
# Round 5 kept in round5/.
# Round 5 (owner 18:45, round 4's weak spots quoted back = fix them): his gold ramp lifted (it read brown at rest in the dark), the lid
# in dark iron (the steel lid read as a tin can), the body 1.6 px taller (18 -> 19+), an iron ring half way along each barrel (long
# same-colour runs), no rim on the iron foot (klad: banding along the foot). Round 4 kept in round4/.
# Round 4 (owner 18:41 "go" on: brighter, a pale rim on the light side, a clearer cannon, no eye at rest; turret + spike plate + lantern):
# CUTS lowered (round 3 rested mostly in shade tones and sank into the dark room), rim pass, squat drum body with a flat cap, a bigger
# barrel with a muzzle ring, the front port only on the wind-up; the Soul Lantern added. Round 3 kept in round3/.
# Trap redraw round 3 (art pass 1, owner 2026-12-09 "redo all cheap item with all skill"): cocolito method 2. Each standing trap is a small
# 3D model (boxes, cylinders, balls; units = px, y up, +z toward the camera) ray-cast at the sprite's own size, one ray per pixel centre, no
# anti-aliasing, the figures' camera (20 degrees) and key light (upper left front), flat normals on metal. Tones: the side's 4-step ramp
# by light value; contact lines where a nearer part covers another; 1 px outline outside in the side's outline colour (style study:
# figures 94-100% outline #201810 yours / #2b1620 his). Size rung 32 (the figures'), not 16 (round 1-2 traps read as half-size icons).
# Run: python3 traps3d.py <out dir>  ->  per sprite PNG 1x / 6x, traps32.png + traps32.json, measurements against the style study.
import json, math, os, sys
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
CONFIG = {
    # frame, ground row (feet), camera tilt deg, key light (world), band cuts on the light value (deep < c0 <= shade < c1 <= base < c2 <= lit)
    "W": 32, "H": 32, "GROUND": 29, "TILT": 20, "LIGHT": (-0.55, 0.75, 0.45), "CUTS": (0.05, 0.24, 0.6),
    # rim: a part's pixel whose upper or left neighbour is outside the figure takes the material's lit tone (light from the upper left);
    # materials left out of the rim (round 4: the foot's rim read as a 1 px band)
    "RIM": True, "RIM_SKIP": ("iron",),
    # contact line: a neighbour of another part nearer by more than this (px) darkens the pixel behind to the deep tone
    "CONTACT": 1.2,
    # style study targets (figures at the 32 rung, docs: art/style_study): height, colours, isolated %, mean run, outline share
    "TARGET": {"height": (19, 31), "colours": (7, 13), "isolated": (2.9, 10.9), "run": (1.7, 2.3), "outline": 90},
}
# ramps: deep, shade, base, lit (the side's ramp from the figures' MAT where they share a name)
RAMP = {
    "iron": ["#17121e", "#2e2430", "#4a3a4c", "#6e5a72"], "steel": ["#3a3248", "#5a5068", "#a59cb8", "#e6e0f0"],
    "crimson": ["#3a0a14", "#6e1422", "#c0283a", "#ff7a5c"], "gold": ["#7a4a1c", "#c98a2e", "#f0b848", "#ffe08a"],
    "warnY": ["#6e1422", "#b8441c", "#ff7a3c", "#ffc08a"], "warnH": ["#a86a28", "#c9a640", "#fff2a8", "#fffbe0"],
    "hole": ["#0c0910", "#0c0910", "#0c0910", "#17121e"],
    # Hellfire Turret round 6: horns (yours bone, his ivory), the maw and eyes at rest (yours / his), dim so they don't read as a face
    # (6b: fewer steps on the small parts, colours were 15-18 against the cap 13)
    "bone": ["#8a7a64", "#8a7a64", "#d8ccb0", "#f3ead2"], "ivory": ["#b49c80", "#b49c80", "#efe2c8", "#fff6ee"],
    "mawY": ["#3a0a14", "#3a0a14", "#6e1422", "#6e1422"], "mawH": ["#5a3418", "#5a3418", "#7a4a1c", "#7a4a1c"],
    "eyeY": ["#c0283a", "#c0283a", "#ff5a6a", "#ff5a6a"], "eyeH": ["#f0b848", "#f0b848", "#fff2a8", "#fff2a8"],
    # Tech pieces (laser, tesla, saw; the approved drone's teal and steel): teal, copper coil, the laser's red lens, the tesla's charge
    # (round 12) the saw blade's two flat faces: one tone each, the rim pass gives the lit edge
    "steelB": ["#3a3248", "#a59cb8", "#a59cb8", "#e6e0f0"], "steelS": ["#5a5068", "#5a5068", "#5a5068", "#5a5068"],
    "teal": ["#0f2e2c", "#174a46", "#3ad1c4", "#9cf2e8"], "copper": ["#5a2a14", "#a8562a", "#e08a4a", "#ffc08a"],
    "lens": ["#6e1422", "#c0283a", "#ff5a6a", "#ffc0b0"], "glowT": ["#3ad1c4", "#9cf2e8", "#e0fff8", "#ffffff"],
    # the Soul Lantern's core (the figures' ghost ramps) and its wind-up glow
    "soul": ["#4a2e8a", "#7a5ac8", "#a88ae0", "#e0d4ff"], "soulW": ["#b8441c", "#ff7a3c", "#ffc08a", "#fff6ee"], "glowY": ["#ff7a3c", "#ff7a3c", "#ffc08a", "#fff6ee"], "glowH": ["#fff2a8", "#fff2a8", "#fffbe0", "#ffffff"],
}
OUTLINE = {"yours": "#201810", "hero": "#2b1620"}
# ==================================================


def hexrgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


# ---- primitives: hit(o, d) -> (t, normal) or None. o, d arrays (N, 3); returns t (N,), n (N, 3) with t = inf for a miss ----
def box(c, s, mat):
    c, h = np.array(c, float), np.array(s, float) / 2
    def hit(o, d):
        inv = 1 / np.where(d == 0, 1e-9, d)
        t1, t2 = (c - h - o) * inv, (c + h - o) * inv
        tn, tf = np.minimum(t1, t2).max(1), np.maximum(t1, t2).min(1)
        ok = (tn <= tf) & (tf > 0)
        t = np.where(ok, tn, np.inf)
        p = o + d * t[:, None]; q = (p - c) / h
        ax = np.abs(q).argmax(1); n = np.zeros_like(p); n[np.arange(len(p)), ax] = np.sign(q[np.arange(len(p)), ax])
        return t, n
    return hit, mat


def ball(c, r, mat):
    c = np.array(c, float); r = np.array(r if hasattr(r, "__len__") else (r, r, r), float)
    def hit(o, d):
        oo, dd = (o - c) / r, d / r
        a = (dd * dd).sum(1); b = 2 * (oo * dd).sum(1); cc = (oo * oo).sum(1) - 1
        disc = b * b - 4 * a * cc
        t = np.where(disc >= 0, (-b - np.sqrt(np.maximum(disc, 0))) / (2 * a), np.inf)
        p = o + d * np.where(np.isfinite(t), t, 0)[:, None]; n = (p - c) / (r * r)
        return t, n / np.linalg.norm(n, axis=1, keepdims=True)
    return hit, mat


def cyl(c, r, length, axis, mat, sides=0):
    """Capped cylinder along axis 0/1/2 centred at c; sides > 0 makes it a prism (faceted normals)."""
    c = np.array(c, float); a = axis; u, v = [k for k in range(3) if k != a]
    def hit(o, d):
        ou, ov, du, dv = o[:, u] - c[u], o[:, v] - c[v], d[:, u], d[:, v]
        A = du * du + dv * dv; B = 2 * (ou * du + ov * dv); C = ou * ou + ov * ov - r * r
        disc = B * B - 4 * A * C
        ts = np.where((disc >= 0) & (A > 1e-12), (-B - np.sqrt(np.maximum(disc, 0))) / (2 * np.maximum(A, 1e-12)), np.inf)
        ya = o[:, a] + d[:, a] * ts - c[a]
        ts = np.where(np.abs(ya) <= length / 2, ts, np.inf)
        # caps
        best, nrm = ts, None
        tc = np.full(len(o), np.inf); ncap = np.zeros((len(o), 3))
        for sgn in (-1, 1):
            with np.errstate(divide="ignore", invalid="ignore"):
                t = (c[a] + sgn * length / 2 - o[:, a]) / np.where(d[:, a] == 0, 1e-9, d[:, a])
            pu, pv = o[:, u] + d[:, u] * t - c[u], o[:, v] + d[:, v] * t - c[v]
            ok = (t > 0) & (pu * pu + pv * pv <= r * r) & (t < tc)
            tc = np.where(ok, t, tc); ncap[ok] = 0; ncap[ok, a] = sgn
        p = o + d * np.where(np.isfinite(ts), ts, 0)[:, None]
        ns = np.zeros((len(o), 3)); ns[:, u] = p[:, u] - c[u]; ns[:, v] = p[:, v] - c[v]
        if sides:
            ang = np.arctan2(ns[:, v], ns[:, u]); step = 2 * math.pi / sides; ang = np.round(ang / step) * step
            ns[:, u], ns[:, v] = np.cos(ang), np.sin(ang)
        ns /= np.maximum(np.linalg.norm(ns, axis=1, keepdims=True), 1e-9)
        use_cap = tc < ts
        return np.where(use_cap, tc, ts), np.where(use_cap[:, None], ncap, ns)
    return hit, mat


def render(parts, side_ramp_map, outline, size=None, scale=1.0):
    """size = (W, H, ground row) and scale: the same model ray-cast at another pixel size (build-screen icons)."""
    W, H, G = size or (CONFIG["W"], CONFIG["H"], CONFIG["GROUND"])
    t_ = math.radians(CONFIG["TILT"]); c, s = math.cos(t_), math.sin(t_)
    xs, ys = np.meshgrid(np.arange(W) + 0.5 - W / 2, G - (np.arange(H) + 0.5))
    sx, sy = xs.ravel() / scale, ys.ravel() / scale; Z = 200.0
    o = np.stack([sx, sy * c + Z * s, -sy * s + Z * c], 1); d = np.tile([0.0, -s, -c], (len(sx), 1))
    best = np.full(len(sx), np.inf); pid = -np.ones(len(sx), int); nrm = np.zeros((len(sx), 3))
    for i, (hit, mat) in enumerate(parts):
        t, n = hit(o, d)
        closer = t < best
        best = np.where(closer, t, best); pid = np.where(closer, i, pid); nrm[closer] = n[closer]
    L = np.array(CONFIG["LIGHT"], float); L /= np.linalg.norm(L)
    lam = np.clip(nrm @ L, 0, 1)
    cut = CONFIG["CUTS"]; band = np.where(lam < cut[0], 0, np.where(lam < cut[1], 1, np.where(lam < cut[2], 2, 3)))
    pid, band, depth = pid.reshape(H, W), band.reshape(H, W), (-best).reshape(H, W)
    img = np.zeros((H, W, 4), np.uint8)
    for y in range(H):
        for x in range(W):
            i = pid[y, x]
            if i < 0: continue
            b = band[y, x]
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if 0 <= xx < W and 0 <= yy < H and pid[yy, xx] >= 0 and pid[yy, xx] != i and depth[yy, xx] - depth[y, x] > CONFIG["CONTACT"]:
                    b = 0
            img[y, x, :3] = hexrgb(RAMP[side_ramp_map(parts[i][1])][b]); img[y, x, 3] = 255
    # orphan clean-up: a tone pixel with no same-colour 4-neighbour takes its commonest neighbour colour from the same part
    for _ in range(1):
        new = img.copy()
        for y in range(H):
            for x in range(W):
                if not img[y, x, 3]: continue
                nb = [(x + dx, y + dy) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < H and pid[y + dy, x + dx] == pid[y, x]]
                cols = [tuple(img[yy, xx, :3]) for xx, yy in nb]
                if cols and tuple(img[y, x, :3]) not in cols and len(nb) >= 3:
                    new[y, x, :3] = max(set(cols), key=cols.count)
        img = new
    if CONFIG["RIM"]:
        msk = pid >= 0
        for y in range(H):
            for x in range(W):
                if msk[y, x] and parts[pid[y, x]][1] not in CONFIG["RIM_SKIP"] and ((y == 0 or not msk[y - 1, x]) or (x == 0 or not msk[y, x - 1])):
                    img[y, x, :3] = hexrgb(RAMP[side_ramp_map(parts[pid[y, x]][1])][3])
    m = img[:, :, 3] > 0; oc = hexrgb(outline)
    for y in range(H):
        for x in range(W):
            if not m[y, x] and any(0 <= x + dx < W and 0 <= y + dy < H and m[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                img[y, x, :3] = oc; img[y, x, 3] = 255
    return img


# ---------------- models ----------------
def taper(pts, r0, r1, mat, part_sides=6):
    """A horn: short cylinders between points with the radius stepping from r0 to r1 (no cone primitive)."""
    out = []
    for i in range(len(pts) - 1):
        a, b = np.array(pts[i], float), np.array(pts[i + 1], float)
        r = r0 + (r1 - r0) * i / max(1, len(pts) - 2)
        n = int(np.ceil(np.linalg.norm(b - a) / 0.5))
        for k in range(n):
            c = a + (b - a) * (k + 0.5) / n
            out.append(ball(tuple(c), r, mat))
    return out


def turret(owner, aim, glow):
    """Round 6 Hellfire Turret: an iron plinth, a round head in the side's colour, a brow and a jutting iron jaw toward the aim (the
    muzzle is the maw), two eyes, two horns sweeping up and out. Aim 0 (all-round) faces the camera with a maw and two side vents; aim 4
    (away) shows the back of the head and the horns."""
    # (6c: the plinth all iron: the steel band's ramp pushed the colours to 14-16 against the cap 13)
    P = [cyl((0, 1.4, 0), 6.8, 2.8, 1, "iron", sides=8), cyl((0, 3.6, 0), 5.6, 2.0, 1, "iron", sides=8), cyl((0, 5.4, 0), 4.0, 2.0, 1, "iron", sides=8)]
    s50, c50 = math.sin(math.radians(50)), math.cos(math.radians(50))
    fwd = {0: (0, 1), 1: (s50, c50), 2: (0, 1), 3: (-s50, c50), 4: (0, -1)}[aim]
    fx, fz = fwd; rx, rz = -fz, fx
    P.append(ball((0, 10.0, 0), (5.4, 5.0, 5.4), "body"))
    # brow ridge over the eyes, across the face (a row of small balls along the face's right axis: any yaw)
    for k in np.linspace(-3.0, 3.0, 7):
        P.append(ball((fx * 3.9 + rx * k, 12.2, fz * 3.9 + rz * k), (1.1, 1.0, 1.1), "lid"))
    # the jaw: an iron snout toward the aim, the maw at its end
    axis = 0 if fx else 2
    # (6d: an open maw: upper snout, the dark mouth, a lower jaw; 6e: chains of balls along the aim so any yaw works)
    P += taper([(fx * 3.8, 9.5, fz * 3.8), (fx * 6.4, 9.4, fz * 6.4), (fx * 7.4, 9.3, fz * 7.4)], 2.2, 1.9, "body")
    P += taper([(fx * 3.8, 7.0, fz * 3.8), (fx * 6.0, 7.0, fz * 6.0), (fx * 7.0, 7.1, fz * 7.0)], 1.9, 1.6, "body")
    P += taper([(fx * 4.4, 8.2, fz * 4.4), (fx * 7.0, 8.2, fz * 7.0), (fx * 7.6, 8.2, fz * 7.6)], 1.4, 1.3, "maw")
    for sg in (-1, 1):
        P.append(ball((fx * 4.7 + rx * sg * 2.0, 11.0, fz * 4.7 + rz * sg * 2.0), 0.85, "eye"))
        # horns: up and out from the sides of the head, hooking forward toward the aim (6b: back-curled horns stacked into one spike
        # in the side views; hooked forward, the near and far horn separate and point where it shoots)
        # (6d: up and back from the top of the head, thick at the root: a demon's profile, not a crest hooking forward)
        h0 = (rx * sg * 3.4 - fx * 0.6, 13.4, rz * sg * 3.4 - fz * 0.6)
        h1 = (rx * sg * 4.2 - fx * 1.4, 15.6, rz * sg * 4.2 - fz * 1.4)
        h2 = (rx * sg * 4.6 - fx * 3.0, 17.2, rz * sg * 4.6 - fz * 3.0)
        h3 = (rx * sg * 4.4 - fx * 4.8, 17.8, rz * sg * 4.4 - fz * 4.8)
        P += taper([h0, h1, h2, h3], 1.6, 0.6, "horn")
    if aim == 0:
        for sg in (-1, 1):
            P.append(cyl((sg * 5.6, 9.2, 0), 1.6, 1.2, 0, "lid", sides=8))
            P.append(cyl((sg * 6.25, 9.2, 0), 1.0, 0.2, 0, "maw"))
    return P


def lantern(glow):
    """Soul Lantern (yours): iron foot and post, a caged head with a ghost-light core (the figures' ghost ramp); the wind-up lights the
    core with your warn ramp."""
    P = [cyl((0, 1.2, 0), 4.6, 2.4, 1, "iron", sides=8), cyl((0, 6.0, 0), 1.2, 8.0, 1, "iron", sides=6)]
    P.append(box((0, 10.6, 0), (7.0, 2.0, 7.0), "steel"))
    P.append(ball((0, 15.0, 0), (3.4, 3.8, 3.4), "core"))
    for dx, dz in ((-1, 1), (1, 1), (-1, -1), (1, -1)):
        P.append(box((dx * 3.1, 15.0, dz * 3.1), (1.0, 8.0, 1.0), "iron"))
    P.append(box((0, 19.6, 0), (7.4, 2.0, 7.4), "steel"))
    P.append(cyl((0, 20.8, 0), 1.6, 1.4, 1, "iron", sides=6))
    return P


def plate(c, inside, z, mat):
    """A flat face standing at depth z (normal toward the camera): inside(u, v) on x / y about c says where it is solid. For a blade:
    its outline is drawn by a rule instead of by stacked balls (round 12: the saw's ball teeth were 14.6% isolated)."""
    c = np.array(c, float)
    def hit(o, d):
        t = (z - o[:, 2]) / d[:, 2]; p = o + d * t[:, None]
        ok = inside(p[:, 0] - c[0], p[:, 1] - c[1])
        n = np.zeros_like(p); n[:, 2] = 1
        return np.where(ok, t, np.inf), n
    return hit, mat


def laser(d):
    """Laser Tripwire emitter (Tech): iron plinth, a steel housing on a waist, a louvred teal panel, a cooling slab and a sight on top,
    a barrel toward the beam ending in an iron lens ring round the red lens
    (d: 0 E, 1 S, 2 W, 3 N, the game's DX / DY). Round 7a: the flat lens disc vanished edge-on. Round 12 (weak spot "a bit plain"):
    louvres, lens ring and cooling slab added, 18 -> 20 px tall."""
    fx, fz = ((1, 0), (0, 1), (-1, 0), (0, -1))[d]; rx, rz = -fz, fx
    P = [cyl((0, 1.4, 0), 6.4, 2.8, 1, "iron", sides=8), box((0, 3.6, 0), (6.0, 2.0, 6.0), "iron"), box((0, 9.4, 0), (9.0, 9.8, 9.0), "steel")]
    # (12b: only the face toward the camera carries the louvred panel: the side panels showed as 1 px dark teal slivers)
    if fz != 1:
        P.append(box((0, 9.2, 4.55), (6.0, 7.0, 0.4), "teal"))
        for y in (7.4, 10.6):
            P.append(box((0, y, 4.9), (6.0, 1.1, 0.4), "iron"))
    axis = 0 if fx else 2
    # barrel, lens ring (iron, wider than the barrel), the lens ball past it
    P.append(cyl((fx * 5.6, 9.6, fz * 5.6), 2.6, 2.6, axis, "steel", sides=8))
    P.append(cyl((fx * 7.2, 9.6, fz * 7.2), 3.5, 1.4, axis, "iron", sides=8))
    P.append(ball((fx * 7.8, 9.6, fz * 7.8), 2.2, "lensC"))
    # top: a cooling slab with the red sight lamp at the aim's end (12b: two fins made horns from the front); the cable down the back
    # shows in the side views only (from behind it broke up the panel)
    P.append(box((-fx * 1.0, 14.9, -fz * 1.0), ((6.4 if fx else (5.0 if fz < 0 else 3.0)), 1.6, (5.0 if fx else 6.4)), "iron"))
    P.append(ball((fx * 3.2, 15.2, fz * 3.2), 1.5, "lensC"))
    return P


def tesla(charging):
    """Tesla Coil (Tech): iron base, three copper coil rings on a steel rod, a teal orb on top that lights up while charging. Round 12:
    the collar under the orb in iron (14 -> 13 colours or fewer)."""
    P = [cyl((0, 1.4, 0), 5.8, 2.8, 1, "iron", sides=8), cyl((0, 9.0, 0), 1.4, 13.0, 1, "iron", sides=6)]
    for i, y in enumerate((5.0, 8.4, 11.8)):
        P.append(cyl((0, y, 0), 4.2 - i * 0.6, 2.2, 1, "copper", sides=10))
    P.append(cyl((0, 15.2, 0), 2.6, 1.0, 1, "iron", sides=8))
    P.append(ball((0, 18.6, 0), 3.3, "orb"))
    return P


def saw(frame):
    """Saw Rail blade (Tech): a steel disc standing in its rail slot, eight big raked teeth (round 12: twelve small ball teeth were 14.6%
    isolated), a sunk ring, a teal hub with an iron bolt; frame 1 turns the teeth half a step."""
    P = [box((0, 0.6, 0), (12.0, 1.2, 3.0), "iron")]
    N, R0, R1 = 8, 6.6, 9.2
    def teeth(u, v):
        r = np.hypot(u, v); k = (np.arctan2(v, u) / (2 * math.pi) * N + 0.5 * frame) % 1.0
        return r <= R0 + (R1 - R0) * np.clip((1 - k) * 1.15, 0, 1)   # raked: straight back, sloped front
    P.append(plate((0, 9.6, 0), teeth, 0.0, "steelB"))
    P.append(plate((0, 9.6, 0), lambda u, v: (np.hypot(u, v) <= 5.2), 0.4, "steelS"))
    P.append(plate((0, 9.6, 0), lambda u, v: (np.hypot(u, v) <= 4.2), 0.6, "steelB"))
    P.append(cyl((0, 9.6, 0.9), 2.6, 0.4, 2, "teal", sides=8))
    P.append(cyl((0, 9.6, 1.2), 1.0, 0.4, 2, "iron", sides=6))
    return P


def side_map(owner, glow):
    def f(mat):
        if mat == "body": return ("warnY" if owner == "yours" else "warnH") if glow else ("crimson" if owner == "yours" else "gold")
        if mat == "port": return "glowY" if owner == "yours" else "glowH"
        if mat == "core": return "soulW" if glow else "soul"
        if mat == "lid": return "iron"
        if mat == "lensC": return "lens"
        if mat == "orb": return "glowT" if glow else "teal"
        if mat == "horn": return "bone" if owner == "yours" else "ivory"
        if mat == "maw": return ("glowY" if owner == "yours" else "glowH") if glow else ("mawY" if owner == "yours" else "mawH")
        if mat == "eye": return ("glowY" if owner == "yours" else "glowH") if glow else ("eyeY" if owner == "yours" else "eyeH")
        return mat
    return f


def measure(img):
    m = img[:, :, 3] > 0; ys, xs = np.nonzero(m)
    key = img[:, :, 0].astype(int) * 65536 + img[:, :, 1].astype(int) * 256 + img[:, :, 2]
    iso = sum(1 for y, x in zip(ys, xs) if not any(0 <= x + dx < m.shape[1] and 0 <= y + dy < m.shape[0] and m[y + dy, x + dx] and key[y + dy, x + dx] == key[y, x] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))))
    runs = []
    for y in range(m.shape[0]):
        x = 0
        while x < m.shape[1]:
            if not m[y, x]: x += 1; continue
            k = x
            while k + 1 < m.shape[1] and m[y, k + 1] and key[y, k + 1] == key[y, x]: k += 1
            runs.append(k - x + 1); x = k + 1
    return {"height": int(ys.max() - ys.min() + 1), "width": int(xs.max() - xs.min() + 1), "colours": int(len(np.unique(key[m]))), "isolated": round(100 * iso / len(ys), 1), "run": round(float(np.mean(runs)), 2)}


def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    S = {}
    for owner in ("yours", "hero"):
        for aim in range(5):
            for g in (0, 1):
                S["tur_%s_%d_%d" % (owner, aim, g)] = render(turret(owner, aim, g), side_map(owner, g), OUTLINE[owner])
    # hand fix from klad check (2026-12-09): the side barrels showed a 1 px tone band along the barrel ("banding 22,17"); per barrel column
    # (outside the body) the steel pixels top-down become lit, lit, then base: the highlight is one 2 px shape on the light side
    lit, base, sh = hexrgb(RAMP["steel"][3]), hexrgb(RAMP["steel"][2]), hexrgb(RAMP["steel"][1])
    steel = [hexrgb(c) for c in RAMP["steel"]]
    for k, im in S.items():
        aim = int(k.split("_")[2])
        cols = range(22, 32) if aim == 1 else (range(0, 10) if aim == 3 else ())
        for x in cols:
            ys = [y for y in range(CONFIG["H"]) if [int(v) for v in im[y, x, :3]] in steel and im[y, x, 3]]
            for n, y in enumerate(ys):
                im[y, x, :3] = lit if n < 2 else base
    # round 5 hand clean-up from klad check (pixels by colour and place, same on every turret):
    # foot: the steel ring's base row under its lit row joins the lit row (one 2 px shape, not a 1 px band); the foot's lit top row keeps
    # only its left half (a highlight on the light side, not a band across the whole foot)
    # barrel: the outline pixel where the barrel's top / bottom outline meets the body's (an L, "doubled corner") takes the barrel's
    # neighbouring tone, so the outline steps diagonally
    C_ = {k: hexrgb(v) for k, v in (("slit", RAMP["steel"][3]), ("sb", RAMP["steel"][2]), ("il", RAMP["iron"][3]), ("ib", RAMP["iron"][2]))}
    for k, im in S.items():
        cx = CONFIG["W"] // 2
        for y in range(24, CONFIG["H"]):
            for x in range(CONFIG["W"]):
                px_ = [int(v) for v in im[y, x, :3]]
                if px_ == C_["sb"] and [int(v) for v in im[y - 1, x, :3]] == C_["slit"]:
                    im[y, x, :3] = C_["slit"]
                if px_ == C_["il"] and x > cx and [int(v) for v in im[y - 1, x, :3]] != C_["il"]:
                    im[y, x, :3] = C_["ib"]
        aim = int(k.split("_")[2])
        if aim in (1, 3):
            oc = hexrgb(OUTLINE[k.split("_")[1]])
            for y in range(1, CONFIG["H"] - 1):
                for x in range(1, CONFIG["W"] - 1):
                    if [int(v) for v in im[y, x, :3]] != oc: continue
                    sx = 1 if aim == 1 else -1
                    hor = [int(v) for v in im[y, x + sx, :3]] == oc and im[y, x + sx, 3]
                    ver_up = [int(v) for v in im[y - 1, x, :3]] == oc and im[y - 1, x, 3]
                    ver_dn = [int(v) for v in im[y + 1, x, :3]] == oc and im[y + 1, x, 3]
                    inner = im[y, x - sx, 3] > 0 and [int(v) for v in im[y, x - sx, :3]] != oc
                    if hor and (ver_up != ver_dn) and inner:
                        im[y, x, :3] = im[y + (1 if ver_up else -1), x + sx, :3] if im[y + (1 if ver_up else -1), x + sx, 3] else im[y, x - sx, :3]
    for g in (0, 1):
        S["lantern%d" % g] = render(lantern(g), side_map("yours", g), OUTLINE["yours"])
        S["tesla%d" % g] = render(tesla(g), side_map("yours", g), OUTLINE["yours"])
        S["saw%d" % g] = render(saw(g), side_map("yours", 0), OUTLINE["yours"])
    for d in range(4):
        S["laser%d" % d] = render(laser(d), side_map("yours", 0), OUTLINE["yours"])
    keys = list(S); W, H = CONFIG["W"], CONFIG["H"]
    atlas = np.zeros((((len(keys) + 9) // 10) * H, 10 * W, 4), np.uint8); idx = {}
    for i, k in enumerate(keys):
        x, y = (i % 10) * W, (i // 10) * H; atlas[y:y + H, x:x + W] = S[k]; idx[k] = [x, y, W, H, CONFIG["GROUND"]]
    Image.fromarray(atlas).save(os.path.join(out, "traps32.png")); json.dump(idx, open(os.path.join(out, "traps32.json"), "w"))
    T = CONFIG["TARGET"]
    for k in ("tur_yours_1_0", "tur_yours_1_1", "tur_yours_0_0", "tur_hero_2_0", "lantern0", "lantern1", "laser0", "laser1", "laser2", "laser3", "tesla0", "tesla1", "saw0", "saw1"):
        r = measure(S[k]); flags = []
        for f in ("height", "colours", "isolated", "run"):
            lo, hi = T[f]; flags.append("%s %s %s" % (f, r[f], "in range" if lo <= r[f] <= hi else "off (%s-%s)" % (lo, hi)))
        print(k, "| ".join(flags))


if __name__ == "__main__":
    main()

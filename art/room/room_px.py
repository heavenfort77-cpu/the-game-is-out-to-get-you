# Room art (art pass B, audit items 2, 3, 6, 8; owner 2026-12-09 "redo all cheap item", 19:52 "ask yourself": the team judges): walls,
# floor props, exit gate, throne room floor. Pixel art at the game's own size (16 px tiles), key light upper left, the style study's tile
# rules (few colours, long runs), no anti-aliasing. Run: python3 room_px.py <out dir> -> room.png + room.json, gates.
# Walls (item 2): one flat brick texture as bright far from the path as beside it. Now three tiers by distance from the floor, darkening
#   drawn into the tiles (owner 16:20: no baked light): tier 0 (touches the floor) = dressed stone, 48 x 48 seamless field (9 positions) x
#   16 neighbour masks; tier 1 = the same stones in shade; tier 2 = raw rock, nearly black. The tone steps fall on stone edges.
# Props (item 3): bones, skulls, rubble, chains, broken ranger gear, stains: floor decals in muted tones, drawn once in the room layer.
# Gate (item 6): 16 x 48 (one tile above and below the 2-tile door): stone piers, gold caps, a horned keystone, stairs going down,
#   the green (open) or red (shut, portcullis) light kept as the cue.
# Throne floor (item 8): concentric bands that follow his spike rings (ring k = distance from the wall): polished slab, crimson carpet,
#   gold inlay where a band meets the next; each tile keeps its four spike holes (they are the ring trap's sockets).
import json, math, os, sys
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
CONFIG = {
    # tile, field size in tiles (seamless wall and rock fields)
    "T": 16, "FN": 3,
    # tier 0 stones: base tones (picked per stone), lit top edge, seam, crack, rim lit (edge toward the key light), rim shade
    "T0": {"base": ["#362c42", "#3b3048", "#31283c"], "lit": "#44384f", "seam": "#241c2e", "crack": "#1b1523", "rim": "#5c4e70", "shade": "#1e1826"},
    # tier 1: the same stones this share darker toward the far colour; tier 2: raw rock tones (lit edge, face, gap)
    "T1_K": 0.52, "FAR": "#0d0a12", "T2": {"lit": "#1f1928", "face": ["#15111c", "#120e18", "#171320"], "gap": "#0b080f"},
    # front face (5 px): lip, brick face, joint, foot, contact line
    "FRONT_H": 5, "FRONT": {"lip": "#4d4160", "face": "#2a2335", "face2": "#241d2e", "joint": "#16111c", "foot": "#16111c", "contact": "#0c0910"},
    # bone ramp for props (outline, shade, base, lit): dim, so nothing on the floor competes with a trap
    "BONE": ["#120e18", "#3e3540", "#655a5a", "#8f8278"], "RUB": ["#0f0b14", "#2b2337", "#3d3249", "#574a66"], "IRON": ["#0f0b14", "#2e2430", "#4a3a4c", "#6e5a72"],
    "STAIN": ["#1c0f16", "#25121a"], "GOLD": ["#5a3418", "#a86a28", "#f0b848", "#ffe08a"],
    # dim ranger colours for broken helmets (Blue, Yellow, Pink): shade, base
    "HELM": [["#131f3a", "#22396a"], ["#33280f", "#5e4c1a"], ["#331426", "#5e2844"]],
    # gate: opening steps open (near to deep) and shut, tread edges
    "OPEN": ["#5ee08a", "#2f8a52", "#1c4a30", "#0e2418", "#081410"], "OPEN_EDGE": "#b8ffd0",
    "SHUT": ["#6e3a32", "#4a2a2a", "#2e1a1c", "#1a0e12", "#0f080b"], "SHUT_EDGE": "#8a4a3c",
    # throne floor: slab (seam, shade, base, lit), carpet (shade, base, thread, lit), gold inlay (dark, base), hole
    "SLAB": [["#0c0910", "#15101b", "#1c1624", "#2b2235"], ["#0e0a13", "#1c1524", "#251c2e", "#352943"]], "CARPET": ["#2a0a14", "#450f1c", "#541524"], "INLAY": ["#54391a", "#a8782a"], "HOLE": "#07050a",
}
# ==================================================
T, FN = CONFIG["T"], CONFIG["FN"]; N = T * FN


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def mix(a, b, k): return "#%02x%02x%02x" % tuple(int(round(x + (y - x) * k)) for x, y in zip(rgb(a), rgb(b)))


def blank(w=T, h=T): return np.zeros((h, w, 4), np.uint8)


def put(a, x, y, h):
    if 0 <= y < a.shape[0] and 0 <= x < a.shape[1]: a[y, x, :3] = rgb(h); a[y, x, 3] = 255


def grid(rows, pal, ox=0, oy=0, a=None):
    a = blank() if a is None else a
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in pal: put(a, ox + x, oy + y, pal[ch])
    return a


# ---------------- walls ----------------
def stone_field():
    """48 x 48 wrapped dressed stone: six 8 px courses, stones 8-16 px wide in three close tones, a lit top-left edge, dark seams, a few
    cracks, chipped corners and one skull niche."""
    C = CONFIG["T0"]; rng = np.random.default_rng(7); f = np.full((N, N), "", object)
    tones = {}
    for cy in range(6):
        ws = [[12, 8, 16, 12], [16, 10, 14, 8], [10, 14, 8, 16], [8, 16, 12, 12], [14, 10, 8, 16], [12, 12, 14, 10]][cy]
        x0 = [0, 5, 10, 3, 8, 13][cy]
        for wi, w in enumerate(ws):
            base = C["base"][int(rng.choice([0, 0, 0, 1, 1, 2]))]; lit = rng.random() < 0.6; ll = int(w * rng.uniform(0.35, 0.75))
            for dx in range(w):
                for dy in range(8):
                    x, y = (x0 + dx) % N, cy * 8 + dy
                    c = base
                    if dy == 7 or dx == w - 1: c = C["seam"]
                    elif dy == 0 and lit and 1 <= dx < ll: c = C["lit"]
                    elif dx == 0 and lit and dy in (1, 2): c = C["lit"]
                    f[y, x] = c
            r = rng.random()
            if r < 0.09:      # crack: a stepped line down from the top
                cx = int(rng.integers(3, max(4, w - 4)))
                for k, (ddx, ddy) in enumerate(((0, 0), (0, 1), (1, 2), (1, 3), (2, 4))): f[cy * 8 + ddy, (x0 + cx + ddx) % N] = C["crack"]
            elif r < 0.26:     # chipped lower corner
                for ddx, ddy in ((w - 2, 6), (w - 3, 6), (w - 2, 5)): f[cy * 8 + ddy, (x0 + ddx) % N] = C["seam"]
            x0 += w
    return f


def rock_field():
    """48 x 48 wrapped raw rock: rounded boulders (nearest-point cells), each with a lit upper-left edge and black gaps."""
    C = CONFIG["T2"]; rng = np.random.default_rng(21); pts = []
    for gy in range(4):
        for gx in range(4): pts.append((gx * 12 + rng.uniform(2, 10), gy * 12 + rng.uniform(2, 10), int(rng.integers(0, 3))))
    f = np.full((N, N), "", object); own = np.zeros((N, N), int); gap = np.zeros((N, N), bool)
    for y in range(N):
        for x in range(N):
            ds = sorted((math.hypot((x + .5 - px + N / 2) % N - N / 2, ((y + .5 - py + N / 2) % N - N / 2) * 1.2), i) for i, (px, py, _) in enumerate(pts))
            own[y, x] = ds[0][1]; gap[y, x] = ds[1][0] - ds[0][0] < 1.3
    for y in range(N):
        for x in range(N):
            if gap[y, x]: f[y, x] = C["gap"]; continue
            up, lf = gap[(y - 1) % N, x], gap[y, (x - 1) % N]
            f[y, x] = C["lit"] if up and lf or (up and (x % 5) < 3) else C["face"][pts[own[y, x]][2]]
    return f


STONE, ROCK = stone_field(), rock_field()


def wall0(p, mask):
    """Tier 0 wall tile at field position p (column % 3 + 3 * (row % 3)) with neighbour mask N1 E2 S4 W8 (set = wall)."""
    C, F = CONFIG["T0"], CONFIG["FRONT"]; n, e, s, w = [(mask >> k) & 1 for k in range(4)]; ox, oy = (p % FN) * T, (p // FN) * T
    a = blank(); fh = 0 if s else CONFIG["FRONT_H"]; top = T - fh
    for y in range(top):
        for x in range(T): put(a, x, y, STONE[oy + y, ox + x])
    if not n:
        for x in range(T): put(a, x, 0, C["rim"]); put(a, x, 1, C["seam"] if False else STONE[oy + 1, ox + x])
    if not w:
        for y in range(top): put(a, 0, y, C["rim"])
    if not e:
        for y in range(top): put(a, T - 1, y, C["shade"])
    if fh:
        for x in range(T):
            wx = ox + x; alt = ((wx + 3) // 8) % 2
            put(a, x, top, F["lip"])
            for y in (top + 1, top + 2): put(a, x, y, F["joint"] if (wx + 3) % 8 == 7 else (F["face2"] if alt else F["face"]))
            put(a, x, top + 3, F["foot"]); put(a, x, top + 4, F["contact"])
        if not e:
            for y in range(top, T): put(a, T - 1, y, F["contact"] if y == T - 1 else F["joint"])
        if not w: put(a, 0, top, C["rim"])
    return a


def far_tile(p, tier):
    ox, oy = (p % FN) * T, (p // FN) * T; a = blank()
    for y in range(T):
        for x in range(T): put(a, x, y, mix(STONE[oy + y, ox + x], CONFIG["FAR"], CONFIG["T1_K"]) if tier == 1 else ROCK[oy + y, ox + x])
    return a


# ---------------- floor props (16 x 16 decals) ----------------
def props():
    O, S, B, L = CONFIG["BONE"]; b = {"o": O, "s": S, "b": B, "l": L}
    Q, r1, r2, r3 = CONFIG["RUB"]; rb = {"o": Q, "1": r1, "2": r2, "3": r3}
    I = CONFIG["IRON"]; ir = {"o": I[0], "1": I[1], "2": I[2], "3": I[3]}
    st = {"d": CONFIG["STAIN"][0], "e": CONFIG["STAIN"][1]}
    P = {}
    P["skull"] = grid(["....oooo....", "..oollbboo..", ".ollbbbbbso.", ".olbbbbbbso.", ".oboosboosso", ".oboosboosso", ".oobbosbbso.", "..oobbbbso..", "...obsbso...", "...oooooo..."], b, 2, 3)
    P["bones"] = grid(["..............", ".oo......oo...", "olbo....olbo..", "obbloooobbso..", ".oobbbbbso....", "..osbbsoo..oo.", ".olboosboooblo", "olbo..osbbbbso", "obso...oooosbo", ".oo.......oso."], b, 1, 3)
    P["rubble"] = grid(["....ooo.......", "...o332o..oo..", "..o32211oo32o.", "..o22211oo21o.", ".oo211ooo.oo..", "o32oooo32o....", "o21o..o211o...", ".oo....ooo...."], rb, 1, 5)
    P["rubble2"] = grid(["..oo..........", ".o32o...ooo...", ".o21o..o322o..", "..oo..o32211o.", "......o22111o.", "..oo...o111o..", ".o32o...ooo...", "..oo.........."], rb, 1, 4)
    P["chain"] = grid(["ooo...........", "o3oooo........", "o2o23oooo.....", "oo2oo2o3oooo..", "..oooo2oo23oo.", ".....oooo2oo3o", "........ooooo2", "...........ooo"], ir, 1, 4)
    P["stain"] = grid(["....dd........", "..ddeedd...d..", ".ddeeeeddd....", ".deeeeeeedd...", "ddeeeeeeeed.d.", ".ddeeeeedd....", "...ddeedd..dd.", ".....dd......."], st, 1, 4)
    for i, (dk, md) in enumerate(CONFIG["HELM"]):
        h = {"o": "#120d17", "d": dk, "m": md, "v": "#07050a", "x": mix(md, "#ffffff", 0.18)}
        P["helm%d" % i] = grid(["...ooooo...", "..oxmmmdo..", ".oxmmmmmdo.", ".ommmmmmdo.", ".ovvvvvvvo.", ".omvvvvvdo.", "..ommo.ddo.", "..oooo.ooo."], h, 3, 4)
    P["sword"] = grid(["..........oo..", ".........o3o..", "........o3o...", ".......o3o....", "..o...o3o.....", "..oo.o3o......", "...oo3o.......", "...ogo........", "..ogooo.......", "..oo.........."], {"o": I[0], "3": I[3], "g": CONFIG["GOLD"][0]}, 1, 3)
    # cracked slab: two branching cracks with a lit lip on the upper-left side
    D, Lt = "#0c0910", "#2b2337"
    P["crackA"] = grid(["L...............", "DL..............", ".DL.....L.......", "..DDL..LD.......", "....DLLD........", ".....DDL........", "......DDL.......", "......D.DDL.....", ".....LD...DDL...", "....LD......DDL.", "....D.........D."], {"D": D, "L": Lt}, 0, 2)
    P["crackB"] = grid(["........LD......", "........D.......", ".......LD.......", "......LD........", "..LLLLDD........", ".LDDDD.DL.......", "LD......DL......", "D........DDLL...", "...........DDL..", ".............DL.", "..............D."], {"D": D, "L": Lt}, 0, 3)
    return P


def wall_props():
    """Decals on the top of tier 0 walls (drawn over the stone, middle of the tile): a skull niche, a ring with a chain, claw marks."""
    O, S, B, L = CONFIG["BONE"]; I = CONFIG["IRON"]; P = {}
    P["w_skull"] = grid(["..oooooo..", ".ovvvvvvo.", ".ovlbbsvo.", ".olbbbbso.", ".oboboosvo", ".obbobbso.", ".ovbsbsvo.", ".oovvvvoo."], {"o": "#1b1523", "v": "#120e18", "s": S, "b": B, "l": L}, 3, 1)
    P["w_ring"] = grid(["...11...", "..1331..", "..3..1..", ".3....1.", ".2....1.", "..2..1..", "...21..."], {"1": I[1], "2": I[2], "3": I[3]}, 4, 1)
    P["w_claw"] = grid(["..o...o...o.", "..o...o..oo.", ".ol..oo..ol.", ".o...ol.oo..", "oo..oo..ol..", "ol..ol......"], {"o": "#1b1523", "l": "#44384f"}, 2, 2)
    return P


# ---------------- gate (16 x 48) ----------------
def gate(open_):
    """The exit in the right wall, from the same 3/4 camera: an upper pier with its gold cap and a horned skull keystone, the stairs
    between, a lower pier. The stairs step down to the right (near tread brightest); shut = a portcullis across them and the red light."""
    C = CONFIG["T0"]; ramp, edge = (CONFIG["OPEN"], CONFIG["OPEN_EDGE"]) if open_ else (CONFIG["SHUT"], CONFIG["SHUT_EDGE"])
    G = CONFIG["GOLD"]; a = blank(T, 48)
    st = {"o": "#120d17", "s": "#2a2235", "b": "#4a3d58", "l": "#6e5f80", "g": G[1], "G": G[2], "h": "#8a7a64", "H": "#d8ccb0"}
    # upper pier rows 0-15: block, gold cap row, horned keystone over the opening
    for y in range(2, 14):
        for x in range(T): put(a, x, y, st["l"] if x == 1 or y == 2 else (st["o"] if x == 0 or y == 13 else (st["s"] if x > 12 or y > 10 else st["b"])))
    for x in range(T): put(a, x, 8, "#2a2235" if x else st["o"])
    for x in range(0, T): put(a, x, 0, st["o"]); put(a, x, 1, G[2] if x < 11 else G[1]) if x else put(a, x, 1, st["o"])
    grid(["H..........H", "hH........Hh", ".hH.oooo.Hh.", "..hoHHHhoh..", "...oHooho...", "...ohHhho...", "....oooo...."], {"H": st["H"], "h": st["h"], "o": st["o"]}, 2, 5, a)
    # opening rows 14-33: four treads narrowing to the right between dark side walls (a stairwell going down, not a striped slab); the
    # near tread brightest, each with a lit near edge and a dark riser
    for y in range(14, 34):
        for x in range(T):
            k = min(x // 4, 3); top, bot = 15 + k * 2, 33 - k * 2
            if y < top or y > bot: c = "#0c0910" if y == 14 or k == 0 else ("#15101b" if y < top else "#1e1826")
            elif x % 4 == 0: c = edge if k == 0 else ramp[k - 1]
            elif x % 4 == 3: c = ramp[min(k + 1, 4)]
            else: c = ramp[k]
            put(a, x, y, c)
    if not open_:
        I = [CONFIG["IRON"][3], CONFIG["IRON"][2]]
        for x0 in (1, 6, 11):
            for y in range(14, 34): put(a, x0, y, I[0]); put(a, x0 + 1, y, I[1])
        for y in (18, 24, 30):
            for x in range(1, 13): put(a, x, y, I[0]); put(a, x, y + 1, "#120d17")
    # lower pier rows 34-47: cap, block, foot
    for x in range(T):
        put(a, x, 34, st["o"] if x == 0 else (G[2] if x < 11 else G[1])); put(a, x, 35, st["o"] if x == 0 else G[1])
    for y in range(36, 46):
        for x in range(T): put(a, x, y, st["o"] if x == 0 else (st["l"] if x == 1 or y == 36 else (st["s"] if x > 12 or y > 43 else st["b"])))
    for x in range(T): put(a, x, 41, st["s"] if x else st["o"]); put(a, x, 46, "#16111c"); put(a, x, 47, "#0c0910")
    # a lamp gem on the lower pier in the door's colour (the cue twice)
    gem = {"o": st["o"], "1": ramp[0], "2": ramp[1], "3": edge}
    grid([".oo.", "o31o", "o12o", ".oo."], gem, 6, 37, a)
    return a


# ---------------- throne floor ----------------
def throne(par, em, v, holes=True):
    """One throne room tile (the approved throne room's dark slabs, crimson runner and gold trim, quiet enough for his gold tells). par 0 / 1
    = the ring band's two slab tones (they mark his spike rings), 2 = the crimson runner from the door; em N1 E2 S4 W8 = sides where the
    next band (or the runner's edge) begins: an inlaid line, dim on slabs, gold on the runner. v = wear. Four spike holes only on the
    tiles his rings reach (holes): the bare middle is where the rings cannot hit."""
    S, K, G = CONFIG["SLAB"][par == 1], CONFIG["CARPET"], CONFIG["INLAY"]; a = blank()
    for y in range(T):
        for x in range(T):
            if par < 2:
                c = S[2]
                if y == T - 1 or x == T - 1: c = S[0]
                elif (y == 0 and x < 11) or (x == 0 and y < 11): c = S[3]
                elif y == T - 2 or x == T - 2: c = S[1]
            else:
                c = K[2] if (x + 2 * y) % 16 == 0 else K[1]
            put(a, x, y, c)
    if v and par < 2:
        for x, y in ((2, 8), (3, 9), (3, 10), (4, 11), (8, 2), (9, 3)): put(a, x, y, S[0])
    n, e, s, w = [(em >> k) & 1 for k in range(4)]
    ln = G[0] if par < 2 else G[1]
    for k in range(T):
        if n: put(a, k, 0, ln)
        if w: put(a, 0, k, ln)
        if s: put(a, k, T - 1, ln)
        if e: put(a, T - 1, k, ln)
        if par == 2 and s: put(a, k, T - 2, K[0])
        if par == 2 and n: put(a, k, 1, K[0])
    for hx, hy in ((4, 4), (10, 4), (4, 10), (10, 10)) if holes else ():
        for dx in (0, 1):
            for dy in (0, 1): put(a, hx + dx, hy + dy, CONFIG["HOLE"])
        for dx in (0, 1): put(a, hx + dx, hy + 2, K[2] if par == 2 else S[3])
    return a


def banner():
    """Throne room wall banner, 16 x 16 on the top wall's face: crimson cloth, gold rod, her horns."""
    K = ["#3a0a14", "#6e1422", "#9a2434", "#c0283a"]; G = CONFIG["GOLD"]; a = blank()
    for x in range(2, 14): put(a, x, 1, G[2]); put(a, x, 2, G[1])
    for y in range(3, 15):
        for x in range(3, 13):
            if y == 14 and x in (5, 6, 9, 10) or y == 13 and x in (): continue
            put(a, x, y, K[0] if x == 12 or y >= 13 else (K[2] if x in (3, 4) else K[1]))
    grid(["G....G", "gG..Gg", ".gGGg.", "..gg.."], {"G": G[2], "g": G[1]}, 5, 6, a)
    return a


def torch():
    """Throne room wall torch, 16 x 16: an iron cup and a flame."""
    I = CONFIG["IRON"]; a = blank()
    grid([".....r......", "....ror.....", "...roor.....", "...royor....", "..royyor....", "..rowwyr....", "...oyyo.....", "..iiiiii....", "...IiiI.....", "....Ii......", "....ii......", "...iIIi....."],
         {"r": "#b8441c", "o": "#ff7a3c", "y": "#ffc08a", "w": "#fff6ee", "i": I[2], "I": I[1]}, 3, 2, a)
    return a


# ---------------- atlas ----------------
def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); S = {}
    for p in range(FN * FN):
        for m in range(16): S["w0_%d_%02d" % (p, m)] = wall0(p, m)
        S["w1_%d" % p] = far_tile(p, 1); S["w2_%d" % p] = far_tile(p, 2)
    for k, im in props().items(): S["p_" + k] = im
    for k, im in wall_props().items(): S[k] = im
    S["gate_open"], S["gate_shut"] = gate(1), gate(0)
    for par in (0, 1, 2):
        for em in range(16):
            for v in (0, 1):
                S["th%d_%02d_%d" % (par, em, v)] = throne(par, em, v); S["tn%d_%02d_%d" % (par, em, v)] = throne(par, em, v, False)
    S["banner"], S["torch"] = banner(), torch()
    keys = sorted(S, key=lambda k: -S[k].shape[0]); W = 256; x = y = rh = 0; pos = {}
    for k in keys:
        h, w = S[k].shape[:2]
        if x + w > W: x, y, rh = 0, y + rh, 0
        pos[k] = (x, y); x += w; rh = max(rh, h)
    A = np.zeros((y + rh, W, 4), np.uint8); J = {}
    for k in S:
        px, py = pos[k]; h, w = S[k].shape[:2]; A[py:py + h, px:px + w] = S[k]; J[k] = [px, py, w, h]
    Image.fromarray(A).save(os.path.join(out, "room.png")); json.dump(J, open(os.path.join(out, "room.json"), "w"))
    fails = []
    for k, im in S.items():
        a = im[:, :, 3]; n = len({tuple(c) for c in im[a > 0][:, :3].tolist()})
        if ((a > 0) & (a < 255)).any(): fails.append(k + ": semi-transparent")
        cap = 20 if k.startswith("gate") else 14 if k.startswith("w0") or k.startswith("w1") else 9
        if n > cap: fails.append("%s: %d colours > %d" % (k, n, cap))
    print("room atlas", A.shape[1], "x", A.shape[0], len(S), "sprites; GATES:", "PASS" if not fails else "FAIL %d" % len(fails))
    for f in fails[:8]: print("  " + f)


if __name__ == "__main__": main()

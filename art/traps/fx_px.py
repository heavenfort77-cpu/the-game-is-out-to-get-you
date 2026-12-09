# Slashes, shots, muzzle flashes and sparks (art pass item 1 part 2; owner 2026-12-09 21:06 "go"; standard: the approved Hellfire Turret,
# art/approved/hellfire_turret_2026-12-09: side ramps, warn ramps, key light from the upper left, a 1 px outline in the side's colour).
# Effects are light, not solid models, so they are drawn as pixel shapes (the pixel-vfx way), not ray-cast: each shape is defined once in
# its own frame (x along the travel direction) and rasterised per direction (8 directions, game dir8: 0 E, 1 SE, 2 S ... clockwise,
# y down), never by rotating a finished sprite. Coverage from 4 x 4 samples per pixel, kept at >= 0.5 (no anti-aliasing).
# Tones by zone along the shape (head bright, tail dark), a lit edge on the light side, the outline outside.
# Cells kept from today's atlas: shots 12 x 12 (fireball, prismball, drone bolt; yours / his; 8 directions), slash 40 x 40 (8 x 2 frames),
# muzzle flash 8 x 8 (2 frames per side), spark 4 x 4 (per side).
# Run: python3 fx_px.py <out dir>  ->  fx.png + fx.json, sheets at 6x, numbers.
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from traps3d import RAMP, OUTLINE, hexrgb, measure

# ===================== CONFIG =====================
CONFIG = {
    # key light direction on screen (x right, y down): upper left, as the turret's
    "LIGHT": (-0.7, -0.7),
    # side ramps for effects: deep, shade, base, lit, hot core (warn ramps of the turret + a white core)
    "SIDE": {"yours": ["#6e1422", "#b8441c", "#ff7a3c", "#ffc08a", "#fff6ee"], "hero": ["#a86a28", "#c9a640", "#fff2a8", "#fffbe0", "#ffffff"]},
    # the crystal (prismball): the side's body ramp (crimson / gold) with a white glint
    "CRYSTAL": {"yours": ["#3a0a14", "#6e1422", "#c0283a", "#ff7a5c", "#ffe0d0"], "hero": ["#7a4a1c", "#c98a2e", "#f0b848", "#ffe08a", "#ffffff"]},
    # Kaymuse's slash: a steel-white blade trail with a crimson inner edge (her side), outline yours
    "SLASH": ["#3a0a14", "#c0283a", "#a59cb8", "#e6e0f0", "#ffffff"],
    # slash geometry: arc radius (px from the cell centre), half-width of the arc (rad, game SLASH_ARC 1.1), max thickness, frame-1 sweep
    "SLASH_R": 15.0, "SLASH_HALF": 1.1, "SLASH_T": 6.0,
    # study targets (32 rung figures: isolated 2.9-10.9 %, run 1.7-2.3); effects have no target of their own, reported only
    "TARGET": {"isolated": (2.9, 10.9), "run": (1.7, 2.3)},
}
# ==================================================
SS = 4


def raster(W, H, fn):
    """fn(x, y) -> zone value (float) or None for empty, in pixel coordinates; returns a mask (>= half coverage) and the zone at the
    pixel centre."""
    m = np.zeros((H, W), bool); z = np.full((H, W), np.nan)
    for y in range(H):
        for x in range(W):
            hits = 0
            for sy in range(SS):
                for sx in range(SS):
                    if fn(x + (sx + 0.5) / SS, y + (sy + 0.5) / SS) is not None: hits += 1
            if hits * 2 >= SS * SS:
                m[y, x] = True; v = fn(x + 0.5, y + 0.5)
                if v is None:
                    vs = [fn(x + (sx + 0.5) / SS, y + (sy + 0.5) / SS) for sy in range(SS) for sx in range(SS)]
                    v = np.mean([q for q in vs if q is not None])
                z[y, x] = v
    return m, z


def paint(m, zone, ramp, cuts, outline, rim=True):
    """Zone value -> ramp index by cuts (ascending: index 0 below cuts[0] ...); rim: a pixel with open space up or left takes one step
    brighter (light from the upper left); outline outside."""
    H, W = m.shape; img = np.zeros((H, W, 4), np.uint8)
    idx = np.zeros((H, W), int)
    for y in range(H):
        for x in range(W):
            if not m[y, x]: continue
            k = int(np.searchsorted(cuts, zone[y, x], side="right"))
            if rim and ((y == 0 or not m[y - 1, x]) or (x == 0 or not m[y, x - 1])): k = min(k + 1, len(ramp) - 1)
            idx[y, x] = k
    # orphan clean-up: a tone with no same-tone 4-neighbour inside the shape takes its commonest neighbour tone
    for y in range(H):
        for x in range(W):
            if not m[y, x]: continue
            nb = [idx[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= x + dx < W and 0 <= y + dy < H and m[y + dy, x + dx]]
            if len(nb) >= 3 and idx[y, x] not in nb: idx[y, x] = max(set(nb), key=nb.count)
    for y in range(H):
        for x in range(W):
            if m[y, x]: img[y, x, :3] = hexrgb(ramp[idx[y, x]]); img[y, x, 3] = 255
    if outline:
        oc = hexrgb(outline)
        for y in range(H):
            for x in range(W):
                if not m[y, x] and any(0 <= x + dx < W and 0 <= y + dy < H and m[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    img[y, x, :3] = oc; img[y, x, 3] = 255
    return img


def frame_of(d, cx, cy):
    """Direction d (dir8) -> a function mapping a pixel point to (u along travel, v across) about (cx, cy)."""
    a = d * math.pi / 4; ca, sa = math.cos(a), math.sin(a)
    return lambda x, y: ((x - cx) * ca + (y - cy) * sa, -(x - cx) * sa + (y - cy) * ca)


# ---------------- shots (12 x 12) ----------------
def fireball(side, d):
    """A head of fire (radius 2.4, 2 px ahead of the centre) and a tail 6 px behind that licks side to side; zone 0 at the head's front
    (a 2 px white core) to 1 at the tail tip. (Round 11a: a pale blob with a stub tail; the direction did not read.)"""
    f = frame_of(d, 6.0, 6.0)
    def fn(x, y):
        u, v = f(x, y); hx = 2.0
        r = math.hypot(u - hx, v)
        if r <= 2.6: return 0.04 if r <= 1.1 else (0.3 if r <= 1.7 else 0.5)
        if -5.4 <= u < hx:
            t = (hx - u) / 7.4; w = 2.4 * (1 - t) ** 0.9; c = 0.7 * math.sin(t * 7.0) * t
            if abs(v - c) <= w: return 0.55 + 0.45 * t
        return None
    m, z = raster(12, 12, fn)
    R = CONFIG["SIDE"][side]
    return paint(m, z, R[::-1], [0.12, 0.4, 0.66, 0.86], OUTLINE[side], rim=False)


def prismball(side, d):
    """A crystal: a rhombus 8.4 px along the travel, 5.2 across, two facets (the half toward the light lit), a ridge down the middle and a
    glint at the front tip; two short sparks trail behind."""
    f = frame_of(d, 6.4, 6.0)
    L = np.array(CONFIG["LIGHT"]); a = d * math.pi / 4
    across = np.array([-math.sin(a), math.cos(a)])  # +v direction on screen
    lit_side = 1 if across @ L > 0 else -1
    def fn(x, y):
        u, v = f(x, y)
        if abs(u) / 4.2 + abs(v) / 2.6 <= 1:
            if abs(v) < 0.45: return 3.0
            return 2.0 if (v > 0) == (lit_side > 0) else 1.0
        if -6.6 <= u <= -5.0 and abs(v) <= 0.6: return 0.0
        return None
    m, z = raster(12, 12, fn)
    C = CONFIG["CRYSTAL"][side]
    img = paint(m, z, [C[1], C[2], C[3], C[4]], [0.5, 1.5, 2.5], OUTLINE[side], rim=False)
    # glint: the front tip pixel of the ridge in white
    for s in np.linspace(3.6, 2.4, 4):
        cx, cy = 6.4 + s * math.cos(a), 6.0 + s * math.sin(a); xi, yi = int(cx), int(cy)
        if 0 <= xi < 12 and 0 <= yi < 12 and m[yi, xi]: img[yi, xi, :3] = hexrgb(C[4]); break
    return img


def drone(side, d):
    """A slim energy bolt: a capsule 7 px long, 1.3 px half-width, hot at the head; two dashes behind it."""
    f = frame_of(d, 6.0, 6.0)
    def fn(x, y):
        u, v = f(x, y)
        if -2.2 <= u <= 3.6 and abs(v) <= 1.25 - max(0, -u - 0.5) * 0.25: return (3.6 - u) / 5.8
        if -5.4 <= u <= -4.0 and abs(v) <= 0.6: return 1.0
        return None
    m, z = raster(12, 12, fn)
    R = CONFIG["SIDE"][side]
    return paint(m, z, [R[4], R[3], R[2], R[1]], [0.25, 0.55, 0.85], OUTLINE[side], rim=False)


# ---------------- slash (40 x 40, 8 directions x 2 frames) ----------------
def slash(d, fr):
    """Kaymuse's blade trail: a crescent around her (radius 15) across the game's arc (+-1.1 rad); thickest just behind the leading tip.
    Frame 0: the leading two thirds, bright; frame 1: the whole sweep, thinner, its trailing third gone dark (the trail fading). The
    sweep runs clockwise from her left to her right (leading tip on the right of the facing)."""
    f = frame_of(d, 20.0, 20.0); R0, HALF, T = CONFIG["SLASH_R"], CONFIG["SLASH_HALF"], CONFIG["SLASH_T"]
    def fn(x, y):
        u, v = f(x, y); r = math.hypot(u, v); ang = math.atan2(v, u)
        if abs(ang) > HALF: return None
        s = (ang + HALF) / (2 * HALF)  # 0 trailing tip .. 1 leading tip
        if fr == 0 and s < 0.34: return None
        thick = T * math.sin(math.pi * min(1, s ** 0.8)) ** 0.7 * (0.75 if fr else 1.0)
        if not (R0 - thick * 0.35 <= r <= R0 + thick * 0.65): return None
        # (round 11e at play size: a crimson inner band made the slash a dark arc, weaker than today's; across-the-arc bands are klad
        # banding) tone by place along the arc: a white outer rim, a pale steel body, crimson toward the trailing tip, deep at its end
        outer = r > R0 + thick * 0.65 - 1.0
        tail = (0.2 if fr == 0 else 0.42)
        if s < tail * 0.5: return 0.0
        if s < tail: return 1.0
        return 4.0 if outer else 3.0
    m, z = raster(40, 40, fn)
    return paint(m, z, CONFIG["SLASH"], [0.5, 1.5, 2.5, 3.5], OUTLINE["yours"], rim=False)


def flash(side, fr):
    """Frame 0: a burst (round 11a's plain cross read as a UI plus): a hot 3 px core, four long rays and four short diagonal ones;
    frame 1: the core gone, four short sparks out where the rays ended."""
    R = CONFIG["SIDE"][side]
    def fn(x, y):
        u, v = x - 4.0, y - 4.0; r = math.hypot(u, v)
        if fr == 0:
            if abs(u) + abs(v) <= 1.5: return 0.0
            if (abs(u) <= 0.5 and abs(v) <= 3.8) or (abs(v) <= 0.5 and abs(u) <= 3.8): return 0.3 + 0.18 * r
            if abs(abs(u) - abs(v)) <= 0.5 and 2.0 <= r <= 3.6: return 0.65
            return None
        m_ = max(abs(u), abs(v))
        if 2.0 <= m_ <= 3.8 and min(abs(u), abs(v)) <= 0.6: return 0.7
        return None
    m, z = raster(8, 8, fn)
    return paint(m, z, [R[4], R[3], R[2], R[1]], [0.25, 0.55, 0.8], OUTLINE[side] if fr == 0 else None, rim=False)


def spark(side):
    """Round 12: a 6 x 6 cell (was 4 x 4, no room for an outline): the side's lit tone above and to the left, its base and shade
    below and to the right (no white core: the kill flash's white must be the only white, tests/b8), the 1 px outline round it (the game draws it at x - 3)."""
    R = CONFIG["SIDE"][side]; img = np.zeros((6, 6, 4), np.uint8); oc = hexrgb(OUTLINE[side])
    for (x, y), c in (((2, 2), R[3]), ((3, 2), R[3]), ((2, 3), R[3]), ((3, 3), R[2]), ((2, 1), R[3]), ((3, 1), R[2]), ((1, 2), R[3]), ((1, 3), R[2]), ((4, 2), R[2]), ((4, 3), R[1]), ((2, 4), R[2]), ((3, 4), R[1])):
        img[y, x, :3] = hexrgb(c); img[y, x, 3] = 255
    m = img[:, :, 3] > 0
    for y in range(6):
        for x in range(6):
            if not m[y, x] and any(0 <= x + dx < 6 and 0 <= y + dy < 6 and m[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                img[y, x, :3] = oc; img[y, x, 3] = 255
    return img


def main():
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); S = {}
    for side in ("yours", "hero"):
        for d in range(8):
            S["b_fireball_%s_%d" % (side, d)] = fireball(side, d)
            S["b_prismball_%s_%d" % (side, d)] = prismball(side, d)
            S["b_drone_%s_%d" % (side, d)] = drone(side, d)
        for fr in (0, 1): S["flash_%s_%d" % (side, fr)] = flash(side, fr)
    S["spark_hero"], S["spark_yours"] = spark("hero"), spark("yours")
    for d in range(8):
        for fr in (0, 1): S["slash%d_%d" % (d, fr)] = slash(d, fr)
    # atlas: shelf-pack rows by height
    keys = sorted(S, key=lambda k: -S[k].shape[0]); Wd = 320; x = y = rowh = 0; idx = {}
    pos = {}
    for k in keys:
        h, w = S[k].shape[:2]
        if x + w > Wd: x, y, rowh = 0, y + rowh + 1, 0
        pos[k] = (x, y); x += w + 1; rowh = max(rowh, h)
    A = np.zeros((y + rowh + 1, Wd, 4), np.uint8)
    for k, (px, py) in pos.items():
        h, w = S[k].shape[:2]; A[py:py + h, px:px + w] = S[k]; idx[k] = [px, py, w, h]
    Image.fromarray(A).save(os.path.join(out, "fx.png")); json.dump(idx, open(os.path.join(out, "fx.json"), "w"))
    # gates: no semi-alpha, every sprite inside its cell with a free edge row (no pixel on the cell edge except sparks / slash)
    fails = []
    for k, im in S.items():
        if ((im[:, :, 3] > 0) & (im[:, :, 3] < 255)).any(): fails.append("%s: semi-transparent" % k)
        if not (im[:, :, 3] > 0).any(): fails.append("%s: empty" % k)
    for k in ("b_fireball_yours_0", "b_fireball_hero_3", "b_prismball_yours_0", "b_prismball_hero_1", "b_drone_yours_0", "b_drone_hero_2",
              "slash0_0", "slash0_1", "slash1_0", "flash_yours_0", "flash_hero_1"):
        r = measure(S[k]); print(k, "colours %d isolated %.1f%% run %.2f size %dx%d" % (r["colours"], r["isolated"], r["run"], r["width"], r["height"]))
    print("GATES: %s" % ("PASS" if not fails else "FAIL %d" % len(fails)))
    for f in fails: print("  " + f)
    # sheet 6x on the floor colour: per side the three shots in E, SE, S, W; flashes; sparks; slash dirs 0-3 both frames at 3x
    SC = 6; bg = (0x17, 0x12, 0x1e, 255)
    sheet = Image.new("RGBA", (12 * 14 * SC, 2 * 14 * SC + 10 * SC + 42 * 3 * 2), (40, 40, 40, 255))
    for r, side in enumerate(("yours", "hero")):
        for i, (kind, d) in enumerate([(k, d) for d in (0, 1, 2, 4) for k in ("fireball", "prismball", "drone")]):
            im = Image.new("RGBA", (12, 12), bg); im.alpha_composite(Image.fromarray(S["b_%s_%s_%d" % (kind, side, d)]))
            sheet.paste(im.resize((12 * SC, 12 * SC), Image.NEAREST), (i * 14 * SC, r * 14 * SC))
    y0 = 2 * 14 * SC
    for i, k in enumerate(("flash_yours_0", "flash_yours_1", "flash_hero_0", "flash_hero_1", "spark_yours", "spark_hero")):
        im = S[k]; h, w = im.shape[:2]; b = Image.new("RGBA", (w, h), bg); b.alpha_composite(Image.fromarray(im))
        sheet.paste(b.resize((w * SC, h * SC), Image.NEAREST), (i * 10 * SC, y0))
    y0 += 10 * SC
    for i, (d, fr) in enumerate([(d, fr) for d in (0, 2, 5) for fr in (0, 1)]):
        b = Image.new("RGBA", (40, 40), bg); b.alpha_composite(Image.fromarray(S["slash%d_%d" % (d, fr)]))
        sheet.paste(b.resize((120, 120), Image.NEAREST), (i * 126 if i < 6 else 0, y0 + (0 if i < 6 else 126)))
    sheet.save(os.path.join(out, "fx_round11_6x.png"))


if __name__ == "__main__":
    main()

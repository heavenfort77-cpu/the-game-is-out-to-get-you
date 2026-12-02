# E4b UI bake. Run: python3 tools/bake_ui.py          (from /home/claude/work/e4b; bake_atlases.py imports bake() for the index block)
# Deterministic. Writes assets/font_ark10.png (Ark Pixel Font 10 px proportional, U+0020..U+007E, white on alpha 0, 16 px rows),
# assets/ui_atlas.png (the E3 build-screen tiles, 13 piece icons, pattern overlays, hearts, stick, buttons, pause slab; drawn by
# the E3 reference functions of /home/claude/art9/ui/build_ui.py, executed from its source so the pixels are the approved ones),
# and assets/fx_atlas.png (dash after-images adapted from pixelfx core/act.js ghosts, MIT, commit 5294518, in the tech teal ramp,
# 0 semi-transparent px). E4b2: the slash burst and the button press flash are real pixelfx renders now (assets/fx_pixelfx.png,
# baked by tools/bake_pfx.py, read by bake_atlases.py); their hand-drawn versions were removed from this file and from fx_atlas.png.
# Prints PASS or FAIL lines; exit 1 on any FAIL.
import glob, json, math, os, re, sys
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
CONFIG = {
    # approved E3 reference (owner 2026-12-02): its CONFIG block and drawing helpers are executed from this file
    "BUILD_UI": "/home/claude/art9/ui/build_ui.py",
    # Ark Pixel Font 10 px glyph PNGs (TakWolf, OFL 1.1, commit 31d78fc), one file per code point, 16 px tall
    "FONT_DIR": "/home/claude/art9/fonts/ark10",
    # printable ASCII packed left to right
    "FONT_FIRST": 0x20, "FONT_LAST": 0x7E,
    # build tile size (game CONFIG.BUILD_TILE)
    "BT": 14,
    # pieces in game TOOLS order (12 pieces) plus the pillar; directed pieces get one icon per facing (DX/DY order E S W N)
    "PIECES": ["spike", "turret", "skeleton", "tar", "lantern", "glyph", "wraith", "summoner", "laser", "tesla", "saw", "drone"],
    "ICON_DIRS": {"turret": 4, "laser": 4},
    # Kaymuse sprite rows (E4a sprites_atlas.png, row 0 = kaymuse, 8 dirs x 7 frames of 32 px)
    "SPR": "sprites_atlas.png", "SPR_CELL": 32, "SPR_FRAMES": 7,
    # the tech teal (dash after-images): dark to white, the E3 DASH button colours plus their lit tones
    "TEAL": ["#0b2624", "#174a46", "#2e6e66", "#3ad1c4", "#9cf2e8", "#e6f9ff", "#fff6ee"],
    # dash after-images: fade levels (pixelfx ghosts fade 0.5 -> 0 over GHOST_LIFE 0.16 s; here 3 ramp steps darker, no alpha)
    "GHOST_LEVELS": 3,
    # atlas width for the shelf packer
    "ATLAS_W": 256,
}
# ==================================================
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
A = os.path.join(ROOT, "assets")
fails, notes = [], []


def ref_namespace():
    """exec the E3 reference's CONFIG and helpers (everything before '# ---- the layout ----') plus heart()"""
    src = open(CONFIG["BUILD_UI"], encoding="utf-8").read()
    head = src[src.index("# ===================== CONFIG"):src.index("DX, DY = J[")]
    heart = re.search(r"def heart\(.*?\n(?=hud = )", src, re.S).group(0)
    sys.path.insert(0, "/home/claude/art9")
    import floor as FL
    ns = {"np": np, "math": math, "glob": glob, "os": os, "Image": Image, "FL": FL, "J": {"COLS": 26, "ROWS": 12}}
    exec(head, ns)
    exec(heart, ns)
    return ns


R = ref_namespace()
BT = CONFIG["BT"]


def hexrgb(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)


def blank(w, h):
    return np.zeros((h, w, 4), np.uint8)


# ---------- font ----------
def font_pack():
    glyphs, widths = [], []
    for cp in range(CONFIG["FONT_FIRST"], CONFIG["FONT_LAST"] + 1):
        p = os.path.join(CONFIG["FONT_DIR"], "%04X.png" % cp)
        if not os.path.exists(p):
            fails.append("font: glyph %04X missing" % cp)
            glyphs.append(np.zeros((16, 4), bool)); widths.append(4); continue
        m = np.array(Image.open(p).convert("RGBA"))[:, :, 3] > 0
        if m.shape[0] != 16:
            fails.append("font: glyph %04X is %d px tall, not 16" % (cp, m.shape[0]))
        glyphs.append(m); widths.append(m.shape[1])
    out = blank(sum(widths), 16)
    x = 0
    for m, w in zip(glyphs, widths):
        out[:, x:x + w][m] = (255, 255, 255, 255)
        x += w
    return out, widths


# ---------- UI sprites (E3 reference pixels) ----------
def floor_tiles():
    out = {}
    for parity, name in ((0, "a"), (1, "b")):
        # floor14 picks base by (c + r) parity and the variant by the hash: find one tile of each kind
        for v in ("plain", "worn", "crack", "tally"):
            for n in range(200000):
                c, r = n % 997, n // 997
                if (c + r) % 2 == parity and R["FL"].variant_at(c, r) == v:
                    out["f14_%s_%s" % (name, v)] = R["floor14"](c, r)
                    break
    return out


def wall_tiles():
    out = {}
    for m in range(16):
        # mask bits: 1 solid above, 2 solid right, 4 solid below, 8 solid left (same order as the game's nbMask)
        def solid(c, r, m=m):
            if (c, r) == (0, 0): return True
            return bool(m & {(0, -1): 1, (1, 0): 2, (0, 1): 4, (-1, 0): 8}.get((c, r), 0))
        out["w14_%02d" % m] = R["wall14"](0, 0, solid)
    return out


def overlay_tiles():
    C = R["C"]
    out = {}
    hat = blank(BT, BT)
    for y in range(BT):
        for x in range(BT):
            if (x + y) % 4 == 0: R["put"](hat, x, y, C["RESERVED_HATCH"])
    out["hatch"] = hat
    ex, en = blank(BT, 2 * BT), blank(BT, 2 * BT)
    for y in range(2 * BT):
        for x in range(BT):
            step = x // 3
            col = C["EXIT"][2] if y % 6 == 0 else C["EXIT"][1] if (y + step) % 6 < 3 else C["EXIT"][0]
            R["put"](ex, x, y, C["OUTLINE"] if x == 0 or y in (0, 2 * BT - 1) else col)
            R["put"](en, x, y, C["OUTLINE"] if x == BT - 1 or y in (0, 2 * BT - 1) else C["ENTRY"][(x + y) % 5 == 0])
    out["exit"], out["entry"] = ex, en
    # attack-pattern tile overlays per category: dotted frame (hi on the beat, lo between) plus the diagonal ticks on the beat
    for cat, (hi, lo) in enumerate(C["PAT"]):
        for on in (1, 0):
            t, col = blank(BT, BT), (hi if on else lo)
            for k in range(1, BT - 1):
                if k % 2:
                    for (x, y) in ((k, 1), (k, BT - 2), (1, k), (BT - 2, k)): R["put"](t, x, y, col)
            if on:
                for k in range(3, BT - 3, 3): R["put"](t, k, k, hi); R["put"](t, BT - 1 - k, k, hi)
            out["pat%d_%s" % (cat, "on" if on else "off")] = t
    return out


def icons():
    out = {}
    for t in CONFIG["PIECES"] + ["pillar"]:
        n = CONFIG["ICON_DIRS"].get(t, 1)
        for d in range(n):
            out["i_%s%s" % (t, "_%d" % d if n > 1 else "")] = R["icon"](t, d)
    return out


def hud_sprites():
    C = R["C"]
    out = {}
    for full in (1, 0):
        a = blank(9, 8)
        R["heart"](a, 1, 1, full=bool(full))
        out["heart_" + ("full" if full else "empty")] = a
    # stick ring centred in a 73 px cell, knob in a 27 px cell (same maths as build_ui's HUD sample)
    ring, cx, cy = blank(73, 73), 36, 36
    for y in range(73):
        for x in range(73):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if 33 <= d < 36: R["put"](ring, x, y, C["OUTLINE"] if d >= 35 else ("#6e5a78" if y < cy else "#4a3a4c"))
            elif 31.5 <= d < 33 and (int(math.degrees(math.atan2(y - cy, x - cx))) % 45) < 6: R["put"](ring, x, y, "#a86a28")
    out["stick_ring"] = ring
    knob, kx, ky = blank(27, 27), 13, 13
    for y in range(27):
        for x in range(27):
            d = math.hypot(x + 0.5 - kx, y + 0.5 - ky)
            if d < 13: R["put"](knob, x, y, C["OUTLINE"] if d >= 12 else ("#ffe08a" if (x - kx) + (y - ky) < -8 else "#f0b848" if (x - kx) + (y - ky) < 2 else "#a86a28"))
    out["stick_knob"] = knob
    for i, name in enumerate(("slash", "dash")):
        disc = blank(45, 45)
        for y in range(-22, 23):
            for xx in range(-22, 23):
                d = math.hypot(xx, y)
                if d < 22: R["put"](disc, 22 + xx, 22 + y, C["OUTLINE"] if d >= 21 else ("#6e1422" if i == 0 else "#174a46") if d >= 18 else ("#a01e32" if i == 0 else "#2e6e66"))
        out["disc_" + name] = disc
    pause = blank(18, 14)
    R["slab"](pause, 0, 0, 18, 14, rim=C["IDLE_RIM"])
    R["rect"](pause, 6, 3, 2, 8, "#efe2c8"); R["rect"](pause, 10, 3, 2, 8, "#efe2c8")
    out["pause"] = pause
    return out


# ---------- dash after-images (adapted from pixelfx core/act.js, MIT, (c) 2026 Patch and Hugo Duprez) ----------
def lightness(rgb):
    return (int(max(rgb)) + int(min(rgb))) / 510.0


def ghosts(spr):
    """core/act.js after-images: the pose's silhouette in the effect's own colour, fading with age. Here 3 levels, each one
    ramp step darker (no alpha), drawn behind her."""
    T, cell, F = CONFIG["TEAL"], CONFIG["SPR_CELL"], CONFIG["SPR_FRAMES"]
    ramps = [[T[2], T[3], T[4]], [T[1], T[2], T[3]], [T[1], T[1], T[2]]]
    out = []
    for lv in range(CONFIG["GHOST_LEVELS"]):
        for d in range(8):
            for fi in range(F):
                src = spr[0:cell, (d * F + fi) * cell:(d * F + fi + 1) * cell]
                g = blank(cell, cell)
                ys, xs = np.nonzero(src[:, :, 3] > 0)
                for y, x in zip(ys, xs):
                    L = lightness(src[y, x, :3])
                    g[y, x, :3] = hexrgb(ramps[lv][0 if L < 0.2 else 1 if L < 0.5 else 2]); g[y, x, 3] = 255
                out.append(g)
    return out


# ---------- packing ----------
def pack(sprites, width):
    """shelf packer in insertion order (deterministic); returns the atlas and {key: [x, y, w, h]}"""
    x = y = shelf = 0
    rects = {}
    for k, s in sprites.items():
        h, w = s.shape[:2]
        if x + w > width: x, y, shelf = 0, y + shelf + 1, 0
        rects[k] = [x, y, w, h]
        x += w + 1; shelf = max(shelf, h)
    out = blank(width, y + shelf)
    for k, s in sprites.items():
        x0, y0, w, h = rects[k]
        out[y0:y0 + h, x0:x0 + w] = s
    return out, rects


def grid(frames, cols):
    h, w = frames[0].shape[:2]
    rows = (len(frames) + cols - 1) // cols
    out = blank(w * cols, h * rows)
    for i, f in enumerate(frames):
        out[(i // cols) * h:(i // cols + 1) * h, (i % cols) * w:(i % cols + 1) * w] = f
    return out


def save(arr, name):
    Image.fromarray(arr, "RGBA").save(os.path.join(A, name), optimize=True)


def alpha_ok(arr, name):
    a = arr[:, :, 3]
    semi = int(((a > 0) & (a < 255)).sum())
    if semi: fails.append("%s: %d semi-transparent px" % (name, semi))
    return semi


def required_ui_keys():
    k = ["f14_%s_%s" % (p, v) for p in "ab" for v in ("plain", "worn", "crack", "tally")] + ["w14_%02d" % m for m in range(16)]
    k += ["hatch", "exit", "entry"] + ["pat%d_%s" % (c, s) for c in range(3) for s in ("on", "off")]
    for t in CONFIG["PIECES"] + ["pillar"]:
        n = CONFIG["ICON_DIRS"].get(t, 1)
        k += ["i_%s_%d" % (t, d) for d in range(n)] if n > 1 else ["i_" + t]
    k += ["heart_full", "heart_empty", "stick_ring", "stick_knob", "disc_slash", "disc_dash", "pause"]
    return k


def bake():
    """writes the three PNGs; returns the 'ui' entry of the inline index block"""
    font, widths = font_pack()
    save(font, "font_ark10.png"); alpha_ok(font, "font_ark10.png")
    sprites = {}
    for part in (floor_tiles(), wall_tiles(), overlay_tiles(), icons(), hud_sprites()):
        sprites.update(part)
    atlas, rects = pack(sprites, CONFIG["ATLAS_W"])
    save(atlas, "ui_atlas.png"); alpha_ok(atlas, "ui_atlas.png")
    miss = [k for k in required_ui_keys() if k not in rects]
    if miss: fails.append("ui_atlas missing %d keys (first %s)" % (len(miss), miss[0]))
    spr = np.array(Image.open(os.path.join(A, CONFIG["SPR"])).convert("RGBA"))
    gc = CONFIG["SPR_CELL"]
    fx = grid(ghosts(spr), CONFIG["SPR_FRAMES"])
    save(fx, "fx_atlas.png"); alpha_ok(fx, "fx_atlas.png")
    cols = len({tuple(p) for p in fx[fx[:, :, 3] > 0][:, :3].tolist()})
    notes.append("fx_atlas %dx%d, %d colours (teal ramp only: %s)" % (fx.shape[1], fx.shape[0], cols, "yes" if cols <= len(set(CONFIG["TEAL"])) else "NO"))
    if cols > len(set(CONFIG["TEAL"])): fails.append("fx_atlas uses colours outside the teal ramp")
    notes.append("font %dx16 (%d glyphs), ui_atlas %dx%d (%d keys)" % (font.shape[1], len(widths), atlas.shape[1], atlas.shape[0], len(rects)))
    return {
        "files": ["assets/font_ark10.png", "assets/ui_atlas.png", "assets/fx_atlas.png"],
        "font": {"first": CONFIG["FONT_FIRST"], "h": 16, "w": widths},
        "atlas": rects,
        "fx": {"ghost": [0, 0, gc, CONFIG["SPR_FRAMES"], CONFIG["GHOST_LEVELS"]]},
    }


if __name__ == "__main__":
    idx = bake()
    for n in notes: print("NOTE " + n)
    for f in fails: print("FAIL " + f)
    print("RESULT %s  ui_keys=%d  pngs=3  fails=%d" % ("FAIL" if fails else "PASS", len(idx["atlas"]), len(fails)))
    sys.exit(1 if fails else 0)

# E4a art bake. Run: python3 tools/bake_atlases.py [--html thronefall.html]   (from /home/claude/work/e4a)
# Deterministic. Packs the 8 floor tiles, bakes the ranger warn / flash rows, bakes the figure colour variants
# (warn, flash, Sidekick suits r0..r3) when assets/figures_atlas.png + .json exist, checks every PNG has alpha 0 or 255 only
# and every key the game uses is present, and writes the inline index block between /*ART-INDEX-START*/ and /*ART-INDEX-END*/.
# E4b: also runs tools/bake_ui.py (font, UI atlas, effects atlas) and writes its entry "ui" into the same block.
# E4b2: reads the real pixelfx effects (assets/fx_pixelfx.png + .json, made by tools/bake_pfx.py) into ui.pfx, after checking
# every row the game uses is there with frames that hold pixels and the PNG has 0 semi-transparent px.
# Prints PASS or FAIL lines; exit 1 on any FAIL.
import json, os, sys
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
CONFIG = {
    # floor tiles source (approved art, never edited) and the variant order packed left to right: a = even tile (c + r), b = odd
    "FLOOR_DIR": "/home/claude/art9/tiles/floor",
    "FLOOR_KEYS": ["a_plain", "a_worn", "a_crack", "a_tally", "b_plain", "b_worn", "b_crack", "b_tally"],
    # ranger sprite feet rows (ground row inside the 32 px cell), from art9/t3d/*_fit20.json
    "FIT_K": "/home/claude/art9/t3d/kaymuse_fit20.json",
    "FIT_R": "/home/claude/art9/t3d/ranger_fit20.json",
    # ASSUMPTION 2026-12-02 (E4a, needs owner look): the Hero's charge tell and hit flash on the ranger sprites, made like Kaymuse's
    # hit row: outline (HSL lightness under OUTLINE_L) kept, every other colour mapped by lightness onto a 3-colour ramp (cuts 1/3, 2/3)
    "WARN_RAMP": ["#c9a640", "#fff2a8", "#fffbe6"],
    "FLASH_RAMP": ["#b9ad95", "#f3ead2", "#ffffff"],
    "OUTLINE_L": 0.16,
    # figure models drawn in the climb; Sidekicks get the suit maps r0..r3 (base = Red)
    "FIG_MODELS": ["skeleton", "wraith", "summoner", "drone", "imp", "charm", "wall", "grabber", "herder", "crusader", "crusader_broken"],
    "SIDEKICKS": ["charm", "wall", "grabber", "herder"],
    # figure dirs in atlas key order, and frames per dir (0 stand, 1..6 walk)
    "FIG_DIRS": ["S", "SE", "E", "NE", "N", "NW", "W", "SW"],
    "FRAMES": 7,
    "CAGES": 5,
    # E4b2 pixelfx rows the game draws (slash burst, SLASH and DASH press flashes); fields the game reads per row
    "PFX_ROWS": ["slash", "press_slash", "press_dash"],
    "PFX_FIELDS": ["x", "y", "w", "h", "n", "pivot", "fps"],
}
# ==================================================
HERE = os.path.dirname(os.path.abspath(__file__))
# --root DIR bakes a copy (DIR/assets) instead of this folder, e.g. to test the figure code against a mock atlas
ROOT = sys.argv[sys.argv.index("--root") + 1] if "--root" in sys.argv else os.path.dirname(HERE)
A = os.path.join(ROOT, "assets")
fails, notes = [], []


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def load(name):
    return np.array(Image.open(os.path.join(A, name)).convert("RGBA"))


def save(arr, name):
    Image.fromarray(arr, "RGBA").save(os.path.join(A, name), optimize=True)


def alpha_ok(arr, name):
    a = arr[:, :, 3]
    semi = int(((a > 0) & (a < 255)).sum())
    if semi:
        fails.append("%s: %d semi-transparent px" % (name, semi))
    return semi


def floor_atlas():
    out = np.zeros((16, 16 * len(CONFIG["FLOOR_KEYS"]), 4), np.uint8)
    rects = {}
    for i, k in enumerate(CONFIG["FLOOR_KEYS"]):
        t = np.array(Image.open(os.path.join(CONFIG["FLOOR_DIR"], "floor_%s_1x.png" % k)).convert("RGBA"))
        if t.shape[:2] != (16, 16):
            fails.append("floor %s is %s, not 16x16" % (k, t.shape[:2]))
            continue
        out[:, i * 16:(i + 1) * 16] = t
        rects[k] = [i * 16, 0, 16, 16]
    save(out, "floor_atlas.png")
    return rects


def lightness(px):
    mx = px[..., :3].max(-1) / 255.0
    mn = px[..., :3].min(-1) / 255.0
    return (mx + mn) / 2


def ramp_map(block, ramp):
    out = block.copy()
    L = lightness(block.astype(np.float64))
    op = block[..., 3] == 255
    R = [np.array(rgb(c), np.uint8) for c in ramp]
    band = np.where(L < 1 / 3, 0, np.where(L < 2 / 3, 1, 2))
    for b in range(3):
        m = op & (L >= CONFIG["OUTLINE_L"]) & (band == b)
        out[m, :3] = R[b]
    return out


def sprites_fx(spr_meta):
    spr = load("sprites_atlas.png")
    cell = spr_meta["cell"]
    rows = spr_meta["rows"]
    rangers = ["red", "blue", "yellow", "green", "pink"]
    fx_rows, blocks = [], []
    for name in rangers:
        r = rows.index(name)
        src = spr[r * cell:(r + 1) * cell]
        blocks.append(ramp_map(src, CONFIG["WARN_RAMP"]))
        fx_rows.append(name + "_warn")
    for name in rangers:
        r = rows.index(name)
        src = spr[r * cell:(r + 1) * cell]
        blocks.append(ramp_map(src, CONFIG["FLASH_RAMP"]))
        fx_rows.append(name + "_flash")
    out = np.concatenate(blocks, 0)
    save(out, "sprites_fx.png")
    return fx_rows


def map_colours(block, cmap):
    out = block.copy()
    op = block[..., 3] == 255
    for src, dst in cmap.items():
        s = np.array(rgb(src), np.uint8)
        m = op & np.all(block[..., :3] == s, -1)
        out[m, :3] = np.array(rgb(dst), np.uint8)
    return out


def figure_atlas():
    jp, pp = os.path.join(A, "figures_atlas.json"), os.path.join(A, "figures_atlas.png")
    if not (os.path.exists(jp) and os.path.exists(pp)):
        notes.append("figures_atlas not on disk: figures stay boxes (fig: null in the index)")
        return None
    J = json.load(open(jp))
    src = load("figures_atlas.png")
    alpha_ok(src, "figures_atlas.png")
    idx, maps, ground = J["index"], J.get("maps", {}), J.get("ground", {})
    F, dirs = CONFIG["FRAMES"], CONFIG["FIG_DIRS"]
    models = list(CONFIG["FIG_MODELS"]) + ["wraith-faded"]
    plan, rows_h, width = [], 0, 0
    for m in models:
        keys = ["%s_%s_%d" % (m, d, f) for d in dirs for f in range(F)]
        miss = [k for k in keys if k not in idx]
        if miss:
            fails.append("figures: %s missing %d keys (first %s)" % (m, len(miss), miss[0]))
            continue
        sizes = {(idx[k][2], idx[k][3]) for k in keys}
        cw, ch = max(s[0] for s in sizes), max(s[1] for s in sizes)
        if len(sizes) > 1:
            fails.append("figures: %s frame sizes differ %s (one ground row per model needs one cell size)" % (m, sorted(sizes)))
        base = m.split("-")[0]
        if base not in ground and m in ground:
            base = m
        if base not in ground:
            fails.append("figures: no ground row for %s" % m)
            continue
        vars_ = ["base"]
        mm = maps.get(base, {})
        if m != "wraith-faded":
            for v in ("warn", "flash"):
                if v in mm:
                    vars_.append(v)
                else:
                    fails.append("figures: %s has no %s map" % (m, v))
            if m in CONFIG["SIDEKICKS"]:
                for r in range(4):
                    if ("r%d" % r) in mm:
                        vars_.append("r%d" % r)
                    else:
                        fails.append("figures: Sidekick %s has no r%d map" % (m, r))
        plan.append((m, keys, cw, ch, vars_, mm, ground[base]))
        rows_h += ch * len(vars_)
        width = max(width, cw * len(dirs) * F)
    cages = ["cage%d" % i for i in range(CONFIG["CAGES"])]
    for k in cages:
        if k not in idx:
            fails.append("figures: missing %s" % k)
    cage_h = max([idx[k][3] for k in cages if k in idx] or [0])
    out = np.zeros((rows_h + cage_h, max(width, sum(idx[k][2] for k in cages if k in idx)), 4), np.uint8)
    y, meta = 0, {}
    for m, keys, cw, ch, vars_, mm, gr in plan:
        meta[m] = [cw, ch, y, round(float(gr), 2), ",".join(vars_)]
        for vi, v in enumerate(vars_):
            for i, k in enumerate(keys):
                x0, y0, w, h = idx[k]
                cell = src[y0:y0 + h, x0:x0 + w]
                if v != "base":
                    cell = map_colours(cell, mm[v])
                out[y + vi * ch:y + vi * ch + h, i * cw:i * cw + w] = cell
        y += ch * len(vars_)
    cage_rects, x = [], 0
    for k in cages:
        if k not in idx:
            continue
        x0, y0, w, h = idx[k]
        out[y:y + h, x:x + w] = src[y0:y0 + h, x0:x0 + w]
        cage_rects.append([x, y, w, h])
        x += w
    save(out, "figures_baked.png")
    return {"models": meta, "cages": cage_rects}


# keys the game looks up by name at load; a missing one turns art off for that load, so the bake fails on it first
def required_keys():
    a = ["wall%02d" % m for m in range(16)] + ["ao_n", "sh_w", "socket", "jet", "rod", "pad", "vines", "vines1", "exit_open", "exit_shut"]
    a += ["tar%d_%02d" % (v, m) for v in range(3) for m in range(16)] + ["glyph%d%d" % (i, j) for i in range(3) for j in range(3)]
    b = ["spikeA_tell", "spikeA_up", "spikeB_tell", "spikeB_up", "ring_idle", "ring_tell", "ring_up", "drain", "orb0", "orb1"]
    b += ["jet_tell%d" % f for f in range(2)] + ["jet_up%d" % f for f in range(2)]
    b += ["rod_tell%d" % r for r in range(5)] + ["rod_up%d" % r for r in range(5)]
    b += ["gust%d_%s" % (d, s) for d in range(4) for s in ("idle", "tell", "active")]
    b += ["rip%d_%s" % (d, s) for d in range(4) for s in ("idle", "tell")] + ["rip%d_active%d" % (d, r) for d in range(4) for r in range(5)]
    fi = []
    for f in range(4):
        fi += ["fire%d" % f, "fireR%d" % f, "fireL%d" % f, "ember%d" % f]
    c = ["tur_%s_%d_%d" % (o, d, g) for o in ("yours", "hero") for d in range(5) for g in range(2)]
    c += ["lantern0", "lantern1", "tesla0", "tesla1", "saw0", "saw1", "spark_hero", "spark_yours"] + ["laser%d" % d for d in range(4)]
    c += ["slash%d_%d" % (d, f) for d in range(8) for f in range(2)]
    c += ["b_%s_%s_%d" % (k, o, d) for k in ("fireball", "prismball", "drone") for o in ("yours", "hero") for d in range(8)]
    c += ["flash_%s_%d" % (o, f) for o in ("yours", "hero") for f in range(2)]
    return {"tiles_a_atlas.json": a, "tiles_b_atlas.json": b, "tiles_b_fire.json": fi, "tiles_c_atlas.json": c}


def write_block(html_path, index):
    src = open(html_path, encoding="utf-8").read()
    s, e = "/*ART-INDEX-START*/", "/*ART-INDEX-END*/"
    i, j = src.find(s), src.find(e)
    if i < 0 or j < i:
        fails.append("%s: markers %s .. %s not found" % (html_path, s, e))
        return
    lines = ["  const ART_INDEX = {"]
    keys = list(index.keys())
    for n, k in enumerate(keys):
        lines.append("    " + json.dumps(k) + ": " + json.dumps(index[k], separators=(",", ":")) + ("," if n < len(keys) - 1 else ""))
    lines.append("  };")
    block = s + "\n" + "\n".join(lines) + "\n  " + e
    new = src[:i] + block + src[j + len(e):]
    if new != src:
        open(html_path, "w", encoding="utf-8").write(new)
    notes.append("index block %d bytes written to %s%s" % (len(block), os.path.basename(html_path), "" if new != src else " (unchanged)"))


# E4b2: the baked pixelfx atlas -> ui.pfx {file, rows}; a missing row, field or empty frame fails the bake
def pfx_entry():
    J = json.load(open(os.path.join(A, "fx_pixelfx.json")))
    img = load("fx_pixelfx.png")
    alpha_ok(img, "fx_pixelfx.png")
    rows = {}
    for k in CONFIG["PFX_ROWS"]:
        r = J.get(k)
        if not r or any(f not in r for f in CONFIG["PFX_FIELDS"]):
            fails.append("fx_pixelfx.json: row %s missing or incomplete" % k); continue
        x, y, w, h, n = r["x"], r["y"], r["w"], r["h"], r["n"]
        if y + h > img.shape[0] or x + w * n > img.shape[1]:
            fails.append("fx_pixelfx: row %s outside the PNG" % k); continue
        lit = sum(1 for i in range(n) if img[y:y + h, x + i * w:x + (i + 1) * w, 3].any())
        if lit < n - 1:
            fails.append("fx_pixelfx: row %s has %d empty frames" % (k, n - lit))
        rows[k] = [x, y, w, h, n, r["pivot"][0], r["pivot"][1], r["fps"]]
        notes.append("pfx %s: %d frames %dx%d, pivot %s, %d frames hold pixels" % (k, n, w, h, r["pivot"], lit))
    return {"file": "assets/fx_pixelfx.png", "rows": rows}


def main():
    html = None
    if "--html" in sys.argv:
        html = sys.argv[sys.argv.index("--html") + 1]
    req = required_keys()
    tables = {}
    for jf, keys in req.items():
        J = json.load(open(os.path.join(A, jf)))
        miss = [k for k in keys if k not in J]
        if miss:
            fails.append("%s missing %d keys (first %s)" % (jf, len(miss), miss[0]))
        tables[jf] = {k: J[k] for k in keys if k in J}
        alpha_ok(load(jf.replace(".json", ".png")), jf.replace(".json", ".png"))
    spr_meta = json.load(open(os.path.join(A, "sprites_atlas.json")))
    alpha_ok(load("sprites_atlas.png"), "sprites_atlas.png")
    floor = floor_atlas()
    alpha_ok(load("floor_atlas.png"), "floor_atlas.png")
    fx_rows = sprites_fx(spr_meta)
    alpha_ok(load("sprites_fx.png"), "sprites_fx.png")
    fig = figure_atlas()
    if fig is not None:
        alpha_ok(load("figures_baked.png"), "figures_baked.png")
    gk = json.load(open(CONFIG["FIT_K"]))["ground_row"]
    gr = json.load(open(CONFIG["FIT_R"]))["ground_row"]
    files = ["assets/tiles_a_atlas.png", "assets/tiles_b_atlas.png", "assets/tiles_b_fire.png", "assets/tiles_c_atlas.png",
             "assets/floor_atlas.png", "assets/sprites_atlas.png", "assets/sprites_fx.png"] + (["assets/figures_baked.png"] if fig else [])
    index = {
        "files": files,
        "a": tables["tiles_a_atlas.json"], "b": tables["tiles_b_atlas.json"], "fire": tables["tiles_b_fire.json"], "c": tables["tiles_c_atlas.json"],
        "floor": floor,
        "spr": {"cell": spr_meta["cell"], "rows": spr_meta["rows"], "frames": spr_meta["frames"], "fx": fx_rows, "groundK": round(gk, 2), "groundR": round(gr, 2)},
        "fig": fig,
    }
    # E4b: the UI files (font, UI atlas, effects) load on their own and fall back on their own, so they sit in their own entry
    sys.path.insert(0, HERE)
    import bake_ui
    index["ui"] = bake_ui.bake()
    fails.extend(bake_ui.fails)
    notes.extend(bake_ui.notes)
    index["ui"]["pfx"] = pfx_entry()
    if html:
        write_block(html, index)
    for n in notes:
        print("NOTE " + n)
    for f in fails:
        print("FAIL " + f)
    n_keys = sum(len(v) for v in req.values()) + len(floor) + len(index["ui"]["atlas"])
    print("RESULT %s  keys=%d  pngs=%d  fails=%d" % ("FAIL" if fails else "PASS", n_keys, len(files), len(fails)))
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()

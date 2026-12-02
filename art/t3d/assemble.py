# Batch D assembly from the Blender pipeline's 32 px frames (px32t20/<who>_<dir>[_walkNN].json): atlas of base frames,
# colour maps for warn / hit flash / other rangers (applied once at load, same maps here and in the game), the charm's bubble ring,
# the wraith's faded frames, the Grabber's cages, checks and sheets. Run from art9/t3d: python3 assemble.py
# Round 2 (2026-12-02): shaded hit flash (4 ivory tones by lightness rank; the main material keeps its 3 bands) + a flatness gate.
import json, math, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, '/home/claude/art9')
import floor as FL
import dlib as TA
TB = TA
from dlib import cage, faded, label_components

# ===================== CONFIG =====================
CONFIG = {
    # game model name -> pipeline name
    "MODELS": {"skeleton": "skeleton", "wraith": "wraith", "summoner": "summoner", "drone": "drone", "imp": "imp", "charm": "charm",
               "wall": "shieldwall", "grabber": "grabber", "herder": "herder", "crusader": "crusader", "crusader_broken": "crusaderb"},
    # Kaymuse's side (umber outline) vs the Hero's side (plum)
    "SIDE": {"skeleton": "yours", "wraith": "yours", "summoner": "yours", "drone": "yours", "imp": "yours"},
    # main material ramp (palette letters shade, base, lit) that the warning tints and the flash keeps in 3 bands
    "MAIN": {"skeleton": "aAL", "wraith": "gGH", "summoner": "vVU", "drone": "dTU", "imp": "cCD", "charm": "rRL", "wall": "rRL",
             "grabber": "rRL", "herder": "rRL", "crusader": "yYL", "crusader_broken": "yYL"},
    # warn ramps: yours (C.youWarn), the Hero's (C.heroWarn)
    "WARN_YOURS": ["#b8441c", "#ff7a3c", "#ffc08a"], "WARN_HERO": ["#c9a640", "#fff2a8", "#fffbe0"],
    # hit flash, round 2: 4 ivory tones, darkest first; every colour takes the tone of its lightness rank in the figure, the main
    # material's shade/base/lit take tones 1/2/3, the outline stays. Round 1 (3 tones by fixed lightness bands) read as a flat ivory shape.
    "FLASH": ["#6e6878", "#b4acbe", "#e0d6c0", "#fffaf0"],
    "FLASH_OLD": ["#c9c3d0", "#f3ead2", "#fff6ee"],
    # flash gate: colours closer than FLASH_SEP:1 contrast count as one tone; in the S frame no tone covers more than FLASH_MAX of the
    # inner (non-outline) pixels, and at least FLASH_TONES tones each cover FLASH_MIN of them
    "FLASH_SEP": 1.3, "FLASH_MAX": 0.70, "FLASH_TONES": 3, "FLASH_MIN": 0.05,
    # Sidekick suits (shade, base, lit) in C.rangers order Blue, Yellow, Green, Pink, Red; frames are drawn in Red (index 4)
    "SUITS": TA.SUITS,
    "SIDEKICKS": ("charm", "wall", "grabber", "herder"),
    "FLOATERS": ("drone", "charm"),
    # gates: colours per minor figure (study cap 13; the charm's 2 ring colours are extra), orphans, edge >= 3:1 target, silhouette cap
    # (Kaymuse vs Red front overlap 0.73), frame change band measured on the approved walks (Kaymuse 1-26%, ranger 6-44%)
    "CAP": 13, "CAP_ORPHANS": 0.18, "EDGE": 0.50, "SIL": 0.75, "CHANGE": (0.01, 0.45),
    # visor pixels per view for the Sidekicks (S / SE, SW / E, W at least)
    "VISOR": (8, 6, 3),
    # round 2 size and look gates: imp front height at least this (Kaymuse front 27; round 1 imp 21); Shield Wall front shows at least
    # this many suit pixels between the visor and the shield's top row (shoulders, arms; round 1 showed 0: helm and feet only)
    "IMP_MIN_H": 24, "WALL_BODY_MIN": 30,
}
# ==================================================
DIRS = ("S", "SE", "E", "NE", "N", "NW", "W", "SW")
WALK = ("00", "04", "08", "12", "16", "20")
PX = "px32t20"


def load(who, tag):
    j = json.load(open(f"{PX}/{who}_{tag}.json"))
    a = np.zeros((32, 32, 4), np.uint8)
    for y, r in enumerate(j["rows"]):
        for x, ch in enumerate(r):
            if ch != ".":
                a[y, x, :3] = TA.rgb(j["pal"][ch]); a[y, x, 3] = 255
    return a, j["pal"]


def merge_orphans(a, outline):
    """stray single pixels inside a material take the commonest neighbouring fill colour; outline and small features (< 6 px) never change"""
    b = a.copy()
    oc = np.array(TA.rgb(outline))
    flat = [tuple(p[:3]) for p in a.reshape(-1, 4) if p[3]]
    count = {c: flat.count(c) for c in set(flat)}
    for _ in range(3):
        changed = 0
        src = b.copy()
        for y, x in zip(*np.nonzero(src[:, :, 3] > 0)):
            c = tuple(int(v) for v in src[y, x, :3])
            if (src[y, x, :3] == oc).all() or count.get(c, 0) < 6:
                continue
            nb = [tuple(int(v) for v in src[y + dy, x + dx, :3]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))
                  if 0 <= x + dx < 32 and 0 <= y + dy < 32 and src[y + dy, x + dx, 3]]
            if c in nb:
                continue
            fill = [n for n in nb if n != tuple(int(v) for v in oc)]
            if fill:
                b[y, x, :3] = max(set(fill), key=fill.count); changed += 1
        if not changed:
            break
    return b


def bridge(a, outline):
    """a part touching the body only at a corner gets one outline pixel on that corner, so it reads as attached"""
    m = a[:, :, 3] > 0
    if label_components(m) < 2:
        return a
    b = a.copy(); oc = TA.rgb(outline)
    for y in range(31):
        for x in range(31):
            q = m[y:y + 2, x:x + 2]
            if q[0, 0] and q[1, 1] and not q[0, 1] and not q[1, 0]:
                b[y, x + 1, :3] = oc; b[y, x + 1, 3] = 255
            elif q[0, 1] and q[1, 0] and not q[0, 0] and not q[1, 1]:
                b[y, x, :3] = oc; b[y, x, 3] = 255
    return b


def ring_geom(a):
    ys, xs = np.nonzero(a[:, :, 3] > 0)
    return (xs.min() + xs.max() + 1) / 2, (ys.min() + ys.max() + 1) / 2, min(max(xs.max() - xs.min() + 1, ys.max() - ys.min() + 1) / 2 + 1.5, 15.4)


def ring(a, geom):
    """the charm's see-through bubble: a 1 px pale ring around the mascot (behind it), lit arc upper left"""
    b = a.copy()
    m = a[:, :, 3] > 0
    cx, cy, R = geom
    for y in range(32):
        for x in range(32):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            if R - 1 <= d < R and not m[y, x]:
                ang = math.atan2(y + 0.5 - cy, x + 0.5 - cx)
                b[y, x, :3] = TA.rgb("#ffffff" if -2.6 < ang < -1.6 else "#cfeaff"); b[y, x, 3] = 255
    return b


def lum(h):
    r, g, b_ = TA.rgb(h)
    return (0.299 * r + 0.587 * g + 0.114 * b_) / 255


def flash_map(pal, outline, main, extra=()):
    """round 2 flash: colours sorted by lightness, 4 tones by rank, main material ramp forced to tones 1, 2, 3"""
    cols = sorted({h for h in list(pal.values()) + list(extra) if h != outline}, key=lum)
    n = len(cols)
    fl = {h: CONFIG["FLASH"][min(3, i * 4 // n)] for i, h in enumerate(cols)}
    for i, c in enumerate(main):
        if c in pal:
            fl[pal[c]] = CONFIG["FLASH"][i + 1]
    return fl


def flash_map_old(pal, outline, extra=()):
    fl = {}
    for h in list(pal.values()) + list(extra):
        if h == outline:
            continue
        L = lum(h)
        fl[h] = CONFIG["FLASH_OLD"][0 if L < 0.25 else (1 if L < 0.6 else 2)]
    return fl


def maps_for(model, pal):
    side = CONFIG["SIDE"].get(model, "hero")
    outline = "#201810" if side == "yours" else "#2b1620"
    main = CONFIG["MAIN"][model]
    out = {}
    w = CONFIG["WARN_YOURS"] if side == "yours" else CONFIG["WARN_HERO"]
    out["warn"] = {pal[c]: w[i] for i, c in enumerate(main) if c in pal}
    extra = ("#cfeaff", "#ffffff") if model == "charm" else ()
    if model == "charm":
        out["warn"]["#cfeaff"] = CONFIG["WARN_HERO"][1]
    out["flash"] = flash_map(pal, outline, main, extra)
    if model in CONFIG["SIDEKICKS"]:
        for r in range(4):
            out[f"r{r}"] = {pal[c]: CONFIG["SUITS"][r][i] for i, c in enumerate("rRL")}
    old = flash_map_old(pal, outline, extra)
    return {k: {a: b for a, b in v.items() if a != b} for k, v in out.items()}, outline, old


def apply_map(a, cmap):
    b = a.copy()
    src = {tuple(TA.rgb(k)): TA.rgb(v) for k, v in cmap.items()}
    for y, x in zip(*np.nonzero(a[:, :, 3] > 0)):
        t = src.get(tuple(int(v) for v in a[y, x, :3]))
        if t:
            b[y, x, :3] = t
    return b


def wall_shows(rows):
    """suit pixels (r, R, L) between the visor's lowest row and the shield's top row (first row below it with 10+ white pixels)"""
    lo = max(y for y, r in enumerate(rows) if any(c in "Vb" for c in r))
    top = next((y for y in range(lo + 1, 32) if sum(c in "Ww" for c in rows[y]) >= 10), 32)
    return sum(c in "rRL" for r in rows[lo + 1:top] for c in r)


def tone_shares(a, outline):
    """shares of the inner (non-outline) pixels per readable tone, largest first: colours sorted by lightness join the previous tone
    while their contrast to its darkest colour is under FLASH_SEP"""
    oc = np.array(TA.rgb(outline))
    m = (a[:, :, 3] > 0) & ~(a[:, :, :3] == oc).all(2)
    cols = [tuple(int(v) for v in p) for p in a[m][:, :3]]
    n = max(len(cols), 1)
    groups = []
    for c in sorted(set(cols), key=FL.lum):
        if groups and FL.contrast(groups[-1][0], c) < CONFIG["FLASH_SEP"]:
            groups[-1][1] += cols.count(c)
        else:
            groups.append([c, cols.count(c)])
    return sorted((g[1] / n for g in groups), reverse=True)


def main():
    os.makedirs("final", exist_ok=True)
    frames, maps, ground, fails, rep, flat = {}, {}, {}, [], [], []
    fl = np.zeros((64, 64, 4), np.uint8)
    for r in range(4):
        for c in range(4):
            fl[r * 16:(r + 1) * 16, c * 16:(c + 1) * 16] = FL.floor_new(c, r)
    sil = {}
    oldmaps = {}
    for model, who in CONFIG["MODELS"].items():
        G = json.load(open(f"px4t20/{who}_fit.json"))["ground_row"]
        ground[model] = round(G, 2)
        pal = None
        ol = "#201810" if CONFIG["SIDE"].get(model, "hero") == "yours" else "#2b1620"
        for d in DIRS:
            for fi, tag in enumerate([d] + [f"{d}_walk{w}" for w in WALK]):
                a, pal = load(who, tag)
                a = bridge(merge_orphans(a, ol), ol)
                if model == "charm":
                    if fi == 0:
                        geom = ring_geom(a)
                    a = ring(a, geom)
                frames[f"{model}_{d}_{fi}"] = a
        maps[model], outline, oldmaps[model] = maps_for(model, pal)
        hs, cols, orph, pieces, lows, edge = [], set(), [], [], [], []
        for d in DIRS:
            seq = [frames[f"{model}_{d}_{fi}"] for fi in range(7)]
            for fi, a in enumerate(seq):
                m = a[:, :, 3] > 0
                ys, xs = np.nonzero(m)
                hs.append(ys.max() - ys.min() + 1); lows.append(ys.max())
                cols |= TA.colours(a); orph.append(TA.orphan_share(a))
                if model == "charm":
                    rg = np.zeros_like(m)
                    for c in ("#cfeaff", "#ffffff"):
                        rg |= (a[:, :, :3] == np.array(TA.rgb(c))).all(2)
                    pieces.append(label_components(m & ~rg))
                else:
                    pieces.append(label_components(m))
                if ((a[:, :, 3] > 0) & (a[:, :, 3] < 255)).any():
                    fails.append(f"{model} {d} f{fi}: semi-transparent pixels")
                if fi == 0 and d in ("S", "E", "N"):
                    edge.append(np.mean([FL.edge_share(a, fl, ox + 8, oy + 8) for oy in (0, 6, 12) for ox in (0, 6, 12)]))
            ch = []
            for i in range(1, 7):
                a0, a1 = seq[i], seq[i % 6 + 1]
                u = (a0[:, :, 3] > 0) | (a1[:, :, 3] > 0)
                ch.append(((a0 != a1).any(2) & u).sum() / max(u.sum(), 1))
            lo, hi = CONFIG["CHANGE"]
            if min(ch) < lo or max(ch) > hi:
                fails.append(f"{model} {d}: walk frame change {min(ch):.0%}-{max(ch):.0%} (band {lo:.0%}-{hi:.0%})")
        cap = CONFIG["CAP"] + (2 if model == "charm" else 0)
        if len(cols) > cap:
            fails.append(f"{model}: {len(cols)} colours > {cap}")
        if max(orph) > CONFIG["CAP_ORPHANS"]:
            fails.append(f"{model}: orphans {max(orph):.1%}")
        if max(pieces) > 1:
            fails.append(f"{model}: {max(pieces)} pieces in a frame")
        if min(edge) < CONFIG["EDGE"]:
            fails.append(f"{model}: edge contrast {min(edge):.0%}")
        if model in CONFIG["FLOATERS"]:
            if not all(lw < int(G) for lw in lows):
                fails.append(f"{model}: touches the ground (lowest {max(lows)}, ground {G:.2f})")
        elif not all(1 <= lw - int(G) <= 3 for lw in lows):
            fails.append(f"{model}: ground anchor (lowest rows {min(lows)}-{max(lows)}, ground {G:.2f})")
        # flash flatness, S frame: new map vs the round 1 map
        s0 = frames[f"{model}_S_0"]
        new_sh = tone_shares(apply_map(s0, maps[model]["flash"]), outline)
        old_sh = tone_shares(apply_map(s0, {k: v for k, v in oldmaps[model].items()}), outline)
        flat.append((model, old_sh[0], sum(s >= CONFIG["FLASH_MIN"] for s in old_sh), new_sh[0], sum(s >= CONFIG["FLASH_MIN"] for s in new_sh)))
        if new_sh[0] > CONFIG["FLASH_MAX"] or sum(s >= CONFIG["FLASH_MIN"] for s in new_sh) < CONFIG["FLASH_TONES"]:
            fails.append(f"{model}: flat hit flash (top tone {new_sh[0]:.0%}, tones >= {CONFIG['FLASH_MIN']:.0%}: {sum(s >= CONFIG['FLASH_MIN'] for s in new_sh)})")
        mr = CONFIG["MAIN"][model]
        if len({maps[model]['flash'].get(pal[c]) for c in mr if c in pal}) < 3:
            fails.append(f"{model}: main material bands merge in the flash")
        sil[model] = frames[f"{model}_S_0"]
        rep.append((model, min(hs), max(hs), len(cols), max(orph), max(pieces), min(edge), min(lows), max(lows), G))
    names = list(CONFIG["MODELS"])
    sil_rep = []
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            if a.startswith("crusader") and b.startswith("crusader"):
                continue
            v = TB.iou(sil[a], sil[b])
            sil_rep.append((v, a, b))
            if v > CONFIG["SIL"]:
                fails.append(f"{a} and {b} share a silhouette (IoU {v:.2f})")
    vis = {}
    vc = [TA.rgb(c) for c in ("#1f1c2c", "#4a5a9a", "#9fd8ff")]
    for model in ("wall", "grabber", "herder", "charm"):
        for d in ("S", "SE", "SW", "E", "W"):
            a = frames[f"{model}_{d}_0"]
            n = sum(int(((a[:, :, :3] == np.array(c)).all(2) & (a[:, :, 3] > 0)).sum()) for c in vc)
            vis[(model, d)] = n
            need = CONFIG["VISOR"][0] if d == "S" else (CONFIG["VISOR"][1] if d in ("SE", "SW") else CONFIG["VISOR"][2])
            if n < need:
                fails.append(f"{model} {d}: visor {n} px < {need}")
    # round 2 gates: imp size; Shield Wall front shows its body (suit, white gloves, visor above the shield)
    imp_h = int(np.ptp(np.nonzero(frames["imp_S_0"][:, :, 3] > 0)[0]) + 1)
    if imp_h < CONFIG["IMP_MIN_H"]:
        fails.append(f"imp front height {imp_h} < {CONFIG['IMP_MIN_H']}")
    wall_body = wall_shows(json.load(open(f"{PX}/shieldwall_S.json"))["rows"])
    if wall_body < CONFIG["WALL_BODY_MIN"]:
        fails.append(f"Shield Wall front: {wall_body} suit pixels between visor and shield < {CONFIG['WALL_BODY_MIN']}")
    extra = {}
    for d in DIRS:
        for fi in range(7):
            extra[f"wraith-faded_{d}_{fi}"] = faded(frames[f"wraith_{d}_{fi}"], "#201810")
    for r in range(5):
        extra[f"cage{r}"] = cage(r)
    allf = dict(frames); allf.update(extra)
    keys = list(allf)
    cols_n = 26
    atlas = np.zeros(((len(keys) + cols_n - 1) // cols_n * 32, cols_n * 32, 4), np.uint8)
    index = {}
    for i, k in enumerate(keys):
        im = allf[k]
        x, y = (i % cols_n) * 32, (i // cols_n) * 32
        atlas[y:y + im.shape[0], x:x + im.shape[1]] = im
        index[k] = [x, y, im.shape[1], im.shape[0]]
    Image.fromarray(atlas).save("final/figures_atlas.png")
    json.dump({"index": index, "maps": maps, "ground": ground}, open("final/figures_atlas.json", "w"))
    W, H = 8 * 34, len(names) * 34
    sheet = np.zeros((H, W, 4), np.uint8); sheet[:, :, :3] = (22, 18, 28); sheet[:, :, 3] = 255
    for i, nm in enumerate(names):
        for j, d in enumerate(DIRS):
            TA.over(sheet[i * 34 + 1:i * 34 + 33, j * 34 + 1:j * 34 + 33], frames[f"{nm}_{d}_0"])
    Image.fromarray(sheet).resize((W * 3, H * 3), Image.NEAREST).save("final/figures_8dir_3x.png")
    gif = []
    for fi in range(1, 7):
        g = np.zeros((H, 4 * 34 + 68, 4), np.uint8); g[:, :, :3] = (22, 18, 28); g[:, :, 3] = 255
        for i, nm in enumerate(names):
            for j, d in enumerate(("S", "E", "N", "W")):
                TA.over(g[i * 34 + 1:i * 34 + 33, j * 34 + 1:j * 34 + 33], frames[f"{nm}_{d}_{fi}"])
        TA.over(g[1:33, 4 * 34 + 1:4 * 34 + 33], FL.sprite("kaymuse", f"S_walk{WALK[fi - 1]}"))
        TA.over(g[35:67, 4 * 34 + 1:4 * 34 + 33], FL.sprite("ranger", f"S_walk{WALK[fi - 1]}"))
        gif.append(Image.fromarray(g[:, :, :3]).resize((g.shape[1] * 3, H * 3), Image.NEAREST))
    gif[0].save("final/figures_walk_3x.gif", save_all=True, append_images=gif[1:], duration=167, loop=0)
    # flash sheet: every figure S normal / round 1 flash / round 2 flash
    fs = np.zeros((3 * 34, len(names) * 34, 4), np.uint8); fs[:, :, :3] = (22, 18, 28); fs[:, :, 3] = 255
    for i, nm in enumerate(names):
        a = frames[f"{nm}_S_0"]
        TA.over(fs[1:33, i * 34 + 1:i * 34 + 33], a)
        TA.over(fs[35:67, i * 34 + 1:i * 34 + 33], apply_map(a, oldmaps[nm]))
        TA.over(fs[69:101, i * 34 + 1:i * 34 + 33], apply_map(a, maps[nm]["flash"]))
    Image.fromarray(fs).resize((fs.shape[1] * 4, fs.shape[0] * 4), Image.NEAREST).save("final/flash_old_vs_new_4x.png")
    print("figure           height  colours orphans pieces edge  lowest  ground")
    for nm, h0, h1, nc, o, pc, e, l0, l1, G in rep:
        print(f"{nm:16s} {h0:2d}-{h1:2d}   {nc:2d}      {o:5.1%}  {pc}      {e:4.0%}  {l0}-{l1}   {G:.2f}")
    print("flash S frame: top tone share / readable tones >= 5%   round 1 -> round 2")
    for nm, o0, on, n0, nn in flat:
        print(f"  {nm:16s} {o0:4.0%} / {on}  ->  {n0:4.0%} / {nn}")
    print("visor px S/SE/SW/E/W:", "  ".join(f"{m} " + "/".join(str(vis[(m, d)]) for d in ("S", "SE", "SW", "E", "W")) for m in ("wall", "grabber", "herder", "charm")))
    print("highest silhouette overlaps:", ", ".join(f"{a}/{b} {v:.2f}" for v, a, b in sorted(sil_rep, reverse=True)[:4]))
    print(f"imp front height {imp_h}; Shield Wall front suit pixels between visor and shield {wall_body}")
    print(f"atlas sprites {len(keys)}")
    print("FAIL" if fails else "PASS", *fails[:40], sep="\n  ")
    return frames, maps


if __name__ == "__main__":
    main()

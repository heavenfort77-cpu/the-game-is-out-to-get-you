# Bakes pixelfx sprite sheets (rendered with --sheet --no-actor and the game's ramps) into one game atlas with 0 semi-transparent pixels.
# Steps per frame (pixel-vfx skill rule 2b): hard alpha cut at CUT, snap every kept pixel to the effect's own ramp in OKLab, orphan merge
# (sparks with no opaque neighbour are kept). Frames are cropped to the union box of all frames of the effect; the pivot moves with the crop.
# usage: python3 bake_pfx.py <out_png> <out_json>
import json, sys, os
import numpy as np
from PIL import Image
# ===================== CONFIG =====================
CONFIG = {
    # alpha cut: pixels at or above this alpha stay, the rest go
    "CUT": 128,
    # effects: name -> (pixelfx sheet folder, ramp the pixels snap to, darkest first); ramps = the game's own (Kaymuse crimson, tech teal)
    "FX": {
        "slash": ("/home/claude/pfx/out/slash_crimson/sword-slash", ["#3a0c16", "#6e1422", "#a01e32", "#c0283a", "#ff7a5c", "#ffd0c0", "#fff6ee"]),
        "press_slash": ("/home/claude/pfx/out/spark_crimson/hit-spark", ["#3a0c16", "#6e1422", "#a01e32", "#c0283a", "#ff7a5c", "#ffd0c0", "#fff6ee"]),
        "press_dash": ("/home/claude/pfx/out/spark_teal/hit-spark", ["#0c2624", "#174a46", "#2e6e66", "#3ad1c4", "#9cf2e8", "#e6f9ff", "#ffffff"]),
    },
    # orphan cap after the merge (pixel-vfx gate)
    "CAP_ORPHANS": 0.18,
}
# ==================================================
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
def oklab(c):
    c = c / 255.0; c = np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    l = 0.4122214708 * c[..., 0] + 0.5363325363 * c[..., 1] + 0.0514459929 * c[..., 2]
    m = 0.2119034982 * c[..., 0] + 0.6806995451 * c[..., 1] + 0.1073969566 * c[..., 2]
    s = 0.0883024619 * c[..., 0] + 0.2817188376 * c[..., 1] + 0.6299787005 * c[..., 2]
    l, m, s = np.cbrt(l), np.cbrt(m), np.cbrt(s)
    return np.stack([0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
                     0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s], -1)
def bake(frame, ramp):
    a = frame[..., 3] >= CONFIG["CUT"]
    R = np.array([rgb(h) for h in ramp]); RL = oklab(R)
    lab = oklab(frame[..., :3].astype(float))
    idx = np.argmin(((lab[..., None, :] - RL[None, None]) ** 2).sum(-1), -1)
    out = np.zeros(frame.shape, np.uint8); out[a, :3] = R[idx[a]].astype(np.uint8); out[a, 3] = 255
    h, w = a.shape; orph = sparks = 0
    src = out.copy()
    for y, x in zip(*np.nonzero(a)):
        nb = [tuple(src[y + dy, x + dx, :3]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y + dy < h and 0 <= x + dx < w and src[y + dy, x + dx, 3]]
        if not nb: sparks += 1; continue
        if tuple(src[y, x, :3]) not in nb: out[y, x, :3] = max(set(nb), key=nb.count)
    for y, x in zip(*np.nonzero(a)):
        nb = [tuple(out[y + dy, x + dx, :3]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y + dy < h and 0 <= x + dx < w and out[y + dy, x + dx, 3]]
        if nb and tuple(out[y, x, :3]) not in nb: orph += 1
    return out, orph, sparks, int(a.sum())
def main():
    out_png, out_json = sys.argv[1], sys.argv[2]
    effects, fails, rows = {}, [], []
    for name, (base, ramp) in CONFIG["FX"].items():
        sheet = np.array(Image.open(base + ".png").convert("RGBA")); meta = json.load(open(base + ".json"))["meta"]["pixelfx"]
        fw, fh = meta["frameSize"]; cols = meta["columns"]; n = meta["frames"]
        frames = [sheet[(i // cols) * fh:(i // cols + 1) * fh, (i % cols) * fw:(i % cols + 1) * fw] for i in range(n)]
        baked = []; to = ts = tp = 0
        for f in frames:
            b, o, s, p = bake(f, ramp); baked.append(b); to += o; ts += s; tp += p
        while baked and not baked[-1][..., 3].any(): baked.pop()
        m = np.zeros((fh, fw), bool)
        for b in baked: m |= b[..., 3] > 0
        ys, xs = np.nonzero(m); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        effects[name] = {"frames": [b[y0:y1, x0:x1] for b in baked], "pivot": [meta["pivot"][0] - int(x0), meta["pivot"][1] - int(y0)], "fps": meta["fps"]}
        share = to / max(tp, 1); rows.append(f"{name}: {len(baked)} frames {x1 - x0}x{y1 - y0}, orphans {share:.1%}, sparks {ts / max(tp, 1):.1%}, colours {len(ramp)}")
        if share > CONFIG["CAP_ORPHANS"]: fails.append(f"{name} orphans {share:.1%}")
    W = max(sum(f.shape[1] for f in e["frames"]) for e in effects.values()); H = sum(e["frames"][0].shape[0] for e in effects.values())
    atlas = np.zeros((H, W, 4), np.uint8); index = {}; y = 0
    for name, e in effects.items():
        x = 0; fh = e["frames"][0].shape[0]; fw = e["frames"][0].shape[1]
        for f in e["frames"]: atlas[y:y + fh, x:x + fw] = f; x += fw
        index[name] = {"x": 0, "y": y, "w": fw, "h": fh, "n": len(e["frames"]), "pivot": e["pivot"], "fps": e["fps"]}; y += fh
    semi = int(((atlas[..., 3] > 0) & (atlas[..., 3] < 255)).sum())
    if semi: fails.append(f"{semi} semi-transparent px")
    Image.fromarray(atlas).save(out_png); json.dump(index, open(out_json, "w"))
    print("\n".join(rows)); print(f"atlas {W}x{H}, semi-transparent px {semi}"); print("FAIL" if fails else "PASS", *fails, sep="\n  ")
if __name__ == "__main__": main()

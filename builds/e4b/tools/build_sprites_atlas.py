# Kaymuse + 5 rangers atlas for the game, from sprites20.json. Run: python3 build_sprites_atlas.py <sprites20.json> <out_dir>
# Rows: kaymuse, kaymuse_hit, red, blue, yellow, green, pink. Columns: 8 dirs (E SE S SW W NW N NE, index = round(atan2(fy, fx) / 45 deg) mod 8, y down)
# x 7 frames (stand, walk00, walk04, walk08, walk12, walk16, walk20). 32 px cells, alpha 0 or 255 only.
import json, sys, os
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
CONFIG = {
    # Kaymuse hit reaction colours (owner 07:54 "bounce and flash red"): every colour except the outline K maps by HSL lightness
    # to shade / base / lit of her crimson ramp. Band cuts at lightness 1/3 and 2/3 (the 9b test copy's cuts were lost); owner approved 2026-12-02 12:09 ("ok" on check_hit_3x.png).
    "HIT_RAMP": ["#6e1422", "#c0283a", "#ff7a5c"],
    "HIT_CUTS": (1 / 3, 2 / 3),
    # rows: (atlas row name, frame set, palette name)
    "ROWS": [("kaymuse", "kaymuse", "kaymuse"), ("kaymuse_hit", "kaymuse", "kaymuse_hit"), ("red", "ranger", "ranger"), ("blue", "ranger", "blue"),
             ("yellow", "ranger", "yellow"), ("green", "ranger", "green"), ("pink", "ranger", "pink")],
}
# ==================================================
DIRS = ["E", "SE", "S", "SW", "W", "NW", "N", "NE"]
FRAMES = ["", "_walk00", "_walk04", "_walk08", "_walk12", "_walk16", "_walk20"]


def rgb(h):
    return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def hsl_l(h):
    r, g, b = [v / 255 for v in rgb(h)]
    return (max(r, g, b) + min(r, g, b)) / 2


def main():
    src, out = sys.argv[1], sys.argv[2]
    S = json.load(open(src))
    pals = dict(S["pal"])
    lo, hi = CONFIG["HIT_CUTS"]
    R = CONFIG["HIT_RAMP"]
    pals["kaymuse_hit"] = {k: (v if k == "K" else R[0 if hsl_l(v) < lo else (1 if hsl_l(v) < hi else 2)]) for k, v in S["pal"]["kaymuse"].items()}
    rows = CONFIG["ROWS"]
    atlas = np.zeros((len(rows) * 32, len(DIRS) * len(FRAMES) * 32, 4), np.uint8)
    for ri, (name, fset, pal) in enumerate(rows):
        P = pals[pal]
        for di, d in enumerate(DIRS):
            for fi, f in enumerate(FRAMES):
                grid = S["frames"][fset][d + f]
                x0, y0 = (di * len(FRAMES) + fi) * 32, ri * 32
                for y, row in enumerate(grid):
                    for x, ch in enumerate(row):
                        if ch != ".":
                            atlas[y0 + y, x0 + x, :3] = rgb(P[ch]); atlas[y0 + y, x0 + x, 3] = 255
    os.makedirs(out, exist_ok=True)
    Image.fromarray(atlas).save(os.path.join(out, "sprites_atlas.png"))
    json.dump({"cell": 32, "rows": [r[0] for r in rows], "dirs": DIRS, "frames": len(FRAMES), "hitPal": pals["kaymuse_hit"]}, open(os.path.join(out, "sprites_atlas.json"), "w"))
    semi = int(((atlas[:, :, 3] > 0) & (atlas[:, :, 3] < 255)).sum())
    # check sheet: Kaymuse normal over hit, E stand + 6 walk frames, 3x
    sheet = np.zeros((64, 7 * 32, 4), np.uint8); sheet[:, :, :3] = (23, 18, 30); sheet[:, :, 3] = 255
    for row in (0, 1):
        for fi in range(7):
            cell = atlas[row * 32:(row + 1) * 32, fi * 32:(fi + 1) * 32]
            m = cell[:, :, 3] > 0
            sheet[row * 32:(row + 1) * 32, fi * 32:(fi + 1) * 32][m] = cell[m]
    Image.fromarray(sheet).resize((sheet.shape[1] * 3, 192), Image.NEAREST).save(os.path.join(out, "check_hit_3x.png"))
    print(f"atlas {atlas.shape[1]}x{atlas.shape[0]}, semi-transparent px {semi}, hit palette colours {len(set(pals['kaymuse_hit'].values()))}")
    print("PASS" if semi == 0 else "FAIL")


if __name__ == "__main__":
    main()

# Shield Wall Sidekicks (art pass B item 5: in play a column of links 16 px apart showed only helmets, "a column of blue balls").
# Each link keeps its approved body and walk frames (figures_baked.png, model "wall") and gets a tower shield held high, drawn as pixels:
# helmet crest over the shield's rim, so a stacked column reads as a wall of overlapping shields. Side views turn the shield three-quarters
# (the approved turret's rule); views from behind show the shield slung on the back (strap, no cross). Colour rows (warn, flash, suits) use the model's
# own colour maps (figures_atlas.json). Run: python3 shieldwall.py <figures_baked in> <figures_atlas.json> <figures_baked out>
import json, sys
import numpy as np
from PIL import Image
# ===================== CONFIG =====================
CONFIG = {
    # model rows in figures_baked.png: first row y, cell, frames per direction, direction order, rows
    "Y0": 704, "C": 32, "FR": 7, "DIRS": ["S", "SE", "E", "NE", "N", "NW", "W", "SW"], "ROWS": ["base", "warn", "flash", "r0", "r1", "r2", "r3"],
    # shield legend: o outline (his plum), R rim (ivory), r rim shade, s / b / l suit shade, base, lit, w emblem, k emblem shade
    "PAL": {"o": "#2b1620", "R": "#f6f2ea", "r": "#c9c3d0", "q": "#7c7690", "s": "#8e1d2c", "b": "#e2432a", "l": "#ff8456", "w": "#f6f2ea", "k": "#c9c3d0"},
    # shield top-left corner per view (x, y in the cell) for the standing frame; frames bob with the body's top row
    "AT": {"S": (8, 11), "SE": (13, 11), "SW": (8, 11), "E": (14, 11), "W": (7, 11), "N": (8, 11), "NE": (13, 11), "NW": (8, 11)},
}
# ==================================================
FRONT = ["..oooooooooooo..", ".oRRRRRRRRRRRro.", "oRRllllbbbbbsrro", "oRlllbbbbbbbbsro", "oRllbbbwkbbbbsro", "oRlbbbbwkbbbbsro", "oRlbbbbwkbbbbsro", "oRlbwwwwkwwkbsro", "oRlbkkkwkkkkbsro",
         "oRbbbbbwkbbbbsro", "oRbbbbbwkbbbssro", "oRbbbbbwkbbbssro", "oRbbbbbwkbbbssro", "orbbbbbwkbbsssro", ".orsbbbbbbssrro.", ".oorrsssssrrroo.", "...ooorrrrooo...", ".....oooooo....."]
TQ = ["...ooooooo..", "..oRRRRRrro.", ".oRllbbbbsro", ".oRlbbbbbsro", "oRllbbwkbsro", "oRlbbbwkbsro", "oRlbbbwkbsro", "oRlbwwwkwsro", "oRlbkkwkksro", "oRbbbbwkbsro", "oRbbbbwkssro", "oRbbbbwkssro",
      "oRbbbbwkssro", "orbbbbbbssro", ".orsbbbssrro", ".oorrssrrro.", "...oorrroo..", ".....ooo...."]


def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))


def stamp(a, rows, x0, y0):
    P = CONFIG["PAL"]
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch in P and 0 <= y0 + y < a.shape[0] and 0 <= x0 + x < a.shape[1]: a[y0 + y, x0 + x] = rgb(P[ch]) + (255,)


def link(cell, d, bob):
    x, y = CONFIG["AT"][d]; y += bob; back = d.startswith("N")
    rows = FRONT if d in ("S", "N") else (TQ if d in ("W", "SW", "NW") else [r[::-1] for r in TQ])
    if back: rows = [r.replace("w", "l").replace("k", "s") for r in rows]   # the inside of the shield slung behind: a strap, no cross
    out = cell.copy()
    # the old small shield (ivory, below the chest, outside the new one) goes; boots stay
    if d in ("S", "N"):
        out[y + 6:, :] = 0
        for bx in (10, 17):
            for yy, row in enumerate((".oooo.", "obblso", "obbsso", "oooooo")):
                for xx, ch in enumerate(row):
                    if ch in CONFIG["PAL"]: out[26 + yy, bx + xx] = rgb(CONFIG["PAL"][ch]) + (255,)
    else:
        white = {rgb(c) for c in ("#f6f2ea", "#c9c3d0", "#7c7690")}
        for yy in range(y + 4, 26):
            for xx in range(C32):
                if out[yy, xx, 3] and tuple(int(v) for v in out[yy, xx, :3]) in white: out[yy, xx] = 0
    stamp(out, rows, x, y); return out


C32 = 32
BODY = {"SE": "E", "NE": "E", "SW": "W", "NW": "W", "N": "S"}


def main():
    src, js, dst = sys.argv[1:4]
    im = np.array(Image.open(src).convert("RGBA")); maps = json.load(open(js))["maps"]["wall"]
    C, Y0, FR = CONFIG["C"], CONFIG["Y0"], CONFIG["FR"]; base = im[Y0:Y0 + C].copy(); new = base.copy()
    for di, d in enumerate(CONFIG["DIRS"]):
        top0 = None
        for f in range(FR):
            # diagonals take the side view's body, the back view the front's (behind the shield only the helmet and boots show)
            x = (di * FR + f) * C; sx = (CONFIG["DIRS"].index(BODY.get(d, d)) * FR + f) * C; cell = base[:, sx:sx + C]
            top = int(np.nonzero((cell[:, :, 3] > 0).any(1))[0][0]); top0 = top if top0 is None else top0
            new[:, x:x + C] = link(cell, d, top - top0)
    cols = {"#%02x%02x%02x" % tuple(int(v) for v in p[:3]) for p in new.reshape(-1, 4) if p[3]}
    print("maps", {k: len(v) for k, v in maps.items()}, "colours", len(cols), sorted(cols))
    for ri, row in enumerate(CONFIG["ROWS"]):
        mp = maps.get(row, {}) if row != "base" else {}
        if row != "base" and not mp: print("no map for", row)
        out = new.copy(); key = new[:, :, :3].astype(int) @ np.array([65536, 256, 1]); m = new[:, :, 3] > 0
        for a, b in mp.items():
            sel = m & (key == int(a[1:], 16)); out[sel, :3] = rgb(b)
        im[Y0 + ri * C:Y0 + ri * C + C] = out
    Image.fromarray(im).save(dst)


if __name__ == "__main__": main()

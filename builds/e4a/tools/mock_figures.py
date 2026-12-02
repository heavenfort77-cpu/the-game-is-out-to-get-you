# Test-only mock of figures_atlas.png/.json in the brief's schema, so the figure code can be exercised before the real atlas lands.
# Run: python3 tools/mock_figures.py <assets_dir>   (never into the real assets/ folder)
import json, os, sys
import numpy as np
from PIL import Image

MODELS = ["skeleton", "wraith", "summoner", "drone", "imp", "charm", "wall", "grabber", "herder", "crusader", "crusader_broken", "wraith-faded"]
SIDE = ["charm", "wall", "grabber", "herder"]
DIRS = ["S", "SE", "E", "NE", "N", "NW", "W", "SW"]
CELL = 24
BASE, DARK, EYE = "#c03030", "#401010", "#ffffff"


def rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def main():
    out = sys.argv[1]
    assert os.path.abspath(out) != os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "assets")), "mock goes to a copy only"
    keys = [(m, d, f) for m in MODELS for d in range(8) for f in range(7)]
    cols = 56
    rows = len(MODELS)
    img = np.zeros((rows * CELL + CELL, cols * CELL, 4), np.uint8)
    index = {}
    for mi, m in enumerate(MODELS):
        for d in range(8):
            for f in range(7):
                x, y = (d * 7 + f) * CELL, mi * CELL
                h = 10 + mi % 4 * 2
                img[y + 20 - h:y + 20, x + 7:x + 17] = rgb(BASE) + [255]
                img[y + 20 - h:y + 21 - h + 1, x + 7:x + 17] = rgb(DARK) + [255]
                ex = x + 8 + d
                img[y + 22 - h:y + 24 - h, ex:ex + 2] = rgb(EYE) + [255]
                img[y + 20:y + 21, x + 8 + f:x + 10 + f] = rgb(DARK) + [255]
                index["%s_%s_%d" % (m, DIRS[d], f)] = [x, y, CELL, CELL]
    for c in range(5):
        x, y = c * CELL, rows * CELL
        img[y + 2:y + 22, x + 2:x + 22] = [255, 255, 255, 255]
        img[y + 4:y + 20, x + 4:x + 20] = [0, 0, 0, 0]
        index["cage%d" % c] = [x, y, CELL, CELL]
    maps = {}
    for m in MODELS:
        if m == "wraith-faded":
            continue
        mm = {"warn": {BASE: "#fff2a8"}, "flash": {BASE: "#f3ead2", DARK: "#ffffff"}}
        if m in SIDE:
            for r, col in enumerate(["#3a7bff", "#f2d23c", "#3ccf5a", "#ff6fb5"]):
                mm["r%d" % r] = {BASE: col}
        maps[m] = mm
    ground = {m: 20 for m in MODELS if m != "wraith-faded"}
    Image.fromarray(img, "RGBA").save(os.path.join(out, "figures_atlas.png"))
    json.dump({"index": index, "maps": maps, "ground": ground}, open(os.path.join(out, "figures_atlas.json"), "w"))
    print("mock figures: %d keys -> %s" % (len(index), out))


if __name__ == "__main__":
    main()

# Build-screen icons (14 x 14) from the art pass models: turret (4 aims), laser (4 aims), lantern, tesla, saw ray-cast at icon size
# (traps3d.render with a scale, never a shrunk sprite), spikes as pixels. An amber tick on the edge keeps the aim readable, as before.
# Patches the icons' rects in builds/e4b/assets/ui_atlas.png (the other icons and every other UI piece untouched).
# Run: python3 art/traps/icons.py <ui_atlas in> <ui rects json> <ui_atlas out>
import json, os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import traps3d as T3
from traps3d import RAMP, OUTLINE, hexrgb
# per icon: ground row and scale (px per model unit)
CFG = {"turret": (15, 0.68), "laser": (13, 0.66), "lantern": (18, 0.82), "tesla": (14, 0.62), "saw": (12, 0.62)}
TICK = {"turret": ("#f0b848", "#a86a28"), "laser": ("#ff5a6a", "#c0283a")}


def tick(im, d, cols):
    """A 3 px arrowhead on the edge the piece aims at (0 E, 1 S, 2 W, 3 N)."""
    for k, (a, b) in enumerate(((0, 0), (1, -1), (1, 1), (1, 0))):
        u, v = 13 - a, 7 + b if d in (0, 2) else 6 + b
        x, y = {0: (u, v), 2: (13 - u, v), 1: (v, u), 3: (v, 13 - u)}[d]
        im[y, x, :3] = hexrgb(cols[0] if k == 0 or k == 3 else cols[1]); im[y, x, 3] = 255


def main():
    T3.RAMP["copper"] = ["#5a2a14", "#a8562a", "#e08a4a", "#e08a4a"]  # icon: no highlight on the coils (a checker at this size)
    A = np.array(Image.open(sys.argv[1]).convert("RGBA")); J = json.load(open(sys.argv[2])); S = {}
    rnd = lambda parts, m, k: T3.render(parts, m, OUTLINE["yours"], (14, 14, CFG[k][0]), CFG[k][1])
    # the turret icon always shows the face (14 px side views were mush); the tick gives the aim
    for d in range(4):
        S["i_turret_%d" % d] = rnd(T3.turret("yours", 2, 0), T3.side_map("yours", 0), "turret"); tick(S["i_turret_%d" % d], d, TICK["turret"])
        S["i_laser_%d" % d] = rnd(T3.laser(d), T3.side_map("yours", 0), "laser"); tick(S["i_laser_%d" % d], d, TICK["laser"])
    S["i_lantern"] = rnd(T3.lantern(0), T3.side_map("yours", 0), "lantern")
    S["i_tesla"] = rnd(T3.tesla(0), T3.side_map("yours", 0), "tesla")
    S["i_saw"] = rnd(T3.saw(0), T3.side_map("yours", 0), "saw")
    # spikes: the plate and three needles (the in-game needle at icon width)
    im = np.zeros((14, 14, 4), np.uint8); st = [hexrgb(c) for c in RAMP["steel"]]; cr = [hexrgb(c) for c in RAMP["crimson"]]; oc = hexrgb(OUTLINE["yours"])
    def px(x, y, c): im[y, x, :3] = c; im[y, x, 3] = 255
    for x in range(1, 13):
        for y in range(10, 13): px(x, y, hexrgb(RAMP["iron"][2] if y == 10 else RAMP["iron"][1]))
    for cx, top in ((3, 4), (7, 1), (11, 4)):
        for y in range(top, 11):
            w = 1 if y < top + 2 else 2 if y < 9 else 3
            for k in range(-1, 3): 
                xx = cx - 1 + k - (0 if w < 3 else 0)
                if 0 <= xx < 14 and (k in (0, w + 0) or k == -1) and im[y, xx, 3] == 0: px(xx, y, oc)
            for k in range(w): px(cx - 1 + k if w == 3 else cx - 1 + k, y, st[3] if k == 0 else st[2] if k == 1 else st[1])
        for k in range(3): px(cx - 1 + k, 10, cr[2] if k < 2 else cr[1])
    S["i_spike"] = im
    for k, im in S.items():
        x, y, w, h = J[k]; A[y:y + h, x:x + w] = im
    Image.fromarray(A).save(sys.argv[3])


main()

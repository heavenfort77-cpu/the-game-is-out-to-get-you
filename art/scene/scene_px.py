# Batch E1: tower passes (4x) -> 416x208 pixel-art start screen background in the game palette.
# usage: python3 scene_px.py <passdir> <out.png>    (also writes <out>.json with gate numbers)
import json, sys, math, random
import numpy as np
from PIL import Image
IN, OUTP = sys.argv[1], sys.argv[2]
# ===================== CONFIG =====================
CONFIG = {
    "W": 416, "H": 208,
    # material ramps, darkest first (stone and rock from the floor and Kaymuse's dress plums; trim = Kaymuse's gold; glow = her crimson
    # blade; horn = her horns). Tones are picked per material by the lit pass's percentiles TONE_Q, so every part uses its full ramp.
    "RAMPS": {
        "rock":   ["#0c0910", "#17121e", "#241c2e", "#3a2e48"],
        "stone":  ["#1a1422", "#2e2430", "#4a3a4c", "#6e5a78"],
        "stone2": ["#140f1b", "#211a2b", "#2f2540", "#43365a"],
        "bridge": ["#17121e", "#2e2430", "#4a3a4c", "#5e4c66"],
        "trim":   ["#6b4a1c", "#a86a28", "#f0b848", "#ffe08a"],
        "horn":   ["#6e6050", "#b49c80", "#efe2c8", "#fff6ee"],
        "glow":   ["#c0283a", "#ff5a4a", "#ff7a5c", "#ffd0a0"],
        "void":   ["#0c0910", "#0c0910", "#0c0910", "#0c0910"],
        "lava":   ["#c0283a", "#c0283a", "#ff5a4a", "#ff7a5c"],
    },
    # lit-pass percentiles that split each material into its 4 tones
    "TONE_Q": (30, 65, 90),
    # silhouette outline against the sky, and the crimson rim on edges facing right (the pit's glow, like Kaymuse's rim light)
    "OUTLINE": "#0c0910", "RIM": "#7a1e34", "RIM_ON": ("stone", "rock", "stone2", "horn", "bridge"),
    # depth step (scene units) that draws an inner contact line in the material's darkest tone
    "LINE": 1.2,
    # sky bands top to horizon (rows given as fractions of the height where each band starts), dithered 2 rows at each seam
    "SKY": [("#0c0910", 0.0), ("#130d1b", 0.18), ("#1b1026", 0.36), ("#261230", 0.52), ("#38142e", 0.66), ("#521a2c", 0.78)],
    # moon behind the right horn: centre (game px) and radius, 3 tones and crater spots
    "MOON": (322, 46, 24), "MOON_RAMP": ["#a8968c", "#d8cbbd", "#f3ead2"],
    # far mountain ridges: colour, base row, height in px, roughness
    "RIDGES": [("#1f1029", 150, 34, 0.9), ("#2a1430", 166, 22, 0.7)],
    # stars: count and the two colours
    "STARS": (46, "#c9c3d0", "#6e6878"),
    "SEED": 11,
}
# ==================================================
W, H = CONFIG["W"], CONFIG["H"]
rnd = random.Random(CONFIG["SEED"])
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
ids = json.load(open(f"{IN}/tower_ids.json")); names = list(ids)
def srgb(c):
    c = c / 255.0; return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055) * 255
idcol = np.array([srgb(np.array(ids[n], float)) for n in names])
im = np.array(Image.open(f"{IN}/tower_id.png").convert("RGBA")).astype(float)
lit = np.array(Image.open(f"{IN}/tower_lit.png").convert("L")).astype(float) / 255
dimg = np.array(Image.open(f"{IN}/tower_depth.png"))
dep = dimg[..., 0].astype(float) / (65535.0 if dimg.dtype == np.uint16 else 255.0)
fig = im[..., 3] > 127
mid = np.where(fig, ((im[..., None, :3] - idcol[None, None]) ** 2).sum(-1).argmin(-1), -1)
# ---- 4x4 vote ----
M = np.full((H, W), -1, int); L = np.zeros((H, W)); Z = np.ones((H, W))
for by in range(H):
    for bx in range(W):
        b = mid[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4]
        if (b >= 0).sum() < 8: continue
        k = np.bincount(b[b >= 0]).argmax()
        # small bright parts (windows, lamps, trim) win the block with 3+ of its 16 pixels
        for f in ("glow", "trim", "horn"):
            if f in names and (b == names.index(f)).sum() >= 3: k = names.index(f); break
        M[by, bx] = k; sel = b == k
        L[by, bx] = lit[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4][sel].mean(); Z[by, bx] = np.median(dep[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4][sel])
# ---- tones per material by percentiles ----
img = np.zeros((H, W, 3), np.uint8)
tone = np.zeros((H, W), int)
for k, n in enumerate(names):
    sel = M == k
    if not sel.any(): continue
    qs = np.percentile(L[sel], CONFIG["TONE_Q"])
    t = np.digitize(L, qs)
    tone[sel] = t[sel]
    ramp = CONFIG["RAMPS"][n]
    for i in range(4):
        img[sel & (t == i)] = rgb(ramp[i])
# orphan merge: an object pixel whose colour has no 4-neighbour of the same colour in its material takes the commonest neighbour colour
for _ in range(2):
    src = img.copy()
    for y in range(1, H - 1):
        for x in range(1, W - 1):
            if M[y, x] < 0: continue
            nb = [tuple(src[y + dy, x + dx]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if M[y + dy, x + dx] == M[y, x]]
            if len(nb) >= 3 and tuple(src[y, x]) not in nb:
                img[y, x] = max(set(nb), key=nb.count)
# inner contact lines from depth: the farther pixel of a big depth step takes its darkest tone
far = Z * 32.0 + 8.0
for y in range(H):
    for x in range(W):
        if M[y, x] < 0: continue
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H and M[ny, nx] >= 0 and far[y, x] - far[ny, nx] > CONFIG["LINE"]:
                img[y, x] = rgb(CONFIG["RAMPS"][names[M[y, x]]][0]); break
# ---- sky ----
sky = np.zeros((H, W, 3), np.uint8)
bands = CONFIG["SKY"]
for y in range(H):
    f = y / H; i = max(j for j, (_, s) in enumerate(bands) if s <= f)
    sky[y, :] = rgb(bands[i][0])
    if i + 1 < len(bands):
        seam = int(bands[i + 1][1] * H)
        if seam - 2 <= y < seam:                        # 2-row checker dither into the next band
            sky[y, (np.arange(W) + y) % 2 == 0] = rgb(bands[i + 1][0])
n_st, c1, c2 = CONFIG["STARS"]
for s in range(n_st):
    x, y = rnd.randrange(W), rnd.randrange(int(H * 0.55))
    sky[y, x] = rgb(c1 if s % 3 == 0 else c2)
mx, my, mr = CONFIG["MOON"]
for y in range(H):
    for x in range(W):
        d = math.hypot(x + 0.5 - mx, y + 0.5 - my)
        if d < mr:
            lx = (x - mx + (y - my)) / (mr * 1.4)            # lit from the upper left
            sky[y, x] = rgb(CONFIG["MOON_RAMP"][0 if lx > 0.45 else (1 if lx > -0.2 else 2)])
for cx, cy, r in ((314, 40, 4), (330, 54, 3), (318, 58, 2), (336, 38, 2)):  # craters
    for y in range(cy - r, cy + r + 1):
        for x in range(cx - r, cx + r + 1):
            if math.hypot(x - cx, y - cy) <= r and math.hypot(x + 0.5 - mx, y + 0.5 - my) < mr - 1:
                sky[y, x] = rgb(CONFIG["MOON_RAMP"][0])
for col, base, hgt, rough in CONFIG["RIDGES"]:
    # smooth ridge: a few sines plus a slow random walk, then slopes of at most 1 px per column (round 1 noise read as a forest)
    ph = [rnd.uniform(0, 6.3) for _ in range(3)]
    hh = [base - hgt * (0.55 + 0.25 * math.sin(x / 41.0 + ph[0]) + 0.15 * math.sin(x / 17.0 + ph[1]) + 0.08 * rough * math.sin(x / 7.0 + ph[2])) for x in range(W)]
    for x in range(1, W):
        hh[x] = max(hh[x - 1] - 1, min(hh[x - 1] + 1, hh[x]))
    for x in range(W):
        sky[int(max(0, hh[x])):, x] = rgb(col)
# ---- compose: outline the silhouette against the sky, crimson rim on right-facing edges ----
out = sky.copy()
obj = M >= 0
out[obj] = img[obj]
ol, rim = rgb(CONFIG["OUTLINE"]), rgb(CONFIG["RIM"])
rimset = {names.index(n) for n in CONFIG["RIM_ON"] if n in names}
for y in range(H):
    for x in range(W):
        if obj[y, x]:
            if x + 1 < W and not obj[y, x + 1] and M[y, x] in rimset and tone[y, x] >= 1:
                out[y, x] = rim
            continue
        if any(0 <= x + dx < W and 0 <= y + dy < H and obj[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            out[y, x] = ol
Image.fromarray(out).save(OUTP)
cols = {tuple(p) for p in out.reshape(-1, 3)}
# gates: colours on screen, tower vs sky contrast at the silhouette (outline included), window brightest
def lum(c):
    c = c / 255.0; c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
rep = {"colours": len(cols), "object_px": int(obj.sum())}
print(json.dumps(rep))
json.dump(rep, open(OUTP + ".json", "w"))

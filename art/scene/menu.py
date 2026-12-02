# Batch E1: start menu over the tower (after the owner's reference video: carved title plate with gems, stone buttons, torches light
# up on the hovered button). Writes the overlay pieces and a play-size sample. usage: python3 menu.py <bg.png> <outdir>
import json, sys, os, math
import numpy as np
from PIL import Image
BG, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
# ===================== CONFIG =====================
CONFIG = {
    # title plate: top-left corner and size (game px); the tower keeps the right half
    "PLATE": (14, 15, 216, 66),
    # buttons: left x, first top y, size, gap (24 px = 45 CSS px on a 390 px tall phone, rule: 44 px targets); labels (no Quit: a browser tab has nothing to quit to)
    "BTN": (62, 88, 120, 24, 5), "LABELS": ["START", "OPTIONS", "CREDITS"],
    # stone (Kaymuse's dress plums), gold trim, crimson gems, ivory text, outline
    "STONE": ["#1a1422", "#2e2430", "#4a3a4c", "#6e5a78"], "GOLD": ["#6b4a1c", "#a86a28", "#f0b848", "#ffe08a"],
    "GEM": ["#6e1422", "#c0283a", "#ff7a5c", "#ffd0a0"], "IVORY": ["#8a7a64", "#b49c80", "#efe2c8", "#fff6ee"],
    "OUTLINE": "#0c0910", "TEXT_IDLE": ["#2b2337", "#a898b4"], "HORN": ["#6e6050", "#b49c80", "#efe2c8"],
    # torch flame ramp and frames per second of its 3-frame loop
    "FLAME": ["#c0283a", "#ff7a3c", "#ffd040", "#fff6ee"], "FLAME_FPS": 8,
    # hint line under the buttons
    "HINT": "TAP OR PRESS ENTER",
}
# ==================================================
def rgb(h): return [int(h[i:i + 2], 16) for i in (1, 3, 5)]
def put(a, x, y, c):
    if 0 <= x < a.shape[1] and 0 <= y < a.shape[0]: a[y, x, :3] = rgb(c); a[y, x, 3] = 255
# 5x7 capitals, '#' = pixel
FONT = {
 'A': [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"], 'C': [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
 'D': ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."], 'E': ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
 'G': [".###.", "#...#", "#....", "#.###", "#...#", "#...#", ".####"], 'H': ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
 'I': ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"], 'M': ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
 'N': ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"], 'O': [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
 'P': ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."], 'R': ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
 'S': [".####", "#....", "#....", ".###.", "....#", "....#", "####."], 'T': ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
 'U': ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."], 'Y': ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
 'L': ["#....", "#....", "#....", "#....", "#....", "#....", "#####"], 'F': ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
 'W': ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"], ' ': ["...", "...", "...", "...", "...", "...", "..."],
}
def text_w(s, sc): return sum((len(FONT[ch][0]) + 1) * sc for ch in s) - sc
def draw_text(a, s, x, y, sc, face, shade, outline):
    """capitals at scale sc: face colour, the lower half in the shade colour (carved bevel), 1 px outline around the whole word"""
    m = np.zeros((7 * sc + 2, text_w(s, sc) + 2), bool); cx = 1
    for ch in s:
        g = FONT[ch]
        for gy, row in enumerate(g):
            for gx, c in enumerate(row):
                if c == '#': m[1 + gy * sc:1 + (gy + 1) * sc, cx + gx * sc:cx + (gx + 1) * sc] = True
        cx += (len(g[0]) + 1) * sc
    hh, ww = m.shape
    for yy in range(-1, hh + 1):
        for xx in range(-1, ww + 1):
            inside = 0 <= yy < hh and 0 <= xx < ww and m[yy, xx]
            if inside:
                put(a, x + xx, y + yy, face if (yy - 1) < 4 * sc else shade)
            elif outline and any(0 <= yy + dy < hh and 0 <= xx + dx < ww and m[yy + dy, xx + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1), (1, -1), (-1, -1))):
                put(a, x + xx, y + yy, outline)
def slab(a, x0, y0, w, h, stone, gold, corner=3):
    """a carved stone slab: outline, gold rim, stone face lit on top and left, shaded bottom and right, chipped corners"""
    O = CONFIG["OUTLINE"]
    for y in range(h):
        for x in range(w):
            cut = min(x, w - 1 - x) + min(y, h - 1 - y) < corner
            if cut: continue
            edge = min(x, w - 1 - x) == 0 or min(y, h - 1 - y) == 0 or min(x, w - 1 - x) + min(y, h - 1 - y) == corner
            if edge: put(a, x0 + x, y0 + y, O); continue
            rim = min(x, w - 1 - x) == 1 or min(y, h - 1 - y) == 1 or min(x, w - 1 - x) + min(y, h - 1 - y) == corner + 1
            if rim: put(a, x0 + x, y0 + y, gold[2] if (y < h / 2 and x < w - 3) else gold[1]); continue
            if y == 2: c = stone[3]
            elif x == 2: c = stone[2]
            elif y >= h - 3: c = stone[0]
            elif x >= w - 3: c = stone[1]
            else: c = stone[2] if y < 5 else stone[1]
            put(a, x0 + x, y0 + y, c)
def gem(a, cx, cy, r):
    G = CONFIG["GEM"]
    for y in range(-r - 1, r + 2):
        for x in range(-r - 1, r + 2):
            d = abs(x) + abs(y)
            if d == r + 1: put(a, cx + x, cy + y, CONFIG["OUTLINE"])
            elif d <= r: put(a, cx + x, cy + y, G[3] if (x < 0 and y < 0 and d <= 1) else G[2] if (x <= 0 and y <= 0) else G[1] if x + y < r else G[0])
def horn(a, x0, y0, side):
    """Kaymuse's horn on a top corner of the plate: a curve stamped with discs from 3.2 px radius down to 0.6, 3 tones, outlined"""
    H = CONFIG["HORN"]; m = np.zeros((208, 416), int)
    for i in range(40):
        t = i / 39
        x = x0 + side * (10 * t - 3 * t * t); y = y0 - 16 * t + 4 * t * t * t
        r = 3.2 - 2.6 * t
        for yy in range(int(y - r) - 1, int(y + r) + 2):
            for xx in range(int(x - r) - 1, int(x + r) + 2):
                if 0 <= yy < 208 and 0 <= xx < 416 and math.hypot(xx + 0.5 - x, yy + 0.5 - y) <= r:
                    m[yy, xx] = max(m[yy, xx], 1 + (xx - x) * side < 0) + 1
    for yy, xx in zip(*np.nonzero(m)):
        put(a, xx, yy, H[2] if m[yy, xx] >= 2 and (xx * side) < (x0 * side + 4) else H[1])
    for yy, xx in zip(*np.nonzero(m)):
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            if 0 <= yy + dy < 208 and 0 <= xx + dx < 416 and m[yy + dy, xx + dx] == 0 and a[yy + dy, xx + dx, 3] == 0:
                put(a, xx + dx, yy + dy, CONFIG["OUTLINE"])
def torch(a, x, y, frame):
    """iron sconce cup 7x5 on a 3x6 stem with a 7x11 flame that flickers over 3 frames (round 1's 5x8 flame read as a dot)"""
    O = CONFIG["OUTLINE"]; F = CONFIG["FLAME"]
    for dy in range(5):
        for dx in range(7):
            if dy == 4 and dx in (0, 6): continue
            put(a, x + dx, y + 11 + dy, O if dx in (0, 6) or dy == 4 else ("#f0b848" if dy == 0 else "#a86a28" if dy == 1 else "#6b4a1c"))
    for dy in range(6):
        for dx in (2, 3, 4):
            put(a, x + dx, y + 16 + dy, O if dx != 3 else "#4a3a4c")
    shapes = [["...3...", "..33...", "..323..", ".3223..", ".2222.3", "321112.", "2211122", "2210122", ".21012.", ".21112.", "..222.."],
              ["....3..", "...33..", "..323..", "..2223.", "3.2222.", ".211123", "2211122", "2210122", ".21012.", ".21112.", "..222.."],
              ["..3....", "..33...", ".323...", ".3222..", ".2222..", "3211123", "2211122", "2210122", ".21012.", ".21112.", "..222.."]][frame % 3]
    for dy, row in enumerate(shapes):
        for dx, c in enumerate(row):
            if c != '.': put(a, x + dx, y + dy, F[{'0': 3, '1': 2, '2': 1, '3': 0}[c]])
def overlay(hover, frame):
    a = np.zeros((208, 416, 4), np.uint8)
    px, py, pw, ph = CONFIG["PLATE"]
    slab(a, px, py, pw, ph, CONFIG["STONE"], CONFIG["GOLD"], corner=5)
    for cx0, cy0, path in ((px + 22, py + 52, "RRDRRDRR"), (px + pw - 40, py + 12, "DRDDRD"), (px + 60, py + 60, "RURRR")):
        x, y = cx0, cy0
        for st in path:
            put(a, x, y, CONFIG["STONE"][0]); put(a, x, y - 1, CONFIG["STONE"][3])
            x += st == "R"; y += (st == "D") - (st == "U")
    for s, hx in ((-1, px + 12), (1, px + pw - 13)): horn(a, hx, py + 3, s)
    gem(a, px + pw // 2, py + 1, 4)
    for gx in (px + 10, px + pw - 11): gem(a, gx, py + ph - 9, 2)
    s1, s2 = "THE GAME IS", "OUT TO GET YOU"
    draw_text(a, s1, px + (pw - text_w(s1, 1)) // 2, py + 9, 1, CONFIG["IVORY"][2], CONFIG["IVORY"][1], CONFIG["OUTLINE"])
    draw_text(a, s2, px + (pw - text_w(s2, 2)) // 2 - 1, py + 22, 2, CONFIG["GOLD"][3], CONFIG["GOLD"][1], CONFIG["OUTLINE"])
    # thorn rule under the title
    for x in range(px + 30, px + pw - 30):
        put(a, x, py + 46, CONFIG["GOLD"][1] if x % 6 else CONFIG["GEM"][1])
        if x % 6 == 0: put(a, x, py + 45, CONFIG["GEM"][2])
    s3 = "THE DEMON LORD'S DUNGEON".replace("'", "")
    bx, by, bw, bh, gap = CONFIG["BTN"]
    for i, lab in enumerate(CONFIG["LABELS"]):
        y = by + i * (bh + gap); on = i == hover
        slab(a, bx, y, bw, bh, CONFIG["STONE"], CONFIG["GOLD"] if on else ["#2b2337", "#3d3150", "#4a3a4c", "#6e5a78"], corner=4)
        tw = text_w(lab, 2)
        draw_text(a, lab, bx + (bw - tw) // 2 - 1, y + 4, 2, CONFIG["IVORY"][3] if on else CONFIG["TEXT_IDLE"][1], CONFIG["IVORY"][2] if on else "#7c7690", CONFIG["OUTLINE"])
        if on:
            torch(a, bx - 11, y - 2, frame); torch(a, bx + bw + 4, y - 2, frame + 1)
    hint = CONFIG["HINT"]
    draw_text(a, hint, bx + (bw - text_w(hint, 1)) // 2, by + 3 * (bh + gap) + 2, 1, "#a898b4", "#7c7690", CONFIG["OUTLINE"])
    return a
bg = np.array(Image.open(BG).convert("RGBA"))
def comp(ov):
    c = bg.copy(); m = ov[:, :, 3] > 0; c[m] = ov[m]; return c
frames = []
for hv in range(3):
    for f in range(6):
        frames.append(Image.fromarray(comp(overlay(hv, f))[:, :, :3]).resize((1248, 624), Image.NEAREST))
frames[0].save(f"{OUT}/start_menu_3x.png")
frames[0].save(f"{OUT}/start_menu_hover_3x.gif", save_all=True, append_images=frames[1:], duration=int(1000 / CONFIG["FLAME_FPS"]), loop=0)
ov = overlay(0, 0)
Image.fromarray(ov).save(f"{OUT}/menu_overlay_1x.png")
# gates: no semi-transparent pixels; text contrast vs its slab; overlay colours; buttons at least 44 CSS px tall on a 390 px tall phone
def lum(c):
    c = np.array(c) / 255.0; c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def cr(a, b): la, lb = lum(rgb(a)), lum(rgb(b)); return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
fails = []
semi = int(((ov[:, :, 3] > 0) & (ov[:, :, 3] < 255)).sum())
if semi: fails.append(f"{semi} semi-transparent pixels")
t_on, t_off, title = cr(CONFIG["IVORY"][3], CONFIG["STONE"][1]), cr(CONFIG["TEXT_IDLE"][1], CONFIG["STONE"][1]), cr(CONFIG["GOLD"][3], CONFIG["STONE"][1])
for nm, v in (("hover text", t_on), ("idle text", t_off), ("title", title)):
    if v < 4.5: fails.append(f"{nm} contrast {v:.1f}:1 < 4.5")
cols = {tuple(p[:3]) for p in ov.reshape(-1, 4) if p[3]}
phone_btn = CONFIG["BTN"][3] * 390 / 208
if phone_btn < 44: fails.append(f"button {phone_btn:.0f} CSS px tall on a 390 px phone < 44")
print(json.dumps({"overlay_colours": len(cols), "text_contrast": [round(t_on, 1), round(t_off, 1), round(title, 1)], "button_css_px_phone": round(phone_btn), "semi": semi}))
print("FAIL" if fails else "PASS", *fails, sep="\n  ")

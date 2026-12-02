# Batch E2: throne room (inside the tower's crown) at game scale, Kaymuse seated on her throne, her opening line; plus the intro's
# zoom storyboard from the start screen through the tower window. usage: python3 room.py <outdir>
import json, math, os, sys, glob
import numpy as np
from PIL import Image
sys.path.insert(0, '/home/claude/art9')
import floor as FL
OUT = sys.argv[1] if len(sys.argv) > 1 else "out"; os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
# ===================== CONFIG =====================
CONFIG = {
    "W": 416, "H": 208,
    # back wall height (rows), brick size, wall ramp darkest first (plum stone a step lighter than the floor)
    "WALL_H": 84, "BRICK": (16, 8), "WALL": ["#120d17", "#241c2e", "#2e2438", "#3a2e48"],
    # arched window behind the throne: centre x, top, half width, bottom
    "WIN": (208, 6, 30, 70),
    # pillars: x centres, width; crimson banners: x centres, top, size
    "PILLARS": (34, 132, 284, 382), "PILLAR_W": 18, "BANNERS": (92, 324), "BANNER": (8, 22, 48),
    # throne ground point in the room (where her seat stands) and the carpet width
    "THRONE_AT": (208, 116), "CARPET_W": 40,
    # trapdoor in front of the dais: the pit every ranger throws her into
    "TRAP": (208, 150, 30, 16),
    # material ramps for the throne (darkest first)
    "RAMPS": {"stone": ["#1a1422", "#2e2430", "#4a3a4c", "#6e5a78"], "trim": ["#6b4a1c", "#a86a28", "#f0b848", "#ffe08a"],
              "velvet": ["#4a0f1c", "#6e1422", "#6e1422", "#a01e32"], "horn": ["#6e6050", "#b49c80", "#efe2c8", "#fff6ee"],
              "bone": ["#6e6050", "#b49c80", "#d8ccb0", "#efe2c8"], "void": ["#0c0910"] * 4, "glow": ["#c0283a", "#ff5a4a", "#ff7a5c", "#ffd0a0"]},
    "OUTLINE": "#0c0910",
    # dialog box and her opening line (draft for the owner); text colours
    "LINE_SPEAKER": "Kaymuse",
    "LINE": ["Another Hero. Another \"chosen one\". How original.",
             "Fine. I'll build him a dungeon so cruel he begs to be un-chosen."],
    "TEXT": "#efe2c8", "NAME": "#f0b848",
    # intro timing for the storyboard: zoom frames, flash, iris frames, typing frames
    "ZOOM_N": 14, "ZOOM_MAX": 7.0, "IRIS_N": 6, "TYPE_N": 10,
    # push-in on the throne after the iris (round 1 at 1x: Kaymuse was a dark 32 px shape on a dark throne): scale and frames
    "PUSH": 2.0, "PUSH_N": 8,
}
# ==================================================
W, H = CONFIG["W"], CONFIG["H"]
def rgb(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.uint8)
def put(a, x, y, c):
    if 0 <= x < a.shape[1] and 0 <= y < a.shape[0]: a[y, x, :3] = rgb(c) if isinstance(c, str) else c; a[y, x, 3] = 255
room = np.zeros((H, W, 4), np.uint8); room[..., 3] = 255
# ---- floor (approved floor tiles) and back wall ----
fl = FL.room(FL.floor_new, W // 16 + 1, H // 16 + 1)
room[:, :, :] = fl[:H, :W]
WALL = CONFIG["WALL"]; bw, bh = CONFIG["BRICK"]
for y in range(CONFIG["WALL_H"]):
    row = y // bh; off = (row % 2) * (bw // 2)
    for x in range(W):
        bx, by = (x + off) % bw, y % bh
        c = WALL[0] if (bx == bw - 1 or by == bh - 1) else WALL[3] if by == 0 else WALL[1] if by >= bh - 3 else WALL[2]
        if c == WALL[2] and FL.h((x + off) // bw, row) < 0.18: c = WALL[1]           # some darker bricks
        put(room, x, y, c)
WH = CONFIG["WALL_H"]
for x in range(W):
    put(room, x, WH - 4, "#6b4a1c"); put(room, x, WH - 3, "#f0b848" if x % 9 else "#c0283a"); put(room, x, WH - 2, "#6b4a1c"); put(room, x, WH - 1, "#0c0910")
    put(room, x, WH, "#0c0910")                                               # shadow line where the wall meets the floor
# ---- window: night sky, moon and stars through a gold-framed arch ----
cx, wt, hw, wb = CONFIG["WIN"]
sky = ["#0c0910", "#130d1b", "#1b1026", "#261230"]
for y in range(wt, wb):
    for x in range(cx - hw, cx + hw + 1):
        dx = x - cx; top = wt + hw - math.sqrt(max(0, hw * hw - dx * dx)) if y < wt + hw else wt
        if y < top: continue
        put(room, x, y, sky[min(3, (y - wt) * 4 // (wb - wt))])
for (sx, sy) in ((190, 24), (222, 18), (231, 40), (184, 50), (214, 58), (200, 36)):
    put(room, sx, sy, "#c9c3d0")
for y in range(wt, wb):                                                       # moon, upper right of the window
    for x in range(cx - hw, cx + hw + 1):
        d = math.hypot(x + 0.5 - (cx + 12), y + 0.5 - (wt + 26))
        if d < 10 and room[y, x, :3].tolist() != [0, 0, 0] and tuple(room[y, x, :3]) in [tuple(rgb(s)) for s in sky + ["#c9c3d0"]]:
            put(room, x, y, "#f3ead2" if (x - cx - 12) + (y - wt - 26) < -4 else "#d8cbbd")
for y in range(wt - 2, wb + 2):                                               # stone frame + gold inner line + mullions
    for x in range(cx - hw - 3, cx + hw + 4):
        dx = x - cx
        inner = y >= wt and abs(dx) <= hw and (y >= wt + hw or y >= wt + hw - math.sqrt(max(0, hw * hw - dx * dx)))
        outer = y >= wt - 3 and abs(dx) <= hw + 3 and (y >= wt + hw or y >= wt + hw - math.sqrt(max(0, (hw + 3) ** 2 - dx * dx)))
        if outer and not inner and y < wb + 2:
            put(room, x, y, "#0c0910" if not (abs(dx) <= hw + 2 and (y >= wt + hw or y >= wt + hw - math.sqrt(max(0, (hw + 2) ** 2 - dx * dx)))) else "#4a3a4c")
        elif inner and (abs(dx) == hw or (y < wt + hw and abs(math.hypot(dx, y - wt - hw) - hw) < 0.7)):
            put(room, x, y, "#f0b848")
        elif inner and (dx == 0 or y == wt + 38):
            put(room, x, y, "#a86a28")
for x in range(cx - hw - 3, cx + hw + 4):
    put(room, x, wb, "#4a3a4c"); put(room, x, wb + 1, "#0c0910")
# ---- pillars with torches, banners ----
def torch(a, x, y, frame):
    F = ["#c0283a", "#ff7a3c", "#ffd040", "#fff6ee"]
    for dy in range(4):
        for dx in range(5):
            put(a, x + dx, y + 9 + dy, "#0c0910" if dx in (0, 4) or dy == 3 else ("#f0b848" if dy == 0 else "#a86a28"))
    shapes = [["..3..", ".323.", ".222.", "21112", "21012", "21112", ".222."], [".3...", ".32..", "2223.", "21112", "21012", "21112", ".222."],
              ["...3.", "..23.", ".3222", "21112", "21012", "21112", ".222."]][frame % 3]
    for dy, r in enumerate(shapes):
        for dx, c in enumerate(r):
            if c != '.': put(a, x + dx, y + 2 + dy, F[{'0': 3, '1': 2, '2': 1, '3': 0}[c]])
def pillars(a, frame):
    pw = CONFIG["PILLAR_W"]
    for px in CONFIG["PILLARS"]:
        for y in range(0, WH + 10):
            for x in range(px - pw // 2, px + pw // 2):
                u = (x - (px - pw // 2)) / pw
                c = "#0c0910" if u < 0.06 or u > 0.94 else "#3a2e48" if u < 0.3 else "#4a3a4c" if u < 0.42 else "#2e2438" if u < 0.75 else "#1a1422"
                if y in (14, 15) or y in (WH + 4, WH + 5): c = "#a86a28" if y % 2 == 0 else "#6b4a1c"
                if y >= WH + 6: c = "#1a1422" if u > 0.6 else "#2e2438"
                if y == WH + 9: c = "#0c0910"
                put(a, x, y, c)
        torch(a, px - 2, 26, frame + px)
def banners(a):
    bx0, bt, bh2 = CONFIG["BANNER"][0], CONFIG["BANNER"][1], CONFIG["BANNER"][2]
    for cxb in CONFIG["BANNERS"]:
        for y in range(bt, bt + bh2):
            for x in range(cxb - 9, cxb + 10):
                dx = x - cxb
                tail = bt + bh2 - 6 + abs(dx) // 2 if abs(dx) > 2 else bt + bh2 - 1
                if y > tail: continue
                edge = abs(dx) == 9 or y == bt
                c = "#0c0910" if edge else ("#f0b848" if abs(dx) == 8 else "#a01e32" if dx < 3 else "#6e1422")
                put(a, x, y, c)
        for i in range(7):                                                    # gold horn sigil
            put(a, cxb - 2 - i // 2, bt + 18 - i, "#f0b848"); put(a, cxb + 2 + i // 2, bt + 18 - i, "#f0b848")
        for dy in range(4): put(a, cxb - 1, bt + 18 + dy, "#ffe08a"); put(a, cxb, bt + 18 + dy, "#ffe08a")
        for x in range(cxb - 11, cxb + 12): put(a, x, bt - 1, "#6b4a1c")
# ---- carpet and the trapdoor ----
def carpet(a):
    cw = CONFIG["CARPET_W"]; tx, ty = CONFIG["THRONE_AT"]
    for y in range(ty - 6, H):
        for x in range(tx - cw // 2, tx + cw // 2):
            u = x - (tx - cw // 2)
            put(a, x, y, "#f0b848" if u in (1, cw - 2) else "#0c0910" if u in (0, cw - 1) else "#a01e32" if (y // 2 + u) % 11 else "#6e1422")
    gx, gy, gw, gh = CONFIG["TRAP"]
    for y in range(gy - gh // 2, gy + gh // 2):
        for x in range(gx - gw // 2, gx + gw // 2):
            e = x in (gx - gw // 2, gx + gw // 2 - 1) or y in (gy - gh // 2, gy + gh // 2 - 1)
            bar = (x - gx) % 5 == 0
            put(a, x, y, "#4a3a4c" if e else ("#2e2430" if bar else "#0c0910" if (y + x) % 7 else "#3a0a14"))
    for x in range(gx - gw // 2, gx + gw // 2): put(a, x, gy - gh // 2 - 1, "#0c0910")
# ---- throne from the Blender passes ----
def convert(name):
    ids = json.load(open(f"{HERE}/out/{name}_ids.json")); names = list(ids)
    def srgb(c):
        c = c / 255.0; return np.where(c <= 0.0031308, 12.92 * c, 1.055 * c ** (1 / 2.4) - 0.055) * 255
    idcol = np.array([srgb(np.array(ids[n], float)) for n in names])
    im = np.array(Image.open(f"{HERE}/out/{name}_id.png").convert("RGBA")).astype(float)
    lit = np.array(Image.open(f"{HERE}/out/{name}_lit.png").convert("L")).astype(float) / 255
    mid = np.where(im[..., 3] > 127, ((im[..., None, :3] - idcol[None, None]) ** 2).sum(-1).argmin(-1), -1)
    h4, w4 = mid.shape; h, w = h4 // 4, w4 // 4
    M = np.full((h, w), -1); L = np.zeros((h, w))
    for by in range(h):
        for bx in range(w):
            b = mid[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4]
            if (b >= 0).sum() < 7: continue
            k = np.bincount(b[b >= 0]).argmax()
            for f in ("glow", "trim", "void", "horn", "bone"):
                if f in names and (b == names.index(f)).sum() >= 3: k = names.index(f); break
            M[by, bx] = k; L[by, bx] = lit[by * 4:by * 4 + 4, bx * 4:bx * 4 + 4][b == k].mean()
    out = np.zeros((h, w, 4), np.uint8)
    for k, n in enumerate(names):
        sel = M == k
        if not sel.any(): continue
        t = np.digitize(L, np.percentile(L[sel], (30, 65, 90)))
        for i in range(4): out[sel & (t == i), :3] = rgb(CONFIG["RAMPS"][n][i]); out[sel & (t == i), 3] = 255
    src = out.copy()
    for y in range(1, h - 1):                                                  # orphan merge inside a material
        for x in range(1, w - 1):
            if M[y, x] < 0: continue
            nb = [tuple(src[y + dy, x + dx, :3]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)) if M[y + dy, x + dx] == M[y, x]]
            if len(nb) >= 3 and tuple(src[y, x, :3]) not in nb: out[y, x, :3] = max(set(nb), key=nb.count)
    al = out[:, :, 3] > 0; o2 = out.copy()
    for y in range(h):
        for x in range(w):
            if not al[y, x] and any(0 <= y + dy < h and 0 <= x + dx < w and al[y + dy, x + dx] for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                o2[y, x, :3] = rgb(CONFIG["OUTLINE"]); o2[y, x, 3] = 255
    return o2, json.load(open(f"{HERE}/out/{name}_marks.json"))["origin_px"]
def paste(dst, src, x, y):
    hh, ww = src.shape[:2]
    for yy in range(hh):
        for xx in range(ww):
            if src[yy, xx, 3] and 0 <= y + yy < dst.shape[0] and 0 <= x + xx < dst.shape[1]: dst[y + yy, x + xx] = src[yy, xx]
throne, origin = convert("throne")
kay = np.array(Image.open("/home/claude/art9/t3d/px32s/kaymusesit_S_sit00_1x.png").convert("RGBA"))
KAY_GROUND = 27.61979627609253        # Kaymuse's fit: ground row in her 32 px frame, column 16
def scene(frame, with_kay=True):
    a = room.copy()
    banners(a); pillars(a, frame); carpet(a)
    tx, ty = CONFIG["THRONE_AT"]
    paste(a, throne, int(round(tx - origin[0])), int(round(ty - origin[1])))
    if with_kay: paste(a, kay, tx - 16, int(round(ty - KAY_GROUND)))
    return a
# ---- Ark Pixel Font 10 px (OFL 1.1, TakWolf) from its glyph PNGs ----
GL = {}
for p in glob.glob("/home/claude/art9/fonts/ark10/*.png"):
    cp = int(os.path.basename(p)[:4], 16); g = np.array(Image.open(p).convert("RGBA"))[:, :, 3] > 0; GL[chr(cp)] = g
def text(a, s, x, y, col, shadow="#0c0910"):
    for ch in s:
        g = GL.get(ch, GL["?"])
        for yy, xx in zip(*np.nonzero(g)):
            put(a, x + xx + 1, y + yy + 1, shadow);
        for yy, xx in zip(*np.nonzero(g)):
            put(a, x + xx, y + yy, col)
        x += g.shape[1]
    return x
def text_w(s): return sum(GL.get(c, GL["?"]).shape[1] for c in s)
def dialog(a, n_chars=None, speaker=None, lines=None, name_bg="#6e1422"):
    lines = lines or CONFIG["LINE"]
    x0, w, h = 8, 400, 14 + 15 * len(lines); y0 = H - h - 4          # box grows with the line count (one line keeps the floor in view)
    for y in range(h):
        for x in range(w):
            e = x in (0, w - 1) or y in (0, h - 1)
            g = x in (1, w - 2) or y in (1, h - 2)
            put(a, x0 + x, y0 + y, "#0c0910" if e else "#a86a28" if g else ("#2e2430" if y > 3 else "#4a3a4c"))
    nm = speaker or CONFIG["LINE_SPEAKER"]; nw = text_w(nm) + 10
    for y in range(13):
        for x in range(nw):
            put(a, x0 + 8 + x, y0 - 8 + y, "#0c0910" if x in (0, nw - 1) or y in (0, 12) else name_bg)
    text(a, nm, x0 + 13, y0 - 7, CONFIG["NAME"])
    lines = lines or CONFIG["LINE"]; left = sum(len(l) for l in lines) if n_chars is None else n_chars
    for i, l in enumerate(lines):
        text(a, l[:max(0, left)], x0 + 10, y0 + 7 + i * 15, CONFIG["TEXT"]); left -= len(l)
def push(a, z, focus=(208, 104)):
    """camera push-in on the throne: integer-free nearest zoom of the room around focus (the throne back), dialog drawn after at 1x"""
    fx, fy = focus
    ys = np.clip(((np.arange(H) - H / 2) / z + (H / 2 + (fy - H / 2) * (z - 1) / (CONFIG["PUSH"] - 1 if CONFIG["PUSH"] > 1 else 1))).astype(int), 0, H - 1)
    xs = np.clip(((np.arange(W) - W / 2) / z + (W / 2 + (fx - W / 2) * (z - 1) / (CONFIG["PUSH"] - 1 if CONFIG["PUSH"] > 1 else 1))).astype(int), 0, W - 1)
    return a[ys][:, xs].copy()
if __name__ == "__main__":
    still = push(scene(0), CONFIG["PUSH"]); dialog(still)
    Image.fromarray(still[:, :, :3]).resize((W * 3, H * 3), Image.NEAREST).save(f"{OUT}/throne_room_3x.png")
    Image.fromarray(still[:, :, :3]).save(f"{OUT}/throne_room_1x.png")
    # ---- intro storyboard: start screen (menu gone) zooms into the throne window, crimson flash, iris opens on the room, line types ----
    bg = np.array(Image.open(f"{HERE}/out/start_bg.png").convert("RGB")); marks = json.load(open(f"{HERE}/out/tower_marks.json"))
    wx, wy = marks["window"]
    frames = []
    for i in range(CONFIG["ZOOM_N"]):
        t = (i / (CONFIG["ZOOM_N"] - 1)) ** 2
        z = 1 + (CONFIG["ZOOM_MAX"] - 1) * t
        cxz, cyz = W / 2 + (wx - W / 2) * min(1, t * 1.6), H / 2 + (wy - H / 2) * min(1, t * 1.6)
        ys = np.clip(((np.arange(H) - H / 2) / z + cyz).astype(int), 0, H - 1); xs = np.clip(((np.arange(W) - W / 2) / z + cxz).astype(int), 0, W - 1)
        frames.append(bg[ys][:, xs])
    frames.append(np.tile(rgb("#c0283a"), (H, W, 1)))
    for i in range(CONFIG["IRIS_N"]):
        r = (i + 1) / CONFIG["IRIS_N"] * math.hypot(W, H) / 2
        a = scene(i)[:, :, :3].copy()
        yy, xx = np.mgrid[0:H, 0:W]; m = np.hypot(xx - W / 2, yy - 90) > r
        a[m] = rgb("#0c0910"); frames.append(a)
    for i in range(CONFIG["PUSH_N"]):
        t = (i + 1) / CONFIG["PUSH_N"]; t = t * t * (3 - 2 * t)
        frames.append(push(scene(i), 1 + (CONFIG["PUSH"] - 1) * t)[:, :, :3])
    total = sum(len(l) for l in CONFIG["LINE"])
    for i in range(CONFIG["TYPE_N"]):
        a = push(scene(i), CONFIG["PUSH"]); dialog(a, int(total * (i + 1) / CONFIG["TYPE_N"])); frames.append(a[:, :, :3])
    for i in range(8):
        a = push(scene(i), CONFIG["PUSH"]); dialog(a); frames.append(a[:, :, :3])
    ims = [Image.fromarray(f).resize((W * 2, H * 2), Image.NEAREST) for f in frames]
    ims[0].save(f"{OUT}/intro_storyboard_2x.gif", save_all=True, append_images=ims[1:], duration=[90] * CONFIG["ZOOM_N"] + [120] + [70] * CONFIG["IRIS_N"] + [80] * CONFIG["PUSH_N"] + [110] * CONFIG["TYPE_N"] + [200] * 8, loop=0)
    semi = 0
    cols = {tuple(p) for p in still[:, :, :3].reshape(-1, 3)}
    print(json.dumps({"room_colours": len(cols), "frames": len(frames), "throne_size": list(throne.shape[:2])}))

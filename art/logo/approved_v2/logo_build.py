"""V studio splash logo sample. Python + PIL only. Deterministic.
416x208 logical canvas, 1 px detail, 10-colour palette from the game's atlases.
Outputs (this folder): v_logo_1x.png, v_logo_3x.png, v_logo_strip.png, v_logo.gif
"""
import os, math
from PIL import Image, ImageDraw

OUT = os.path.dirname(os.path.abspath(__file__))
W, H = 416, 208
FPS = 12

# Palette: colours read from ui_atlas.png and fx_pixelfx.png
PAL = [
    (0x0c, 0x09, 0x10),  # 0 K  near-black (ui_atlas most common)
    (0x3a, 0x0c, 0x16),  # 1 C0 crimson darkest (fx_pixelfx)
    (0x6e, 0x14, 0x22),  # 2 C1 crimson dark
    (0xa0, 0x1e, 0x32),  # 3 C2 crimson mid
    (0xc0, 0x28, 0x3a),  # 4 C3 crimson bright
    (0x2e, 0x6e, 0x66),  # 5 T0 teal dark
    (0x9c, 0xf2, 0xe8),  # 6 T1 teal light
    (0xa8, 0x6a, 0x28),  # 7 G0 gold dark
    (0xf0, 0xb8, 0x48),  # 8 G1 gold
    (0xff, 0xf6, 0xee),  # 9 W  white (fx_pixelfx)
]
K, C0, C1, C2, C3, T0, T1, G0, G1, WH = range(10)
CLEAR = 255  # layer transparency marker (never written to output)

# Fade: each step moves a colour one notch down its ramp toward near-black
FADE = {K: K, C0: K, C1: C0, C2: C1, C3: C2, T0: C0, T1: T0, G0: C1, G1: G0, WH: C3}

# ---- geometry (logical px) ----
CX = 208
L_OUT_T, L_IN_T = (118, 22), (160, 38)     # left (thick) blade top corners
R_IN_T, R_OUT_T = (266, 34), (284, 20)     # right (thin) blade top corners
APEX = (210, 146)                          # inner notch of the V
BOT_L, BOT_R = (204, 184), (213, 184)      # bottom point
FLOOR_Y = 177
# vanishing point of the pit: nested chevrons shrink toward it
VP = (212, 72)
PIT_S = [0.84, 0.66, 0.50, 0.36, 0.24, 0.13]
CROWN_Y = 72


def layer():
    return Image.new("P", (W, H), CLEAR)


def lerp(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def draw_v(flash=False):
    """Return (blades layer, pit layer)."""
    bl = layer()
    d = ImageDraw.Draw(bl)
    # left thick blade: two facets (outer bright, inner mid) split along its centreline
    mid_t = lerp(L_OUT_T, L_IN_T, 0.5)
    mid_b = lerp(BOT_L, APEX, 0.45)
    d.polygon([L_OUT_T, mid_t, mid_b, BOT_L], fill=C3)
    d.polygon([mid_t, L_IN_T, APEX, (APEX[0], BOT_L[1]), BOT_L, mid_b], fill=C2)
    # facet ridge
    d.line([mid_t, mid_b], fill=C1)
    # white cutting edge on the outer side (2 px)
    d.line([L_OUT_T, BOT_L], fill=WH, width=1)
    d.line([(L_OUT_T[0] + 1, L_OUT_T[1]), (BOT_L[0] + 1, BOT_L[1])], fill=WH, width=1)
    # inner shadow edge
    d.line([L_IN_T, APEX], fill=C1)
    # right thin blade: white body, crimson inner edge
    d.polygon([APEX, R_IN_T, R_OUT_T, BOT_R, (APEX[0], BOT_R[1])], fill=WH)
    d.line([R_IN_T, APEX], fill=C2)
    d.line([(R_IN_T[0] + 1, R_IN_T[1]), (APEX[0] + 1, APEX[1])], fill=C3)
    # slash cut through the thick blade (the strike that made it), 2 px black gap
    d.line([(112, 92), (184, 70)], fill=CLEAR, width=2)
    if flash:
        px = bl.load()
        for y in range(H):
            for x in range(W):
                if px[x, y] != CLEAR:
                    px[x, y] = WH
    # pit: nested chevrons shrinking into the apex (the fall, again and again)
    pit = []
    cols = [C2, C1, C1, C0, C0, C0]
    for i, s in enumerate(PIT_S):
        pl = layer()
        a = lerp(VP, L_IN_T, s)
        b = lerp(VP, R_IN_T, s)
        ap = lerp(VP, APEX, s)
        ImageDraw.Draw(pl).line([a, ap, b], fill=cols[i])
        pit.append(pl)
    return bl, pit


def make_crown():
    """One 45 px crown: 5 spikes with orb tips, a gold band with teal jewels."""
    cw = 45
    tips = [2, 12, 22, 32, 42]
    rows = []
    for r in range(21):
        row = []
        for c in range(cw):
            d = min(abs(c - t) for t in tips)
            near = min(tips, key=lambda t: abs(c - t))
            ch = "."
            if r == 0 and d == 0:
                ch = "W"
            elif r == 1 and d <= 1:
                ch = "o" if c > near else "W"
            elif r == 2 and d == 0:
                ch = "G"
            elif 3 <= r <= 12:
                if r >= 3 + round(d * 1.8):
                    # lit left edge, shaded right face of each spike
                    ch = "W" if c == near - (r - 3) // 3 and r < 10 else ("o" if c > near and r < 12 else "G")
            elif r in (13, 20):
                ch = "o"
            elif 14 <= r <= 19:
                ch = "o" if c in (0, cw - 1) else ("W" if r == 14 and c % 4 == 1 else "G")
            row.append(ch)
        rows.append(row)
    # teal jewels on the band: small side stones, a larger centre stone
    for jx, jw in [(6, 3), (22, 5), (38, 3)]:
        x0 = jx - jw // 2
        for yy in range(15, 19):
            for xx in range(x0, x0 + jw):
                rows[yy][xx] = "t" if (yy == 18 or xx == x0 + jw - 1) else "T"
    return ["".join(r) for r in rows]


CROWN = make_crown()
CROWN_W = len(CROWN[0])
CROWN_KEY = {"G": G1, "o": G0, "W": WH, "T": T1, "t": T0}
# crack: one jagged split running top to bottom through the centre spike
CRACK = [22, 22, 22, 23, 23, 22, 21, 21, 22, 23, 23, 22, 21, 21, 22, 23, 23, 22, 21, 21, 22]
# crown sits centred in the pit, clear of both blades
CROWN_X = 189


def draw_crown(img, ox, oy, cracked):
    px = img.load()
    pts = []
    for r, row in enumerate(CROWN):
        for c, ch in enumerate(row):
            if ch == ".":
                continue
            x, y = ox + c, oy + r
            if cracked:
                if c == CRACK[r]:
                    continue
                if c > CRACK[r]:
                    # right half drops 1 px: same crown, broken
                    y += 1
            pts.append((x, y, CROWN_KEY[ch]))
    # 1 px near-black halo keeps the chevrons off the crown
    for x, y, _ in pts:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                if 0 <= x + dx < W and 0 <= y + dy < H:
                    px[x + dx, y + dy] = K
    for x, y, col in pts:
        if 0 <= x < W and 0 <= y < H:
            px[x, y] = col


def ellipse_pts(cx, cy, rx, ry, n=720):
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n
        pts.append((round(cx + rx * math.cos(a)), round(cy + ry * math.sin(a)), a))
    return pts


RING = (208, 160, 74, 9)


def draw_ring(img, front):
    px = img.load()
    cx, cy, rx, ry = RING
    for x, y, a in ellipse_pts(cx, cy, rx, ry):
        is_front = math.sin(a) > 0
        if is_front != front:
            continue
        # small gap on the right with an arrowhead: the loop that restarts
        deg = math.degrees(a) % 360
        if 352 <= deg or deg < 8:
            continue
        px[x, y] = T1 if front else T0
    if front:
        # arrowhead at the gap end (pointing up-right, continuing the loop)
        ax, ay = cx + rx, cy + 1
        for (dx, dy) in [(0, 0), (-1, 0), (-2, 0), (0, 1), (0, 2), (-1, 1)]:
            px[ax + dx, ay + dy] = T1


def paste(base, lay, clip=None):
    bp, lp = base.load(), lay.load()
    for y in range(H):
        for x in range(W):
            v = lp[x, y]
            if v != CLEAR and (clip is None or clip(x, y)):
                bp[x, y] = v


def floor_line(img, reach):
    """Horizontal cut line at the V's point, grown out from the centre by `reach` px."""
    px = img.load()
    for x in range(W):
        dist = abs(x - CX)
        if dist <= reach and 24 <= x < W - 24:
            px[x, FLOOR_Y] = C2 if dist < 120 else C1


def new_frame():
    return Image.new("P", (W, H), K)


def fade(img, steps):
    px = img.load()
    for y in range(H):
        for x in range(W):
            v = px[x, y]
            for _ in range(steps):
                v = FADE[v]
            px[x, y] = v
    return img


def build_frames():
    blades, pit = draw_v()
    blades_flash, _ = draw_v(flash=True)
    top_y, bot_y = L_OUT_T[1], BOT_L[1]
    frames = []

    def full(crown_y=None, cracked=False, ring=False, pit_n=6, floor=200):
        f = new_frame()
        floor_line(f, floor)
        if ring:
            draw_ring(f, front=False)
        for pl in pit[:pit_n]:
            paste(f, pl)
        if crown_y is not None:
            draw_crown(f, CROWN_X, crown_y, cracked)
        paste(f, blades)
        if ring:
            draw_ring(f, front=True)
        return f

    # 0: black
    frames.append(new_frame())
    # 1: the floor cut flashes out from the centre
    f = new_frame(); floor_line(f, 110); frames.append(f)
    # 2-4: left blade strikes down from its top
    for i, t in enumerate([0.35, 0.7, 1.0]):
        f = new_frame(); floor_line(f, 200)
        yy = top_y + (bot_y - top_y) * t
        paste(f, blades, clip=lambda x, y: x <= APEX[0] and y <= yy)
        frames.append(f)
    # 5-7: right blade rises from the point
    for t in [0.35, 0.7, 1.0]:
        f = new_frame(); floor_line(f, 200)
        yy = bot_y - (bot_y - 20) * t
        paste(f, blades, clip=lambda x, y: x <= APEX[0])
        paste(f, blades, clip=lambda x, y: x > APEX[0] and y >= yy)
        frames.append(f)
    # 8: impact flash (palette, not alpha)
    f = new_frame(); floor_line(f, 200); paste(f, blades_flash); frames.append(f)
    # 9-11: pit opens, chevrons reveal into the depth
    for n in [2, 4, 6]:
        frames.append(full(pit_n=n))
    # 12-15: cracked crown drops into the V's point
    for cy, cr in [(-8, False), (24, False), (68, False), (CROWN_Y, True)]:
        frames.append(full(crown_y=cy, cracked=cr))
    # 16-22: the loop closes; hold
    for _ in range(7):
        frames.append(full(crown_y=CROWN_Y, cracked=True, ring=True))
    # 23-26: fade to black by palette steps
    for s in [1, 2, 3, 4]:
        frames.append(fade(full(crown_y=CROWN_Y, cracked=True, ring=True), s))
    frames.append(new_frame())
    return frames, 16


def to_rgba(p):
    p = p.copy()
    flat = [c for rgb in PAL for c in rgb] + [0] * (768 - 30)
    p.putpalette(flat)
    return p.convert("RGBA")


def main():
    frames, hold_i = build_frames()
    flat = [c for rgb in PAL for c in rgb] + [0] * (768 - 30)
    hold = to_rgba(frames[hold_i])
    hold.save(os.path.join(OUT, "v_logo_1x.png"), optimize=False)
    hold.resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(OUT, "v_logo_3x.png"), optimize=False)
    cols = 4
    rows = (len(frames) + cols - 1) // cols
    strip = Image.new("RGBA", (cols * (W + 2), rows * (H + 2)), PAL[0] + (255,))
    for i, fr in enumerate(frames):
        strip.paste(to_rgba(fr), ((i % cols) * (W + 2), (i // cols) * (H + 2)))
    strip.save(os.path.join(OUT, "v_logo_strip.png"), optimize=False)
    gif = []
    for fr in frames:
        g = fr.resize((W * 3, H * 3), Image.NEAREST)
        g.putpalette(flat)
        gif.append(g)
    # 12 fps on a 10 ms GIF clock: 80,90,80 ms repeating = 250 ms per 3 frames
    durs = [(80, 90, 80)[i % 3] for i in range(len(frames))]
    gif[0].save(os.path.join(OUT, "v_logo.gif"), save_all=True, append_images=gif[1:],
                duration=durs, loop=0, optimize=False, disposal=1)
    print("frames", len(frames), "hold", hold_i)


if __name__ == "__main__":
    main()

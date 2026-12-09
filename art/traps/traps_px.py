# Trap redraw sample, round 2 (T1 art pass 2026-12-09): hand-placed pixel maps. The 3D point-render at 16 px (traps.py, round 1) came
# out as bars and blobs at the trap's size, so the pieces are drawn pixel by pixel in the figures' rules instead: Kaymuse's warm dark
# outline #201810, 3-4 step ramps lit from the upper left, shade on the right third, the side's colour (crimson yours, gold his).
# Run: python3 traps_px.py <assets dir> <out dir>  ->  traps_16.png, traps.json, sheet_6x.png and the measurements.
import json, os, sys
import numpy as np
from PIL import Image

# ===================== CONFIG =====================
PAL = {
    # outline (Kaymuse's umber), iron plate ramp (shade, base, lit, highlight), hole, rust
    "K": "#201810", "a": "#1e1824", "b": "#3a3044", "c": "#5e5270", "d": "#7e7090", "o": "#0c0910", "u": "#5a3418",
    # steel (shade, base, lit, highlight)
    "t": "#5a5068", "s": "#a59cb8", "S": "#e6e0f0",
}
# the side's ramp (shade, base, lit, highlight): yours crimson, his gold; warn glows (yours, his: base, lit)
SIDE = {"yours": ["#6e1422", "#c0283a", "#ff7a5c", "#ffc0b0"], "hero": ["#a86a28", "#f0b848", "#ffe08a", "#fffbe0"]}
WARN = {"yours": ["#ff7a3c", "#ffc08a"], "hero": ["#fff2a8", "#fffbe0"]}
# the wind-up: the whole body takes the warn ramp, as the figures' warn rows do (round 2 lit only the port: weaker than today's tell)
WARN_RAMP = {"yours": ["#b8441c", "#ff7a3c", "#ffc08a", "#fff6ee"], "hero": ["#c9a640", "#fff2a8", "#fffbe0", "#ffffff"]}
# ==================================================

# spike socket: sunken iron plate, bevel lit top-left, 4 holes (dark rim above, lit lip below), 4 rivets, a rust fleck
SOCKET = [
    "................",
    ".KKKKKKKKKKKKKK.",
    ".KdcccccccccccbK",
    ".KcSbbbbbbbbSbaK",
    ".Kctbbbbbbbbtba.",
    ".KcbKKKbbKKKbbaK",
    ".KcbooobbooobbaK",
    ".KcbcccbbcccbbaK",
    ".Kcbbbbbbbbubba.",
    ".KcbKKKbbKKKbbaK",
    ".KcbooobbooobbaK",
    ".KcbcccbbcccbbaK",
    ".KcSbbbbbbbbSbaK",
    ".Kbtbbbbbbbbtba.",
    ".KaaaaaaaaaaaaaK",
    "..KKKKKKKKKKKKK.",
]
# fix the right edge: column 15 is the outline on every plate row
SOCKET = [r[:15] + ("K" if 1 <= i <= 14 else r[15]) for i, r in enumerate(SOCKET)]
HOLE_X, HOLE_Y = (4, 9), (6, 10)      # left column and core row of each hole (3 wide)
# a raised spike, 3 wide at the base, 7 tall (columns: outline, lit, base, shade, outline); 1 = lit, 2 = base, 0 = shade, 3 = highlight
SPIKE = [
    "..K..",
    "..3K.",
    ".K32K",
    ".K12K",
    ".K120K",
    "K1220K",
    "K1220K",
]


def socket():
    return [list(r) for r in SOCKET]


def blank():
    return [["." for _ in range(16)] for _ in range(16)]


def spike_tell(side):
    g = blank()
    for hx in HOLE_X:
        for hy in HOLE_Y:
            g[hy][hx] = "w"; g[hy][hx + 1] = "W"; g[hy][hx + 2] = "w"   # the hole fills with the glow
            g[hy - 1][hx + 1] = "W"                                       # a tip peeks out
    return g


def spike_up(side):
    g = blank()
    for hx in HOLE_X:
        for hy in HOLE_Y:
            base = hy                       # the spike's foot row sits on the hole's core row
            sp = SPIKE if hy == HOLE_Y[0] else SPIKE[2:]   # front spikes 2 rows shorter, so they don't stack into bars with the back row
            for r, row in enumerate(sp):
                y = base - (len(sp) - 1) + r
                for c, ch in enumerate(row):
                    x = hx - 1 + c
                    if ch == "." or not (0 <= x < 16 and 0 <= y < 16):
                        continue
                    if ch == "K" and g[y][x] not in (".", "K"):
                        continue
                    g[y][x] = {"K": "K", "0": "0", "1": "1", "2": "2", "3": "3"}[ch]
    return g


# turret (round 2: round 1 read as a visored helmet): a squat cannon housing in the side's colour (h highlight, 1 lit, 2 base, 0 shade)
# under a steel cap ring, a front port (P) that glows on the wind-up, an iron foot; barrels per aim are 4 px thick steel with a muzzle (M)
TURRET = [
    "................",
    "................",
    "....KKKKKKKK....",
    "...KSSssssttK...",
    "...K11122220K...",
    "...Kh1122220K...",
    "...K112KK200K...",
    "...K112PP200K...",
    "...K11233200K...",
    "...K22222000K...",
    "...K02220000K...",
    "..KKKKKKKKKKKK..",
    "..KdcccbbbbbaK..",
    ".KcbbbbbbbbbbaK.",
    ".KabbbbbbbbbaaK.",
    "..KKKKKKKKKKKK..",
]
def _bar(x0, x1, mx):
    o = []
    for x in range(x0, x1 + 1):
        o += [(x, 5, "K"), (x, 8, "K")]
        if x != mx:
            o += [(x, 6, "S" if x % 2 else "s"), (x, 7, "t")]
    return o + [(mx, 6, "M"), (mx, 7, "M")]
# barrels per aim (x, y, char): 1 E, 2 S (the port grows into the muzzle), 3 W, 4 N (stub up behind the cap); 0 all-round = stubs E, W, N
BARREL = {
    1: _bar(12, 15, 15), 3: _bar(0, 3, 0),
    2: [(6, 6, "K"), (7, 6, "K"), (8, 6, "K"), (9, 6, "K"), (6, 7, "K"), (7, 7, "M"), (8, 7, "M"), (9, 7, "K"), (6, 8, "K"), (7, 8, "M"), (8, 8, "M"), (9, 8, "K"), (6, 9, "K"), (7, 9, "K"), (8, 9, "K"), (9, 9, "K")],
    4: [(6, 0, "K"), (7, 0, "K"), (8, 0, "K"), (9, 0, "K"), (6, 1, "K"), (7, 1, "M"), (8, 1, "M"), (9, 1, "K"), (6, 2, "K"), (7, 2, "S"), (8, 2, "t"), (9, 2, "K")],
}
BARREL[0] = _bar(12, 14, 14) + _bar(1, 3, 1) + [(7, 1, "K"), (8, 1, "K"), (7, 2, "M"), (8, 2, "M")]


def turret(aim, glow):
    g = [list(r) for r in TURRET]
    for x, y, ch in BARREL[aim]:
        g[y][x] = ch
    if not glow:
        for y in range(16):
            for x in range(16):
                if g[y][x] in ("P", "M"):
                    g[y][x] = "o"
    else:
        for y in range(16):
            for x in range(16):
                if g[y][x] in ("P", "M"):
                    g[y][x] = "W" if y % 2 else "w"
    return g


def to_rgba(g, side, warn=False):
    pal = dict(PAL)
    sr = WARN_RAMP[side] if warn else SIDE[side]
    pal.update({"0": sr[0], "2": sr[1], "1": sr[2], "3": sr[3], "h": sr[3], "w": WARN[side][0], "W": WARN[side][1]})
    a = np.zeros((16, 16, 4), np.uint8)
    for y in range(16):
        assert len(g[y]) == 16, (y, "".join(g[y]))
        for x in range(16):
            ch = g[y][x]
            if ch == ".":
                continue
            h = pal[ch]
            a[y, x] = [int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 255]
    return a


def make():
    S = {"socket": to_rgba(socket(), "yours")}
    for k, side in (("A", "yours"), ("B", "hero")):
        S["spike" + k + "_tell"] = to_rgba(spike_tell(side), side)
        S["spike" + k + "_up"] = to_rgba(spike_up(side), side)
    for side in ("yours", "hero"):
        for aim in range(5):
            for gl in range(2):
                S["tur_%s_%d_%d" % (side, aim, gl)] = to_rgba(turret(aim, gl), side, warn=gl == 1)
    return S


def measure(a):
    m = a[:, :, 3] > 0
    cols = {tuple(c) for c in a[m][:, :3]}
    iso = n = 0
    for y in range(1, 15):
        for x in range(1, 15):
            if not m[y, x]:
                continue
            n += 1
            if all(not m[y + dy, x + dx] or (a[y + dy, x + dx, :3] != a[y, x, :3]).any() for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                iso += 1
    return len(cols), 100 * iso / max(1, n)


def main():
    assets, outd = sys.argv[1], sys.argv[2]
    os.makedirs(outd, exist_ok=True)
    S = make(); keys = list(S)
    atlas = np.zeros((((len(keys) + 15) // 16) * 16, 256, 4), np.uint8); idx = {}
    for i, k in enumerate(keys):
        x, y = (i % 16) * 16, (i // 16) * 16
        atlas[y:y + 16, x:x + 16] = S[k]; idx[k] = [x, y, 16, 16]
    Image.fromarray(atlas).save(os.path.join(outd, "traps_16.png")); json.dump(idx, open(os.path.join(outd, "traps.json"), "w"))
    for k in ("socket", "spikeA_up", "spikeB_up", "tur_yours_1_0", "tur_yours_1_1", "tur_hero_2_0"):
        c, i = measure(S[k]); print("%-14s colours %2d isolated %4.1f%%" % (k, c, i))
    fl = Image.open(os.path.join(assets, "floor_tiles_1x.png")).convert("RGBA")
    rows = [["socket"], ["socket", "spikeA_tell"], ["socket", "spikeA_up"], ["socket", "spikeB_tell"], ["socket", "spikeB_up"]] + \
           [["tur_yours_%d_%d" % (d, g)] for d in range(5) for g in range(2)] + [["tur_hero_%d_0" % d] for d in range(5)]
    sheet = Image.new("RGBA", (len(rows) * 18, 18), (20, 16, 26, 255))
    for i, ks in enumerate(rows):
        t = fl.crop((16, 0, 32, 16)).copy()
        for k in ks:
            t.alpha_composite(Image.fromarray(S[k]))
        sheet.paste(t, (i * 18 + 1, 1))
    sheet.resize((sheet.width * 6, sheet.height * 6), Image.NEAREST).save(os.path.join(outd, "sheet_6x.png"))


if __name__ == "__main__":
    main()

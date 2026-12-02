# Small helpers used by assemble.py, same definitions as in claude/art/tiles (tiles_a: rgb/put/over/colours/orphan_share,
# tiles_b: iou, figures: label_components/cage/faded), so the batch D gates measure the same way as round 1.
import numpy as np


def rgb(h):
    return [int(h[i:i + 2], 16) for i in (1, 3, 5)]


def put(a, x, y, col):
    if 0 <= x < a.shape[1] and 0 <= y < a.shape[0]:
        a[y, x, :3] = rgb(col) if isinstance(col, str) else col
        a[y, x, 3] = 255


def over(dst, src):
    m = src[:, :, 3] > 0
    dst[m] = src[m]
    return dst


def colours(a):
    return {tuple(p[:3]) for p in a.reshape(-1, 4) if p[3]}


def orphan_share(a):
    al = a[:, :, 3] > 0
    tot = orp = 0
    for y in range(a.shape[0]):
        for x in range(a.shape[1]):
            if not al[y, x]:
                continue
            tot += 1
            c = a[y, x, :3]
            if not any(0 <= x + dx < a.shape[1] and 0 <= y + dy < a.shape[0] and al[y + dy, x + dx] and (a[y + dy, x + dx, :3] == c).all() for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                orp += 1
    return orp / max(tot, 1)


def iou(a, b):
    ma, mb = a[:, :, 3] > 0, b[:, :, 3] > 0
    return (ma & mb).sum() / max((ma | mb).sum(), 1)


def label_components(m):
    lab = np.zeros(m.shape, int)
    n = 0
    for y0, x0 in zip(*np.nonzero(m)):
        if lab[y0, x0]:
            continue
        n += 1
        st = [(y0, x0)]
        lab[y0, x0] = n
        while st:
            y, x = st.pop()
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                yy, xx = y + dy, x + dx
                if 0 <= yy < m.shape[0] and 0 <= xx < m.shape[1] and m[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = n
                    st.append((yy, xx))
    return n


SUITS = [["#1f3a8a", "#3a7bff", "#8ab4ff"], ["#a8761a", "#f2d23c", "#fff09a"], ["#1c6b34", "#3ccf5a", "#9cf2a8"], ["#a3306e", "#ff6fb5", "#ffb3d9"], ["#8e1d2c", "#e2432a", "#ff8456"]]


def cage(ranger):
    """Grabber hold: bars around the player (24x24), ranger suit colour with a white lit edge."""
    sh, base, lit = SUITS[ranger]
    a = np.zeros((24, 24, 4), np.uint8)
    for x in range(24):
        for y in (0, 1, 22, 23):
            put(a, x, y, lit if y in (0, 22) else sh)
    for x in (0, 6, 12, 17, 23):
        for y in range(2, 22):
            put(a, x, y, base)
            if x != 23:
                put(a, x + 1, y, sh)
    return a


def faded(a, outline_col, rim="#e0d4ff"):
    """Wraith faded state: outline and eyes only (no semi-transparent pixels); the outer rim glows in the ghost's lit colour."""
    b = a.copy()
    oc = np.array(rgb(outline_col))
    F = a.shape[0]
    m = a[:, :, 3] > 0
    for y in range(F):
        for x in range(F):
            if not m[y, x]:
                continue
            c = a[y, x, :3]
            is_outline = (c == oc).all()
            is_eye = (c == np.array(rgb("#fff6ee"))).all()
            edge = any(not (0 <= x + dx < F and 0 <= y + dy < F and m[y + dy, x + dx]) for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))
            if not (is_outline or is_eye):
                b[y, x, 3] = 0
                b[y, x, :3] = 0
            elif is_outline and edge:
                b[y, x, :3] = rgb(rim)
    return b

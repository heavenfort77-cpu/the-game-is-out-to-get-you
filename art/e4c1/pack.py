# E4c1: package the E1/E2 script outputs as game assets (no change to the approved scripts: their functions are reused as-is).
# usage: python3 pack.py <scene_out_dir>   writes tower_bg.png, menu_ui.png/.json, throne_room.png, kaymuse_sit.png/.json, intro.json,
#        start_menu_hover_3x.png and gates.json into <scene_out_dir>
import sys, os, json, math, runpy, shutil, hashlib
import numpy as np
from PIL import Image
OUT = os.path.abspath(sys.argv[1]); SC = '/home/claude/art9/scene'
TMP = os.path.join(OUT, '_menu_tmp')
sys.argv = ['menu.py', os.path.join(OUT, 'start_bg.png'), TMP]
import contextlib, io
with contextlib.redirect_stdout(io.StringIO()):
    M = runpy.run_path(f'{SC}/menu.py')
    sys.argv = ['room.py', TMP]; R = runpy.run_path(f'{SC}/room.py', run_name='room')
shutil.rmtree(TMP)
W, H = 416, 208
def save(a, name): Image.fromarray(a).save(os.path.join(OUT, name))
# ---- tower_bg.png: the start screen background (scene_px output) ----
bg = np.array(Image.open(os.path.join(OUT, 'start_bg.png')).convert('RGBA')); save(bg, 'tower_bg.png')
# ---- menu_ui atlas: plate, 3 buttons idle + hover, hint, 3 torch frames ----
px, py, pw, ph = M['CONFIG']['PLATE']; bx, by, bw, bh, gap = M['CONFIG']['BTN']
idle = M['overlay'](-1, 0)
pieces = []                                   # (name, image, x, y on screen or None)
def bbox(a, y0, y1):
    m = a[y0:y1, :, 3] > 0; ys = np.where(m.any(1))[0]; xs = np.where(m.any(0))[0]
    return xs.min(), y0 + ys.min(), xs.max() + 1, y0 + ys.max() + 1
x0, y0, x1, y1 = bbox(idle, 0, by - 1)
pieces.append(('plate', idle[y0:y1, x0:x1], int(x0), int(y0)))
for i, lab in enumerate(M['CONFIG']['LABELS']):
    yb = by + i * (bh + gap); hov = M['overlay'](i, 0)
    pieces.append((f'btn_{lab.lower()}_idle', idle[yb:yb + bh, bx:bx + bw], bx, yb))
    pieces.append((f'btn_{lab.lower()}_hover', hov[yb:yb + bh, bx:bx + bw], bx, yb))
x0, y0, x1, y1 = bbox(idle, by + 3 * (bh + gap), H)
pieces.append(('hint', idle[y0:y1, x0:x1], int(x0), int(y0)))
for f in range(3):
    t = np.zeros((22, 7, 4), np.uint8); M['torch'](t, 0, 0, f); pieces.append((f'torch_{f}', t, None, None))
pad = 1; aw = max(p[1].shape[1] for p in pieces) + 2 * pad
x, y, rowh, rects = pad, pad, 0, {}
place = []
for name, img, sx, sy in pieces:                # simple shelf packing
    h_, w_ = img.shape[:2]
    if x + w_ + pad > aw: x, y, rowh = pad, y + rowh + pad, 0
    place.append((name, img, x, y, sx, sy)); x += w_ + pad; rowh = max(rowh, h_)
ah = y + rowh + pad
atlas = np.zeros((ah, aw, 4), np.uint8)
for name, img, ax, ay, sx, sy in place:
    atlas[ay:ay + img.shape[0], ax:ax + img.shape[1]] = img
    rects[name] = {'x': ax, 'y': ay, 'w': img.shape[1], 'h': img.shape[0]}
    if sx is not None: rects[name]['at'] = [sx, sy]
save(atlas, 'menu_ui.png')
json.dump({'image': 'menu_ui.png', 'screen': [W, H], 'rects': rects,
           'torch': {'frames': ['torch_0', 'torch_1', 'torch_2'], 'fps': M['CONFIG']['FLAME_FPS'],
                     'note': 'on the hovered button only: left torch at (btn.x-11, btn.y-2) frame f, right torch at (btn.x+btn.w+4, btn.y-2) frame f+1, frames mod 3'},
           'buttons': {'order': M['CONFIG']['LABELS'], 'game_px_h': bh, 'css_px_on_390_phone': round(bh * 390 / 208)}},
          open(os.path.join(OUT, 'menu_ui.json'), 'w'), indent=1)
# rebuild check: composing the atlas pieces at their screen spots gives the script's own overlay
def compose(hover, frame):
    c = bg.copy()
    def blit(n, x_, y_):
        r = rects[n]; img = atlas[r['y']:r['y'] + r['h'], r['x']:r['x'] + r['w']]; m = img[..., 3] > 0
        sub = c[y_:y_ + r['h'], x_:x_ + r['w']]; sub[m] = img[m]
    blit('plate', *rects['plate']['at']); blit('hint', *rects['hint']['at'])
    for i, lab in enumerate(M['CONFIG']['LABELS']):
        n = f'btn_{lab.lower()}_' + ('hover' if i == hover else 'idle'); blit(n, *rects[n]['at'])
        if i == hover:
            yb = by + i * (bh + gap); blit(f'torch_{frame % 3}', bx - 11, yb - 2); blit(f'torch_{(frame + 1) % 3}', bx + bw + 4, yb - 2)
    return c
rebuild_ok = all((compose(h, f) == M['comp'](M['overlay'](h, f))).all() for h in range(3) for f in range(3))
# hover shot: OPTIONS hovered (start_menu_3x.png from menu.py already shows START hovered)
Image.fromarray(compose(1, 0)[:, :, :3]).resize((W * 3, H * 3), Image.NEAREST).save(os.path.join(OUT, 'start_menu_hover_3x.png'))
screen_cols = len({tuple(p) for p in compose(0, 0)[:, :, :3].reshape(-1, 3)})
# ---- throne_room.png (without her, no line box, no push) and kaymuse_sit ----
tx, ty = R['CONFIG']['THRONE_AT']
room = R['scene'](0, with_kay=False); save(room, 'throne_room.png')
kay = R['kay']; save(kay, 'kaymuse_sit.png')
kg = R['KAY_GROUND']
json.dump({'image': 'kaymuse_sit.png', 'size': [32, 32], 'ground': [16, kg],
           'note': 'draw at (gx-16, round(gy-ground_y)); in throne_room the seat ground point is THRONE_AT',
           'throne_at': [tx, ty], 'draw_at_in_room': [tx - 16, int(round(ty - kg))]}, open(os.path.join(OUT, 'kaymuse_sit.json'), 'w'), indent=1)
# rebuild check: room + her at the drawn spot equals room.py's scene(0)
r2 = room.copy(); m = kay[..., 3] > 0; sub = r2[int(round(ty - kg)):int(round(ty - kg)) + 32, tx - 16:tx + 16]; sub[m] = kay[m]
room_ok = bool((r2 == R['scene'](0)).all())
# ---- intro.json: the storyboard as times and parameters (from room.py, drawn live by the game) ----
C = R['CONFIG']; marks = json.load(open(os.path.join(OUT, 'tower_marks.json')))
total = sum(len(l) for l in C['LINE'])
intro = {
 'screen': [W, H], 'sampling': 'nearest',
 'steps': [
  {'step': 'zoom', 'src': 'tower_bg.png', 'frames': C['ZOOM_N'], 'frame_ms': 90, 'scale': [1, C['ZOOM_MAX']], 'target': marks['window'],
   'ease': 't = (i/(frames-1))^2; scale = 1 + (max-1)*t; centre = screen/2 + (target - screen/2)*min(1, 1.6*t); src(x,y) = (x - W/2)/scale + centre'},
  {'step': 'flash', 'frames': 1, 'frame_ms': 120, 'colour': '#c0283a'},
  {'step': 'iris', 'src': 'throne_room.png + kaymuse_sit.png', 'frames': C['IRIS_N'], 'frame_ms': 70, 'centre': [W / 2, 90],
   'radius': 'r = (i+1)/frames * hypot(W,H)/2; outside r is #0c0910', 'torch_frame': 'i'},
  {'step': 'push', 'frames': C['PUSH_N'], 'frame_ms': 80, 'scale': [1, C['PUSH']], 'focus': [208, 104],
   'ease': 't = (i+1)/frames; t = t*t*(3-2t); z = 1 + (PUSH-1)*t; centre = screen/2 + (focus - screen/2)*(z-1)/(PUSH-1); src(x,y) = (x - W/2)/z + centre', 'torch_frame': 'i'},
  {'step': 'type', 'frames': C['TYPE_N'], 'frame_ms': 110, 'chars': f'floor({total}*(i+1)/frames)', 'at_scale': C['PUSH'], 'torch_frame': 'i'},
  {'step': 'hold', 'frames': 8, 'frame_ms': 200, 'note': 'full line shown; storyboard hold, the game waits for input'}],
 'line': {'speaker': C['LINE_SPEAKER'], 'lines': C['LINE'], 'font': 'Ark Pixel 10px', 'text': C['TEXT'], 'name': C['NAME'], 'shadow': '#0c0910',
          'box': {'x': 8, 'w': 400, 'h': '14 + 15*lines', 'y': 'H - h - 4', 'outline': '#0c0910', 'rim': '#a86a28', 'fill': '#2e2430', 'fill_top3': '#4a3a4c',
                  'name_tag': {'x': 16, 'y': 'box.y - 8', 'h': 13, 'w': 'text_w + 10', 'fill': '#6e1422', 'text_at': ['box.x + 13', 'box.y - 7']},
                  'text_at': ['box.x + 10', 'box.y + 7 + 15*i']}},
 'total_ms': C['ZOOM_N'] * 90 + 120 + C['IRIS_N'] * 70 + C['PUSH_N'] * 80 + C['TYPE_N'] * 110 + 8 * 200,
 'baked_frames': 'none (room.py bakes zoom frames only into its storyboard GIF, not as assets)'}
json.dump(intro, open(os.path.join(OUT, 'intro.json'), 'w'), indent=1)
# ---- gates ----
def lum(h):
    c = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255.0; c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def cr(a, b): la, lb = lum(a), lum(b); return round((max(la, lb) + 0.05) / (min(la, lb) + 0.05), 1)
semi = {}
for n in ('tower_bg.png', 'menu_ui.png', 'throne_room.png', 'kaymuse_sit.png'):
    a = np.array(Image.open(os.path.join(OUT, n)).convert('RGBA'))[..., 3]; semi[n] = int(((a > 0) & (a < 255)).sum())
cols = lambda n: len({tuple(p[:3]) for p in np.array(Image.open(os.path.join(OUT, n)).convert('RGBA')).reshape(-1, 4) if p[3]})
gates = {'semi_transparent': semi, 'colours': {'tower_bg': cols('tower_bg.png'), 'start_screen_with_menu': screen_cols,
         'throne_room_still_3x': len({tuple(p) for p in np.array(Image.open(os.path.join(OUT, 'throne_room_3x.png')).convert('RGB')).reshape(-1, 3)}),
         'throne_room_bare': cols('throne_room.png'), 'menu_ui': cols('menu_ui.png'), 'kaymuse_sit': cols('kaymuse_sit.png')},
         'contrast': {'btn_hover': cr(M['CONFIG']['IVORY'][3], M['CONFIG']['STONE'][1]), 'btn_idle': cr(M['CONFIG']['TEXT_IDLE'][1], M['CONFIG']['STONE'][1]),
                      'title': cr(M['CONFIG']['GOLD'][3], M['CONFIG']['STONE'][1]), 'line_text': cr(C['TEXT'], '#2e2430'), 'line_name': cr(C['NAME'], '#6e1422')},
         'button_css_px_390': round(bh * 390 / 208, 1), 'atlas_rebuild_matches_menu': bool(rebuild_ok), 'room_rebuild_matches': room_ok,
         'sizes': {'tower_bg': list(bg.shape[:2]), 'throne_room': list(room.shape[:2]), 'menu_ui': list(atlas.shape[:2])}}
json.dump(gates, open(os.path.join(OUT, 'gates.json'), 'w'), indent=1)
print(json.dumps(gates))

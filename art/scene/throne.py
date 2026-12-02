# Batch E2: Kaymuse's throne on its dais, in the figures' units (Kaymuse = 1.0 tall) and the figures' camera (ortho, tilt 20 deg,
# 25.3 game px per unit), so the seated Kaymuse sprite drops onto it by matching the ground point. Passes at 4x for room.py.
# usage: python3 throne.py <outdir>
import bpy, math, os, sys, json
from mathutils import Vector
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
# ===================== CONFIG =====================
CONFIG = {
    # frame in game px (rendered at 4x) and the figures' scale: Kaymuse's fit is ortho 1.2667 for 32 px
    'W': 96, 'H': 96, 'ORTHO_PER_32': 1.2666666507720947, 'TILT': 20,
    # where the world origin (her seat's ground point) lands in the frame, game px from the left and top
    'ORIGIN': (48, 70),
    # seat: top height, width, depth; back: height and width; armrests
    'SEAT_Z': 0.30, 'SEAT_W': 0.78, 'SEAT_D': 0.5, 'BACK_H': 1.55, 'BACK_W': 0.86, 'ARM_Z': 0.52,
    # dais: steps (height, half width, half depth) from the bottom
    'STEPS': [(0.08, 1.35, 0.95), (0.08, 1.12, 0.78), (0.08, 0.92, 0.62)],
}
# ==================================================
C = CONFIG
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
MATS = {}
def mat(n):
    if n not in MATS: MATS[n] = bpy.data.materials.new(n)
    return MATS[n]
def box(n, m, loc, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.active_object; o.name = n; o.scale = size
    bev = o.modifiers.new('bev', 'BEVEL'); bev.width = 0.015; bev.segments = 2
    o.data.materials.append(mat(m)); return o
def cyl(n, m, loc, r1, r2, d, verts=12, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=d, location=loc, rotation=rot); o = bpy.context.active_object; o.name = n
    o.data.materials.append(mat(m)); return o
def sphere(n, m, loc, s, seg=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc); o = bpy.context.active_object; o.name = n; o.scale = s
    o.data.materials.append(mat(m)); return o
def tube(n, m, pts, r0, r1):
    cu = bpy.data.curves.new(n, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 3; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'; bp.radius = r0 + (r1 - r0) * i / (len(pts) - 1)
    o = bpy.data.objects.new(n, cu); sc.collection.objects.link(o); cu.materials.append(mat(m)); return o
# dais (the throne stands on the top step; its top is the seat's ground)
z = -sum(h for h, _, _ in C['STEPS'])
for i, (h, hw, hd) in enumerate(C['STEPS']):
    box(f'step{i}', 'stone', (0, 0.15, z + h / 2), (2 * hw, 2 * hd, h)); box(f'steptrim{i}', 'trim', (0, 0.15 - hd, z + h - 0.01), (2 * hw, 0.03, 0.02)); z += h
# seat, cushion, legs
SZ, SW, SD = C['SEAT_Z'], C['SEAT_W'], C['SEAT_D']
box('seat', 'stone', (0, 0.05, SZ / 2), (SW, SD, SZ))
box('cushion', 'velvet', (0, 0.02, SZ + 0.03), (SW - 0.12, SD - 0.06, 0.07))
box('apron', 'trim', (0, 0.05 - SD / 2 - 0.005, SZ - 0.05), (SW, 0.02, 0.05))
# back: tall slab with a pointed top, velvet panel, gold frame, Kaymuse's horns curling off the top corners, spikes
BH, BW = C['BACK_H'], C['BACK_W']
box('back', 'stone', (0, 0.32, BH / 2), (BW, 0.12, BH))
cyl('backpoint', 'stone', (0, 0.32, BH + 0.17), BW / 2 * 1.02, 0.0, 0.34, verts=4, rot=(0, 0, math.pi / 4))
box('panel', 'velvet', (0, 0.255, SZ + (BH - SZ) / 2 + 0.02), (BW - 0.22, 0.02, BH - SZ - 0.18))
for s in (-1, 1):
    tube(f'frame{s}', 'trim', [(s * (BW / 2 - 0.07), 0.25, SZ + 0.08), (s * (BW / 2 - 0.07), 0.25, BH - 0.1), (s * 0.05, 0.25, BH + 0.22)], 0.022, 0.018)
    tube(f'horn{s}', 'horn', [(s * BW / 2, 0.3, BH - 0.05), (s * (BW / 2 + 0.28), 0.3, BH + 0.12), (s * (BW / 2 + 0.38), 0.28, BH + 0.42), (s * (BW / 2 + 0.3), 0.26, BH + 0.62)], 0.09, 0.01)
    for k in range(3):
        cyl(f'spike{s}{k}', 'stone', (s * (BW / 2 + 0.02), 0.33, SZ + 0.35 + k * 0.32), 0.05, 0.0, 0.22, verts=4, rot=(0, s * math.radians(80), 0))
    # armrests with a skull knob at the front
    box(f'arm{s}', 'stone', (s * (SW / 2 + 0.03), 0.05, C['ARM_Z'] - 0.1), (0.12, SD + 0.02, 0.2))
    box(f'armtop{s}', 'trim', (s * (SW / 2 + 0.03), 0.05, C['ARM_Z'] + 0.005), (0.14, SD + 0.04, 0.025))
    sphere(f'skull{s}', 'bone', (s * (SW / 2 + 0.03), 0.05 - SD / 2 - 0.04, C['ARM_Z'] - 0.02), (0.075, 0.07, 0.075))
    for e in (-1, 1):
        sphere(f'eye{s}{e}', 'void', (s * (SW / 2 + 0.03) + e * 0.025, 0.05 - SD / 2 - 0.105, C['ARM_Z'] - 0.015), (0.018, 0.01, 0.02), seg=8)
sphere('gem', 'glow', (0, 0.24, BH + 0.02), (0.07, 0.03, 0.09))
# braziers at the dais corners
for s in (-1, 1):
    x = s * (C['STEPS'][0][1] - 0.15)
    cyl(f'brazstem{s}', 'trim', (x, -0.62, 0.0), 0.04, 0.04, 0.5 - z * 0 + 0.24)
    cyl(f'brazbowl{s}', 'trim', (x, -0.62, 0.36), 0.08, 0.16, 0.1, verts=10)
    sphere(f'fire{s}', 'glow', (x, -0.62, 0.47), (0.12, 0.12, 0.16))
# ---- passes ----
ids = {}
for i, (n, m) in enumerate(MATS.items()):
    c = ((i * 53 + 40) % 256, (i * 97 + 80) % 256, (i * 151 + 120) % 256); ids[n] = c; m.diffuse_color = (c[0] / 255, c[1] / 255, c[2] / 255, 1)
json.dump(ids, open(os.path.join(OUT, 'throne_ids.json'), 'w'))
cd = bpy.data.cameras.new('c'); cd.type = 'ORTHO'; cd.ortho_scale = C['ORTHO_PER_32'] * C['W'] / 32
cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
t = math.radians(C['TILT']); cam.rotation_euler = (math.pi / 2 - t, 0, 0)
# put the origin at ORIGIN: camera on the line through the origin along the view, then shift
cam.location = (0, -6 * math.cos(t), 6 * math.sin(t))
ox, oy = C['ORIGIN']
cd.shift_x = -(ox - C['W'] / 2) / C['W']; cd.shift_y = (oy - C['H'] / 2) / C['W']
sc.render.resolution_x, sc.render.resolution_y = C['W'] * 4, C['H'] * 4; sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'; sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.render_aa = 'OFF'
sh = sc.display.shading
def shoot(p, mode):
    sh.light = 'FLAT' if mode == 'id' else 'STUDIO'; sh.color_type = 'MATERIAL' if mode == 'id' else 'SINGLE'
    sh.single_color = (1, 1, 1); sh.show_shadows = False; sh.show_cavity = False; sh.show_object_outline = False
    sc.render.filepath = p; bpy.ops.render.render(write_still=True)
shoot(os.path.join(OUT, 'throne_id.png'), 'id'); shoot(os.path.join(OUT, 'throne_lit.png'), 'lit')
from bpy_extras.object_utils import world_to_camera_view
g = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
json.dump({'origin_px': [round(g.x * C['W'], 2), round((1 - g.y) * C['H'], 2)]}, open(os.path.join(OUT, 'throne_marks.json'), 'w'))
print('ORIGIN', round(g.x * C['W'], 2), round((1 - g.y) * C['H'], 2))

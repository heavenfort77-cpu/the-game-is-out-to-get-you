# Batch E1 (2026-12-02): Kaymuse's demonic tower for the start screen and the intro's wide shot.
# Built in code with bpy (turnaround-to-cutaway route: parts in code, CONFIG colours), rendered as id / lit / depth passes at 4x
# for scene_px.py, which turns them into pixel art in the game palette.
# usage: python3 tower.py <outdir>
import bpy, bmesh, math, os, sys, json, random
from mathutils import Vector
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
# ===================== CONFIG =====================
CONFIG = {
    # game screen 416 x 208, rendered at 4x
    'W': 416 * 4, 'H': 208 * 4,
    # camera: position, aim point, lens (mm); low and looking up a little so the tower looms
    'CAM': (0.0, -24.0, 2.2), 'AIM': (0.0, 0.0, 5.4), 'LENS': 33,
    # tower centre x (right third of the screen leaves the left for the menu)
    'TX': 5.2,
    # crown with the throne window (the intro zooms here): height of its centre
    'CROWN_Z': 8.1,
    # random seed for the rocks
    'SEED': 7,
}
# ==================================================
random.seed(CONFIG['SEED'])
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
MATS = {}
def mat(name):
    if name not in MATS: MATS[name] = bpy.data.materials.new(name)
    return MATS[name]
def link(o, m):
    o.data.materials.append(mat(m)); return o
def cyl(name, m, loc, r1, r2, depth, verts=8, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name; return link(o, m)
def box(name, m, loc, size, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.active_object; o.name = name; o.scale = size; return link(o, m)
def sphere(name, m, loc, scale, seg=16):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, location=loc); o = bpy.context.active_object; o.name = name; o.scale = scale; return link(o, m)
def tube(name, m, pts, r0, r1):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 3; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'; bp.radius = r0 + (r1 - r0) * i / (len(pts) - 1)
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); cu.materials.append(mat(m)); return o
def rock(name, m, loc, scale, jitter=0.22, sub=2):
    """a jagged boulder: icosphere with every vertex pushed in or out at random, flat shaded so the facets read as cut stone"""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, location=loc); o = bpy.context.active_object; o.name = name
    for v in o.data.vertices:
        v.co *= 1 + random.uniform(-jitter, jitter)
    o.scale = scale; return link(o, m)
def ring_of(fn, n, r, z, cx=0.0, cy=0.0, start=0.0):
    for i in range(n):
        a = start + 2 * math.pi * i / n
        fn(i, cx + r * math.cos(a), cy + r * math.sin(a), z, a)
TX = CONFIG['TX']
# ---------------- ground: a near ledge, the pit, the crag the tower stands on ----------------
box('ledge', 'rock', (-4.0, -9.0, -0.6), (18, 8, 1.2))
for i in range(9):
    rock(f'ledgerock{i}', 'rock', (-12 + i * 2.2 + random.uniform(-0.5, 0.5), -6.2 + random.uniform(-0.6, 0.4), 0.1), (1.0, 0.8, random.uniform(0.4, 0.9)))
box('pitglow', 'lava', (2.0, -2.0, -3.0), (40, 4.0, 0.2))                       # the pit's red glow far below
rock('crag', 'rock', (TX, 0.5, 0.0), (3.2, 2.8, 1.9), jitter=0.28)
rock('crag2', 'rock', (TX + 2.4, 1.2, -0.4), (2.0, 2.0, 1.4), jitter=0.3)
rock('crag3', 'rock', (TX - 2.6, 0.8, -0.6), (1.6, 1.8, 1.2), jitter=0.3)
for i in range(5):
    rock(f'spur{i}', 'rock', (TX - 3 + i * 1.5, -1.6, 1.0 + random.uniform(0, 0.4)), (0.4, 0.4, random.uniform(0.6, 1.1)), jitter=0.35, sub=1)
# bridge over the pit from the near ledge to the gate, with crimson lamp posts
bpy.ops.mesh.primitive_cube_add(size=1); br = bpy.context.active_object; br.name = 'bridge'; link(br, 'bridge')
a0, a1 = Vector((-3.0, -6.5, 0.05)), Vector((TX - 0.2, -1.6, 1.55)); d = a1 - a0
br.location = (a0 + a1) / 2; br.scale = (0.7, d.length, 0.18)
br.rotation_mode = 'QUATERNION'; br.rotation_quaternion = Vector((0, 1, 0)).rotation_difference(d.normalized())
for i in range(5):
    t = (i + 0.5) / 5; p = a0 + d * t
    for s in (-1, 1):
        cyl(f'post{i}{s}', 'stone', (p.x + s * 0.4, p.y, p.z + 0.35), 0.05, 0.05, 0.6, verts=6)
        sphere(f'lamp{i}{s}', 'glow', (p.x + s * 0.4, p.y, p.z + 0.72), (0.09, 0.09, 0.11), seg=8)
# ---------------- the tower ----------------
z0 = 1.5
cyl('keep', 'stone', (TX, 0, z0 + 1.0), 1.5, 1.3, 2.0)                           # base keep
for i in range(4):                                                                # buttress fins
    a = math.pi / 4 + i * math.pi / 2
    box(f'fin{i}', 'stone', (TX + 1.35 * math.cos(a), 1.35 * math.sin(a), z0 + 0.9), (0.35, 0.35, 1.8), rot=(0, 0, a))
    cyl(f'fintop{i}', 'stone', (TX + 1.35 * math.cos(a), 1.35 * math.sin(a), z0 + 2.1), 0.26, 0.0, 0.7, verts=4)
box('gate', 'void', (TX, -1.32, z0 + 0.55), (0.6, 0.2, 1.1))                     # gate opening facing the bridge
tube('gatearch', 'trim', [(TX - 0.36, -1.36, z0 + 0.1), (TX - 0.36, -1.36, z0 + 1.05), (TX, -1.40, z0 + 1.32), (TX + 0.36, -1.36, z0 + 1.05), (TX + 0.36, -1.36, z0 + 0.1)], 0.06, 0.06)
cyl('trim1', 'trim', (TX, 0, z0 + 2.0), 1.36, 1.36, 0.12)
cyl('shaft', 'stone', (TX, 0, z0 + 4.0), 1.0, 0.78, 4.0)                          # the long shaft
for i in range(6):                                                                # window slits spiral up the shaft
    a = -math.pi / 2 + (i - 2.5) * 0.45; z = z0 + 2.6 + i * 0.55; r = 1.0 - (z - z0 - 2.0) / 4.0 * 0.22
    box(f'slit{i}', 'glow', (TX + r * math.cos(a), r * math.sin(a), z), (0.09, 0.08, 0.32), rot=(0, 0, a))
cyl('trim2', 'trim', (TX, 0, z0 + 4.0), 0.95, 0.95, 0.10)
cyl('trim3', 'trim', (TX, 0, z0 + 6.0), 0.82, 0.82, 0.10)
for i in range(8):                                                                # thorn spikes under the crown
    a = i * math.pi / 4 + math.pi / 8
    tube(f'thorn{i}', 'stone', [(TX + 0.8 * math.cos(a), 0.8 * math.sin(a), z0 + 6.05), (TX + 1.25 * math.cos(a), 1.25 * math.sin(a), z0 + 5.9),
                                (TX + 1.6 * math.cos(a), 1.6 * math.sin(a), z0 + 6.15)], 0.08, 0.01)
CZ = CONFIG['CROWN_Z']
cyl('crownbase', 'stone', (TX, 0, CZ - 0.55), 0.85, 1.3, 0.5)                    # the throne chamber flares out
cyl('crown', 'stone', (TX, 0, CZ + 0.25), 1.3, 1.15, 1.1)
cyl('crowntrim', 'trim', (TX, 0, CZ - 0.32), 1.32, 1.32, 0.08)
cyl('crowntrim2', 'trim', (TX, 0, CZ + 0.82), 1.18, 1.18, 0.08)
box('throneglass', 'glow', (TX, -1.2, CZ + 0.2), (0.7, 0.15, 0.85))              # the big throne-room window (the zoom target)
tube('windowarch', 'trim', [(TX - 0.42, -1.27, CZ - 0.25), (TX - 0.42, -1.27, CZ + 0.5), (TX, -1.31, CZ + 0.78), (TX + 0.42, -1.27, CZ + 0.5), (TX + 0.42, -1.27, CZ - 0.25)], 0.06, 0.06)
box('mullion', 'stone', (TX, -1.29, CZ + 0.2), (0.06, 0.05, 0.85))
for s in (-1, 1):                                                                 # Kaymuse's horns on the crown, curving up and out
    tube(f'horn{s}', 'horn', [(TX + s * 0.95, -0.1, CZ + 0.6), (TX + s * 1.7, -0.1, CZ + 1.1), (TX + s * 2.05, 0.0, CZ + 1.9), (TX + s * 2.0, 0.1, CZ + 2.7)], 0.30, 0.02)
cyl('roof', 'stone', (TX, 0, CZ + 1.35), 1.15, 0.35, 0.95)
cyl('spire', 'stone', (TX, 0, CZ + 2.5), 0.35, 0.02, 2.3)
sphere('spireorb', 'glow', (TX, 0, CZ + 1.95), (0.16, 0.16, 0.2), seg=12)
# ---------------- two lesser spires behind ----------------
for k, (x, y, h) in enumerate(((TX - 3.0, 2.6, 4.6), (TX + 3.4, 3.2, 5.6))):
    cyl(f'side{k}', 'stone2', (x, y, 0.6 + h / 2), 0.55, 0.40, h)
    cyl(f'sideroof{k}', 'stone2', (x, y, 0.6 + h + 0.7), 0.6, 0.0, 1.4)
    cyl(f'sidetrim{k}', 'trim', (x, y, 0.6 + h), 0.46, 0.46, 0.08)
    for j in range(2):
        box(f'sideslit{k}{j}', 'glow', (x, y - 0.48, 1.6 + h * (0.3 + 0.35 * j)), (0.07, 0.06, 0.24))
# ---------------- render passes ----------------
for o in sc.objects:
    if o.type == 'CURVE':
        pass
ids = {}
for i, (n, m) in enumerate(MATS.items()):
    c = ((i * 53 + 40) % 256, (i * 97 + 80) % 256, (i * 151 + 120) % 256); ids[n] = c; m.diffuse_color = (c[0] / 255, c[1] / 255, c[2] / 255, 1)
json.dump(ids, open(os.path.join(OUT, 'tower_ids.json'), 'w'))
cd = bpy.data.cameras.new('cam'); cd.lens = CONFIG['LENS']; cd.sensor_fit = 'HORIZONTAL'
cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
cam.location = CONFIG['CAM']; cam.rotation_mode = 'QUATERNION'
cam.rotation_quaternion = (Vector(CONFIG['AIM']) - Vector(CONFIG['CAM'])).to_track_quat('-Z', 'Y')
sc.render.resolution_x, sc.render.resolution_y = CONFIG['W'], CONFIG['H']; sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.render_aa = 'OFF'
sh = sc.display.shading
def shoot(path, mode):
    sh.light = 'FLAT' if mode == 'id' else 'STUDIO'; sh.color_type = 'MATERIAL' if mode == 'id' else 'SINGLE'
    sh.single_color = (1, 1, 1); sh.show_shadows = False; sh.show_cavity = False; sh.show_object_outline = False
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
shoot(os.path.join(OUT, 'tower_id.png'), 'id'); shoot(os.path.join(OUT, 'tower_lit.png'), 'lit')
# depth: camera distance as emission (Cycles, 1 sample, box filter), 16 bit
NEAR, FAR = 8.0, 40.0
dm = bpy.data.materials.new('depthpass'); dm.use_nodes = True; nt = dm.node_tree; nt.nodes.clear()
cdn = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange'); em = nt.nodes.new('ShaderNodeEmission'); mo = nt.nodes.new('ShaderNodeOutputMaterial')
mr.inputs['From Min'].default_value = NEAR; mr.inputs['From Max'].default_value = FAR
nt.links.new(cdn.outputs['View Z Depth'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], em.inputs['Color']); nt.links.new(em.outputs['Emission'], mo.inputs['Surface'])
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = 0.01; sc.cycles.device = 'CPU'
bpy.context.view_layer.material_override = dm; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.color_depth = '16'
sc.render.filepath = os.path.join(OUT, 'tower_depth.png'); bpy.ops.render.render(write_still=True)
# where the throne window and the crown land on screen (game pixels), for the moon and the intro's zoom
from bpy_extras.object_utils import world_to_camera_view
def scr(p):
    v = world_to_camera_view(sc, cam, Vector(p)); return [round(v.x * 416, 1), round((1 - v.y) * 208, 1)]
json.dump({'window': scr((TX, -1.3, CZ + 0.2)), 'crown_top': scr((TX, 0, CZ + 2.7)), 'horn_l': scr((TX - 2.0, 0.1, CZ + 2.7)),
           'gate': scr((TX, -1.4, 2.0)), 'depth': [NEAR, FAR]}, open(os.path.join(OUT, 'tower_marks.json'), 'w'))
tris = 0; dg = bpy.context.evaluated_depsgraph_get()
for o in sc.objects:
    if o.type in ('MESH', 'CURVE'):
        me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); tris += len(me.loop_triangles); o.evaluated_get(dg).to_mesh_clear()
bpy.context.view_layer.material_override = None
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'tower.blend'))
print('TRIS', tris, 'MARKS', open(os.path.join(OUT, 'tower_marks.json')).read())

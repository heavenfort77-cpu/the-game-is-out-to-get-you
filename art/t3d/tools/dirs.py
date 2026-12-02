# Stage 3 renders: 8 directions at 4x (128 px) of the rigged game model: id (flat material colours), lit (white under studio light), depth.
# usage: python3 dirs.py <game.blend> <outdir> <name> [action frame]
import bpy, sys, os, math, json
import numpy as np
SRC, OUT, NAME = sys.argv[1], sys.argv[2], sys.argv[3]
ACTION = sys.argv[4] if len(sys.argv) > 4 else ''
FRAME = int(sys.argv[5]) if len(sys.argv) > 5 else 0
os.makedirs(OUT, exist_ok=True)
# ---------------------------------------------------------------- CONFIG
# 4x the 32 px frame
RES = 128
# camera tilt down in degrees (owner 06:49: 20)
TILT = float(os.environ.get('TILT', 0))
# figure height in rows of the 32 px frame (union over the 8 directions)
FIG_PX = int(os.environ.get('FIG_ROWS', 30)) * 4
# row just below the lowest figure pixel; floaters set it higher so they hover over the ground point
SOLE_PX = int(os.environ.get('SOLE_ROW', 31)) * 4
DIRS = ['S', 'SE', 'E', 'NE', 'N', 'NW', 'W', 'SW']

bpy.ops.wm.open_mainfile(filepath=SRC)
sc = bpy.context.scene
arm = bpy.data.objects['rig']; body = next(o for o in sc.objects if o.type == 'MESH')
if ACTION:
    a = bpy.data.actions[ACTION]; arm.animation_data_create(); arm.animation_data.action = a
    if hasattr(arm.animation_data, 'action_slot') and a.slots: arm.animation_data.action_slot = a.slots[0]
    sc.frame_set(FRAME + (int(os.environ.get('WALK_OFF', '0')) if ACTION else 0))
sc.render.engine = 'BLENDER_WORKBENCH'
sc.display.render_aa = 'OFF'
sc.render.resolution_x = sc.render.resolution_y = RES; sc.render.film_transparent = True
sc.view_settings.view_transform = 'Standard'
sh = sc.display.shading
cd = bpy.data.cameras.new('c4'); cd.type = 'ORTHO'; cam = bpy.data.objects.new('c4', cd); sc.collection.objects.link(cam); sc.camera = cam
t = math.radians(TILT)
cam.location = (0, -6 * math.cos(t), 0.5 + 6 * math.sin(t)); cam.rotation_euler = (math.pi / 2 - t, 0, 0)
ids = {}
for i, m in enumerate(body.data.materials):
    c = ((i * 53 + 40) % 256, (i * 97 + 80) % 256, (i * 151 + 120) % 256)
    ids[m.name] = c; m.diffuse_color = (c[0] / 255, c[1] / 255, c[2] / 255, 1)
json.dump(ids, open(os.path.join(OUT, f'{NAME}_ids.json'), 'w'))
def shoot(path, mode):
    sh.light = 'FLAT' if mode == 'id' else 'STUDIO'
    sh.color_type = 'MATERIAL' if mode == 'id' else 'SINGLE'
    sh.single_color = (1, 1, 1); sh.show_shadows = False; sh.show_cavity = False; sh.show_object_outline = False
    sc.render.filepath = path; bpy.ops.render.render(write_still=True)
DEPTH_NEAR, DEPTH_FAR = 5.4, 6.6
dm = bpy.data.materials.new('depthpass'); dm.use_nodes = True; nt = dm.node_tree; nt.nodes.clear()
cdn = nt.nodes.new('ShaderNodeCameraData'); mr = nt.nodes.new('ShaderNodeMapRange'); em = nt.nodes.new('ShaderNodeEmission')
mo = nt.nodes.new('ShaderNodeOutputMaterial')
mr.inputs['From Min'].default_value = DEPTH_NEAR; mr.inputs['From Max'].default_value = DEPTH_FAR
nt.links.new(cdn.outputs['View Z Depth'], mr.inputs['Value']); nt.links.new(mr.outputs['Result'], em.inputs['Color'])
nt.links.new(em.outputs['Emission'], mo.inputs['Surface'])
def shoot_depth(path):
    vl = bpy.context.view_layer; old = sc.render.engine
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.pixel_filter_type = 'BOX'; sc.cycles.filter_width = 0.01
    sc.cycles.device = 'CPU'; vl.material_override = dm
    try: sc.view_settings.view_transform = 'Raw'
    except TypeError: pass
    sc.render.image_settings.color_depth = '16'; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    vl.material_override = None; sc.render.engine = old; sc.render.image_settings.color_depth = '8'
    sc.view_settings.view_transform = 'Standard'
def alpha_box(path):
    from PIL import Image
    a = np.array(Image.open(path).convert('RGBA'))[..., 3] > 0
    ys = np.where(a.any(1))[0]; return ys.min(), ys.max()
FITF = os.path.join(OUT, f'{NAME}_fit.json')
if ACTION and os.path.exists(FITF):
    fit = json.load(open(FITF)); cd.ortho_scale = fit['ortho']; cd.shift_y = fit['shift']
else:
    probe = os.path.join(OUT, f'_probe_{NAME}.png')
    def union():
        ys = []
        for k in range(8):
            for o in (arm, body): o.rotation_euler = (0, 0, math.radians(45 * k))
            bpy.context.view_layer.update(); shoot(probe, 'id'); ys.append(alpha_box(probe))
        for o in (arm, body): o.rotation_euler = (0, 0, 0)
        return min(y[0] for y in ys), max(y[1] for y in ys)
    cd.ortho_scale = 1.6
    for _ in range(4):
        y0, y1 = union()
        cd.ortho_scale *= (y1 - y0 + 1) / FIG_PX
        y0, y1 = union()
        cd.shift_y -= (y1 + 1 - SOLE_PX) / RES
    y0, y1 = union()
    print('FIT', NAME, 'rows', y0, y1, 'height', y1 - y0 + 1)
    from bpy_extras.object_utils import world_to_camera_view
    from mathutils import Vector
    gp = world_to_camera_view(sc, cam, Vector((0, 0, 0)))
    ground = (1 - gp.y) * RES / 4
    print('GROUND row', round(ground, 2))
    json.dump({'ortho': cd.ortho_scale, 'shift': cd.shift_y, 'tilt': TILT, 'ground_row': ground}, open(FITF, 'w'))
    if os.environ.get('FIT_ONLY'): sys.exit(0)
for k, d in enumerate(DIRS):
    for o in (arm, body): o.rotation_euler = (0, 0, math.radians(45 * k))
    bpy.context.view_layer.update()
    tag = f'{NAME}_{d}' + (f'_{ACTION}{FRAME:02d}' if ACTION else '')
    shoot(os.path.join(OUT, tag + '_id.png'), 'id'); shoot(os.path.join(OUT, tag + '_lit.png'), 'lit')
    shoot_depth(os.path.join(OUT, tag + '_depth.png'))
print('DONE', NAME)

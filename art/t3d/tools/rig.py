# Stage 2: game model from the still .blend -> rigged, decimated GLB with idle + walk.
# usage: python3 rig.py <who> <in.blend> <outdir>   (NO_GLB=1 skips the GLB export; the sprite pipeline does not need it)
import bpy, bmesh, sys, os, math
from mathutils import Vector

WHO, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
# ---------------------------------------------------------------- CONFIG
# triangle budget for the whole character (owner rule 36: about 10-15k)
BUDGET = 14500
# parts below this many triangles are never decimated (eyes, lashes, buckle keep their shape)
KEEP_SMALL = 300
# frames per second of the baked clips
FPS = 24
# idle loop length in frames (2.0 s) and walk cycle length in frames (1.0 s, two steps)
IDLE_N, WALK_N = 48, 24
# walk swing in degrees: thigh, shin bend on the swing leg, arm counter swing
THIGH_DEG, SHIN_DEG, ARM_DEG = 24, 30, 14
# hip bob height in metres (two bobs per cycle)
BOB = 0.012
# stride scale per figure (side-view walks of small or stocky figures changed more pixels per frame than the approved walks)
# round 2 (2026-12-02): imp 0.7 -> 0.6 (bigger imp; 0.65 left W at 45.x%), grabber 0.75 -> 0.7, skeleton 0.85 -> 0.8 (diagonal walks reached 46-47%, band max 45%)
# E4a re-render (2026-12-02 12:20, fresh machine): grabber 0.7 -> 0.65 (SE 45.x%); imp keeps 0.6 and its HOP drops 0.009 -> 0.005 (SE 46%; stride 0.55 pushed SW to 48%); band unchanged
STRIDE = {'imp': 0.6, 'grabber': 0.65, 'herder': 0.75, 'skeleton': 0.8}
# figures whose pelvis drop is computed from the leg length (approved Kaymuse, ranger and Crusader keep BOB)
DROP_WHO = ('skeleton', 'imp', 'shieldwall', 'grabber', 'herder', 'crusaderb')
# glide sway scale per figure (summoner SW reached 47%)
GLIDE = {'summoner': 0.75}
# arm swing scale per figure; Shield Wall 0 since round 2 (both hands rest on the shield rim, 2026-12-02)
ARMS = {'grabber': 0.6, 'herder': 0.4, 'shieldwall': 0.0}
# imp hop height in metres per step; round 2: 0.012 -> 0.009 (the bigger imp's NE and W walks changed 46% of pixels per frame, band max 45%)
HOP = 0.005

import json as _json
KIND = 'walker'
_bj = os.path.join(os.path.dirname(SRC), f'{WHO}_bones.json')
if os.path.exists(_bj) and WHO not in ('kaymuse', 'ranger', 'crusader'):
    _b = _json.load(open(_bj)); BONES = [tuple(x) for x in _b['bones']]; RIGID = _b['rigid']; KIND = _b['kind']
elif WHO == 'kaymuse':
    BONES = [('hips', (0, 0, 0.36), (0, 0, 0.46), None), ('spine', (0, 0, 0.46), (0, 0, 0.56), 'hips'),
             ('neck', (0, 0, 0.56), (0, 0, 0.62), 'spine'), ('head', (0, 0, 0.62), (0, 0, 0.86), 'neck'),
             ('upperarm.R', (-0.19, 0, 0.53), (-0.23, -0.08, 0.40), 'spine'), ('forearm.R', (-0.23, -0.08, 0.40), (-0.21, -0.14, 0.30), 'upperarm.R'),
             ('hand.R', (-0.21, -0.14, 0.30), (-0.21, -0.16, 0.25), 'forearm.R'),
             ('upperarm.L', (0.17, 0, 0.53), (0.22, -0.02, 0.40), 'spine'), ('forearm.L', (0.22, -0.02, 0.40), (0.16, -0.06, 0.32), 'upperarm.L'),
             ('thigh.R', (-0.065, 0, 0.36), (-0.065, 0, 0.20), 'hips'), ('shin.R', (-0.065, 0, 0.20), (-0.07, 0, 0.08), 'thigh.R'),
             ('foot.R', (-0.07, 0, 0.08), (-0.07, -0.08, 0.03), 'shin.R'),
             ('thigh.L', (0.065, 0, 0.36), (0.065, 0, 0.20), 'hips'), ('shin.L', (0.065, 0, 0.20), (0.07, 0, 0.08), 'thigh.L'),
             ('foot.L', (0.07, 0, 0.08), (0.07, -0.08, 0.03), 'shin.L'),
             ('cloak', (0, 0, 0.58), (0, 0, 0.30), 'spine')]
    RIGID = {'hair': 'head', 'head': 'head', 'lock': 'head', 'eye': 'head', 'iris': 'head', 'lash': 'head', 'horn': 'head',
             'fringe': 'head', 'mouth': 'head', 'collar': 'spine', 'cloak': 'cloak', 'skirt': 'hips', 'hem': 'hips', 'slit': 'hips',
             'belt': 'hips', 'hand': 'hand.R', 'guard': 'hand.R', 'blade': 'hand.R', 'edge': 'hand.R', 'boot-1': 'foot.R', 'boot1': 'foot.L'}
elif WHO == 'crusader':
    BONES = [('hips', (0, 0, 0.30), (0, 0, 0.42), None), ('spine', (0, 0, 0.42), (0, 0, 0.58), 'hips'),
             ('neck', (0, 0, 0.58), (0, 0, 0.65), 'spine'), ('head', (0, 0, 0.65), (0, 0, 0.98), 'neck'),
             ('upperarm.R', (-0.22, 0, 0.56), (-0.30, -0.04, 0.44), 'spine'), ('forearm.R', (-0.30, -0.04, 0.44), (-0.29, -0.11, 0.34), 'upperarm.R'),
             ('upperarm.L', (0.22, 0, 0.56), (0.30, -0.07, 0.46), 'spine'), ('forearm.L', (0.30, -0.07, 0.46), (0.24, -0.15, 0.42), 'upperarm.L'),
             ('thigh.R', (-0.08, 0, 0.32), (-0.10, -0.01, 0.21), 'hips'), ('shin.R', (-0.10, -0.01, 0.21), (-0.11, 0, 0.11), 'thigh.R'),
             ('foot.R', (-0.11, 0, 0.11), (-0.12, -0.10, 0.04), 'shin.R'),
             ('thigh.L', (0.08, 0, 0.32), (0.10, -0.01, 0.21), 'hips'), ('shin.L', (0.10, -0.01, 0.21), (0.11, 0, 0.11), 'thigh.L'),
             ('foot.L', (0.11, 0, 0.11), (0.12, -0.10, 0.04), 'shin.L'),
             ('cloak', (0, 0.05, 0.60), (0, 0.10, 0.30), 'spine')]
    RIGID = {'helm': 'head', 'brow': 'head', 'visor': 'head', 'plume': 'head', 'pauldron-1': 'upperarm.R', 'pauldrim-1': 'upperarm.R',
             'pauldron1': 'upperarm.L', 'pauldrim1': 'upperarm.L', 'tabard': 'hips', 'panel': 'spine', 'cross': 'spine', 'belt': 'hips', 'buckle': 'hips',
             'shield': 'forearm.L', 'scross': 'forearm.L', 'grip': 'forearm.R', 'guard': 'forearm.R', 'blade': 'forearm.R', 'cape': 'cloak',
             'boot-1': 'foot.R', 'boot1': 'foot.L'}
else:
    BONES = [('hips', (0, 0, 0.30), (0, 0, 0.42), None), ('spine', (0, 0, 0.42), (0, 0, 0.58), 'hips'),
             ('neck', (0, 0, 0.58), (0, 0, 0.65), 'spine'), ('head', (0, 0, 0.65), (0, 0, 0.98), 'neck'),
             ('upperarm.R', (-0.235, 0, 0.565), (-0.37, 0.13, 0.43), 'spine'), ('forearm.R', (-0.37, 0.13, 0.43), (-0.22, -0.04, 0.375), 'upperarm.R'),
             ('upperarm.L', (0.235, 0, 0.565), (0.37, 0.13, 0.43), 'spine'), ('forearm.L', (0.37, 0.13, 0.43), (0.22, -0.04, 0.375), 'upperarm.L'),
             ('thigh.R', (-0.09, 0, 0.32), (-0.155, -0.01, 0.22), 'hips'), ('shin.R', (-0.155, -0.01, 0.22), (-0.18, 0, 0.12), 'thigh.R'),
             ('foot.R', (-0.18, 0, 0.12), (-0.20, -0.10, 0.05), 'shin.R'),
             ('thigh.L', (0.09, 0, 0.32), (0.155, -0.01, 0.22), 'hips'), ('shin.L', (0.155, -0.01, 0.22), (0.18, 0, 0.12), 'thigh.L'),
             ('foot.L', (0.18, 0, 0.12), (0.20, -0.10, 0.05), 'shin.L')]
    RIGID = {'helmet': 'head', 'visor': 'head', 'mouthplate': 'head', 'crest': 'head', 'glint': 'head', 'collarW': 'neck',
             'scarf': 'spine', 'chev': 'spine', 'emblem': 'spine', 'belt': 'hips', 'buckle': 'hips',
             'glove-1': 'forearm.R', 'glove1': 'forearm.L', 'bootL': 'foot.R', 'bootR': 'foot.L'}

bpy.ops.wm.open_mainfile(filepath=SRC)
sc = bpy.context.scene
meshes = [o for o in sc.objects if o.type in ('MESH', 'CURVE')]
dg = bpy.context.evaluated_depsgraph_get()
parts = []
for o in meshes:
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    me.transform(o.matrix_world)
    n = bpy.data.objects.new(o.name + '_g', me); sc.collection.objects.link(n)
    n['bone'] = next((b for k, b in sorted(RIGID.items(), key=lambda kv: -len(kv[0])) if o.name.startswith(k)), '')
    parts.append(n)
for o in meshes: bpy.data.objects.remove(o, do_unlink=True)

def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
tot = {p.name: tris(p) for p in parts}
lo, hi = 0.01, 1.0
for _ in range(30):
    r = (lo + hi) / 2
    est = sum(t if t <= KEEP_SMALL else max(KEEP_SMALL, r * t) for t in tot.values())
    lo, hi = (r, hi) if est < BUDGET else (lo, r)
for p in parts:
    t = tot[p.name]
    if t > KEEP_SMALL:
        d = p.modifiers.new('dec', 'DECIMATE'); d.ratio = max(KEEP_SMALL, lo * t) / t
        bpy.context.view_layer.objects.active = p
        with bpy.context.temp_override(object=p, active_object=p):
            bpy.ops.object.modifier_apply(modifier='dec')
    for poly in p.data.polygons: poly.use_smooth = True

arm_d = bpy.data.armatures.new('rig'); arm = bpy.data.objects.new('rig', arm_d); sc.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for name, h, t, par in BONES:
    b = arm_d.edit_bones.new(name); b.head, b.tail = Vector(h), Vector(t); b.roll = 0
    if par: b.parent = arm_d.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
segs = [(name, Vector(h), Vector(t)) for name, h, t, _ in BONES if name != 'cloak']

def seg_d(p, a, b):
    ab = b - a; u = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared)); return (p - (a + u * ab)).length

for p in parts:
    for name, *_ in BONES: p.vertex_groups.new(name=name)
    vg = {g.name: g for g in p.vertex_groups}
    for v in p.data.vertices:
        if p['bone']:
            vg[p['bone']].add([v.index], 1.0, 'REPLACE'); continue
        d = sorted((seg_d(v.co, a, b), n) for n, a, b in segs)
        (d0, n0), (d1, n1) = d[0], d[1]
        w1 = max(0.0, 1 - (d1 - d0) / 0.04) * 0.5
        vg[n0].add([v.index], 1 - w1, 'REPLACE')
        if w1 > 0: vg[n1].add([v.index], w1, 'REPLACE')
bpy.ops.object.select_all(action='DESELECT')
for p in parts: p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
body = bpy.context.view_layer.objects.active; body.name = WHO
md = body.modifiers.new('rig', 'ARMATURE'); md.object = arm

def key(action_name, n, posefn):
    sc.render.fps = FPS; sc.frame_start = 0
    act = bpy.data.actions.new(action_name); act.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = act
    for f in range(n + 1):
        ph = (f % n) / n
        for pb in arm.pose.bones:
            pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
        posefn(ph)
        for pb in arm.pose.bones:
            pb.keyframe_insert('rotation_quaternion', frame=f); pb.keyframe_insert('location', frame=f)
    return act
P = arm.pose.bones
from mathutils import Quaternion
X, Z = Vector((1, 0, 0)), Vector((0, 0, 1))
def rotw(name, axis, deg):
    """rotate a bone about a WORLD axis (+deg about X sends a hanging part backward), whatever its own roll"""
    if name not in P: return
    pb = P[name]; R = pb.bone.matrix_local.to_quaternion()
    pb.rotation_quaternion = pb.rotation_quaternion @ (R.inverted() @ Quaternion(axis, math.radians(deg)) @ R)
def idle(ph):
    s = math.sin(2 * math.pi * ph)
    rotw('spine', X, -1.5 * s); rotw('head', X, 1.5 * s)
    if 'cloak' not in P: return
    P['hips'].location.y = 0.004 * (s + 1) / 2
    rotw('cloak', X, 1.0 * math.sin(2 * math.pi * ph - 0.6))
def hover(ph):
    a = 2 * math.pi * ph
    P['hips'].location.y = 0.008 * math.sin(a)
    rotw('spine', Z, 4 * math.sin(a)); rotw('head', X, 3 * math.sin(a + 1.0))
    for side, s_ in (('L', 1), ('R', -1)):
        rotw('wing.' + side, Vector((0, 1, 0)), s_ * 10 * math.sin(2 * a))
        rotw('sleeve.' + side, X, 8 * math.sin(a + (0 if side == 'L' else math.pi)))
    rotw('rotor', Z, 15 * round(ph * 6))
def glide(ph):
    a = 2 * math.pi * ph
    gk = GLIDE.get(WHO, 1.0)
    P['hips'].location.y = 0.012 * gk * math.cos(a)
    rotw('hips', Z, 9 * gk * math.sin(a)); rotw('head', X, 4 * gk * math.sin(a))
    rotw('arm.R', X, 6 * gk * math.sin(a)); rotw('arm.L', X, -4 * gk * math.sin(a))
def walk(ph):
    if KIND == 'hover': return hover(ph)
    if KIND == 'glide': return glide(ph)
    a = 2 * math.pi * ph
    st = STRIDE.get(WHO, 1.0)
    for side, off in (('L', 0.0), ('R', math.pi)):
        sw = math.sin(a + off)
        lift = max(0.0, math.cos(a + off))
        rotw('thigh.' + side, X, -THIGH_DEG * st * sw)
        rotw('shin.' + side, X, SHIN_DEG * st * lift)
        rotw('foot.' + side, X, THIGH_DEG * st * sw - SHIN_DEG * st * lift)
        arm_amp = ARM_DEG * ARMS.get(WHO, 1.0) * (0.3 if ((WHO == 'kaymuse' and side == 'R') or (WHO in ('crusader', 'crusaderb') and side == 'L')) else 1.0)
        rotw('upperarm.' + side, X, arm_amp * sw)
    drop = LEG_LEN * (1 - math.cos(math.radians(THIGH_DEG * st * abs(math.sin(a))))) if WHO in DROP_WHO else BOB * abs(math.sin(a))
    P['hips'].location.y = -drop + (HOP * max(0.0, math.sin(2 * a)) if KIND == 'hop' else 0.0)
    if KIND == 'hop':
        for side, s_ in (('L', 1), ('R', -1)): rotw('wing.' + side, Vector((0, 1, 0)), s_ * 8 * math.sin(2 * a))
    rotw('spine', Z, (6 if WHO == 'shieldwall' else 3) * math.sin(a))
    rotw('cloak', X, 4 * (0.5 + 0.5 * abs(math.sin(a - 0.5))))
LEG_LEN = (arm.data.bones['thigh.L'].length + arm.data.bones['shin.L'].length) if 'thigh.L' in arm.data.bones else 0.0
key('idle', IDLE_N, idle)
key('walk', WALK_N, walk)
arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
sc.render.fps = FPS; sc.frame_start = 0
print('GAME_TRIS', WHO, tris(body), 'MATS', len(body.data.materials))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f'{WHO}_game.blend'))
if not os.environ.get('NO_GLB'):
    bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, f'{WHO}.glb'), export_format='GLB', export_animations=True,
                              export_animation_mode='ACTIONS', export_skins=True, export_yup=True)
    print('EXPORTED', os.path.join(OUT, f'{WHO}.glb'))

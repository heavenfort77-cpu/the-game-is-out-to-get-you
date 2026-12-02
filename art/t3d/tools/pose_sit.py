# Batch E2: Kaymuse seated on her throne, chin on her left hand, blade across her lap side; one keyed pose ('sit') on the game rig.
# usage: python3 pose_sit.py <kaymuse_game.blend> <out.blend>
import bpy, sys, math
from mathutils import Vector, Quaternion
SRC, OUT = sys.argv[1], sys.argv[2]
# ===================== CONFIG (degrees about world axes, metres of a 1.0 figure) =====================
POSE = {
    # thighs forward to level, shins hanging down, feet level
    'THIGH': -82, 'SHIN': 84, 'FOOT': -2,
    # how far the hips drop to meet the seat
    'HIPS_DOWN': 0.13,
    # left arm: upper arm forward and up, forearm folded so the hand reaches the chin
    'UPPER_L': -55, 'UPPER_L_IN': 25, 'FORE_L': -105,
    # head up (round 1 tipped it down 10 deg: the hair hid her face), spine nearly upright
    'HEAD': -6, 'HEAD_TURN': 0, 'SPINE': 2,
    # sword arm resting on the armrest
    'UPPER_R': -20,
}
# ==================================================
bpy.ops.wm.open_mainfile(filepath=SRC)
arm = bpy.data.objects['rig']; P = arm.pose.bones
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
def rotw(name, axis, deg):
    if name not in P: return
    pb = P[name]; R = pb.bone.matrix_local.to_quaternion()
    pb.rotation_quaternion = pb.rotation_quaternion @ (R.inverted() @ Quaternion(axis, math.radians(deg)) @ R)
act = bpy.data.actions.new('sit'); act.use_fake_user = True
arm.animation_data_create(); arm.animation_data.action = act
for pb in P:
    pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
for s in ('L', 'R'):
    rotw('thigh.' + s, X, POSE['THIGH']); rotw('shin.' + s, X, POSE['SHIN']); rotw('foot.' + s, X, POSE['FOOT'])
P['hips'].location.y = -POSE['HIPS_DOWN']
rotw('spine', X, POSE['SPINE'])
rotw('upperarm.L', X, POSE['UPPER_L']); rotw('upperarm.L', Y, -POSE['UPPER_L_IN']); rotw('forearm.L', X, POSE['FORE_L'])
rotw('upperarm.R', X, POSE['UPPER_R'])
rotw('head', X, POSE['HEAD']); rotw('head', Z, POSE['HEAD_TURN'])
for pb in P:
    pb.keyframe_insert('rotation_quaternion', frame=0); pb.keyframe_insert('location', frame=0)
bpy.ops.wm.save_as_mainfile(filepath=OUT)
print('SAVED', OUT)

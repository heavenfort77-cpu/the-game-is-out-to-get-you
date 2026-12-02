# Blender (bpy 5.3) build of Kaymuse and the Red Ranger "as drawn" from the 32 px sprites; figure height 1.0, z up, facing -y.
# Usage: python3 build.py <who> <outdir> [views]
# Batch D round 2 (2026-12-02): Shield Wall holds a lower wall shield with both hands on its rim (front view showed only helm and feet).
import bpy, bmesh, math, sys, os
from mathutils import Vector, Matrix
WHO, OUT = sys.argv[1], sys.argv[2]
VIEWS = sys.argv[3].split(',') if len(sys.argv) > 3 else ['front', 'right', 'back', 'tq']
VIEWS = [v for v in VIEWS if v]
os.makedirs(OUT, exist_ok=True)
CONFIG = {
    # render size and samples (stills only; software CPU)
    'RES': 512, 'SAMPLES': 24,
    # key light from the top left (as the sprites), warm rim from behind right (the bonfire)
    'KEY': (1.0, (-0.6, -0.8, 1.0)), 'RIM': (2.5, (0.8, 0.9, 0.3)),
}
def srgb(h):
    c = [int(h[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1,)
MATS = {}
def mat(name, hexc, rough=0.6, metal=0.0, emit=0.0):
    if name in MATS: return MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = srgb(hexc); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if emit:
        b.inputs['Emission Color'].default_value = srgb(hexc); b.inputs['Emission Strength'].default_value = emit
    MATS[name] = m; return m
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    MATS.clear()
def obj_from(op, name, m, **kw):
    op(**kw); o = bpy.context.active_object; o.name = name
    o.data.materials.append(m); return o
def sphere(name, m, loc, scale, seg=32):
    o = obj_from(bpy.ops.mesh.primitive_uv_sphere_add, name, m, segments=seg, ring_count=seg // 2, location=loc)
    o.scale = scale; bpy.ops.object.shade_smooth(); return o
def cyl(name, m, loc, r1, r2, depth, rot=(0, 0, 0), verts=24):
    o = obj_from(bpy.ops.mesh.primitive_cone_add, name, m, vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    bpy.ops.object.shade_smooth(); return o
def limb(name, m, a, b, r1, r2):
    a, b = Vector(a), Vector(b); d = b - a
    o = cyl(name, m, (a + b) / 2, r1, r2, d.length)
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized()); return o
def tube(name, m, pts, r0, r1):
    """a tapered curve through pts (horns, scarf): bevelled bezier converted to mesh"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1.0; cu.bevel_resolution = 4; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]; bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
        bp.radius = r0 + (r1 - r0) * i / (len(pts) - 1)
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); cu.materials.append(m)
    return o
def skinbody(name, m, nodes, edges, root=0, levels=2):
    """one continuous body from a skeleton: Skin modifier (radius per node) + subdivision; nothing blocky, joints flow"""
    me = bpy.data.meshes.new(name); me.from_pydata([n[0] for n in nodes], edges, []); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    sk = o.modifiers.new('skin', 'SKIN'); sk.use_smooth_shade = True
    for i, n in enumerate(nodes):
        r = n[1]; me.skin_vertices[0].data[i].radius = (r, r) if not isinstance(r, tuple) else r
    me.skin_vertices[0].data[root].use_root = True
    sd = o.modifiers.new('sub', 'SUBSURF'); sd.levels = sd.render_levels = levels
    return o
def blob(name, m, loc, scale, rot=(0, 0, 0)):
    """a rounded small part (replaces every box): a low sphere, subdivided"""
    o = sphere(name, m, loc, scale, seg=16); o.rotation_euler = rot; return o
def drape(name, m_out, m_in, z_hem, z_top, r_hem, r_top, gap_deg, thick, sy, slope, folds, fold_amp, seg=96, rows=24):
    """a cloak that drapes: the top follows the shoulder slope, folds grow toward a wavy hem, then subdivision"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); half = math.radians(gap_deg) / 2; grid = []
    for j in range(rows + 1):
        t = j / rows; row = []
        for i in range(seg + 1):
            a = -math.pi / 2 + half + (2 * math.pi - 2 * half) * i / seg
            u = 1 - t
            r = r_top + (r_hem - r_top) * (u ** 1.35)
            r *= 1 + fold_amp * (u ** 1.5) * math.sin(a * folds)
            z = z_hem + (z_top - z_hem) * t - slope * t * (math.cos(a) ** 2)
            z += 0.015 * u * math.sin(a * folds + 1.0) * (1 if j == 0 else 0.3 * (1 - t))
            row.append(bm.verts.new((r * math.cos(a), r * sy * math.sin(a), z)))
        grid.append(row)
    for j in range(rows):
        for i in range(seg):
            bm.faces.new((grid[j][i], grid[j][i + 1], grid[j + 1][i + 1], grid[j + 1][i]))
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m_out); o.data.materials.append(m_in)
    sd = o.modifiers.new('sub', 'SUBSURF'); sd.levels = sd.render_levels = 1
    s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = thick; s.material_offset = 1; s.offset = 1
    for p in me.polygons: p.use_smooth = True
    return o
# ---------------------------------------------------------------- Kaymuse (black cloak, crimson lining; palette from kaymuse_black_v7)
# every height is taken from the sprite: z = 1 - (row + 0.5) / 31; widths are fractions of the 31 px figure
def kaymuse():
    skin = mat('skin', '#f8d4b8', 0.55); hair = mat('hair', '#4e2650', 0.45); horn = mat('horn', '#efe2c8', 0.4)
    cloak, lining = mat('cloak', '#2e2430', 0.8), mat('lining', '#c0283a', 0.6)
    dress = mat('dress', '#2e2430', 0.7); gold = mat('gold', '#f0b848', 0.3, 0.8); boots = mat('boots', '#c0283a', 0.45)
    white, iris, line = mat('eyewhite', '#e9e0d2', 0.3), mat('iris', '#c41e3a', 0.2), mat('line', '#201810', 0.6)
    blade = mat('blade', '#ff7a5c', 0.2, 0.3, 2.0); blade_core = mat('bladecore', '#c0283a', 0.3, 0.2, 0.6)
    skinbody('body', dress, [((0, 0, 0.42), 0.10), ((0, 0, 0.52), 0.11), ((0, 0, 0.59), 0.05),
                             ((-0.19, 0, 0.53), 0.045), ((-0.23, -0.08, 0.40), 0.035), ((-0.21, -0.14, 0.30), 0.03),
                             ((0.17, 0, 0.53), 0.045), ((0.22, -0.02, 0.40), 0.035), ((0.16, -0.06, 0.32), 0.03),
                             ((-0.065, 0, 0.36), 0.05), ((-0.065, 0, 0.20), 0.04), ((-0.07, 0, 0.08), 0.034),
                             ((0.065, 0, 0.36), 0.05), ((0.065, 0, 0.20), 0.04), ((0.07, 0, 0.08), 0.034)],
             [(0, 1), (1, 2), (1, 3), (3, 4), (4, 5), (1, 6), (6, 7), (7, 8), (0, 9), (9, 10), (10, 11), (0, 12), (12, 13), (13, 14)])
    for s in (-1, 1):
        b = sphere(f'boot{s}', boots, (s * 0.075, -0.035, 0.05), (0.05, 0.085, 0.055)); b.rotation_euler = (math.radians(-8), 0, s * math.radians(12))
    skirtm = mat('skirt', '#c0283a', 0.6)
    skirt = cyl('skirt', skirtm, (0, 0, 0.33), 0.165, 0.11, 0.24, verts=48); skirt.modifiers.new('sub', 'SUBSURF').levels = 1
    cyl('hem', gold, (0, 0, 0.215), 0.168, 0.165, 0.014, verts=48)
    sl = cyl('slit', lining, (0, -0.125, 0.30), 0.035, 0.006, 0.17); sl.modifiers.new('sub', 'SUBSURF').levels = 1
    cyl('belt', gold, (0, 0, 0.44), 0.116, 0.116, 0.022, verts=48)
    drape('cloak', cloak, lining, 0.04, 0.585, 0.45, 0.30, 58, 0.014, sy=0.8, slope=0.05, folds=9, fold_amp=0.09)
    drape('collar', lining, cloak, 0.555, 0.655, 0.22, 0.39, 84, 0.012, sy=0.68, slope=0.0, folds=6, fold_amp=0.04, rows=8)
    sphere('head', skin, (0, -0.02, 0.745), (0.14, 0.13, 0.15))
    hh = sphere('hair', hair, (0, 0.035, 0.79), (0.215, 0.18, 0.15)); hh.modifiers.new('sub', 'SUBSURF').levels = 1
    for s in (-1, 1):
        tube(f'lock{s}', hair, [(s * 0.17, -0.02, 0.80), (s * 0.205, 0.0, 0.70), (s * 0.195, 0.02, 0.58), (s * 0.17, 0.05, 0.46)], 0.065, 0.02)
        tube(f'lockb{s}', hair, [(s * 0.09, 0.14, 0.80), (s * 0.12, 0.24, 0.68), (s * 0.13, 0.30, 0.55), (s * 0.12, 0.31, 0.40)], 0.07, 0.02)
        sphere(f'eyew{s}', white, (s * 0.075, -0.128, 0.71), (0.03, 0.008, 0.024))
        sphere(f'iris{s}', iris, (s * 0.068, -0.134, 0.705), (0.016, 0.005, 0.02))
        tube(f'lash{s}', line, [(s * 0.042, -0.135, 0.728), (s * 0.075, -0.138, 0.737), (s * 0.112, -0.132, 0.727)], 0.006, 0.004)
        tube(f'horn{s}', horn, [(s * 0.16, 0, 0.84), (s * 0.25, -0.01, 0.885), (s * 0.31, 0, 0.94), (s * 0.355, 0.01, 0.995)], 0.04, 0.004)
    tube('lockc', hair, [(0, 0.16, 0.80), (0, 0.27, 0.68), (0, 0.31, 0.55), (0, 0.315, 0.43)], 0.075, 0.025)
    for i, x in enumerate((-0.13, -0.065, 0.0, 0.065, 0.13)):
        tube(f'fringe{i}', hair, [(x, -0.10, 0.87), (x * 1.05, -0.135, 0.80), (x * 1.08 + 0.01, -0.142, 0.755)], 0.038, 0.01)
    blob('mouth', mat('mouth', '#a85a5a'), (0.012, -0.138, 0.645), (0.016, 0.004, 0.005), rot=(0, -0.25, 0))
    sphere('hand', skin, (-0.21, -0.15, 0.285), (0.032, 0.032, 0.032))
    limb('guard', gold, (-0.24, -0.16, 0.26), (-0.17, -0.16, 0.33), 0.01, 0.01)
    limb('blade', blade_core, (-0.20, -0.17, 0.30), (0.06, -0.17, 0.55), 0.016, 0.005)
    limb('edge', blade, (-0.205, -0.178, 0.305), (0.055, -0.178, 0.555), 0.007, 0.002)
# ---------------------------------------------------------------- Red Ranger (palette from ranger_v8)
def ranger():
    red = mat('suit', '#e2432a', 0.5); white, gold = mat('white', '#f6f2ea', 0.5), mat('gold', '#ffd040', 0.3, 0.8)
    visor = mat('visor', '#1f1c2c', 0.08, 0.4); silver = mat('silver', '#c9c3d0', 0.3, 0.6)
    skinbody('body', red, [((0, 0, 0.35), (0.13, 0.13)), ((0, 0, 0.46), (0.15, 0.16)), ((0, 0, 0.56), (0.175, 0.17)), ((0, 0, 0.64), 0.06),
                           ((-0.235, 0, 0.565), 0.08), ((-0.37, 0.13, 0.43), 0.055), ((-0.22, -0.04, 0.375), 0.042),
                           ((0.235, 0, 0.565), 0.08), ((0.37, 0.13, 0.43), 0.055), ((0.22, -0.04, 0.375), 0.042),
                           ((-0.09, 0, 0.32), 0.085), ((-0.155, -0.01, 0.22), 0.075), ((-0.18, 0, 0.12), 0.07),
                           ((0.09, 0, 0.32), 0.085), ((0.155, -0.01, 0.22), 0.075), ((0.18, 0, 0.12), 0.07)],
             [(0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (5, 6), (2, 7), (7, 8), (8, 9), (0, 10), (10, 11), (11, 12), (0, 13), (13, 14), (14, 15)])
    b1 = sphere('bootL', white, (-0.20, -0.05, 0.075), (0.155, 0.15, 0.09)); b1.rotation_euler = (0, 0, math.radians(8))
    b2 = sphere('bootR', white, (0.20, -0.05, 0.075), (0.155, 0.15, 0.09)); b2.rotation_euler = (0, 0, math.radians(-8))
    bt = cyl('belt', gold, (0, 0, 0.37), 0.165, 0.165, 0.03, verts=48); bt.scale.y = 0.9
    blob('buckle', white, (0, -0.152, 0.37), (0.035, 0.012, 0.028))
    chevm = mat('chev', '#f6f2ea', 0.5)
    for s in (-1, 1):
        tube(f'chev{s}', chevm, [(s * 0.15, -0.10, 0.60), (s * 0.07, -0.155, 0.545), (0, -0.175, 0.50)], 0.018, 0.016)
        sphere(f'glove{s}', white, (s * 0.205, -0.05, 0.37), (0.055, 0.05, 0.05))
    blob('emblem', gold, (0, -0.178, 0.47), (0.03, 0.01, 0.03), rot=(0, math.radians(45), 0))
    hm = sphere('helmet', red, (0, 0.01, 0.79), (0.26, 0.25, 0.19)); hm.modifiers.new('sub', 'SUBSURF').levels = 1
    sphere('visor', visor, (0, -0.10, 0.785), (0.21, 0.17, 0.085))
    tube('visordip', visor, [(0, -0.19, 0.75), (0, -0.195, 0.715)], 0.05, 0.02)
    cyl('collarW', white, (0, 0, 0.635), 0.12, 0.095, 0.05, verts=32)
    blob('mouthplate', silver, (0, -0.175, 0.665), (0.065, 0.025, 0.022))
    crest = tube('crest', gold, [(0, -0.19, 0.90), (0, -0.10, 0.965), (0, 0.02, 0.985), (0, 0.12, 0.955)], 0.035, 0.009); crest.scale = (0.55, 1, 1.0)
    blob('glint', mat('glint', '#9fd8ff', 0.1, 0, 1.5), (-0.11, -0.235, 0.80), (0.03, 0.008, 0.018), rot=(0, -0.4, 0))
    tube('scarf', white, [(0.04, -0.15, 0.645), (0.2, -0.07, 0.64), (0.32, 0.0, 0.625), (0.41, 0.05, 0.605)], 0.05, 0.022)
# ---------------------------------------------------------------- Crusader (approved sample 2026-12-02 08:50; unchanged)
def kite(name, m_front, m_back, center, w, h, thick):
    """a kite shield facing -y: rounded top, point at the bottom; front material + gold back/rim by solidify offset"""
    me = bpy.data.meshes.new(name); bm = bmesh.new(); pts = []
    for i in range(25):
        t = i / 24; a = math.pi * t
        pts.append((w / 2 * math.cos(a), h * 0.18 + h * 0.10 * math.sin(a)))
    pts += [(-w / 2, -h * 0.05), (-w * 0.30, -h * 0.40), (0, -h * 0.62), (w * 0.30, -h * 0.40), (w / 2, -h * 0.05)]
    vs = [bm.verts.new((center[0] + x, center[1] - 0.02 * (1 - (x / (w / 2)) ** 2), center[2] + z)) for x, z in pts]
    bm.faces.new(vs); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m_front); o.data.materials.append(m_back)
    s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = thick; s.material_offset = 1; s.material_offset_rim = 1; s.offset = 1
    for p in me.polygons: p.use_smooth = True
    return o
def pavise(name, m_front, m_back, center, w, h, thick):
    """a wall shield facing -y: flat bottom, straight sides, low arched top; front material + rim by solidify offset"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    pts = [(-w / 2, -h / 2), (w / 2, -h / 2)]
    for i in range(13):
        t = i / 12; x = w / 2 - w * t
        pts.append((x, h / 2 + h * 0.06 * math.sin(math.pi * t)))
    vs = [bm.verts.new((center[0] + x, center[1] - 0.025 * (1 - (x / (w / 2)) ** 2), center[2] + z)) for x, z in pts]
    bm.faces.new(vs); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    o.data.materials.append(m_front); o.data.materials.append(m_back)
    s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = thick; s.material_offset = 1; s.material_offset_rim = 1; s.offset = 1
    for p in me.polygons: p.use_smooth = True
    return o
def crusader():
    armor = mat('armor', '#e8c24a', 0.35, 0.6); trim = mat('trim', '#a86a28', 0.4, 0.6); cloth = mat('cloth', '#c0283a', 0.6)
    ivory = mat('ivory', '#f3ead2', 0.5); steel = mat('steel', '#c9c3d0', 0.25, 0.8); visor = mat('visor', '#1f1c2c', 0.2)
    leather = mat('leather', '#5a3418', 0.7); cross = mat('cross', '#f3ead2', 0.5); scross = mat('scross', '#c0283a', 0.5)
    skinbody('body', armor, [((0, 0, 0.35), (0.13, 0.13)), ((0, 0, 0.46), (0.15, 0.15)), ((0, 0, 0.56), (0.17, 0.16)), ((0, 0, 0.64), 0.06),
                             ((-0.22, 0, 0.56), 0.075), ((-0.30, -0.04, 0.44), 0.055), ((-0.29, -0.11, 0.34), 0.045),
                             ((0.22, 0, 0.56), 0.075), ((0.30, -0.07, 0.46), 0.055), ((0.24, -0.15, 0.42), 0.045),
                             ((-0.08, 0, 0.32), 0.08), ((-0.10, -0.01, 0.21), 0.07), ((-0.11, 0, 0.11), 0.065),
                             ((0.08, 0, 0.32), 0.08), ((0.10, -0.01, 0.21), 0.07), ((0.11, 0, 0.11), 0.065)],
             [(0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (5, 6), (2, 7), (7, 8), (8, 9), (0, 10), (10, 11), (11, 12), (0, 13), (13, 14), (14, 15)])
    for s in (-1, 1):
        b = sphere(f'boot{s}', armor, (s * 0.12, -0.04, 0.065), (0.10, 0.13, 0.075)); b.rotation_euler = (0, 0, s * math.radians(-8))
        sphere(f'pauldron{s}', armor, (s * 0.25, 0.0, 0.585), (0.11, 0.11, 0.075))
        cyl(f'pauldrim{s}', trim, (s * 0.25, 0.0, 0.545), 0.105, 0.11, 0.02, verts=32)
    sk = cyl('tabard', cloth, (0, 0, 0.30), 0.165, 0.19, 0.20, verts=48); sk.modifiers.new('sub', 'SUBSURF').levels = 1
    blob('panel', cloth, (0, -0.135, 0.49), (0.11, 0.035, 0.10))
    blob('crossv', cross, (0, -0.168, 0.49), (0.018, 0.008, 0.07)); blob('crossh', cross, (0, -0.168, 0.51), (0.055, 0.008, 0.017))
    cyl('belt', leather, (0, 0, 0.405), 0.163, 0.163, 0.03, verts=48)
    blob('buckle', trim, (0, -0.158, 0.405), (0.03, 0.012, 0.022))
    hm = sphere('helm', armor, (0, 0.0, 0.785), (0.235, 0.225, 0.20)); hm.modifiers.new('sub', 'SUBSURF').levels = 1
    cyl('brow', trim, (0, 0, 0.83), 0.238, 0.238, 0.028, verts=48)
    blob('visorh', visor, (0, -0.205, 0.795), (0.135, 0.02, 0.02))
    blob('visorv', visor, (0, -0.212, 0.74), (0.022, 0.02, 0.055))
    tube('plume', cloth, [(0, -0.02, 0.975), (0, 0.10, 1.0), (0, 0.22, 0.95), (0, 0.27, 0.84)], 0.055, 0.02)
    kite('shield', ivory, trim, (0.27, -0.24, 0.43), 0.25, 0.36, 0.022)
    blob('scrossv', scross, (0.27, -0.262, 0.43), (0.018, 0.006, 0.10)); blob('scrossh', scross, (0.27, -0.262, 0.47), (0.065, 0.006, 0.017))
    limb('grip', leather, (-0.29, -0.11, 0.30), (-0.29, -0.13, 0.37), 0.016, 0.016)
    limb('guard', trim, (-0.34, -0.13, 0.37), (-0.24, -0.13, 0.37), 0.014, 0.014)
    limb('blade', steel, (-0.29, -0.14, 0.38), (-0.35, -0.27, 0.78), 0.03, 0.008)
    drape('cape', ivory, cloth, 0.13, 0.60, 0.27, 0.20, 200, 0.012, sy=0.75, slope=0.04, folds=7, fold_amp=0.06)
# ---------------------------------------------------------------- batch D figures (2026-12-02), same build language as the rangers
BONESPEC = {}   # written next to the .blend for rig.py: bones, rigid parts, kind (walker / hover / hop / glide)
def hbody(name, m, top, sh, el_r, ha_r, el_l, ha_l, hip, kn, an, r=(0.13, 0.15, 0.17, 0.06, 0.075, 0.055, 0.045, 0.08, 0.07, 0.065), pelvis=0.35, chest=0.46, neck=0.64):
    """humanoid skin body on the ranger skeleton; also fills BONESPEC['bones'] (right side = -x, faces -y)"""
    rp, rc, ru, rn, rs, re, rh, rhip, rk, ra = r
    nodes = [((0, 0, pelvis), (rp, rp)), ((0, 0, chest), (rc, rc)), ((0, 0, top), (ru, ru * 0.95)), ((0, 0, neck), rn),
             ((-sh[0], 0, sh[1]), rs), (el_r, re), (ha_r, rh), ((sh[0], 0, sh[1]), rs), (el_l, re), (ha_l, rh),
             ((-hip[0], 0, hip[1]), rhip), ((-kn[0], kn[1], kn[2]), rk), ((-an[0], 0, an[1]), ra),
             ((hip[0], 0, hip[1]), rhip), ((kn[0], kn[1], kn[2]), rk), ((an[0], 0, an[1]), ra)]
    skinbody(name, m, nodes, [(0, 1), (1, 2), (2, 3), (2, 4), (4, 5), (5, 6), (2, 7), (7, 8), (8, 9), (0, 10), (10, 11), (11, 12), (0, 13), (13, 14), (14, 15)])
    P = [n[0] for n in nodes]
    BONESPEC['bones'] = [('hips', (0, 0, pelvis - 0.05), (0, 0, chest), None), ('spine', (0, 0, chest), (0, 0, top), 'hips'),
        ('neck', (0, 0, top), (0, 0, neck + 0.01), 'spine'), ('head', (0, 0, neck + 0.01), (0, 0, 0.98), 'neck'),
        ('upperarm.R', P[4], P[5], 'spine'), ('forearm.R', P[5], P[6], 'upperarm.R'),
        ('upperarm.L', P[7], P[8], 'spine'), ('forearm.L', P[8], P[9], 'upperarm.L'),
        ('thigh.R', P[10], P[11], 'hips'), ('shin.R', P[11], P[12], 'thigh.R'), ('foot.R', P[12], (P[12][0], -0.10, 0.04), 'shin.R'),
        ('thigh.L', P[13], P[14], 'hips'), ('shin.L', P[14], P[15], 'thigh.L'), ('foot.L', P[15], (P[15][0], -0.10, 0.04), 'shin.L')]
    BONESPEC['kind'] = 'walker'
def hover_bones(extra=()):
    BONESPEC['bones'] = [('hips', (0, 0, 0.30), (0, 0, 0.45), None), ('spine', (0, 0, 0.45), (0, 0, 0.62), 'hips'),
                         ('head', (0, 0, 0.62), (0, 0, 0.95), 'spine')] + list(extra)
    BONESPEC['kind'] = 'hover'
def wingmesh(name, m, root, span, h, side):
    """a bat / fairy wing: flat fan polygon from the root outward, solidified"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    pts = [(0, 0), (side * span * 0.55, h * 0.55), (side * span, h * 0.35), (side * span * 0.85, h * 0.05), (side * span * 0.62, h * 0.18),
           (side * span * 0.45, -h * 0.10), (side * span * 0.25, h * 0.05)]
    vs = [bm.verts.new((root[0] + x, root[1] + 0.02, root[2] + z)) for x, z in pts]
    bm.faces.new(vs); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    s = o.modifiers.new('solid', 'SOLIDIFY'); s.thickness = 0.012
    return o

def skeleton():
    bone = mat('bone', '#d8ccb0', 0.6); rag = mat('rag', '#3a2840', 0.8); sock = mat('socket', '#2a1530', 0.9)
    ember = mat('ember', '#e8283a', 0.3, 0, 2.0)
    hbody('body', bone, 0.55, (0.16, 0.53), (-0.22, -0.04, 0.42), (-0.24, -0.10, 0.32), (0.22, -0.02, 0.42), (0.21, -0.08, 0.32),
          (0.07, 0.32), (0.08, -0.01, 0.20), (0.085, 0.09), r=(0.06, 0.05, 0.09, 0.035, 0.04, 0.03, 0.03, 0.04, 0.033, 0.03), pelvis=0.33, chest=0.45, neck=0.61)
    rib = sphere('ribs', bone, (0, -0.01, 0.48), (0.13, 0.095, 0.11)); rib.modifiers.new('sub', 'SUBSURF').levels = 1
    for i, z in enumerate((0.51, 0.47, 0.43)):
        blob(f'ribgap{i}', sock, (0, -0.10, z), (0.08, 0.01, 0.008))
    sphere('pelvisb', bone, (0, 0, 0.34), (0.085, 0.07, 0.05))
    rg = cyl('loin', rag, (0, 0, 0.29), 0.10, 0.12, 0.10, verts=12); rg.modifiers.new('sub', 'SUBSURF').levels = 1
    for s in (-1, 1):
        sphere(f'boot{s}', bone, (s * 0.09, -0.06, 0.05), (0.07, 0.12, 0.05))
    sk = sphere('skull', bone, (0, 0.0, 0.775), (0.20, 0.19, 0.185)); sk.modifiers.new('sub', 'SUBSURF').levels = 1
    blob('jaw', bone, (0, -0.07, 0.635), (0.12, 0.085, 0.055))
    for s in (-1, 1):
        blob(f'socket{s}', sock, (s * 0.075, -0.165, 0.775), (0.055, 0.025, 0.06))
        sphere(f'eye{s}', ember, (s * 0.075, -0.185, 0.77), (0.022, 0.01, 0.022))
    blob('nose', sock, (0, -0.18, 0.715), (0.018, 0.01, 0.022))
    for i, x in enumerate((-0.05, -0.017, 0.017, 0.05)):
        blob(f'tooth{i}', mat('teeth', '#f3ead2', 0.5), (x, -0.14, 0.66), (0.012, 0.01, 0.014))
    tube('club', bone, [(-0.24, -0.11, 0.30), (-0.27, -0.20, 0.45), (-0.29, -0.27, 0.60)], 0.025, 0.06)
    sphere('clubend', bone, (-0.29, -0.28, 0.62), (0.055, 0.055, 0.05))
    BONESPEC['rigid'] = {'ribs': 'spine', 'ribgap': 'spine', 'pelvisb': 'hips', 'loin': 'hips', 'skull': 'head', 'jaw': 'head', 'socket': 'head',
                         'eye': 'head', 'nose': 'head', 'tooth': 'head', 'club': 'forearm.R', 'boot-1': 'foot.R', 'boot1': 'foot.L'}

def wraith():
    ghost = mat('ghost', '#a88ae0', 0.7); lit = mat('ghostlit', '#e0d4ff', 0.5, 0, 0.8); dark = mat('hollow', '#2a1530', 0.9)
    eyem = mat('eye', '#fff6ee', 0.2, 0, 3.0)
    drape('cowl', ghost, dark, 0.10, 0.70, 0.30, 0.17, 30, 0.012, sy=0.85, slope=0.0, folds=7, fold_amp=0.10)
    hd = sphere('hood', ghost, (0, 0.02, 0.76), (0.19, 0.19, 0.17)); hd.modifiers.new('sub', 'SUBSURF').levels = 1
    tube('hoodtip', ghost, [(0, 0.04, 0.90), (0, 0.12, 0.99), (0, 0.24, 1.02)], 0.08, 0.01)
    blob('face', dark, (0, -0.13, 0.75), (0.12, 0.06, 0.12))
    for s in (-1, 1):
        sphere(f'eye{s}', eyem, (s * 0.05, -0.185, 0.765), (0.022, 0.01, 0.018))
        tube(f'sleeve{s}', ghost, [(s * 0.16, 0, 0.62), (s * 0.34, -0.08, 0.58), (s * 0.48, -0.16, 0.54)], 0.07, 0.05)
        sphere(f'hand{s}', lit, (s * 0.51, -0.18, 0.53), (0.045, 0.04, 0.05))
    for i, x in enumerate((-0.20, -0.07, 0.07, 0.20)):
        tube(f'wisp{i}', lit, [(x, -0.05, 0.12), (x * 1.15, -0.06, 0.05), (x * 1.25, -0.05, 0.0)], 0.05, 0.008)
    hover_bones([('sleeve.R', (-0.16, 0, 0.62), (-0.48, -0.16, 0.54), 'spine'), ('sleeve.L', (0.16, 0, 0.62), (0.48, -0.16, 0.54), 'spine')])
    BONESPEC['rigid'] = {'hood': 'head', 'face': 'head', 'eye': 'head', 'sleeve-1': 'sleeve.R', 'hand-1': 'sleeve.R', 'sleeve1': 'sleeve.L', 'hand1': 'sleeve.L',
                         'wisp': 'hips', 'cowl': 'spine'}

def summoner():
    robe = mat('robe', '#9a62ff', 0.7); trim = mat('robetrim', '#4a2a8a', 0.7); mask = mat('mask', '#efe2c8', 0.5)
    hole = mat('hole', '#2a1530', 0.9); gold = mat('gold', '#f0b848', 0.3, 0.8); gem = mat('gem', '#e8283a', 0.2, 0, 2.5)
    drape('robe', robe, trim, 0.02, 0.62, 0.24, 0.16, 20, 0.012, sy=0.85, slope=0.04, folds=6, fold_amp=0.06)
    sphere('chest', robe, (0, 0, 0.55), (0.14, 0.12, 0.10))
    m = sphere('mask', mask, (0, -0.02, 0.74), (0.17, 0.16, 0.17)); m.modifiers.new('sub', 'SUBSURF').levels = 1
    for s in (-1, 1):
        blob(f'hole{s}', hole, (s * 0.06, -0.17, 0.75), (0.035, 0.01, 0.045))
        tube(f'arm{s}', robe, [(s * 0.14, 0, 0.56), (s * 0.22, -0.06, 0.45), (s * 0.20, -0.13, 0.40)], 0.055, 0.045)
        sphere(f'hand{s}', mask, (s * 0.20, -0.15, 0.39), (0.035, 0.035, 0.035))
    blob('mouth', hole, (0, -0.17, 0.67), (0.035, 0.01, 0.012))
    tube('hood', robe, [(0, 0.03, 0.82), (0.02, 0.06, 0.95), (0.08, 0.10, 1.05), (0.15, 0.16, 1.10)], 0.17, 0.015)
    limb('staff', gold, (0.22, -0.15, 0.04), (0.24, -0.15, 0.82), 0.016, 0.016)
    sphere('gem', gem, (0.24, -0.15, 0.86), (0.045, 0.045, 0.05))
    for s in (-1, 1):
        tube(f'claw{s}', gold, [(0.24, -0.15, 0.82), (0.24 + s * 0.04, -0.15, 0.87), (0.24 + s * 0.02, -0.15, 0.92)], 0.01, 0.006)
    BONESPEC['bones'] = [('hips', (0, 0, 0.25), (0, 0, 0.45), None), ('spine', (0, 0, 0.45), (0, 0, 0.62), 'hips'), ('head', (0, 0, 0.62), (0, 0, 1.0), 'spine'),
                         ('arm.R', (-0.14, 0, 0.56), (-0.20, -0.13, 0.40), 'spine'), ('arm.L', (0.14, 0, 0.56), (0.20, -0.13, 0.40), 'spine')]
    BONESPEC['kind'] = 'glide'
    BONESPEC['rigid'] = {'mask': 'head', 'hole': 'head', 'mouth': 'head', 'hood': 'head', 'chest': 'spine', 'arm-1': 'arm.R', 'hand-1': 'arm.R',
                         'arm1': 'arm.L', 'hand1': 'arm.L', 'staff': 'arm.L', 'gem': 'arm.L', 'claw': 'arm.L', 'robe': 'hips'}

def drone():
    teal = mat('teal', '#3ad1c4', 0.35, 0.5); steel = mat('steel', '#a59cb8', 0.3, 0.8); dark = mat('lensring', '#1f1c2c', 0.4)
    lens = mat('lens', '#ff2e6b', 0.1, 0, 3.0)
    b = sphere('body', teal, (0, 0, 0.52), (0.30, 0.28, 0.22)); b.modifiers.new('sub', 'SUBSURF').levels = 1
    cyl('band', steel, (0, 0, 0.52), 0.305, 0.305, 0.04, verts=48)
    sphere('lensring', dark, (0, -0.25, 0.52), (0.11, 0.05, 0.11))
    sphere('lens', lens, (0, -0.285, 0.52), (0.06, 0.03, 0.06))
    limb('mast', steel, (0, 0, 0.72), (0, 0, 0.84), 0.025, 0.025)
    blob('rotor', steel, (0, 0, 0.85), (0.42, 0.05, 0.015))
    blob('rotor2', steel, (0, 0, 0.85), (0.05, 0.42, 0.015))
    for s in (-1, 1):
        tube(f'claw{s}', steel, [(s * 0.16, -0.05, 0.36), (s * 0.20, -0.10, 0.24), (s * 0.14, -0.16, 0.17)], 0.03, 0.015)
    hover_bones([('rotor', (0, 0, 0.84), (0, 0, 0.90), 'spine')])
    BONESPEC['rigid'] = {'body': 'spine', 'band': 'spine', 'lensring': 'spine', 'lens': 'spine', 'mast': 'spine', 'rotor': 'rotor', 'claw': 'hips'}

def imp():
    skin = mat('imp', '#c0283a', 0.55); horn = mat('horn', '#efe2c8', 0.4); wing = mat('wing', '#6e3a7a', 0.7)
    eyem = mat('eye', '#ffd040', 0.2, 0, 2.5); mouth = mat('grin', '#2a1530', 0.8); tooth = mat('fang', '#fff6ee', 0.4)
    hbody('torso', skin, 0.47, (0.13, 0.46), (-0.18, -0.04, 0.38), (-0.19, -0.09, 0.31), (0.18, -0.04, 0.38), (0.19, -0.09, 0.31),
          (0.07, 0.30), (0.08, -0.02, 0.19), (0.085, 0.09), r=(0.10, 0.12, 0.10, 0.05, 0.05, 0.04, 0.04, 0.055, 0.05, 0.045), pelvis=0.31, chest=0.40, neck=0.52)
    for s in (-1, 1):
        sphere(f'foot{s}', skin, (s * 0.09, -0.07, 0.05), (0.07, 0.11, 0.05))
    h = sphere('head', skin, (0, -0.01, 0.70), (0.21, 0.19, 0.19)); h.modifiers.new('sub', 'SUBSURF').levels = 1
    for s in (-1, 1):
        tube(f'horn{s}', horn, [(s * 0.11, -0.02, 0.84), (s * 0.18, -0.02, 0.93), (s * 0.20, 0.03, 1.01)], 0.04, 0.005)
        sphere(f'eye{s}', eyem, (s * 0.07, -0.175, 0.72), (0.03, 0.012, 0.035))
        tube(f'ear{s}', skin, [(s * 0.19, 0, 0.72), (s * 0.27, 0.02, 0.77)], 0.04, 0.005)
        wingmesh(f'wing{s}', wing, (s * 0.10, 0.10, 0.48), 0.34, 0.36, s)
    blob('grin', mouth, (0, -0.175, 0.635), (0.07, 0.012, 0.022))
    for s in (-1, 1):
        blob(f'fang{s}', tooth, (s * 0.035, -0.182, 0.625), (0.012, 0.008, 0.016))
    tube('tail', skin, [(0, 0.10, 0.30), (0.05, 0.22, 0.24), (0.10, 0.28, 0.32), (0.12, 0.30, 0.42)], 0.025, 0.012)
    blob('tailtip', skin, (0.12, 0.30, 0.45), (0.04, 0.012, 0.04), rot=(0, math.radians(45), 0))
    BONESPEC['bones'] += [('wing.R', (-0.10, 0.10, 0.48), (-0.40, 0.10, 0.60), 'spine'), ('wing.L', (0.10, 0.10, 0.48), (0.40, 0.10, 0.60), 'spine')]
    BONESPEC['kind'] = 'hop'
    BONESPEC['rigid'] = {'head': 'head', 'horn': 'head', 'eye': 'head', 'ear': 'head', 'grin': 'head', 'fang': 'head', 'wing-1': 'wing.R', 'wing1': 'wing.L',
                         'tail': 'hips', 'foot-1': 'foot.R', 'foot1': 'foot.L'}

def mini_ranger(stocky=1.0, hands=None):
    """the Hero's Sidekicks: a ranger suit (red base, other rangers by palette), white gloves and boots, big helmet with a wide visor and a glint.
    hands: optional ((elbow_r, hand_r), (elbow_l, hand_l)) in place of the hanging arms (Shield Wall rests both hands on its shield rim)"""
    red = mat('suit', '#e2432a', 0.5); white = mat('white', '#f6f2ea', 0.5); visor = mat('visor', '#1f1c2c', 0.08, 0.4)
    glint = mat('glint', '#9fd8ff', 0.1, 0, 1.5); silver = mat('silver', '#c9c3d0', 0.3, 0.6)
    w = stocky
    (el_r, ha_r), (el_l, ha_l) = hands or (((-0.27 * w, -0.03, 0.42), (-0.25 * w, -0.08, 0.34)), ((0.27 * w, -0.03, 0.42), (0.25 * w, -0.08, 0.34)))
    hbody('body', red, 0.55, (0.20 * w, 0.54), el_r, ha_r, el_l, ha_l,
          (0.08 * w, 0.31), (0.10 * w, -0.01, 0.20), (0.11 * w, 0.10), r=(0.12 * w, 0.14 * w, 0.15 * w, 0.055, 0.07, 0.05, 0.04, 0.075, 0.065, 0.06), pelvis=0.34, chest=0.44, neck=0.62)
    for s in (-1, 1):
        b = sphere(f'boot{s}', white, (s * 0.115 * w, -0.04, 0.065), (0.11, 0.13, 0.08)); b.rotation_euler = (0, 0, s * math.radians(-8))
        hx, hy, hz = ha_r if s < 0 else ha_l
        sphere(f'glove{s}', white, (hx, hy - 0.01, hz - 0.005), (0.05, 0.05, 0.05))
    cyl('belt', white, (0, 0, 0.37), 0.15 * w, 0.15 * w, 0.03, verts=48)
    hm = sphere('helmet', red, (0, 0.01, 0.775), (0.23, 0.22, 0.19)); hm.modifiers.new('sub', 'SUBSURF').levels = 1
    sphere('visor', visor, (0, -0.10, 0.77), (0.19, 0.155, 0.08))
    blob('mouthplate', silver, (0, -0.165, 0.665), (0.06, 0.022, 0.02))
    blob('glint', glint, (-0.10, -0.218, 0.79), (0.028, 0.008, 0.016), rot=(0, -0.4, 0))
    BONESPEC['rigid'] = {'helmet': 'head', 'visor': 'head', 'mouthplate': 'head', 'glint': 'head', 'belt': 'hips', 'glove-1': 'forearm.R', 'glove1': 'forearm.L',
                         'boot-1': 'foot.R', 'boot1': 'foot.L'}
    return red, white

# Shield Wall shape (round 2, 2026-12-02): owner saw "all shield" from the front. The wall shield now runs shins to belly, so the helm,
# visor, shoulders and both gloves on its rim show above it; it stays wider than the body so the figure still reads as a wall.
SHIELDWALL = {
    # shield width, height, centre height (metres of a 1.0 figure); round 1 was 0.64 x 0.58 at 0.37 (top at the chin);
    # width 0.58 gave front overlap 0.79 with the Herder and the summoner (cap 0.75), so the wall is wider than any other figure's base
    'W': 0.74, 'H': 0.38, 'Z': 0.27,
    # how far in front of the body the shield stands (y, negative = forward)
    'Y': -0.25,
    # hands on the rim: x of each glove, and the elbow pushed out and forward
    'HAND_X': 0.19, 'ELBOW': (0.30, -0.12, 0.47),
}
def shieldwall():
    S = SHIELDWALL
    top = S['Z'] + S['H'] / 2 + 0.02
    ex, ey, ez = S['ELBOW']
    hands = (((-ex, ey, ez), (-S['HAND_X'], S['Y'] - 0.02, top)), ((ex, ey, ez), (S['HAND_X'], S['Y'] - 0.02, top)))
    red, white = mini_ranger(stocky=1.15, hands=hands)
    band = mat('band', '#e2432a', 0.5); rim = mat('rim', '#c9c3d0', 0.3, 0.6)
    pavise('tower', white, rim, (0.0, S['Y'], S['Z']), S['W'], S['H'], 0.03)
    blob('band', band, (0.0, S['Y'] - 0.04, S['Z'] + 0.02), (S['W'] * 0.46, 0.008, 0.035))
    BONESPEC['rigid'].update({'tower': 'spine', 'band': 'spine'})

def grabber():
    red, white = mini_ranger(stocky=0.95)
    steel = mat('claw', '#a59cb8', 0.3, 0.8)
    for s in (-1, 1):
        tube(f'longarm{s}', red, [(s * 0.22, 0, 0.53), (s * 0.38, -0.08, 0.66), (s * 0.46, -0.16, 0.80)], 0.05, 0.04)
        sphere(f'clawpalm{s}', steel, (s * 0.47, -0.18, 0.84), (0.06, 0.05, 0.05))
        for k, dx in enumerate((-0.04, 0.0, 0.04)):
            tube(f'finger{s}{k}', steel, [(s * (0.47 + dx), -0.19, 0.87), (s * (0.47 + dx * 1.5), -0.21, 0.94), (s * (0.47 + dx * 1.3), -0.25, 0.97)], 0.018, 0.006)
    BONESPEC['rigid'].update({'longarm-1': 'upperarm.R', 'clawpalm-1': 'upperarm.R', 'finger-1': 'upperarm.R',
                              'longarm1': 'upperarm.L', 'clawpalm1': 'upperarm.L', 'finger1': 'upperarm.L'})

def herder():
    red, white = mini_ranger(stocky=0.9)
    wood = mat('wood', '#8a5a2a', 0.7)
    for s in (-1, 1):
        tube(f'crest{s}', white, [(s * 0.16, 0, 0.88), (s * 0.27, -0.02, 0.95), (s * 0.31, 0.04, 1.03), (s * 0.27, 0.08, 1.06)], 0.035, 0.008)
    limb('crook', wood, (-0.25, -0.10, 0.04), (-0.27, -0.10, 0.98), 0.018, 0.018)
    tube('hook', wood, [(-0.27, -0.10, 0.98), (-0.25, -0.10, 1.06), (-0.17, -0.10, 1.07), (-0.14, -0.10, 1.00)], 0.018, 0.016)
    BONESPEC['rigid'].update({'crest': 'head', 'crook': 'forearm.R', 'hook': 'forearm.R'})

def charm():
    red = mat('suit', '#e2432a', 0.5); white = mat('white', '#f6f2ea', 0.5); visor = mat('visor', '#1f1c2c', 0.08, 0.4)
    glint = mat('glint', '#9fd8ff', 0.1, 0, 1.5)
    b = sphere('mascot', red, (0, 0, 0.55), (0.24, 0.22, 0.23)); b.modifiers.new('sub', 'SUBSURF').levels = 1
    sphere('visor', visor, (0, -0.12, 0.56), (0.20, 0.13, 0.085))
    blob('glint', glint, (-0.09, -0.235, 0.59), (0.028, 0.008, 0.016), rot=(0, -0.4, 0))
    for s in (-1, 1):
        wingmesh(f'wing{s}', white, (s * 0.14, 0.08, 0.60), 0.26, 0.24, s)
        sphere(f'foot{s}', white, (s * 0.08, -0.04, 0.33), (0.05, 0.06, 0.04))
    limb('antenna', white, (0, 0, 0.77), (0.03, 0, 0.90), 0.014, 0.014)
    hrt = mat('heart', '#ff6fb5', 0.4, 0, 1.0)
    for s in (-1, 1):
        sphere(f'heart{s}', hrt, (0.03 + s * 0.022, -0.01, 0.93), (0.03, 0.02, 0.03))
    blob('heartpt', hrt, (0.03, -0.01, 0.905), (0.025, 0.018, 0.025), rot=(0, math.radians(45), 0))
    hover_bones([('wing.R', (-0.14, 0.08, 0.60), (-0.40, 0.08, 0.70), 'spine'), ('wing.L', (0.14, 0.08, 0.60), (0.40, 0.08, 0.70), 'spine')])
    BONESPEC['rigid'] = {'mascot': 'spine', 'visor': 'spine', 'glint': 'spine', 'wing-1': 'wing.R', 'wing1': 'wing.L', 'foot': 'hips', 'antenna': 'head', 'heart': 'head'}

def crusaderb():
    crusader()
    for o in list(bpy.context.scene.objects):
        if o.name.startswith(('shield', 'scross')): bpy.data.objects.remove(o, do_unlink=True)
    blob('shieldstub', mat('ivory', '#f3ead2', 0.5), (0.27, -0.22, 0.42), (0.09, 0.02, 0.07), rot=(0, 0.5, 0))
def lights_camera():
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.samples = CONFIG['SAMPLES']; sc.cycles.device = 'CPU'
    sc.render.resolution_x = sc.render.resolution_y = CONFIG['RES']; sc.render.film_transparent = True
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.05, 0.045, 0.06, 1); w.node_tree.nodes['Background'].inputs['Strength'].default_value = 1.0
    for name, (e, d), col in [('key', CONFIG['KEY'], (1, 0.97, 0.92)), ('rim', CONFIG['RIM'], (1, 0.55, 0.3))]:
        ld = bpy.data.lights.new(name, 'SUN'); ld.energy = e * 3; ld.color = col
        lo = bpy.data.objects.new(name, ld); sc.collection.objects.link(lo)
        lo.rotation_mode = 'QUATERNION'; lo.rotation_quaternion = (-Vector(d)).to_track_quat('-Z', 'Y')
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = 1.12
    cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    return cam
def shoot(cam, view):
    yaw = {'front': 0, 'right': 90, 'back': 180, 'left': -90, 'tq': 35}[view]; pitch = 12 if view == 'tq' else 0
    a, p = math.radians(yaw), math.radians(pitch); dist = 4
    cam.location = (dist * math.sin(a) * math.cos(p), -dist * math.cos(a) * math.cos(p), 0.5 + dist * math.sin(p))
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (Vector((0, 0, 0.5)) - cam.location).to_track_quat('-Z', 'Y')
    bpy.context.scene.render.filepath = os.path.join(OUT, f'{WHO}_{view}.png'); bpy.ops.render.render(write_still=True)
reset()
{'kaymuse': kaymuse, 'ranger': ranger, 'crusader': crusader, 'crusaderb': crusaderb, 'skeleton': skeleton, 'wraith': wraith, 'summoner': summoner,
 'drone': drone, 'imp': imp, 'shieldwall': shieldwall, 'grabber': grabber, 'herder': herder, 'charm': charm}[WHO]()
if BONESPEC:
    import json as _json
    _json.dump({'bones': BONESPEC['bones'], 'rigid': BONESPEC.get('rigid', {}), 'kind': BONESPEC.get('kind', 'walker')}, open(os.path.join(OUT, f'{WHO}_bones.json'), 'w'))
tris = 0
dg = bpy.context.evaluated_depsgraph_get()
for o in bpy.context.scene.objects:
    if o.type in ('MESH', 'CURVE'):
        me = o.evaluated_get(dg).to_mesh(); me.calc_loop_triangles(); tris += len(me.loop_triangles); o.evaluated_get(dg).to_mesh_clear()
print('TRIS', WHO, tris)
cam = lights_camera()
for v in VIEWS: shoot(cam, v)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, f'{WHO}.blend'))
print('DONE', WHO)

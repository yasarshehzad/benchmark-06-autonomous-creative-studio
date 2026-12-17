"""Shared helpers for building FENLIGHT characters in Blender 5.2 (headless).

Stage B revision: adds lofted/tube mesh builders, blended skin weights,
eyelid domes, world-axis pose keying and ground-contact measurement.
Axis convention: front of the character faces -Y, +X is the character's left, +Z is up.
"""
import bpy, math
from mathutils import Vector, Matrix

# ----------------------------------------------------------------------------- materials
def srgb(c):
    return tuple(pow(x, 2.2) for x in c[:3])

def make_mat(name, color, rough=0.6, metal=0.0, emis=None, emis_strength=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    col = srgb(color)
    b.inputs['Base Color'].default_value = (*col, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if emis is not None:
        ec = srgb(emis)
        b.inputs['Emission Color'].default_value = (*ec, 1.0)
        b.inputs['Emission Strength'].default_value = emis_strength
    return m

# ----------------------------------------------------------------------------- weights
def smoothstep(a, b, x):
    if a == b:
        return 1.0 if x >= b else 0.0
    t = max(0.0, min(1.0, (x - a) / (b - a)))
    return t * t * (3.0 - 2.0 * t)

def set_weights(obj, fn):
    """fn(co, i) -> {bone: weight}. Replaces all vertex groups."""
    for nm in [vg.name for vg in obj.vertex_groups]:
        obj.vertex_groups.remove(obj.vertex_groups[nm])
    groups = {}
    for i, v in enumerate(obj.data.vertices):
        ws = fn(v.co, i)
        tot = sum(ws.values()) or 1.0
        for b, w in ws.items():
            if w <= 1e-5:
                continue
            if b not in groups:
                groups[b] = obj.vertex_groups.new(name=b)
            groups[b].add([i], w / tot, 'REPLACE')

def blend2(a, b, t):
    """Two-bone blend: t=0 -> all a, t=1 -> all b."""
    t = max(0.0, min(1.0, t))
    return {a: 1.0 - t, b: t}

def blend_stops(x, stops):
    """Piecewise-smooth blend along x. stops = [(x0, boneA), (x1, boneB), ...] sorted by x."""
    if x <= stops[0][0]:
        return {stops[0][1]: 1.0}
    if x >= stops[-1][0]:
        return {stops[-1][1]: 1.0}
    for (x0, b0), (x1, b1) in zip(stops, stops[1:]):
        if x0 <= x <= x1:
            t = smoothstep(x0, x1, x)
            if b0 == b1:
                return {b0: 1.0}
            return {b0: 1.0 - t, b1: t}
    return {stops[-1][1]: 1.0}

# ----------------------------------------------------------------------------- primitives
def _finish(obj, mat, bone, subsurf=0, smooth=True):
    if mat is not None:
        obj.data.materials.append(mat)
    if smooth:
        for p in obj.data.polygons:
            p.use_smooth = True
    if subsurf > 0:
        mod = obj.modifiers.new("Subsurf", 'SUBSURF')
        mod.levels = subsurf
        mod.render_levels = subsurf
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if bone is not None:
        vg = obj.vertex_groups.new(name=bone)
        vg.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    return obj

def uvsphere(name, loc, scale, mat, bone, rot=(0, 0, 0), seg=20, rings=12, subsurf=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=rings, radius=1.0, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = scale if isinstance(scale, (tuple, list)) else (scale, scale, scale)
    return _finish(o, mat, bone, subsurf)

def cone(name, loc, r1, r2, depth, mat, bone, rot=(0, 0, 0), scale=(1, 1, 1), verts=24, subsurf=0):
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    return _finish(o, mat, bone, subsurf)

def cyl(name, loc, radius, depth, mat, bone, rot=(0, 0, 0), scale=(1, 1, 1), verts=20, subsurf=0):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    return _finish(o, mat, bone, subsurf)

def torus(name, loc, R, r, mat, bone, rot=(0, 0, 0), scale=(1, 1, 1), major=28, minor=10):
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=major, minor_segments=minor, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    return _finish(o, mat, bone, 0)

def box(name, loc, scale, mat, bone, rot=(0, 0, 0), bevel=0.0, subsurf=0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = scale
    if bevel > 0:
        mod = o.modifiers.new("Bevel", 'BEVEL')
        mod.width = bevel
        mod.segments = 2
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.modifier_apply(modifier=mod.name)
    return _finish(o, mat, bone, subsurf, smooth=(subsurf > 0))

def bake(obj):
    """Bake object transform (loc/rot/scale) into mesh data; leaves identity transform."""
    obj.data.transform(obj.matrix_basis)
    obj.matrix_basis = Matrix.Identity(4)
    obj.data.update()

def rotate_about(obj, pivot, axis, angle_rad):
    """Rotate object about an armature-space pivot around axis 'X'/'Y'/'Z'."""
    P = Vector(pivot)
    Rm = Matrix.Rotation(angle_rad, 4, axis)
    obj.matrix_world = Matrix.Translation(P) @ Rm @ Matrix.Translation(-P) @ obj.matrix_world

# ----------------------------------------------------------------------------- mesh builders
def build_mesh_obj(name, verts, faces, mats, face_mats=None, smooth=True, weights=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    me.update()
    for m in mats:
        me.materials.append(m)
    if face_mats:
        for p, mi in zip(me.polygons, face_mats):
            p.material_index = mi
    for p in me.polygons:
        p.use_smooth = smooth
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    if weights is not None:
        set_weights(obj, lambda co, i: weights[i])
    return obj

def loft_z(name, rows, mats, row_mat=None, seg=24, cap_bottom=True, cap_top=True,
           weights=None, wobble=None, face_wobble=None):
    """Stacked elliptical rings around Z.  rows = [(z, rx, ry, cx, cy), ...] bottom -> top.
    mats: list of materials; row_mat: list of material slot indices (len(rows)-1) or callable(r)->idx.
    weights(co, row, theta) -> {bone: w}.  wobble(row, theta) -> dz.
    """
    verts, faces, fmats, wlist = [], [], [], []
    nr = len(rows)
    for r, (z, rx, ry, cx, cy) in enumerate(rows):
        for i in range(seg):
            th = 2 * math.pi * i / seg
            zz = z + (wobble(r, th) if wobble else 0.0)
            co = Vector((cx + rx * math.cos(th), cy + ry * math.sin(th), zz))
            verts.append(tuple(co))
            if weights is not None:
                wlist.append(weights(co, r, th))
    def rmat(r):
        if row_mat is None:
            return 0
        return row_mat(r) if callable(row_mat) else row_mat[r]
    for r in range(nr - 1):
        mi = rmat(r)
        for i in range(seg):
            a = r * seg + i
            b = r * seg + (i + 1) % seg
            c = (r + 1) * seg + (i + 1) % seg
            d = (r + 1) * seg + i
            faces.append((a, b, c, d))
            fmats.append(mi)
    if cap_bottom:
        z, rx, ry, cx, cy = rows[0]
        ci = len(verts)
        co = Vector((cx, cy, z + (wobble(0, 0.0) if wobble else 0.0)))
        verts.append(tuple(co))
        if weights is not None:
            wlist.append(weights(co, 0, 0.0))
        for i in range(seg):
            faces.append((ci, (i + 1) % seg, i))
            fmats.append(rmat(0))
    if cap_top:
        z, rx, ry, cx, cy = rows[-1]
        ci = len(verts)
        co = Vector((cx, cy, z + (wobble(nr - 1, 0.0) if wobble else 0.0)))
        verts.append(tuple(co))
        if weights is not None:
            wlist.append(weights(co, nr - 1, 0.0))
        base = (nr - 1) * seg
        for i in range(seg):
            faces.append((ci, base + i, base + (i + 1) % seg))
            fmats.append(rmat(nr - 2))
    return build_mesh_obj(name, verts, faces, mats, fmats, True, wlist if weights is not None else None)

def tube(name, pts, radii, mats, row_mat=None, seg=10, cap=True, weights=None, up_ref=(0, 1, 0)):
    """Swept tube along a polyline.  pts = [(x,y,z)], radii = [(a,b)] (a along u, b along v).
    weights(co, row, tfrac, theta) -> {bone: w}.  row_mat: list of material indices (len(pts)-1) or callable.
    Frames: u = normalize(cross(up_ref, tangent)), v = cross(tangent, u)."""
    P = [Vector(p) for p in pts]
    n = len(P)
    U = Vector(up_ref).normalized()
    verts, faces, fmats, wlist = [], [], [], []
    for r in range(n):
        if r == 0:
            t = P[1] - P[0]
        elif r == n - 1:
            t = P[-1] - P[-2]
        else:
            t = P[r + 1] - P[r - 1]
        if t.length < 1e-9:
            t = Vector((0, 0, 1))
        t.normalize()
        u = U.cross(t)
        if u.length < 1e-4:
            u = Vector((1, 0, 0)).cross(t)
        u.normalize()
        v = t.cross(u)
        a, b = radii[r]
        for i in range(seg):
            th = 2 * math.pi * i / seg
            co = P[r] + u * (a * math.cos(th)) + v * (b * math.sin(th))
            verts.append(tuple(co))
            if weights is not None:
                wlist.append(weights(co, r, r / (n - 1), th))
    def rmat(r):
        if row_mat is None:
            return 0
        return row_mat(r) if callable(row_mat) else row_mat[r]
    for r in range(n - 1):
        mi = rmat(r)
        for i in range(seg):
            a = r * seg + i
            b = r * seg + (i + 1) % seg
            c = (r + 1) * seg + (i + 1) % seg
            d = (r + 1) * seg + i
            faces.append((a, b, c, d))
            fmats.append(mi)
    if cap:
        ci = len(verts)
        verts.append(tuple(P[0]))
        if weights is not None:
            wlist.append(weights(P[0], 0, 0.0, 0.0))
        for i in range(seg):
            faces.append((ci, (i + 1) % seg, i))
            fmats.append(rmat(0))
        ci = len(verts)
        verts.append(tuple(P[-1]))
        if weights is not None:
            wlist.append(weights(P[-1], n - 1, 1.0, 0.0))
        base = (n - 1) * seg
        for i in range(seg):
            faces.append((ci, base + i, base + (i + 1) % seg))
            fmats.append(rmat(n - 2))
    return build_mesh_obj(name, verts, faces, mats, fmats, True, wlist if weights is not None else None)

def dome(name, center, scale, mat, bone, rings=6, seg=16, phi_max=math.radians(93)):
    """Spherical-cap dome around the +Z pole (used for eyelids). Vertices are relative to
    the bone head at `center` so the dome rotates with its bone."""
    cx, cy, cz = center
    sx, sy, sz = scale
    verts = [(0.0, 0.0, sz)]
    faces = []
    for k in range(1, rings + 1):
        phi = phi_max * k / rings
        for i in range(seg):
            th = 2 * math.pi * i / seg
            verts.append((sx * math.sin(phi) * math.cos(th), sy * math.sin(phi) * math.sin(th), sz * math.cos(phi)))
    for i in range(seg):
        faces.append((0, 1 + i, 1 + (i + 1) % seg))
    for k in range(rings - 1):
        a0 = 1 + k * seg
        b0 = 1 + (k + 1) * seg
        for i in range(seg):
            faces.append((a0 + i, b0 + i, b0 + (i + 1) % seg, a0 + (i + 1) % seg))
    obj = build_mesh_obj(name, verts, faces, [mat], None, True, [{bone: 1.0}] * len(verts))
    obj.location = (cx, cy, cz)
    return obj

def catmull(pts, sub=4, closed=False):
    """Catmull-Rom interpolation of a list of equal-length tuples."""
    P = [tuple(float(x) for x in p) for p in pts]
    n = len(P)
    dim = len(P[0])
    out = []
    def get(i):
        if closed:
            return P[i % n]
        return P[max(0, min(n - 1, i))]
    segs = n if closed else n - 1
    for s in range(segs):
        p0, p1, p2, p3 = get(s - 1), get(s), get(s + 1), get(s + 2)
        for k in range(sub):
            t = k / sub
            t2 = t * t
            t3 = t2 * t
            out.append(tuple(0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3) for d in range(dim)))
    if not closed:
        out.append(P[-1])
    return out

# ----------------------------------------------------------------------------- armature / rig
def make_armature(name, bones):
    """bones: list of (name, head, tail, parent_name or None)."""
    ad = bpy.data.armatures.new(name + "_Rig")
    arm = bpy.data.objects.new(name + "_Rig", ad)
    bpy.context.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    arm.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    eb = {}
    for bname, head, tail, parent in bones:
        b = ad.edit_bones.new(bname)
        b.head = head
        b.tail = tail
        b.roll = 0.0
        if parent:
            b.parent = eb[parent]
            b.use_connect = False
        eb[bname] = b
    bpy.ops.object.mode_set(mode='OBJECT')
    arm.select_set(False)
    return arm

def join_parts(name, arm):
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
    body = bpy.context.object
    body.name = name
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    # keep only groups that correspond to real bones
    bone_names = set(b.name for b in arm.data.bones)
    for vg in list(body.vertex_groups):
        if vg.name not in bone_names:
            body.vertex_groups.remove(vg)
    mod = body.modifiers.new("Armature", 'ARMATURE')
    mod.object = arm
    body.parent = arm
    return body

def tri_count(obj):
    return sum(len(p.vertices) - 2 for p in obj.data.polygons)

# ----------------------------------------------------------------------------- animation
def start_action(arm, name):
    arm.animation_data_create()
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data.action = act
    return act

def key(arm, bone, frame, rot=None, loc=None, scale=None):
    """Raw bone-local keying (legacy helper)."""
    pb = arm.pose.bones[bone]
    pb.rotation_mode = 'XYZ'
    if rot is not None:
        pb.rotation_euler = rot
        pb.keyframe_insert('rotation_euler', frame=frame)
    if loc is not None:
        pb.location = loc
        pb.keyframe_insert('location', frame=frame)
    if scale is not None:
        pb.scale = scale
        pb.keyframe_insert('scale', frame=frame)

def key_w(arm, bone, frame, pitch=0.0, roll=0.0, yaw=0.0, loc=None, scale=None):
    """Key a pose bone using intuitive armature-space axes (relative to its parent):
    pitch: about +X  (positive = lean/tilt forward, toward -Y for upright parts;
                      for a limb hanging down, positive swings it backward)
    roll : about +Y  (positive = top tilts toward +X / character's left)
    yaw  : about +Z  (positive = turn toward character's left, counter-clockwise from above)
    loc  : armature-space translation delta (x, y, z)
    scale: bone-local scale (x, y, z) where y is along the bone at rest
    """
    pb = arm.pose.bones[bone]
    pb.rotation_mode = 'XYZ'
    M = pb.bone.matrix_local.to_3x3()
    Rw = Matrix.Rotation(yaw, 3, 'Z') @ Matrix.Rotation(roll, 3, 'Y') @ Matrix.Rotation(pitch, 3, 'X')
    pb.rotation_euler = (M.inverted() @ Rw @ M).to_euler('XYZ')
    pb.keyframe_insert('rotation_euler', frame=frame)
    if loc is not None:
        pb.location = M.inverted() @ Vector(loc)
        pb.keyframe_insert('location', frame=frame)
    if scale is not None:
        pb.scale = scale
        pb.keyframe_insert('scale', frame=frame)

def reset_pose(arm):
    for pb in arm.pose.bones:
        pb.rotation_mode = 'XYZ'
        pb.rotation_euler = (0, 0, 0)
        pb.location = (0, 0, 0)
        pb.scale = (1, 1, 1)

def push_action(arm, act, name):
    track = arm.animation_data.nla_tracks.new()
    track.name = name
    strip = track.strips.new(name, 1, act)
    strip.name = name
    arm.animation_data.action = None
    reset_pose(arm)

def export_glb(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_animations=True,
                              export_animation_mode='NLA_TRACKS', export_apply=True,
                              export_yup=True, export_skins=True, export_morph=False,
                              export_cameras=False, export_lights=False)

# ----------------------------------------------------------------------------- QA measurement
def dominant_groups(body):
    """Return {vertex_group_name: [vertex indices]} where that group has the max weight."""
    names = [vg.name for vg in body.vertex_groups]
    out = {n: [] for n in names}
    for v in body.data.vertices:
        if not v.groups:
            continue
        best = max(v.groups, key=lambda g: g.weight)
        out[names[best.group]].append(v.index)
    return out

def eval_group_minmax_z(arm, body, frame, groups):
    """At `frame`, evaluate the deformed mesh and return {group: (min_z, max_z)} for world space."""
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    dg = bpy.context.evaluated_depsgraph_get()
    ev = body.evaluated_get(dg)
    me = ev.to_mesh()
    mw = body.matrix_world
    res = {}
    for g, idxs in groups.items():
        if not idxs:
            res[g] = (None, None)
            continue
        zs = [(mw @ me.vertices[i].co).z for i in idxs]
        res[g] = (min(zs), max(zs))
    ev.to_mesh_clear()
    return res

def eval_bone_world(arm, frame, bone, tail=False):
    bpy.context.scene.frame_set(frame)
    bpy.context.view_layer.update()
    pb = arm.pose.bones[bone]
    return arm.matrix_world @ (pb.tail if tail else pb.head)

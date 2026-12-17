"""Stage B handoff previews: renders quick PNG stills from the exported GLB via NLA/action playback.
Run: blender -b --python render_final.py -- <glb> <mode: wick|pell> <raw_out_dir>
"""
import bpy, sys, os, math
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:]
GLB, MODE, RAW = argv[0], argv[1], argv[2]
os.makedirs(RAW, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=GLB)
scene = bpy.context.scene
for eng in ['BLENDER_EEVEE_NEXT', 'BLENDER_EEVEE']:
    try:
        scene.render.engine = eng
        break
    except Exception:
        pass
try:
    scene.eevee.taa_render_samples = 12
except Exception:
    pass
scene.render.image_settings.file_format = 'PNG'
scene.render.film_transparent = False
scene.render.image_settings.color_mode = 'RGB'

arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
acts = {a.name: a for a in bpy.data.actions}
ad = arm.animation_data
ad.use_nla = False
for t in ad.nla_tracks:
    t.mute = True

S = 1.0 if MODE == 'wick' else 1.55          # vertical scale of lighting rig
# ground plane
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, 0))
gp = bpy.context.object
gm = bpy.data.materials.new("ground"); gm.use_nodes = True
b = gm.node_tree.nodes.get('Principled BSDF')
b.inputs['Base Color'].default_value = (0.012, 0.032, 0.045, 1)
b.inputs['Roughness'].default_value = 0.85
gp.data.materials.append(gm)

world = bpy.data.worlds.new("W"); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']
bg.inputs[0].default_value = (0.035, 0.07, 0.10, 1); bg.inputs[1].default_value = 0.75

def add_area(loc, energy, col, size, target):
    ld = bpy.data.lights.new("L", 'AREA'); ld.energy = energy * (1.0 if MODE == 'wick' else 1.9)
    ld.color = col; ld.size = size * (1.0 if MODE == 'wick' else 1.4)
    lo = bpy.data.objects.new("L", ld); scene.collection.objects.link(lo); lo.location = loc
    lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()

T = (0, 0, 1.15 * S)
add_area((3.2, -4.2, 4.2 * S), 900, (1.0, 0.82, 0.62), 4.0, T)
add_area((-4.2, -2.6, 3.2 * S), 480, (0.50, 0.72, 1.0), 4.0, T)
add_area((0.6, 4.6, 3.8 * S), 800, (0.60, 0.95, 0.85), 3.0, T)

cam_d = bpy.data.cameras.new("Cam"); cam = bpy.data.objects.new("Cam", cam_d)
scene.collection.objects.link(cam); scene.camera = cam

def place_cam(target, az, el, dist, lens=58):
    a = math.radians(az); e = math.radians(el)
    cam.location = Vector(target) + Vector((dist * math.cos(e) * math.sin(a),
                                            -dist * math.cos(e) * math.cos(a),
                                            dist * math.sin(e)))
    cam.rotation_euler = (Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    cam_d.lens = lens

def shot(name, clip, frame, target, az, el, dist, lens=58, res=(560, 660)):
    ad.action = acts[clip]
    scene.frame_set(frame)
    bpy.context.view_layer.update()
    place_cam(target, az, el, dist, lens)
    scene.render.resolution_x, scene.render.resolution_y = res
    scene.render.filepath = os.path.join(RAW, name + ".png")
    bpy.ops.render.render(write_still=True)
    print("SHOT", name)

if MODE == 'wick':
    T0 = (0.0, -0.05, 1.12)
    shot("wick_preview", "Idle", 1, T0, 26, 9, 6.2, 58, (640, 740))
    shot("wick_behind", "Idle", 1, (0.0, -0.05, 1.14), 114, -2, 4.6, 58, (640, 740))
    shot("wick_blink_open", "Idle", 29, (0.0, -0.18, 1.20), 16, 6, 3.1, 80, (480, 540))
    shot("wick_blink_closed", "Idle", 33, (0.0, -0.18, 1.20), 16, 6, 3.1, 80, (480, 540))
    shot("wick_walk_f09", "Walk", 9, (0.0, -0.05, 1.05), 40, 10, 6.0, 58, (440, 520))
    shot("wick_walk_f25", "Walk", 25, (0.0, -0.05, 1.05), 40, 10, 6.0, 58, (440, 520))
    shot("wick_interact_f15", "Interact", 15, (0.0, -0.05, 1.15), 22, 9, 6.2, 58, (440, 520))
    shot("wick_lift_f05", "LiftLantern", 5, (0.0, -0.05, 1.25), 18, 9, 6.8, 58, (440, 560))
    shot("wick_lift_f15", "LiftLantern", 15, (0.0, -0.05, 1.45), 18, 9, 7.2, 58, (440, 560))
    shot("wick_lift_f27", "LiftLantern", 27, (0.0, -0.05, 1.25), 18, 9, 6.8, 58, (440, 560))
else:
    T0 = (0.0, -0.05, 1.72)
    shot("pell_preview", "Idle", 1, T0, 26, 7, 7.8, 58, (640, 740))
    shot("pell_behind", "Idle", 1, (0.0, 0.0, 1.75), 150, 12, 7.6, 58, (640, 740))
    shot("pell_talk_closed", "Talk", 17, (0.0, -0.30, 2.62), 44, 0, 3.8, 74, (480, 540))
    shot("pell_beak_open", "Talk", 9, (0.0, -0.30, 2.62), 44, 0, 3.8, 74, (480, 540))
    shot("pell_point_f06", "Point", 6, (0.0, -0.45, 1.75), 62, 10, 8.8, 58, (440, 560))
    shot("pell_point_f11", "Point", 11, (0.0, -0.45, 1.75), 62, 10, 8.8, 58, (440, 560))
    shot("pell_point_f15", "Point", 15, (0.0, -0.45, 1.75), 62, 10, 8.8, 58, (440, 560))
    shot("pell_point_f33", "Point", 33, (0.0, -0.45, 1.75), 62, 10, 8.8, 58, (440, 560))
    shot("pell_idle_f41", "Idle", 41, (0.0, -0.32, 2.66), 24, -9, 3.4, 80, (480, 540))
print("DONE", MODE)

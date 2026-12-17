import bpy, sys, math
from mathutils import Vector
argv = sys.argv[sys.argv.index('--')+1:]
src, out = argv[0], argv[1]
target = Vector(tuple(float(x) for x in argv[2].split(','))) if len(argv)>2 else Vector((0,0,1.1))
dist = float(argv[3]) if len(argv)>3 else 6.5
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scene = bpy.context.scene
for eng in ['BLENDER_EEVEE_NEXT','BLENDER_EEVEE','BLENDER_WORKBENCH']:
    try:
        scene.render.engine = eng; break
    except Exception: pass
scene.render.resolution_x = 760; scene.render.resolution_y = 860
scene.render.film_transparent = False
world = bpy.data.worlds.new("W"); scene.world = world; world.use_nodes = True
bg = world.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.035,0.07,0.10,1); bg.inputs[1].default_value = 0.8
cam_d = bpy.data.cameras.new("Cam"); cam = bpy.data.objects.new("Cam", cam_d); scene.collection.objects.link(cam)
cam.location = (target.x + dist*0.55, target.y - dist*0.85, target.z + dist*0.22)
direction = target - cam.location; cam.rotation_euler = direction.to_track_quat('-Z','Y').to_euler(); cam_d.lens = 58
scene.camera = cam
# lights
for loc, energy, col, sz in [((3,-4,5), 800, (1.0,0.78,0.55), 4), ((-4,-2,3), 400, (0.45,0.75,1.0), 3), ((0,3,4), 500, (0.6,1.0,0.8), 3)]:
    ld = bpy.data.lights.new("L", 'AREA'); ld.energy = energy; ld.color = col; ld.size = sz
    lo = bpy.data.objects.new("L", ld); scene.collection.objects.link(lo); lo.location = loc
    lo.rotation_euler = (Vector((0,0,1.1)) - Vector(loc)).to_track_quat('-Z','Y').to_euler()
scene.view_settings.view_transform = 'AgX' if 'AgX' in [i.name for i in []] else scene.view_settings.view_transform
scene.render.filepath = out
scene.render.image_settings.file_format = 'PNG'
bpy.ops.render.render(write_still=True)
print("rendered", out)

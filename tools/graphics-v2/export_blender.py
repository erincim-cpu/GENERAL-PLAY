"""Run inside Blender with an already textured, rigged GENERAL_UNIT scene.
Usage: blender -b infantry.blend -P export_blender.py -- ./renders/rifle
Requires GENERAL_ROOT (unanimated parent), GENERAL_RIG (armature),
and in-place actions named idle, walk, run, fire, death.
The script does not create or license a character model.
"""
import bpy, math, sys, pathlib
from mathutils import Vector

COUNTS = {"idle":4, "walk":8, "run":8, "fire":6, "death":8}
DIRS = ("N","NE","E","SE","S","SW","W","NW")
args = sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else []
if not args:
    raise SystemExit("Supply output directory after --")
out = pathlib.Path(args[0]).resolve()
out.mkdir(parents=True, exist_ok=True)
root = bpy.data.objects.get("GENERAL_ROOT")
rig = bpy.data.objects.get("GENERAL_RIG")
if root is None or rig is None or rig.type != "ARMATURE":
    raise RuntimeError("GENERAL_ROOT and GENERAL_RIG are required")
actions = {name:bpy.data.actions.get(name) for name in COUNTS}
if any(action is None for action in actions.values()):
    raise RuntimeError("Missing actions: "+str([k for k,v in actions.items() if v is None]))
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 1024
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.file_format = "PNG"
scene.render.image_settings.color_mode = "RGBA"
scene.render.image_settings.color_depth = "8"
# Asset author must normalize standing height to approximately 1.8 Blender units,
# feet at origin, forward +Y, and configure soft studio lights in the scene.
camera = bpy.data.objects.get("GENERAL_CAMERA")
if camera is None:
    data = bpy.data.cameras.new("GENERAL_CAMERA")
    camera = bpy.data.objects.new("GENERAL_CAMERA",data)
    scene.collection.objects.link(camera)
scene.camera = camera
camera.data.type = "ORTHO"
camera.data.ortho_scale = 3.4
# Ground anchor 330/512 of image height, with the same 45-degree view as V1.
target = Vector((0,0,0.695))
camera.location = target + Vector((0,-6,6))
camera.rotation_euler = (target-camera.location).to_track_quat("-Z","Y").to_euler()
if not any(o.type=="LIGHT" and not o.hide_render for o in scene.objects):
    raise RuntimeError("Configure at least one studio light before export")
rig.animation_data_create()
if rig.animation_data.nla_tracks:
    raise RuntimeError("Mute/remove NLA tracks in export copy so only the selected action drives the rig")
base_rot = root.rotation_euler.copy()
for di,direction in enumerate(DIRS):
    root.rotation_euler.z = base_rot.z - di*math.pi/4
    for state,n in COUNTS.items():
        action = actions[state]
        rig.animation_data.action = action
        first,last = action.frame_range
        for i in range(n):
            divisor = n if state in ("idle","walk","run") else max(1,n-1)
            f = first+(last-first)*i/divisor
            scene.frame_set(math.floor(f),subframe=f-math.floor(f))
            bpy.context.view_layer.update()
            folder=out/direction/state
            folder.mkdir(parents=True,exist_ok=True)
            scene.render.filepath=str(folder/f"{i:02d}.png")
            bpy.ops.render.render(write_still=True)
print("Exported 272 source renders. Inspect them before packing.")

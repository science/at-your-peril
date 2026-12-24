"""A contact sheet of blown flags, to be looked at: blender -b -P sheet.py -- <folder> <out.png> <clip> [...]   Each row a clip, half a second apart."""
import sys
import bpy
import numpy as np
from mathutils import Vector
a = sys.argv[sys.argv.index("--") + 1:]
folder, png, clips = a[0], a[1], a[2:]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
m = bpy.data.materials.new("m"); m.use_nodes = True
nt = m.node_tree; b = nt.nodes["Principled BSDF"]; b.inputs["Roughness"].default_value = 0.9
vc = nt.nodes.new("ShaderNodeVertexColor"); vc.layer_name = "c"; nt.links.new(vc.outputs[0], b.inputs["Base Color"])
ACROSS = 6
for r, clip in enumerate(clips):
    A = np.load(f"{folder}/{clip}.npy"); F, ny, nx, _ = A.shape
    s = 4.0 / max(4.0, np.abs(A[..., 0]).max())
    for k in range(ACROSS):
        P = A[(k * 8) % F]
        vs = (P * s).reshape(-1, 3)
        fs = [(i * nx + j, i * nx + j + 1, (i + 1) * nx + j + 1, (i + 1) * nx + j) for i in range(ny - 1) for j in range(nx - 1)]
        me = bpy.data.meshes.new("f"); me.from_pydata(vs.tolist(), [], fs)
        me.polygons.foreach_set("use_smooth", [True] * len(fs))
        c = me.color_attributes.new("c", "FLOAT_COLOR", "CORNER")
        for p in me.polygons:
            i, j = divmod(p.index, nx - 1)
            canton = i < (ny - 1) / 2 and j < (nx - 1) * 0.46
            for l in p.loop_indices: c.data[l].color = (0.02, 0.035, 0.18, 1) if canton else (0.5, 0.02, 0.03, 1)
        o = bpy.data.objects.new("f", me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
        o.location = (k * 4.8, 0, -r * 3.6)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.04, depth=3, location=(k * 4.8, 0, -r * 3.6 - 1.2))
sc = bpy.context.scene
sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = "CYCLES", 24, True
p = bpy.context.preferences.addons["cycles"].preferences
p.compute_device_type = "OPTIX"; p.get_devices()
for d in p.devices: d.use = d.type == "OPTIX"
sc.cycles.device = "GPU"
w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.55, 0.65, 0.8, 1)
l = bpy.data.lights.new("s", "SUN"); l.energy = 3.5; lo = bpy.data.objects.new("s", l); sc.collection.objects.link(lo); lo.rotation_euler = (0.9, 0.2, 0.7)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam
W, H = ACROSS * 4.8, len(clips) * 3.6
cam.data.type = "ORTHO"; cam.data.ortho_scale = max(W, H)
c = Vector((W / 2 - 0.4, 0, -H / 2 + 0.8)); cam.location = c + Vector((3, -30, 7)); cam.rotation_euler = (c - cam.location).to_track_quat("-Z", "Y").to_euler()
sc.render.resolution_x, sc.render.resolution_y = 1500, int(1500 * H / W)
sc.view_settings.view_transform = "Standard"
sc.render.filepath = png; bpy.ops.render.render(write_still=True)

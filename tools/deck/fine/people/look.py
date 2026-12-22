"""A picture of the wardrobe, to judge it by: blender -b --factory-startup -P look.py -- out.png"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from wardrobe import *  # noqa
W = made()
COL = {SKIN: (.55, .33, .22), HAIR: (.10, .055, .03), TOP: (.03, .045, .10), LEGS: (.62, .57, .46), HAT: (.012, .012, .013), SHOE: (.012, .01, .01), NECK: (.35, .05, .04), VEST: (.60, .57, .50), BRASS: (.7, .5, .15), HOSE: (.65, .63, .58), EYE: (.7, .68, .62), BELT: (.02, .02, .02), WOOD: (.12, .05, .02), STEEL: (.4, .4, .42), SHIRT: (.42, .47, .58), RIBBON: (.02, .02, .02)}
MEN = [["shirt", "trousers", "shoes", "hands", "head-young", "neckerchief"], ["jacket", "vest", "linen", "trousers", "shoes", "hands", "head-hard", "roundhat", "neckerchief"], ["rolled", "petticoat", "feet", "hands", "head-old", "kerchief"],
       ["coat", "vest", "front", "breeches", "shoes", "hands", "head-gaunt", "cocked", "stock"], ["redcoat", "vest", "front", "gaiters", "shoes", "hands", "head-stout", "marinehat", "stock"], ["shirt", "waistcoat", "trousers", "feet", "hands", "head-dark", "cap", "neckerchief"], ["coat", "vest", "front", "breeches", "shoes", "hands", "head-old", "foreaft", "stock"]]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
M = {}
for k, c in COL.items():
    m = bpy.data.materials.new(str(k)); m.use_nodes = True; p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (*c, 1); p.inputs["Roughness"].default_value = 0.3 if k in (BRASS, STEEL, SHOE, EYE) else 0.85; M[k] = m
for i, man in enumerate(MEN):
    for n in man:
        q = W[n]; o = to_blender(n, q.V, q.F); [o.data.materials.append(M[k]) for k in range(16)]; o.data.polygons.foreach_set("material_index", q.mat.astype(int)); o.location = (0, (3 - i) * 0.75, 0); o.rotation_euler = (0, 0, np.radians([-25, 20, 150, -30, 25, -60, 160][i]))
print({n: (len(q.V), len(q.F)) for n, q in W.items()})
L = bpy.data.lights.new("s", "SUN"); L.energy = 3.4; L.angle = .02; s = bpy.data.objects.new("s", L); s.rotation_euler = (np.radians(48), np.radians(20), np.radians(60)); bpy.context.scene.collection.objects.link(s)
w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.45, .58, .8, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7; bpy.context.scene.world = w
me = to_blender("deck", np.array([[-6, -6, 0], [6, -6, 0], [6, 6, 0], [-6, 6, 0]]), [[0, 1, 2, 3]])
C = bpy.data.cameras.new("c"); C.lens = 62; c = bpy.data.objects.new("c", C); c.location = (9.4, 0, 1.45); c.rotation_euler = (np.radians(86.5), 0, np.radians(90)); bpy.context.scene.collection.objects.link(c)
S = bpy.context.scene; S.camera = c; S.render.engine = "CYCLES"; S.cycles.samples = 48; S.cycles.use_denoising = True; S.render.resolution_x, S.render.resolution_y = 2000, 860; S.view_settings.view_transform = "AgX"
p = bpy.context.preferences.addons["cycles"].preferences; p.compute_device_type = "OPTIX"; p.get_devices(); [setattr(d, "use", d.type == "OPTIX") for d in p.devices]; S.cycles.device = "GPU"
S.render.filepath = sys.argv[-1]; bpy.ops.render.render(write_still=True)

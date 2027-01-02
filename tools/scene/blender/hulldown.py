"""
A ship far off in the spyglass, at her true size by construction (docs/design/night-pictures.md, `m3-frigate`): the glass of the deck page shows 60 degrees over its gain of 8, seven and a half from rim to rim, and
the picture's circle is that field and no other. The sea is bent as the game's own rule of sight bends it (src/core/horizon.ts: a thing d metres off lies d*d/K*K below us, refraction and all), so the horizon
hides of her what it should. On the processor alone:
  CUDA_VISIBLE_DEVICES="" ../../../scripts/gate.sh --mb 5000 --cores 6 -- blender -b --factory-startup -t 6 -P hulldown.py -- <ship.obj> <miles off> <her heading> <bearing of her from us> <out folder> [eye, m] [wind from] [sun bearing] [sun altitude] [which sea]
Makes field.png (sea and sky, no ship), ship.png (she alone, four times as large, clear behind, cut by the sea) and says what share of the field she fills.
"""
import math
import sys

import bpy
import numpy as np
from mathutils import Vector

a = sys.argv[sys.argv.index("--") + 1:]
OBJ, NM, HEADING, BEARING, OUT = a[0], float(a[1]), float(a[2]), float(a[3]), a[4]
EYE, WIND, SUN, ALT = (float(a[i]) if len(a) > i else v for i, v in ((5, 2.7), (6, 3.0), (7, 127.0), (8, 2.0)))
SEA = int(a[9]) if len(a) > 9 else 17
FIELD, ACROSS, TIMES, K = 7.5, 2040, 4, 2.08 * 1852.0   # degrees; the circle in the picture (pixels); the ship drawn so much larger; metres of horizon to the root of a metre
PART = (1536, 1024)
D = NM * 1852.0
drop = lambda d: d * d / (K * K)

bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = "CYCLES"; s.cycles.device = "CPU"; s.cycles.use_denoising = False; s.render.threads_mode = "FIXED"; s.render.threads = 6; s.view_settings.view_transform = "Standard"
s.cycles.use_adaptive_sampling = False; s.cycles.max_bounces = 3

# We look along +Y, which is the bearing she is on; X is to our right.
cam = bpy.data.objects.new("eye", bpy.data.cameras.new("eye")); s.collection.objects.link(cam); s.camera = cam
DIP = math.degrees(2 * EYE / (K * math.sqrt(EYE))); BELOW = 0.30   # the horizon's dip, and how far under the middle of the glass it is held (deg)
cam.location = (0, 0, EYE); cam.rotation_euler = (math.radians(90 - DIP + BELOW), 0, 0); cam.data.sensor_fit = "VERTICAL"; cam.data.angle = math.radians(FIELD); cam.data.clip_start, cam.data.clip_end = 1.0, 60000.0

# ---- the sea: the wind's own waves for force 4, and an old swell under them, on a fan of points out past the horizon
rng = np.random.default_rng(SEA); going = math.radians(WIND + 180 - BEARING)
az = np.radians(np.linspace(-4.6, 4.6, 820)); ds = np.geomspace(24.0, 9000.0, 2700); dd, aa = np.meshgrid(ds, az, indexing="ij"); x, y = dd * np.sin(aa), dd * np.cos(aa); z = -drop(dd); step = dd * (ds[1] / ds[0] - 1)
def add(z, lam, amp, to, ph):
    k = 2 * math.pi / lam; q = k * (x * math.sin(to) + y * math.cos(to)) + ph; fade = np.clip((lam / step - 2.5) / 4, 0, 1); return z + fade * amp * (np.sin(q) + 0.22 * np.cos(2 * q))
lams = np.geomspace(1.2, 75.0, 90); w = np.exp(-1.25 * (lams / 42.0) ** 2) * lams ** 1.0; w *= (1.45 / 4) * math.sqrt(2) / math.sqrt((w ** 2).sum())
for lam, amp in zip(lams, w): z = add(z, lam, amp, going + rng.normal(0, 0.45), rng.uniform(0, 6.28))
for lam, amp in ((130, 0.30), (165, 0.35), (210, 0.20)): z = add(z, lam, amp, math.radians(285 + 180 - BEARING) + rng.normal(0, 0.12), rng.uniform(0, 6.28))
n, m = dd.shape; v = np.stack([x, y, z], -1).reshape(-1, 3); i = np.arange((n - 1) * m).reshape(n - 1, m)[:, :-1].ravel(); f = np.stack([i, i + 1, i + m + 1, i + m], -1)
me = bpy.data.meshes.new("sea"); me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel()); me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel()); me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 4)); me.polygons.foreach_set("use_smooth", np.ones(len(f), bool)); me.update(); me.validate()
sea = bpy.data.objects.new("sea", me); s.collection.objects.link(sea)
mat = bpy.data.materials.new("water"); mat.use_nodes = True; t = mat.node_tree; p = t.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (0.018, 0.036, 0.042, 1); p.inputs["Roughness"].default_value = 0.16; p.inputs["IOR"].default_value = 1.33
co = t.nodes.new("ShaderNodeTexCoord"); no = t.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value, no.inputs["Detail"].default_value = 2.4, 6; b = t.nodes.new("ShaderNodeBump"); b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 0.35, 0.10
t.links.new(co.outputs["Object"], no.inputs["Vector"]); t.links.new(no.outputs[0], b.inputs["Height"]); t.links.new(b.outputs[0], p.inputs["Normal"]); me.materials.append(mat)
air = t.nodes.new("ShaderNodeMixShader"); em = t.nodes.new("ShaderNodeEmission"); far = t.nodes.new("ShaderNodeMath"); far.operation = "MULTIPLY"; cd = t.nodes.new("ShaderNodeCameraData"); far.inputs[1].default_value = -3.912 / 18520.0; ex = t.nodes.new("ShaderNodeMath"); ex.operation = "EXPONENT"
HAZE = (0.50, 0.475, 0.455); em.inputs[0].default_value = (*HAZE, 1); t.links.new(cd.outputs["View Distance"], far.inputs[0]); t.links.new(far.outputs[0], ex.inputs[0]); t.links.new(ex.outputs[0], air.inputs[0]); t.links.new(em.outputs[0], air.inputs[1]); t.links.new(p.outputs[0], air.inputs[2]); t.links.new(air.outputs[0], t.nodes["Material Output"].inputs[0])

# ---- the sky: haze low down, warm to the left where the sun is
wd = bpy.data.worlds.new("sky"); s.world = wd; wd.use_nodes = True; t = wd.node_tree; g = t.nodes.new("ShaderNodeTexCoord"); sp = t.nodes.new("ShaderNodeSeparateXYZ"); t.links.new(g.outputs["Generated"], sp.inputs[0]); r = t.nodes.new("ShaderNodeValToRGB"); t.links.new(sp.outputs[2], r.inputs[0])
e = r.color_ramp.elements; e[0].position, e[0].color = 0.0, (*HAZE, 1); e[1].position, e[1].color = 1.0, (0.13, 0.18, 0.27, 1)
for q, c in ((0.025, (0.50, 0.46, 0.45)), (0.065, (0.36, 0.37, 0.42)), (0.25, (0.24, 0.29, 0.38))): el = e.new(q); el.color = (*c, 1)
t.links.new(r.outputs[0], t.nodes["Background"].inputs[0])
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN")); s.collection.objects.link(sun); sun.data.energy, sun.data.color, sun.data.angle = 2.4, (1.0, 0.66, 0.40), 0.03
b_ = math.radians(SUN - BEARING); to = Vector((math.sin(b_) * math.cos(math.radians(ALT)), math.cos(b_) * math.cos(math.radians(ALT)), math.sin(math.radians(ALT)))); sun.rotation_euler = to.to_track_quat("Z", "Y").to_euler()

# ---- she: +X forward in her own measure, from the page's own drawing of her (shipshape.ts)
bpy.ops.wm.obj_import(filepath=OBJ, forward_axis="Y", up_axis="Z"); parts = [o for o in s.objects if o.type == "MESH" and o is not sea]
root = bpy.data.objects.new("she", None); s.collection.objects.link(root)
COL = {"sail": (0.62, 0.55, 0.43), "rope": (0.05, 0.04, 0.03)}
mats = {}
for o in parts:
    o.parent = root; nm = o.data.materials[0].name.split(".")[0] if o.data.materials else "none"; hx = nm.replace("sail-", "").replace("rope-", "").replace("-map", "")
    if nm not in mats:
        q = bpy.data.materials.new("p-" + nm); q.use_nodes = True; bs = q.node_tree.nodes["Principled BSDF"]; bs.inputs["Roughness"].default_value = 0.85
        c = COL["sail"] if nm.startswith("sail") or nm == "ffffff-map" else tuple((int(hx[j:j + 2], 16) / 255) ** 2.2 for j in (0, 2, 4)) if len(hx) == 6 else (0.1,) * 3
        if nm.startswith("sail"): bs.inputs["Transmission Weight"].default_value = 0.0; tr = q.node_tree.nodes.new("ShaderNodeBsdfTranslucent"); tr.inputs[0].default_value = (*c, 1); mx = q.node_tree.nodes.new("ShaderNodeMixShader"); mx.inputs[0].default_value = 0.35; q.node_tree.links.new(bs.outputs[0], mx.inputs[1]); q.node_tree.links.new(tr.outputs[0], mx.inputs[2]); q.node_tree.links.new(mx.outputs[0], q.node_tree.nodes["Material Output"].inputs[0])
        bs.inputs["Base Color"].default_value = (*c, 1); mats[nm] = q
    o.data.materials.clear(); o.data.materials.append(mats[nm])
root.location = (0, D, -drop(D)); root.rotation_euler = (0, 0, math.radians(90 - (HEADING - BEARING)))
bpy.context.view_layer.update(); top = max((o.matrix_world @ Vector(c)).z for o in parts for c in o.bound_box) - root.location.z
hidden = max(0.0, D / K - math.sqrt(EYE)) ** 2; share = math.degrees((top - hidden) / D) / FIELD
print(f"SHE: {NM} miles off; her truck {top:.1f} m, of it {hidden:.1f} m below the horizon and {top - hidden:.1f} m above; that is {math.degrees((top - hidden) / D) * 60:.1f} minutes of arc, {share * 100:.2f}% of the field, {share * ACROSS:.0f} of {ACROSS} pixels", flush=True)

def render(path, size, spp, border=None, clear=False):
    rd = s.render; rd.resolution_x = rd.resolution_y = size; rd.resolution_percentage = 100; rd.film_transparent = clear; rd.image_settings.file_format = "PNG"; rd.image_settings.color_mode = "RGBA" if clear else "RGB"; s.cycles.samples = spp
    rd.use_border = rd.use_crop_to_border = border is not None
    if border: rd.border_min_x, rd.border_max_x, rd.border_min_y, rd.border_max_y = border
    rd.filepath = path; bpy.ops.render.render(write_still=True)

for o in parts: o.hide_render = True
render(OUT + "/field.png", ACROSS, 40)
for o in parts: o.hide_render = False
sea.is_holdout = True; S = ACROSS * TIMES; hy = 0.5 - math.tan(math.radians(BELOW)) / math.tan(math.radians(FIELD / 2)) / 2; cx, cy = 0.5, hy + 0.15 * PART[1] / S   # she stands a little under the middle of her part
render(OUT + "/ship.png", S, 64, (cx - PART[0] / 2 / S, cx + PART[0] / 2 / S, cy - PART[1] / 2 / S, cy + PART[1] / 2 / S), True)
print(f"HORIZON: {(1 - hy) * ACROSS:.1f} pixels down in field.png, {PART[1] / 2 + 0.15 * PART[1]:.0f} down in ship.png", flush=True)

"""What a person wears on the head, cut to the head itself, for the portrait studio: it goes with the head when it turns (../wardrobe.py puts it there), as a coat does not.
  WORK=folder blender -b --factory-startup -P worn.py -- <name> <cap|hood|specs-up|specs-down|ring> [look.png]          (../shape.py wrote the head and the points of the face)
cap: a plain linen cap with a drawn edge, and behind it a full caul with all her hair in it, down to the nape. hood: the hood of her cloak, drawn half over the cap. specs: small round steel spectacles, on the nose or pushed up. ring: a gold ring in the left ear.
It writes <name>-<what>-coat.fbx. Centimetres; Unreal's y is turned over on the way in, as in coat.py, so that the face looks to -y with its left at +x."""
import json, math, os, sys
import bpy, bmesh
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

name, what = sys.argv[sys.argv.index("--") + 1:][:2]; look = (sys.argv[sys.argv.index("--") + 3:] or [None])[0]
WORK = os.environ["WORK"]
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
vs, fs = [], []
for l in open(f"{WORK}/{name}-Face.obj"):
    a = l.split()
    if a[0] == "v": vs.append(Vector((float(a[1]), -float(a[2]), float(a[3]))))
    elif a[0] == "f": fs.append([int(i) - 1 for i in a[1:]])
M = [Vector((x, -y, z)) for x, y, z in json.load(open(f"{WORK}/{name}-marks.json"))]
head = BVHTree.FromPolygons(vs, fs)
tip = min(M, key=lambda p: p.y); near = [[p for p in M if (p - tip - Vector((s * 3.5, 4.1, 4.5))).length < 1.35] for s in (1, -1)]      # found by where they are from the tip of the nose: Epic numbers them afresh for each face
eyes = [sum(q, Vector()) / len(q) for q in near]
eyes = sorted(eyes, key=lambda p: -p.x)                             # his left first
mid = (eyes[0] + eyes[1]) / 2; mid.x = 0; top = max(v.z for v in vs); print("AYP eyes", [tuple(round(c, 1) for c in e) for e in eyes], "top", round(top, 1), "tip of the nose", tuple(round(c, 1) for c in tip))


def mat(n, rgb, rough, metal=0):
    m = bpy.data.materials.new(n); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = (*rgb, 1), rough, metal; return m


def tube(pts, r, m, shut=False, n=10):
    vv, ff, k = [], [], len(pts)
    for i, p in enumerate(pts):
        d = ((pts[(i + 1) % k] if shut or i + 1 < k else p) - (pts[i - 1] if shut or i else p)).normalized(); u = d.cross(Vector((0.3, 0.2, 1))).normalized(); w = d.cross(u)
        vv += [p + (u * math.cos(a) + w * math.sin(a)) * r for a in np.linspace(0, 2 * math.pi, n, endpoint=False)]
    for i in range(k if shut else k - 1):
        for j in range(n): ff.append((i * n + j, i * n + (j + 1) % n, ((i + 1) % k) * n + (j + 1) % n, ((i + 1) % k) * n + j))
    return part(vv, ff, m)


def part(vv, ff, m):
    d = bpy.data.meshes.new(m.name); d.from_pydata([tuple(p) for p in vv], [], ff); d.materials.append(m); d.polygons.foreach_set("use_smooth", [True] * len(ff)); o = bpy.data.objects.new(m.name, d); bpy.context.scene.collection.objects.link(o); return o


def add(o, kind, **kw):
    q = o.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(q, k, v)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier=q.name)


if what == "cap":
    linen = mat("linen", (0.72, 0.70, 0.64), 0.85); c = Vector((0, mid.y + 9.6, mid.z + 2.0)); rows = []
    # From the middle of the head outward, every way: round it from the edge above the brow to the nape, standing off it for the hair and gathered behind in a full caul that holds what is tied there.
    CAUL, WIDE = Vector((0, mid.y + 15.4, mid.z - 3.4)), Vector((8.6, 9.7, 11.6)); ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
    N_, R_ = 150, 44
    for i in range(R_):
        h = i / (R_ - 1); line = []
        for j in range(N_):
            a = 2 * math.pi * j / N_                                # round the cap's own axis, which points back and up out of the crown
            wide = math.radians(97 + 15 * (0.5 - 0.5 * math.sin(a)) ** 2) * h
            axis = Vector((0, 0.80, 0.60)); side = Vector((1, 0, 0)); up = side.cross(axis)
            d = (axis * math.cos(wide) + (side * math.cos(a) + up * math.sin(a)) * math.sin(wide)).normalized()
            hit = head.ray_cast(c + d * 30, -d, 30)[0]; r = (hit - c).length if hit is not None else 9.0
            p_, q_ = [Vector((v.x / WIDE.x, v.y / WIDE.y, v.z / WIDE.z)) for v in (c - CAUL, d)]; aa, bb, cc = q_ @ q_, p_ @ q_, p_ @ p_ - 1; deep = bb * bb - aa * cc
            out = (-bb + math.sqrt(deep)) / aa if deep > 0 else 0; r = min(r, 12.5) + 1.45; held = 1 - 0.75 * ease(0.80, 1.0, h)      # drawn in again at its edge
            bag = math.log(math.exp((out - r) / 1.2) + 1) * 1.2 * held
            pleat = (0.05 + 0.10 * h ** 4) * math.sin(j * 2 * math.pi / N_ * 34 + 1.6 * noise.noise(Vector((d.x * 2, d.y * 2, 5)))) * (0.5 + h)
            soft = 0.45 * noise.noise(d * 2.3 + Vector((3, 1, 7))) + 0.22 * noise.noise(d * 6.0)
            line.append(c + d * (r + bag + pleat + soft))
        rows.append(line)
    for _ in range(2): rows = [[(rows[i][j] * 2 + rows[i][j - 1] + rows[i][(j + 1) % N_] + rows[max(0, i - 1)][j] + rows[min(R_ - 1, i + 1)][j]) / 6 for j in range(N_)] for i in range(R_)]
    ff = [(i * N_ + j, i * N_ + (j + 1) % N_, (i + 1) * N_ + (j + 1) % N_, (i + 1) * N_ + j) for i in range(R_ - 1) for j in range(N_)]
    o = part([p for r in rows for p in r], ff, linen); add(o, "SOLIDIFY", thickness=0.12, offset=0); add(o, "SUBSURF", levels=1)
    edge = [p.lerp(q, 0.4) for p, q in zip(rows[-2], rows[-1])]; tube(edge, 0.16, linen, True)
elif what == "hood":
    wool = mat("cloak", (0.05, 0.03, 0.02), 0.95); c = Vector((0, mid.y + 9.0, mid.z + 0.5)); N_, R_ = 170, 60; rows = []; ease = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (x - a) / (b - a))))
    # A loose bag of wool from behind the brow, over the cap and its caul, and down to the shoulders, where it goes into the cloak: made by heights, each an arch open before.
    foot, crown = mid.z - 19.0, top + 2.6
    for i in range(R_):
        h = i / (R_ - 1); z = foot + (crown - foot) * math.sin(h * math.pi / 2) ** 0.92; k = (z - foot) / (crown - foot); line = []
        up = ease(0.45, 1.0, k); shut = math.sqrt(max(0.0, 1 - ((z - (mid.z - 1)) / (crown - mid.z + 1)) ** 2)) if z > mid.z - 1 else 1.0
        side_, back = (10.8 + 2.6 * ease(0.32, 0.0, k)) * shut ** 0.85, 14.8 + 1.2 * math.sin(math.pi * min(1, k * 1.1)) - 1.6 * ease(0.3, 0.0, k)
        front = -1.5 + 2.6 * ease(0.75, 0.15, k) - 0.8 * up      # how far before the middle of the head its edge comes: least at the throat
        for j in range(N_):
            u = j / (N_ - 1) * 2 - 1; a = u * math.pi / 2       # round behind, from her right edge to her left
            y = front + (back * shut ** 0.6 - front) * max(0.0, math.cos(a)) ** 0.62; x = side_ * math.copysign(abs(math.sin(a)) ** 0.72, a)
            d = Vector((x, y, 0)); d = d.normalized() if d.length > 0.1 else Vector((0, 1, 0)); q = Vector((x * 0.13, y * 0.13, z * 0.07))
            soft = 0.9 * noise.noise(q + Vector((2, 5, 1))) + 0.45 * math.sin(6.5 * a + 0.16 * z + 2 * noise.noise(q)) * ease(1.0, 0.35, k) + 0.25 * noise.noise(q * 3)
            line.append(Vector((x, c.y + y, z)) + d * soft)
        rows.append(line)
    for _ in range(2): rows = [[(rows[i][j] * 2 + rows[i][max(0, j - 1)] + rows[i][min(N_ - 1, j + 1)] + rows[max(0, i - 1)][j] + rows[min(R_ - 1, i + 1)][j]) / 6 for j in range(N_)] for i in range(R_)]
    ff = [(i * N_ + j, i * N_ + j + 1, (i + 1) * N_ + j + 1, (i + 1) * N_ + j) for i in range(R_ - 1) for j in range(N_ - 1)]
    o = part([p for r_ in rows for p in r_], ff, wool); add(o, "SOLIDIFY", thickness=0.35, offset=0); add(o, "SUBSURF", levels=1)
    hem = [r_[0] for r_ in rows] + [r_[-1] for r_ in reversed(rows)]; tube(hem, 0.42, wool)
elif what.startswith("specs"):
    steel = mat("steel", (0.42, 0.42, 0.43), 0.28, 1); up = what.endswith("up"); tilt = math.radians(28 if up else 4)
    nose = head.ray_cast(Vector((0, mid.y - 20, mid.z - 0.6)), Vector((0, 1, 0)))[0]
    fwd = min(e.y for e in eyes) - 1.35; line = []
    turn = Matrix.Rotation(-tilt, 3, "X"); half = 3.25
    base = Vector((0, min(fwd, nose.y + 0.5), mid.z - 0.25))
    if up:                                                          # upon the brow, leaning back with it
        z = mid.z + 4.6; on = min(head.ray_cast(Vector((x, mid.y - 20, z + h)), Vector((0, 1, 0)))[0].y + (1.0 if h < 0 else 0.5) * abs(h) * math.tan(tilt) for x in (0, half * 0.5, half, half + 1.7, -half, -half - 1.7) for h in (-1.7, -0.9, 0.0, 0.9))
        base = Vector((0, on - 0.42, z))
    at = lambda x, z, y=0: base + turn @ Vector((x, y, z))
    for s in (1, -1): tube([at(s * half + 1.78 * math.cos(a), 1.62 * math.sin(a)) for a in np.linspace(0, 2 * math.pi, 48, endpoint=False)], 0.085, steel, True)
    tube([at(-half + 1.78 + (2 * half - 3.56) * t, 0.35 + 0.55 * math.sin(math.pi * t), -0.10 * math.sin(math.pi * t)) for t in np.linspace(0, 1, 14)], 0.085, steel)
    for s in (1, -1):                                               # the sides, straight back to above the ears, ending in a ring
        a = at(s * (half + 1.78), 0.25); far = mid.y + 9.0; pts = []
        for t in np.linspace(0, 1, 26):
            y = a.y + (far - a.y) * t; z = a.z + (0.2 if not up else 1.2) * t
            on = head.ray_cast(Vector((s * 30, y, z)), Vector((-s, 0, 0)))[0]; x = abs(on.x) + 0.22 if on is not None else abs(a.x)
            pts.append(Vector((s * max(x, abs(a.x) + (0.9 * min(1, t * 5))) if t < 0.5 else s * x, y, z)))
        pts = [a] + [(pts[max(0, i - 1)] + pts[i] * 2 + pts[min(25, i + 1)]) / 4 for i in range(1, 26)]
        tube(pts, 0.075, steel); e = pts[-1]; tube([e + Vector((0, 0.5 * math.cos(q) + 0.5, 0.5 * math.sin(q))) for q in np.linspace(0, 2 * math.pi, 20, endpoint=False)], 0.075, steel, True)
else:
    gold = mat("gold", (0.86, 0.58, 0.22), 0.22, 1)
    ear = [v for v in vs if v.x > 0 and top - 21 < v.z < top - 9]; wide = max(v.x for v in ear)              # the lobe is the lowest of what stands out as the ear does (Epic numbers a face's points otherwise in some faces: they are not used)
    lobe = min((v for v in ear if v.x > wide - 1.3), key=lambda v: v.z); print("AYP lobe", tuple(round(c, 1) for c in lobe))
    tube([lobe + Vector((0.10, 0.02 + 0.62 * math.sin(q), 0.38 - 0.62 + 0.62 * math.cos(q))) for q in np.linspace(0, 2 * math.pi, 40, endpoint=False)], 0.085, gold, True)

parts = [o for o in bpy.data.objects if o.type == "MESH"]; bpy.ops.object.select_all(action="DESELECT")
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); o = parts[0]; o.name = o.data.name = f"{name}-{o.data.materials[0].name}"
b = bmesh.new(); b.from_mesh(o.data); uv = b.loops.layers.uv.new("cm"); bmesh.ops.recalc_face_normals(b, faces=b.faces)
for f in b.faces:
    k = max(range(3), key=lambda i: abs(f.normal[i]))
    for l in f.loops: p = l.vert.co; l[uv].uv = (p.y, p.z) if k == 0 else (p.x, p.z) if k == 1 else (p.x, p.y)
bmesh.ops.triangulate(b, faces=b.faces); b.to_mesh(o.data); b.free()
bpy.ops.export_scene.fbx(filepath=f"{WORK}/{name}-{what}-coat.fbx", use_selection=True, global_scale=0.01, apply_unit_scale=True, axis_forward="-Z", axis_up="Y", mesh_smooth_type="FACE", add_leaf_bones=False, bake_anim=False)
if look:
    part(vs, fs, mat("skin", (0.5, 0.3, 0.22), 0.5)); sc = bpy.context.scene; sc.render.engine, sc.cycles.samples, sc.cycles.use_denoising = "CYCLES", 32, True; sc.render.resolution_x = sc.render.resolution_y = 800
    w = bpy.data.worlds.new("w"); sc.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0.05, 0.06, 0.08, 1); l = bpy.data.lights.new("l", "AREA"); l.energy, l.size = 160000, 60; lo = bpy.data.objects.new("l", l); sc.collection.objects.link(lo)
    lo.location = (90, -100, 220); lo.rotation_euler = (mid - lo.location).to_track_quat("-Z", "Y").to_euler(); cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens, cam.data.clip_end = 85, 900
    cam.location = mid + Vector(((70, -70, 12) if what not in ("cap", "hood") else (105, 5, 6))); cam.rotation_euler = (mid + Vector((0, 5, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler(); sc.render.filepath = look; bpy.ops.render.render(write_still=True)
print("AYP worn done", flush=True)

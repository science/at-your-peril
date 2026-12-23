"""
A rough jointed figure in Mr Ashby's chair at the inn, to be worked over by hand into a man seen from behind and to one side (`&ashby=1`, a
trial: docs/design/scenes-in-pictures.md). He sits sideways, his shoulders and his head turned to the harbour, his hands at his glass. All but
himself and his chair is one pure green, whatever of the table stands before him included, so that he can be cut out and stood in the page.

  blender -b --factory-startup -P sitter.py -- <out.png> [--spp 48] [--scale 1] [--state first]
"""
import os
import sys

here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.join(here, "shots")]
sys.dont_write_bytecode = True

import bmesh  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import inn  # noqa: E402
import kit  # noqa: E402

args = sys.argv[sys.argv.index("--") + 1:]
opt = lambda n, d: args[args.index(n) + 1] if n in args else d  # noqa: E731


def flat(name, rgb, rough=0.8):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value, b.inputs["Roughness"].default_value = (*rgb, 1), rough
    return m


def solid(name, parts, mat, voxel=0.006, smooth=8):
    """Limbs and lumps run together into one skin: ("limb", a, b, ra, rb) or ("lump", centre, radii, way it faces)."""
    bm = bmesh.new()
    for p in parts:
        if p[0] == "limb":
            a, b, ra, rb = Vector(p[1]), Vector(p[2]), p[3], p[4]
            n = 14
            for i in range(n + 1):
                q = i / n
                bmesh.ops.create_icosphere(bm, subdivisions=3, radius=ra + (rb - ra) * q, matrix=Matrix.Translation(a.lerp(b, q)))
        else:
            _, c, r, way = p
            turn = Vector(way).to_track_quat("X", "Z").to_matrix().to_4x4()
            bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1.0, matrix=Matrix.Translation(Vector(c)) @ turn @ Matrix.Diagonal((*r, 1)))
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    r = o.modifiers.new("one", "REMESH")
    r.mode, r.voxel_size, r.use_smooth_shade = "VOXEL", voxel, True
    s = o.modifiers.new("soft", "SMOOTH")
    s.iterations, s.factor = smooth, 0.5
    me.materials.append(mat)
    return o


def man():
    coat, linen, skin, hair, cloth = flat("coat", (0.022, 0.032, 0.085)), flat("linen", (0.75, 0.73, 0.68)), flat("skin", (0.52, 0.31, 0.21), 0.6), flat("hair", (0.055, 0.032, 0.018), 0.6), flat("breeches", (0.60, 0.57, 0.50))
    hips, chest, face = Vector((-0.90, -0.43, 0)).normalized(), Vector((-1.0, 0.16, 0)).normalized(), Vector((-0.60, 0.80, -0.08)).normalized()
    pelvis, ribs, neck, head = Vector((0.320, 1.515, 0.545)), Vector((0.268, 1.515, 0.862)), Vector((0.232, 1.518, 1.045)), Vector((0.198, 1.528, 1.188))
    left = lambda f: Vector((-f.y, f.x, 0))  # noqa: E731
    sl, sr = ribs + left(chest) * 0.180 + Vector((0, 0, 0.125)), ribs - left(chest) * 0.180 + Vector((0, 0, 0.125))
    el, er = Vector((0.355, 1.235, 0.800)), Vector((0.185, 1.625, 0.800))
    hl, hr = Vector((0.142, 1.222, 0.795)), Vector((0.085, 1.312, 0.795))
    solid("coat", [
        ("lump", ribs + Vector((0.055, 0.0, 0.075)), (0.090, 0.165, 0.110), chest),
        ("lump", pelvis + Vector((0, 0, 0.02)), (0.125, 0.180, 0.110), hips), ("lump", pelvis.lerp(ribs, 0.45), (0.112, 0.160, 0.150), chest), ("lump", ribs, (0.125, 0.185, 0.190), chest),
        ("limb", sl, sr, 0.062, 0.062), ("limb", sl, el, 0.060, 0.050), ("limb", sr, er, 0.060, 0.050), ("limb", el, el.lerp(hl, 0.74), 0.049, 0.036), ("limb", er, er.lerp(hr, 0.78), 0.049, 0.036),
        ("limb", neck + Vector((0.012, -0.004, -0.045)), neck + Vector((0.006, 0, 0.015)), 0.072, 0.064),
        # The skirts of the coat, hanging behind him over the edge of the seat.
        ("limb", pelvis - hips * 0.07 + Vector((0, 0, -0.02)), pelvis - hips * 0.17 + Vector((0, 0, -0.30)), 0.090, 0.050), ("limb", pelvis - hips * 0.07 + left(hips) * 0.07 + Vector((0, 0, -0.02)), pelvis - hips * 0.14 + left(hips) * 0.10 + Vector((0, 0, -0.28)), 0.080, 0.045),
    ], coat)
    solid("stock", [("limb", neck + Vector((0, 0, 0.000)), neck + Vector((-0.004, 0.003, 0.045)), 0.060, 0.056)], linen, 0.005, 4)
    for h, e in ((hl, el), (hr, er)):
        solid("cuff", [("limb", e.lerp(h, 0.76), e.lerp(h, 0.84), 0.033, 0.030)], linen, 0.004, 3)
    solid("head", [("lump", head + Vector((0, 0, 0.018)), (0.094, 0.074, 0.098), face), ("lump", head + face * 0.030 + Vector((0, 0, -0.058)), (0.060, 0.050, 0.062), face), ("limb", head + face * 0.086 + Vector((0, 0, 0.004)), head + face * 0.104 + Vector((0, 0, -0.022)), 0.010, 0.013),
                   ("limb", neck, head + Vector((0, 0, -0.03)), 0.050, 0.052), ("lump", head + left(face) * 0.074 - face * 0.006 + Vector((0, 0, -0.008)), (0.018, 0.010, 0.030), face)], skin, 0.004, 4)
    solid("hair", [("lump", head - face * 0.016 + Vector((0, 0, 0.034)), (0.096, 0.081, 0.092), face), ("lump", head - face * 0.052 + Vector((0, 0, -0.022)), (0.050, 0.062, 0.062), face), ("limb", head - face * 0.092 + Vector((0, 0, -0.050)), neck - face * 0.098 + Vector((0, 0, -0.100)), 0.021, 0.011)], hair, 0.004, 4)
    for h, e in ((hl, el), (hr, er)):
        way = (Vector((0.100, 1.255, 0.79)) - h).normalized()
        solid("hand", [("lump", h, (0.046, 0.022, 0.036), h - e), ("limb", h + way * 0.005 + Vector((0, 0, 0.012)), h + way * 0.030 + Vector((0, 0, 0.014)), 0.012, 0.010)], skin, 0.003, 4)
    for side in (1, -1):
        knee = pelvis + hips * 0.42 + left(hips) * 0.10 * side + Vector((0, 0, -0.025))
        solid("leg", [("limb", pelvis + left(hips) * 0.09 * side, knee, 0.085, 0.062), ("limb", knee, knee + Vector((0.03, 0.02, -0.40)), 0.058, 0.040)], cloth)


def main():
    out = os.path.abspath(args[0])
    s = kit.reset()
    kit.lightgroups(inn.GROUPS)
    inn.build([x for x in opt("--state", "first").split(",") if x], "mix")
    v = inn.VIEWS["mix"]
    s.render.resolution_x, s.render.resolution_y = v["size"]
    s.render.resolution_percentage = round(float(opt("--scale", 1)) * 100)
    kit.camera(v["at"], v["look"], v["lens"])
    green = bpy.data.materials.new("green")
    green.use_nodes = True
    nt = green.node_tree
    nt.nodes.clear()
    e, o = nt.nodes.new("ShaderNodeEmission"), nt.nodes.new("ShaderNodeOutputMaterial")
    e.inputs["Color"].default_value = (0, 1, 0, 1)
    nt.links.new(e.outputs[0], o.inputs["Surface"])
    chair = next(o for o in s.objects if o.get("id") == "chair")
    keep = {chair, *chair.children_recursive}
    for ob in list(s.objects):
        if ob in keep:
            continue
        if ob.type == "LIGHT":
            bpy.data.objects.remove(ob)
        elif ob.type in {"MESH", "CURVE", "FONT", "SURFACE"}:
            # What is green gives him no light of its own.
            ob.visible_diffuse = ob.visible_glossy = ob.visible_transmission = ob.visible_shadow = False
            ob.data.materials.clear()
            ob.data.materials.append(green)
    man()
    w = s.world or bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    nt = w.node_tree
    nt.nodes.clear()
    even, seen, mix, path, end = (nt.nodes.new(n) for n in ("ShaderNodeBackground", "ShaderNodeBackground", "ShaderNodeMixShader", "ShaderNodeLightPath", "ShaderNodeOutputWorld"))
    even.inputs["Color"].default_value, seen.inputs["Color"].default_value = (1, 1, 1, 1), (0, 1, 0, 1)
    even.inputs["Strength"].default_value = 0.9
    nt.links.new(path.outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(even.outputs[0], mix.inputs[1])
    nt.links.new(seen.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], end.inputs["Surface"])
    kit.area("soft", (-2.0, -0.8, 2.6), (0.3, 1.5, 0.9), (2.0, 2.0), 60.0, "sky")
    s.view_settings.view_transform, s.view_settings.look, s.view_settings.exposure = "Standard", "None", 0.0
    s.render.film_transparent = False
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = int(opt("--spp", 48))
    s.cycles.use_denoising = False
    bpy.context.view_layer.material_override = None
    s.render.image_settings.file_format = "PNG"
    s.render.filepath = out
    bpy.ops.render.render(write_still=True)


main()

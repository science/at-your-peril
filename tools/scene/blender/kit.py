"""
The kit the rooms are built with (docs/design/scenes-in-pictures.md): short ways of writing meshes and materials as
programs, for Blender's own Python. Lengths are metres, +Y is away from the viewer, +Z up.

Every light is white and belongs to a light group: the page tints and dims each one, so a colour is never baked in.
"""
import math
import random

import bpy
import bmesh
from mathutils import Matrix, Vector, noise as mnoise

R = random.Random(1796)


def jit(a):
    """A small amount either way: nothing in a ship is exactly square."""
    return R.uniform(-a, a)


# ---------------------------------------------------------------- the scene


def card():
    """Turns the graphics card on for Cycles, and says whether there is one."""
    p = bpy.context.preferences.addons["cycles"].preferences
    try:
        p.compute_device_type = "OPTIX"
    except TypeError:
        return False
    p.get_devices()
    for d in p.devices:
        d.use = d.type == "OPTIX"
    return any(d.use for d in p.devices)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    R.seed(1796)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    c = s.cycles
    # The host's graphics card if there is one, by OptiX; else the processor.
    c.device = "GPU" if card() else "CPU"
    c.use_adaptive_sampling = False
    c.use_denoising = False
    c.max_bounces = 7
    c.diffuse_bounces = 4
    c.glossy_bounces = 3
    c.transmission_bounces = 6
    c.transparent_max_bounces = 8
    c.caustics_reflective = False
    c.caustics_refractive = False
    c.sample_clamp_indirect = 6.0
    c.blur_glossy = 0.6
    c.use_light_tree = True
    s.render.film_transparent = True
    s.view_settings.view_transform = "Raw"
    s.render.threads_mode = "FIXED"
    s.render.threads = 6
    s.render.use_persistent_data = False
    w = bpy.data.worlds.new("w")
    s.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.0
    return s


def link(o, col=None):
    (col or bpy.context.scene.collection).objects.link(o)
    return o


def mesh(name, verts, faces, mat=None, smooth=False, uvs=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([tuple(v) for v in verts], [], faces)
    if uvs:
        lay = me.uv_layers.new(name="UVMap")
        for i, lp in enumerate(me.loops):
            lay.data[i].uv = uvs[lp.vertex_index]
    me.update()
    o = bpy.data.objects.new(name, me)
    if mat:
        me.materials.append(mat)
    if smooth:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    return link(o)


def bevel(o, w=0.003, seg=2, angle=0.6):
    m = o.modifiers.new("bevel", "BEVEL")
    m.width = w
    m.segments = seg
    m.limit_method = "ANGLE"
    m.angle_limit = angle
    m.harden_normals = False
    return o


def shade(o, on=True):
    o.data.polygons.foreach_set("use_smooth", [on] * len(o.data.polygons))
    return o


def box(name, size, at=(0, 0, 0), rot=(0, 0, 0), mat=None, bev=0.003, turn=0.0, seg=2):
    x, y, z = (d / 2 for d in size)
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x, -y, z), (x, -y, z), (x, y, z), (-x, y, z)]
    f = [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]
    o = mesh(name, v, f, mat)
    o.location = at
    o.rotation_euler = (rot[0] + jit(turn), rot[1] + jit(turn), rot[2] + jit(turn))
    if bev:
        bevel(o, bev, seg)
    return o


def lathe(name, profile, at=(0, 0, 0), mat=None, seg=64, rot=(0, 0, 0), wobble=0.0, smooth=True):
    """A profile of (radius, height) pairs turned round the upright axis; `wobble` for a thing not turned true."""
    v, f = [], []
    ph = R.uniform(0, 6)
    for r, z in profile:
        for i in range(seg):
            a = 2 * math.pi * i / seg
            k = 1 + wobble * (math.sin(2 * a + ph) + 0.6 * math.sin(3 * a + ph * 2 + z * 40))
            v.append((r * k * math.cos(a), r * k * math.sin(a), z))
    n = len(profile)
    for j in range(n - 1):
        for i in range(seg):
            a, b = j * seg + i, j * seg + (i + 1) % seg
            f.append((a, b, b + seg, a + seg))
    if profile[0][0] > 1e-6:
        f.append(tuple(reversed(range(seg))))
    if profile[-1][0] > 1e-6:
        f.append(tuple((n - 1) * seg + i for i in range(seg)))
    o = mesh(name, v, f, mat, smooth)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    if smooth:
        shade(o)
        m = o.modifiers.new("edges", "EDGE_SPLIT")
        m.split_angle = 0.75
    o.location = at
    o.rotation_euler = rot
    return o


def curve(name, pts, radius, mat=None, at=(0, 0, 0), cyclic=False, radii=None, res=6, kind="POLY", rot=(0, 0, 0)):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = radius
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    if kind == "BEZIER":
        sp = cu.splines.new("BEZIER")
        sp.bezier_points.add(len(pts) - 1)
        for i, (bp, p) in enumerate(zip(sp.bezier_points, pts)):
            bp.co = p
            bp.handle_left_type = bp.handle_right_type = "AUTO"
            bp.radius = radii[i] if radii else 1
        sp.resolution_u = 12
    else:
        sp = cu.splines.new("POLY")
        sp.points.add(len(pts) - 1)
        for i, p in enumerate(pts):
            sp.points[i].co = (*p, 1)
            sp.points[i].radius = radii[i] if radii else 1
    sp.use_cyclic_u = cyclic
    o = bpy.data.objects.new(name, cu)
    if mat:
        cu.materials.append(mat)
    o.location = at
    o.rotation_euler = rot
    return link(o)


def join(objs, name):
    """Objects made one, their modifiers applied, keeping each one's place (so 'random per island' still tells them apart)."""
    dg = bpy.context.evaluated_depsgraph_get()
    bm = bmesh.new()
    mats = []
    for o in objs:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        me.transform(o.matrix_world if o.parent else o.matrix_basis)
        idx = []
        for m in o.data.materials:
            if m not in mats:
                mats.append(m)
            idx.append(mats.index(m))
        for p in me.polygons:
            p.material_index = idx[p.material_index] if idx else 0
        bm.from_mesh(me)
        ev.to_mesh_clear()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    for o in objs:
        bpy.data.objects.remove(o)
    return link(bpy.data.objects.new(name, me))


def group(objs, at=(0, 0, 0), rot=(0, 0, 0), name="group"):
    """The objects hung on an empty, which is then placed: a candlestick is written at the origin and put on the table."""
    e = link(bpy.data.objects.new(name, None))
    for o in objs:
        o.parent = e
    e.location = at
    e.rotation_euler = rot
    return e


# ---------------------------------------------------------------- lights


def lightgroups(names):
    vl = bpy.context.view_layer
    for n in names:
        vl.lightgroups.add(name=n)


def point(name, at, power, radius, grp):
    l = bpy.data.lights.new(name, "POINT")
    l.energy = power
    l.shadow_soft_size = radius
    o = link(bpy.data.objects.new(name, l))
    o.location = at
    o.lightgroup = grp
    o.visible_camera = False
    return o


def area(name, at, look, size, power, grp, spread=math.pi):
    l = bpy.data.lights.new(name, "AREA")
    l.energy = power
    l.shape = "RECTANGLE"
    l.size, l.size_y = size
    l.spread = spread
    o = link(bpy.data.objects.new(name, l))
    o.location = at
    o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    o.lightgroup = grp
    o.visible_camera = False
    return o


def camera(at, look, lens, name="cam", roll=0.0):
    c = bpy.data.cameras.new(name)
    c.lens = lens
    c.sensor_width = 36
    c.clip_start = 0.02
    o = link(bpy.data.objects.new(name, c))
    o.location = at
    q = (Vector(look) - Vector(at)).to_track_quat("-Z", "Y")
    o.rotation_euler = q.to_euler()
    o.rotation_euler.rotate_axis("Z", roll)
    bpy.context.scene.camera = o
    return o


# ---------------------------------------------------------------- materials


class N:
    """A short way of writing a material's nodes: each call adds a node and gives back its output."""

    def __init__(self, name):
        self.m = bpy.data.materials.new(name)
        self.m.use_nodes = True
        self.t = self.m.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new("ShaderNodeOutputMaterial")

    def node(self, kind, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        return n

    def put(self, sock, v):
        if v is None:
            return
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)) and sock.type == "RGBA" and len(v) == 3:
            sock.default_value = (*v, 1)
        else:
            sock.default_value = v

    def coords(self, kind="Object"):
        return self.node("ShaderNodeTexCoord").outputs[kind]

    def island(self):
        return self.node("ShaderNodeNewGeometry").outputs["Random Per Island"]

    def edge(self, radius=0.004, samples=4):
        """How near an edge this point is, 0 to 1: where the rounded-off normal leaves the true one."""
        b = self.node("ShaderNodeBevel", samples=samples)
        self.put(b.inputs["Radius"], radius)
        g = self.node("ShaderNodeNewGeometry")
        d = self.node("ShaderNodeVectorMath", operation="DOT_PRODUCT")
        self.put(d.inputs[0], b.outputs[0])
        self.put(d.inputs[1], g.outputs["Normal"])
        return self.rng(self.math("SUBTRACT", 1.0, d.outputs["Value"]), 0.01, 0.2)

    def objrand(self):
        return self.node("ShaderNodeObjectInfo").outputs["Random"]

    def map(self, vec, scale=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0)):
        n = self.node("ShaderNodeMapping")
        self.put(n.inputs["Vector"], vec)
        self.put(n.inputs["Location"], loc)
        self.put(n.inputs["Rotation"], rot)
        self.put(n.inputs["Scale"], scale)
        return n.outputs[0]

    def noise(self, vec, scale=5, detail=4, rough=0.55, distort=0.0, color=False):
        n = self.node("ShaderNodeTexNoise")
        self.put(n.inputs["Vector"], vec)
        self.put(n.inputs["Scale"], scale)
        self.put(n.inputs["Detail"], detail)
        self.put(n.inputs["Roughness"], rough)
        self.put(n.inputs["Distortion"], distort)
        return n.outputs["Color" if color else 0]

    def voronoi(self, vec, scale=5, feature="F1", out="Distance"):
        n = self.node("ShaderNodeTexVoronoi", feature=feature)
        self.put(n.inputs["Vector"], vec)
        self.put(n.inputs["Scale"], scale)
        return n.outputs[out]

    def wave(self, vec, scale=5, distort=0.0, detail=2, dscale=1, axis="X", profile="SIN"):
        n = self.node("ShaderNodeTexWave", bands_direction=axis, wave_profile=profile)
        self.put(n.inputs["Vector"], vec)
        self.put(n.inputs["Scale"], scale)
        self.put(n.inputs["Distortion"], distort)
        self.put(n.inputs["Detail"], detail)
        self.put(n.inputs["Detail Scale"], dscale)
        return n.outputs["Fac"]

    def math(self, op, a, b=None, c=None, clamp=False):
        n = self.node("ShaderNodeMath", operation=op, use_clamp=clamp)
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        self.put(n.inputs[2], c)
        return n.outputs[0]

    def vmath(self, op, a, b=None):
        n = self.node("ShaderNodeVectorMath", operation=op)
        self.put(n.inputs[0], a)
        self.put(n.inputs[1], b)
        return n.outputs[0]

    def sep(self, v):
        n = self.node("ShaderNodeSeparateXYZ")
        self.put(n.inputs[0], v)
        return n.outputs

    def comb(self, x=0.0, y=0.0, z=0.0):
        n = self.node("ShaderNodeCombineXYZ")
        for s, v in zip(n.inputs, (x, y, z)):
            self.put(s, v)
        return n.outputs[0]

    def rng(self, v, a, b, c=0.0, d=1.0, smooth=False):
        """v from the range a..b to c..d, clamped."""
        n = self.node("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP" if smooth else "LINEAR")
        for s, x in zip(n.inputs, (v, a, b, c, d)):
            self.put(s, x)
        return n.outputs[0]

    def mix(self, f, a, b, mode="MIX"):
        n = self.node("ShaderNodeMix", data_type="RGBA", blend_type=mode)
        self.put(n.inputs[0], f)
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def ramp(self, f, stops):
        n = self.node("ShaderNodeValToRGB")
        self.put(n.inputs[0], f)
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position = p
            el.color = (*c, 1)
        return n.outputs[0]

    def bump(self, h, strength=0.3, dist=0.001, normal=None):
        n = self.node("ShaderNodeBump")
        self.put(n.inputs["Height"], h)
        self.put(n.inputs["Strength"], strength)
        self.put(n.inputs["Distance"], dist)
        self.put(n.inputs["Normal"], normal)
        return n.outputs[0]

    def bsdf(self, color, rough=0.5, metal=0.0, normal=None, **kw):
        n = self.node("ShaderNodeBsdfPrincipled")
        self.put(n.inputs["Base Color"], color)
        self.put(n.inputs["Roughness"], rough)
        self.put(n.inputs["Metallic"], metal)
        self.put(n.inputs["Normal"], normal)
        for k, v in kw.items():
            self.put(n.inputs[k.replace("_", " ")], v)
        return n.outputs[0]

    def shader(self, kind, **kw):
        n = self.node(kind)
        for k, v in kw.items():
            self.put(n.inputs[k.replace("_", " ")], v)
        return n.outputs[0]

    def mixsh(self, f, a, b):
        n = self.node("ShaderNodeMixShader")
        self.put(n.inputs[0], f)
        self.put(n.inputs[1], a)
        self.put(n.inputs[2], b)
        return n.outputs[0]

    def done(self, sh):
        self.put(self.out.inputs[0], sh)
        return self.m


_made = {}


def once(fn):
    """A material made once for its arguments."""
    def get(*a, **k):
        key = (fn.__name__, a, tuple(sorted(k.items())))
        m = _made.get(key)
        try:
            if m is not None and m.name:
                return m
        except ReferenceError:
            pass
        _made[key] = fn(*a, **k)
        return _made[key]
    return get


def _grain(n, axis, scale, offset=True):
    """Coordinates drawn out along the grain, with every plank its own piece of the tree."""
    c = n.coords()
    if offset:
        r = n.island()
        o = n.objrand()
        c = n.vmath("ADD", c, n.comb(n.math("MULTIPLY", r, 37.0), n.math("MULTIPLY", r, 91.0), n.math("MULTIPLY_ADD", r, 53.0, n.math("MULTIPLY", o, 19.0))))
    k = 0.07
    s = {"X": (k, 1, 1), "Y": (1, k, 1), "Z": (1, 1, k)}[axis]
    return n.map(c, tuple(scale * x for x in s)), c


@once
def wood(dark=(0.05, 0.02, 0.009), light=(0.16, 0.07, 0.03), axis="X", scale=14.0, rough=0.42, coat=0.0, worn=0.35, var=0.25, bump=0.35):
    """Bare or varnished wood: rings pulled along the grain, pores, planks that differ, scratches, hand-worn patches."""
    n = N("wood")
    g, c = _grain(n, axis, scale)
    rings = n.noise(g, 1.0, 6, 0.6, 1.2)
    fine = n.noise(g, 7.0, 5, 0.7)
    pore = n.noise(g, 26.0, 2, 0.5)
    f = n.math("ADD", n.math("MULTIPLY", rings, 0.75), n.math("MULTIPLY", fine, 0.35))
    col = n.ramp(f, [(0.33, dark), (0.72, light)])
    isl = n.rng(n.island(), 0, 1, 1 - var, 1 + var * 0.6)
    col = n.mix(1.0, col, n.comb(isl, isl, isl), "MULTIPLY")
    patch = n.rng(n.noise(c, 2.3, 5, 0.6), 0.45, 0.72, 0, 1, True)
    col = n.mix(n.math("MULTIPLY", patch, worn * 0.5), col, tuple(min(1, x * 1.5 + 0.02) for x in light))
    rg = n.math("ADD", n.rng(fine, 0.3, 0.7, rough - 0.08, rough + 0.1), n.math("MULTIPLY", patch, worn * 0.3))
    scr = n.rng(n.noise(n.map(c, (3, 90, 90), rot=(0, 0, 0.5)), 1.0, 3, 0.5), 0.62, 0.7, 0, 1)
    h = n.math("SUBTRACT", n.math("MULTIPLY", fine, 0.5), n.math("ADD", n.math("MULTIPLY", n.rng(pore, 0.55, 0.75), 0.5), n.math("MULTIPLY", scr, 0.35)))
    return n.done(n.bsdf(col, rg, normal=n.bump(h, bump, 0.0008), Coat_Weight=coat, Coat_Roughness=0.18, Specular_IOR_Level=0.45))


@once
def paint(color=(0.62, 0.57, 0.45), under=(0.13, 0.075, 0.04), axis="Y", rough=0.5, wear=0.5, dirt=0.5, smoke=0.0):
    """Old oil paint over wood: brush marks along the plank, chips to the wood, grime, and lamp smoke overhead."""
    n = N("paint")
    g, c = _grain(n, axis, 14.0)
    brush = n.noise(g, 9.0, 4, 0.6)
    broad = n.noise(c, 1.7, 5, 0.6)
    mott = n.noise(c, 11.0, 5, 0.65)
    isl = n.rng(n.island(), 0, 1, 0.9, 1.05)
    k = n.math("MULTIPLY", isl, n.rng(broad, 0.3, 0.75, 1.0, 1 - 0.35 * dirt))
    col = n.mix(1.0, color, n.comb(k, n.math("MULTIPLY", k, 0.985), n.math("MULTIPLY", k, 0.95)), "MULTIPLY")
    if smoke:
        col = n.mix(n.math("MULTIPLY", n.rng(mott, 0.35, 0.8, 0.15, 1.0), smoke), col, (0.05, 0.035, 0.02))
    # Chips: where two noises agree, sharp-edged, and mostly small.
    chip = n.math("MULTIPLY", n.rng(n.noise(c, 27.0, 7, 0.68), 0.60, 0.625), n.rng(broad, 0.45, 0.6))
    # Edges rubbed through.
    edge = n.rng(n.math("ADD", n.edge(0.005), n.math("MULTIPLY", n.math("SUBTRACT", mott, 0.5), 2.2)), 0.45, 0.75)
    bare = n.math("MULTIPLY", n.math("MAXIMUM", chip, n.math("MULTIPLY", edge, 0.8)), wear, clamp=True)
    col = n.mix(bare, col, under)
    h = n.math("SUBTRACT", n.math("MULTIPLY", brush, 0.45), n.math("MULTIPLY", bare, 0.8))
    rg = n.math("ADD", n.rng(mott, 0.3, 0.7, rough - 0.08, rough + 0.12), n.math("MULTIPLY", bare, 0.25))
    return n.done(n.bsdf(col, rg, normal=n.bump(h, 0.35, 0.0009), Specular_IOR_Level=0.4))


@once
def metal(color=(0.72, 0.47, 0.17), rough=0.26, tarnish=(0.12, 0.07, 0.03), amount=0.45, scale=30.0, bump=0.12):
    """Brass, pewter, iron or gold, by its colour: rubbed bright, tarnished in patches, finely scratched."""
    n = N("metal")
    c = n.coords()
    a = n.noise(c, scale, 6, 0.65)
    b = n.noise(c, scale * 6, 4, 0.6)
    t = n.math("MULTIPLY", n.rng(a, 0.42, 0.68, 0, 1, True), amount)
    col = n.mix(t, color, tarnish)
    rg = n.math("ADD", n.rng(b, 0.3, 0.7, rough - 0.06, rough + 0.1), n.math("MULTIPLY", t, 0.35))
    return n.done(n.bsdf(col, rg, 1.0, normal=n.bump(n.math("ADD", n.math("MULTIPLY", a, 0.7), n.math("MULTIPLY", b, 0.3)), bump, 0.0006)))


@once
def iron(rust=0.35):
    n = N("iron")
    c = n.coords()
    a = n.noise(c, 40, 7, 0.68)
    b = n.noise(c, 9, 4, 0.6)
    t = n.math("MULTIPLY", n.rng(a, 0.45, 0.62), n.rng(b, 0.3, 0.7, 0.4, 1.3))
    col = n.mix(n.math("MULTIPLY", t, rust, clamp=True), (0.035, 0.034, 0.034), (0.16, 0.055, 0.02))
    return n.done(n.bsdf(col, n.rng(a, 0.3, 0.7, 0.42, 0.72), n.rng(t, 0, 1, 0.75, 0.1), normal=n.bump(a, 0.45, 0.0012)))


@once
def paper(color=(0.80, 0.745, 0.60), fox=0.4, laid=True, creases=False):
    """Laid rag paper: the mould's wires seen as fine lines with wider chain lines across, fibres, foxing, a little light through it."""
    n = N("paper")
    uv = n.coords("UV")
    sx, sy, _ = n.sep(uv)
    c = n.coords()
    fib = n.noise(c, 900, 3, 0.6)
    cloud = n.noise(c, 22, 5, 0.6)
    fx = n.math("MULTIPLY", n.rng(n.noise(c, 60, 4, 0.7), 0.63, 0.75), n.rng(n.noise(c, 9, 3, 0.5), 0.45, 0.7))
    col = n.mix(n.rng(cloud, 0.3, 0.75, 0, 0.55), color, tuple(x * y for x, y in zip(color, (0.93, 0.88, 0.76))))
    col = n.mix(n.math("MULTIPLY", fx, fox, clamp=True), col, (0.42, 0.25, 0.10))
    # Handled edges.
    ex = n.math("MINIMUM", n.math("MINIMUM", sx, n.math("SUBTRACT", 1, sx)), n.math("MINIMUM", sy, n.math("SUBTRACT", 1, sy)))
    ex = n.math("ADD", ex, n.math("MULTIPLY", n.math("SUBTRACT", cloud, 0.5), 0.05))
    col = n.mix(n.rng(ex, 0.0, 0.05, 0.42 * fox + 0.1, 0.0, True), col, (0.48, 0.34, 0.18))
    h = n.math("ADD", n.math("MULTIPLY", fib, 0.35), n.math("MULTIPLY", cloud, 1.2))
    if laid:
        wires = n.math("SINE", n.math("MULTIPLY", sy, 2 * math.pi * 190))
        chain = n.math("POWER", n.math("ABSOLUTE", n.math("SINE", n.math("MULTIPLY", sx, math.pi * 9))), 60.0)
        h = n.math("ADD", h, n.math("ADD", n.math("MULTIPLY", wires, 0.13), n.math("MULTIPLY", chain, 0.45)))
        k = n.math("ADD", n.math("MULTIPLY_ADD", wires, 0.012, 0.99), n.math("MULTIPLY", chain, -0.035))
        col = n.mix(1.0, col, n.comb(k, k, k), "MULTIPLY")
    nm = n.bump(h, 0.22, 0.00035)
    d = n.bsdf(col, 0.78, normal=nm, Specular_IOR_Level=0.25)
    return n.done(n.mixsh(0.16, d, n.shader("ShaderNodeBsdfTranslucent", Color=col, Normal=nm)))


@once
def cloth(color=(0.012, 0.018, 0.055), weave=900.0, rough=0.9, sheen=0.35, fade=0.3, uv=False):
    """Broadcloth, bunting or baize: a weave too fine to see but which breaks the light, faded where it is handled."""
    n = N("cloth")
    c = n.coords("UV" if uv else "Object")
    w = n.math("MULTIPLY", n.wave(c, weave / 6.3, 0.6, 1, 4, "X"), n.wave(c, weave / 6.3, 0.6, 1, 4, "Y"))
    a = n.noise(c, 7, 5, 0.6)
    lint = n.rng(n.noise(c, 240, 3, 0.7), 0.63, 0.75)
    col = n.mix(n.rng(a, 0.35, 0.75, 0, fade, True), color, tuple(min(1, x * 1.6 + 0.012) for x in color))
    col = n.mix(n.math("MULTIPLY", lint, 0.12), col, (0.3, 0.27, 0.22))
    return n.done(n.bsdf(col, rough, normal=n.bump(n.math("ADD", w, n.math("MULTIPLY", a, 0.6)), 0.3, 0.0004), Sheen_Weight=sheen, Sheen_Roughness=0.45, Specular_IOR_Level=0.2))


@once
def leather(color=(0.10, 0.025, 0.012), rough=0.45, wear=0.5):
    n = N("leather")
    c = n.coords()
    v = n.voronoi(c, 260, "DISTANCE_TO_EDGE")
    a = n.noise(c, 16, 6, 0.65)
    e = n.rng(n.math("ADD", n.edge(0.003), n.math("MULTIPLY", n.math("SUBTRACT", a, 0.5), 1.6)), 0.4, 0.8)
    w = n.math("MULTIPLY", n.math("MAXIMUM", e, n.rng(a, 0.58, 0.75, 0, 0.6)), wear)
    col = n.mix(w, color, tuple(min(1, x * 2.6 + 0.05) for x in color))
    h = n.math("ADD", n.math("MULTIPLY", n.rng(v, 0, 0.12), 0.6), a)
    return n.done(n.bsdf(col, n.rng(a, 0.3, 0.7, rough - 0.08, rough + 0.16), normal=n.bump(h, 0.3, 0.0005)))


@once
def wax(color=(0.36, 0.012, 0.010), rough=0.24, sub=0.35, radius=(0.004, 0.0008, 0.0006)):
    n = N("wax")
    c = n.coords()
    a = n.noise(c, 55, 4, 0.6)
    col = n.mix(n.rng(a, 0.3, 0.75, 0, 0.5), color, tuple(x * 0.6 for x in color))
    return n.done(n.bsdf(col, n.rng(a, 0.3, 0.7, rough - 0.05, rough + 0.12), normal=n.bump(a, 0.2, 0.0007), Subsurface_Weight=sub, Subsurface_Radius=radius, Subsurface_Scale=1.0))


@once
def tallow():
    n = N("tallow")
    c = n.coords()
    a = n.noise(c, 70, 4, 0.6)
    return n.done(n.bsdf((0.86, 0.76, 0.55), 0.38, normal=n.bump(a, 0.25, 0.0006), Subsurface_Weight=0.85, Subsurface_Radius=(0.022, 0.012, 0.005), Subsurface_Scale=1.0))


@once
def glass(color=(0.93, 0.97, 0.93), rough=0.02, ripple=0.0):
    """Glass in the round. Panes are `pane()`, which needs no refraction."""
    n = N("glass")
    nm = n.bump(n.noise(n.coords(), 14, 3, 0.5), ripple, 0.002) if ripple else None
    g = n.bsdf(color, rough, normal=nm, Transmission_Weight=1.0, IOR=1.5)
    # Light passes through to what stands behind, since caustics are off.
    lp = n.node("ShaderNodeLightPath")
    return n.done(n.mixsh(lp.outputs["Is Shadow Ray"], g, n.shader("ShaderNodeBsdfTransparent", Color=tuple(x * 0.85 for x in color))))


@once
def pane(tint=(0.80, 0.90, 0.84), dirt=0.25):
    """A pane of old glass: clear to the camera (what is behind it is drawn by the page), with its own dim reflections and dirt."""
    n = N("pane")
    c = n.coords()
    nm = n.bump(n.noise(c, 9, 3, 0.5), 0.5, 0.004)
    d = n.math("MULTIPLY", n.rng(n.noise(c, 14, 6, 0.65), 0.4, 0.8), dirt)
    t = n.shader("ShaderNodeBsdfTransparent", Color=tint)
    f = n.node("ShaderNodeFresnel")
    n.put(f.inputs[0], 1.5)
    n.put(f.inputs[1], nm)
    s = n.mixsh(f.outputs[0], t, n.shader("ShaderNodeBsdfGlossy", Roughness=0.03, Normal=nm))
    return n.done(n.mixsh(d, s, n.shader("ShaderNodeBsdfDiffuse", Color=(0.35, 0.33, 0.27))))


@once
def plain(color=(0.5, 0.5, 0.5), rough=0.6):
    n = N("plain")
    return n.done(n.bsdf(color, rough))


# ---------------------------------------------------------------- materials for a room, seen close and by lamplight


def _grime(n, dist=0.12, samples=6):
    """How shut in a point is, 0 open to 1 deep in a corner: where dirt stays when the rest is wiped."""
    a = n.node("ShaderNodeAmbientOcclusion", samples=samples)
    n.put(a.inputs["Distance"], dist)
    return n.math("SUBTRACT", 1.0, a.outputs["AO"])


@once
def timber(dark=(0.055, 0.020, 0.009), light=(0.17, 0.070, 0.030), axis="X", ring=55.0, rough=0.46, wax=0.0, wear=0.5, var=0.35, pore=0.7, dirt=0.6, knots=0.0, stains=0.0, grey=0.0, spec=0.42, use=0.0):
    """
    Sawn timber as a solid: rings about a heart that lies off to one side of each board, so that a flat-sawn face shows
    its long arches and an edge its lines; pores as short dashes a few millimetres long; a wax finish that dulls where it is
    handled; dirt in the seams. Every board (every loose part of the mesh) is cut from a different place in the tree.
    """
    n = N("timber")
    c0 = n.coords()
    r = n.island()
    o = n.objrand()
    r2 = n.math("FRACT", n.math("MULTIPLY_ADD", r, 91.7, n.math("MULTIPLY", o, 13.1)))
    r3 = n.math("FRACT", n.math("MULTIPLY_ADD", r, 37.3, n.math("MULTIPLY", o, 7.7)))
    c = n.vmath("ADD", c0, n.comb(n.math("MULTIPLY", r, 11.0), n.math("MULTIPLY", r2, 17.0), n.math("MULTIPLY", r3, 23.0)))
    x, y, z = n.sep(c0)
    along, u, v = {"X": (x, y, z), "Y": (y, x, z), "Z": (z, x, y)}[axis]
    # The heart of the tree, wandering slowly along the board.
    st = {"X": (0.55, 5, 5), "Y": (5, 0.55, 5), "Z": (5, 5, 0.55)}[axis]
    w1 = n.noise(n.map(c, st), 1.0, 3, 0.5, color=True)
    wx, wy, _ = n.sep(w1)
    fu = n.math("ADD", n.math("ADD", u, n.math("MULTIPLY", n.math("SUBTRACT", r2, 0.5), 0.22)), n.math("MULTIPLY", n.math("SUBTRACT", wx, 0.5), 0.10))
    fv = n.math("ADD", n.math("ADD", v, n.rng(r3, 0, 1, 0.03, 0.16)), n.math("MULTIPLY", n.math("SUBTRACT", wy, 0.5), 0.07))
    d = n.math("SQRT", n.math("ADD", n.math("MULTIPLY", fu, fu), n.math("MULTIPLY", fv, fv)))
    ph = n.math("MULTIPLY", d, ring)
    ph = n.math("ADD", ph, n.math("MULTIPLY", n.noise(n.map(c, st), 3.0, 4, 0.62), 5.5))
    saw = n.math("FRACT", ph)
    # Early wood pale, darkening to a sharp late line.
    late = n.math("POWER", saw, 3.0)
    late = n.math("MULTIPLY", late, n.rng(saw, 0.86, 1.0, 1.0, 0.0))
    # Some years grew well and some hardly at all.
    late = n.math("MULTIPLY", late, n.rng(n.noise(n.comb(n.math("MULTIPLY", n.math("FLOOR", ph), 0.37), r2, r3), 3.0, 1, 0.5), 0.35, 0.65, 0.12, 0.85))
    fib = {"X": (6, 260, 260), "Y": (260, 6, 260), "Z": (260, 260, 6)}[axis]
    fibre = n.noise(n.map(c, fib), 1.0, 3, 0.6)
    por = {"X": (110, 900, 900), "Y": (900, 110, 900), "Z": (900, 900, 110)}[axis]
    pores = n.rng(n.noise(n.map(c, por), 1.0, 1, 0.5), 0.63, 0.74)
    pores = n.math("MULTIPLY", pores, n.rng(saw, 0.1, 0.8, 1.0, 0.35))
    cloud = n.noise(c, 3.1, 5, 0.6)
    f = n.math("ADD", n.math("MULTIPLY", n.math("SUBTRACT", 1.0, late), 0.50), n.math("ADD", n.math("MULTIPLY", n.math("SUBTRACT", fibre, 0.5), 0.75), n.math("MULTIPLY", n.math("SUBTRACT", cloud, 0.5), 0.95)))
    col = n.mix(n.rng(f, 0.0, 0.95), dark, light)
    k = n.rng(r2, 0, 1, 1 - var, 1 + var * 0.75)
    col = n.mix(1.0, col, n.comb(k, n.math("MULTIPLY", k, n.rng(r3, 0, 1, 0.93, 1.05)), n.math("MULTIPLY", k, n.rng(r3, 0, 1, 0.85, 1.12))), "MULTIPLY")
    col = n.mix(n.math("MULTIPLY", pores, pore), col, tuple(q * 0.35 for q in dark))
    if knots:
        kv = n.voronoi(n.map(c, {"X": (1.2, 7, 7), "Y": (7, 1.2, 7), "Z": (7, 7, 1.2)}[axis]), 1.0)
        kk = n.rng(kv, 0.05, 0.11, 1.0, 0.0, True)
        col = n.mix(n.math("MULTIPLY", kk, knots), col, tuple(q * 0.5 for q in dark))
    if grey:
        col = n.mix(n.math("MULTIPLY", n.rng(cloud, 0.3, 0.7, 0.5, 1.0), grey), col, (0.20, 0.18, 0.155))
    hand = n.rng(n.noise(c0, 5.0, 6, 0.65), 0.42, 0.72, 0, 1, True)
    col = n.mix(n.math("MULTIPLY", hand, wear * 0.35), col, tuple(min(1.0, q * 1.35 + 0.012) for q in light))
    e = n.rng(n.math("ADD", n.edge(0.004), n.math("MULTIPLY", n.math("SUBTRACT", fibre, 0.5), 0.8)), 0.35, 0.8)
    col = n.mix(n.math("MULTIPLY", e, wear * 0.55), col, tuple(min(1.0, q * 1.7 + 0.02) for q in light))
    if stains:
        # Rings left by a wet glass, and ink.
        q = n.voronoi(n.map(c0, (1, 1, 0.0)), 6.0)
        ringm = n.math("MULTIPLY", n.rng(n.math("ABSOLUTE", n.math("SUBTRACT", n.math("MULTIPLY", q, 1 / 6.0), 0.034)), 0.0, 0.0022, 1.0, 0.0), n.rng(n.noise(c0, 21, 3, 0.6), 0.45, 0.6))
        col = n.mix(n.math("MULTIPLY", ringm, stains * 0.6), col, tuple(q * 0.45 for q in dark))
        inkm = n.rng(n.noise(n.vmath("ADD", c0, n.comb(3.3, 1.2, 0.0)), 34, 4, 0.6), 0.735, 0.75)
        col = n.mix(n.math("MULTIPLY", inkm, stains), col, (0.006, 0.006, 0.010))
    if use:
        # A house's table and never a gentleman's: scoured pale and dry where the work is done, dark with grease and spilt beer in
        # other places, ringed by pots, and cut on.
        flat = n.map(c0, (1, 1, 0.0))
        big, some = n.noise(n.vmath("ADD", c0, n.comb(7.7, 3.1, 0.0)), 3.4, 6, 0.68), n.noise(n.vmath("ADD", c0, n.comb(1.9, 8.3, 0.0)), 8.5, 7, 0.70)
        col = n.mix(n.math("MULTIPLY", n.rng(n.math("ADD", big, n.math("MULTIPLY", n.math("SUBTRACT", fibre, 0.5), 0.35)), 0.46, 0.62), use * 0.80), col, (0.400, 0.290, 0.180))
        col = n.mix(n.math("MULTIPLY", n.rng(some, 0.56, 0.68), use * 0.60), col, tuple(q * 0.40 for q in dark))
        for k, (sc, rad, wide) in enumerate(((4.3, 0.036, 0.0022), (5.7, 0.029, 0.0017), (3.6, 0.046, 0.0028))):
            at = n.vmath("ADD", flat, n.comb(k * 3.17 + 0.4, k * 5.31, 0.0))
            wob = n.math("MULTIPLY", n.math("SUBTRACT", n.noise(c0, 30.0, 2, 0.5), 0.5), 0.004)
            dd = n.math("ADD", n.math("MULTIPLY", n.voronoi(at, sc), 1 / sc), wob)
            one = n.rng(n.sep(n.voronoi(at, sc, "F1", "Color"))[0], 0.42, 0.46)
            m = n.math("MULTIPLY", n.math("MULTIPLY", n.rng(n.math("ABSOLUTE", n.math("SUBTRACT", dd, rad)), wide * 0.35, wide, 1.0, 0.0), one), n.rng(n.noise(c0, 26.0, 4, 0.6), 0.38, 0.56))
            col = n.mix(n.math("MULTIPLY", m, use * 0.72), col, tuple(q * 0.30 for q in dark) if k != 1 else (0.36, 0.29, 0.21))
        for k, ang in enumerate((0.15, 0.95, 2.3)):
            cut = n.rng(n.noise(n.map(c0, (6.5, 430.0, 1.0), (k * 2.2, k * 9.1, 0.0), (0, 0, ang)), 1.0, 1, 0.4), 0.795, 0.81)
            col = n.mix(n.math("MULTIPLY", n.math("MULTIPLY", cut, n.rng(some, 0.40, 0.55)), use * 0.8), col, tuple(q * 0.3 for q in dark))
    gr = _grime(n, 0.03)
    col = n.mix(n.math("MULTIPLY", n.rng(gr, 0.35, 0.95), dirt), col, (0.012, 0.009, 0.007))
    smear = n.noise(n.map(c0, (1, 1, 1), rot=(0, 0, 0.6)), 13.0, 6, 0.7, 0.8)
    rg = n.math("ADD", n.math("ADD", rough, n.math("MULTIPLY", n.math("SUBTRACT", smear, 0.5), 0.42)), n.math("ADD", n.math("MULTIPLY", hand, -0.10 if wax else 0.06), n.math("MULTIPLY", pores, 0.25)), clamp=True)
    scr = n.rng(n.noise(n.map(c0, (7, 160, 160), rot=(0, 0, 0.9)), 1.0, 2, 0.5), 0.70, 0.74, 0, 1)
    scr2 = n.rng(n.noise(n.map(c0, (150, 6, 150), rot=(0, 0, 0.35)), 1.0, 2, 0.5), 0.71, 0.75, 0, 1)
    scr = n.math("MULTIPLY", n.math("MAXIMUM", scr, scr2), n.rng(cloud, 0.35, 0.6))
    h = n.math("SUBTRACT", n.math("ADD", n.math("MULTIPLY", fibre, 0.35), n.math("MULTIPLY", late, 0.18)), n.math("ADD", n.math("MULTIPLY", pores, 0.45), n.math("MULTIPLY", scr, 0.8)))
    nm = n.bump(h, 0.32, 0.0005, n.bump(n.noise(c0, 9.0, 3, 0.5), 0.10, 0.004))
    return n.done(n.bsdf(col, rg, normal=nm, Coat_Weight=wax, Coat_Roughness=0.32, Specular_IOR_Level=spec))


@once
def oldpaint(color=(0.60, 0.545, 0.42), under=(0.16, 0.10, 0.055), axis="Y", rough=0.52, wear=0.5, dirt=0.7, smoke=0.0, flake=0.0):
    """Lead paint laid on by brush, year over year: thick, yellowed, wiped by sleeves, brown in the seams, smoked overhead, and broken to the wood at the arrises."""
    n = N("oldpaint")
    c0 = n.coords()
    r = n.island()
    o = n.objrand()
    c = n.vmath("ADD", c0, n.comb(n.math("MULTIPLY", r, 9.0), n.math("MULTIPLY", o, 13.0), n.math("MULTIPLY", r, 5.0)))
    st = {"X": (3, 170, 170), "Y": (170, 3, 170), "Z": (170, 170, 3)}[axis]
    brush = n.noise(n.map(c, st), 1.0, 4, 0.65)
    broad = n.noise(c, 1.9, 5, 0.6)
    mott = n.noise(c, 12.0, 6, 0.68)
    k = n.math("MULTIPLY", n.rng(r, 0, 1, 0.90, 1.06), n.rng(broad, 0.3, 0.75, 1.04, 0.84))
    col = n.mix(1.0, color, n.comb(k, n.math("MULTIPLY", k, n.rng(mott, 0.3, 0.7, 1.0, 0.97)), n.math("MULTIPLY", k, n.rng(mott, 0.3, 0.7, 1.0, 0.89))), "MULTIPLY")
    if smoke:
        col = n.mix(n.math("MULTIPLY", n.rng(n.math("ADD", n.math("MULTIPLY", broad, 0.6), n.math("MULTIPLY", mott, 0.4)), 0.32, 0.68, 0.2, 1.0), smoke), col, (0.085, 0.058, 0.034))
    # Runs of damp down the side from the seams above.
    run = n.noise(n.map(c, (24, 24, 1.1)), 1.0, 4, 0.6)
    col = n.mix(n.math("MULTIPLY", n.rng(run, 0.56, 0.78), dirt * 0.40), col, (0.17, 0.115, 0.06))
    gr = _grime(n, 0.10)
    gr = n.rng(n.math("ADD", gr, n.math("MULTIPLY", n.math("SUBTRACT", mott, 0.5), 0.5)), 0.30, 0.95)
    col = n.mix(n.math("MULTIPLY", gr, dirt), col, (0.045, 0.032, 0.020))
    chip = n.math("MULTIPLY", n.rng(n.noise(n.map(c, {"X": (9, 38, 38), "Y": (38, 9, 38), "Z": (38, 38, 9)}[axis]), 1.0, 7, 0.70), 0.655, 0.668), n.rng(broad, 0.50, 0.62))
    e = n.rng(n.math("ADD", n.edge(0.006), n.math("MULTIPLY", n.math("SUBTRACT", mott, 0.5), 1.9)), 0.52, 0.66)
    if flake:
        # Left to the weather and the sun: scales of it gone along the grain, more toward the foot and the joints than in the open.
        scale = n.noise(n.map(c, {"X": (13, 60, 60), "Y": (60, 13, 60), "Z": (60, 60, 13)}[axis]), 1.0, 8, 0.72, 0.4)
        lie = n.math("ADD", n.math("MULTIPLY", n.noise(c, 4.3, 4, 0.6), 0.55), n.math("MULTIPLY", _grime(n, 0.06), 0.35))
        chip = n.math("MAXIMUM", chip, n.rng(n.math("ADD", scale, n.math("MULTIPLY", lie, flake)), 0.76, 0.775))
    bare = n.math("MULTIPLY", n.math("MAXIMUM", chip, e), wear, clamp=True)
    fib = {"X": (6, 260, 260), "Y": (260, 6, 260), "Z": (260, 260, 6)}[axis]
    wd = n.mix(n.noise(n.map(c, fib), 1.0, 3, 0.6), tuple(q * 0.45 for q in under), under)
    col = n.mix(bare, col, wd)
    # Thick old paint opens along the grain of what is under it, in short hair lines, and only here and there.
    along = {"X": (2.2, 150, 150), "Y": (150, 2.2, 150), "Z": (150, 150, 2.2)}[axis]
    ln = n.math("ABSOLUTE", n.math("SUBTRACT", n.noise(n.map(c, along), 1.0, 2, 0.5), 0.5))
    crack = n.math("MULTIPLY", n.rng(ln, 0.0, 0.012, 1.0, 0.0), n.math("MULTIPLY", n.rng(n.noise(c, 5.0, 3, 0.6), 0.55, 0.66), n.rng(broad, 0.45, 0.60)))
    col = n.mix(n.math("MULTIPLY", crack, 0.40), col, (0.07, 0.05, 0.032))
    h = n.math("SUBTRACT", n.math("ADD", n.math("MULTIPLY", brush, 0.55), n.math("MULTIPLY", mott, 0.4)), n.math("ADD", n.math("MULTIPLY", bare, 0.9), n.math("MULTIPLY", crack, 0.5)))
    rg = n.math("ADD", n.math("ADD", rough, n.math("MULTIPLY", n.math("SUBTRACT", mott, 0.5), 0.5)), n.math("MULTIPLY", bare, 0.22), clamp=True)
    return n.done(n.bsdf(col, rg, normal=n.bump(h, 0.42, 0.0008, n.bump(n.noise(c0, 6.0, 3, 0.5), 0.14, 0.006)), Specular_IOR_Level=0.42))


@once
def floorcloth(a=(0.250, 0.225, 0.165), b=(0.034, 0.029, 0.024), tile=0.23):
    """
    Sailcloth painted in checks, as captains had on the cabin deck: dull, the paint gone from the threads along the way from
    the door to his chair and under his feet, broken at the ridges of the cloth, and dirty along the seams.
    """
    n = N("floorcloth")
    c = n.coords()
    x, y, _ = n.sep(c)
    ck = n.node("ShaderNodeTexChecker")
    n.put(ck.inputs["Vector"], n.vmath("ADD", n.map(c, (1, 1, 0), rot=(0, 0, math.pi / 4)), n.comb(0.013, 0.021, 0.5)))
    n.put(ck.inputs["Scale"], 1 / tile)
    n.put(ck.inputs["Color1"], (*a, 1))
    n.put(ck.inputs["Color2"], (*b, 1))
    fine = n.noise(c, 55.0, 6, 0.7)
    mott = n.noise(c, 9.0, 5, 0.6)
    weave = n.math("MULTIPLY", n.wave(c, 420, 0.3, 1, 3, "X"), n.wave(c, 420, 0.3, 1, 3, "Y"))
    # Trodden: from the door in the forward bulkhead to the chair, and all about the chair.
    def near(px, py, qx, qy, wide):
        dx, dy = qx - px, qy - py
        L = dx * dx + dy * dy or 1e-9
        t = n.math("DIVIDE", n.math("ADD", n.math("MULTIPLY", n.math("SUBTRACT", x, px), dx), n.math("MULTIPLY", n.math("SUBTRACT", y, py), dy)), L)
        t = n.math("MINIMUM", n.math("MAXIMUM", t, 0.0), 1.0)
        ex, ey = n.math("SUBTRACT", x, n.math("ADD", px, n.math("MULTIPLY", t, dx))), n.math("SUBTRACT", y, n.math("ADD", py, n.math("MULTIPLY", t, dy)))
        return n.rng(n.math("SQRT", n.math("ADD", n.math("MULTIPLY", ex, ex), n.math("MULTIPLY", ey, ey))), 0.05, wide, 1.0, 0.0, True)
    trod = n.math("MAXIMUM", near(0.75, 0.0, 0.62, 1.0, 0.42), n.math("MAXIMUM", near(-0.05, 0.55, 0.10, 0.75, 0.50), n.math("MULTIPLY", near(0.62, 1.0, 0.75, 1.75, 0.34), 0.8)))
    bare = n.rng(n.math("ADD", n.math("MULTIPLY", trod, 0.60), n.math("ADD", n.math("MULTIPLY", fine, 0.55), n.math("MULTIPLY", weave, 0.10))), 0.56, 0.80, 0.0, 0.88, True)
    col = n.mix(bare, ck.outputs[0], (0.150, 0.118, 0.078))
    col = n.mix(n.rng(mott, 0.35, 0.75, 0.0, 0.22), col, (0.06, 0.047, 0.032))
    seam = n.rng(n.math("ABSOLUTE", n.math("SUBTRACT", x, 0.449)), 0.0, 0.0022, 0.85, 0.0)
    col = n.mix(seam, col, (0.015, 0.012, 0.009))
    col = n.mix(n.math("MULTIPLY", n.rng(_grime(n, 0.10), 0.35, 0.95), 0.75), col, (0.02, 0.015, 0.01))
    return n.done(n.bsdf(col, n.rng(bare, 0.0, 1.0, 0.66, 0.92), normal=n.bump(n.math("ADD", n.math("MULTIPLY", weave, 0.6), n.math("MULTIPLY", fine, 0.4)), 0.35, 0.0011), Specular_IOR_Level=0.25))


@once
def tin(rust=0.3, bright=0.5):
    """Tinned iron, dulled and spotted, as a ship's lantern was made of."""
    n = N("tin")
    c = n.coords()
    a = n.noise(c, 32, 7, 0.7)
    b = n.noise(c, 7, 4, 0.6)
    col = n.mix(n.rng(a, 0.35, 0.7), (0.34 * bright * 2, 0.33 * bright * 2, 0.31 * bright * 2), (0.10, 0.095, 0.085))
    t = n.math("MULTIPLY", n.rng(a, 0.54, 0.64), n.rng(b, 0.4, 0.6))
    col = n.mix(n.math("MULTIPLY", t, rust * 2, clamp=True), col, (0.13, 0.05, 0.018))
    return n.done(n.bsdf(col, n.rng(a, 0.3, 0.7, 0.34, 0.62), n.rng(t, 0, 1, 0.92, 0.1), normal=n.bump(a, 0.25, 0.0008)))


@once
def oldbrass(bright=0.7):
    """Brass cleaned every day by the same hand: bright where it can be reached, brown and green in the hollows."""
    n = N("oldbrass")
    c = n.coords()
    g = _grime(n, 0.012, 8)
    a = n.noise(c, 45, 6, 0.65)
    b = n.noise(c, 260, 3, 0.6)
    t = n.rng(n.math("ADD", g, n.math("MULTIPLY", n.math("SUBTRACT", a, 0.5), 0.7)), 0.30, 0.85)
    col = n.mix(t, (0.80 * bright, 0.54 * bright, 0.21 * bright), (0.075, 0.045, 0.018))
    rg = n.math("ADD", n.rng(a, 0.3, 0.7, 0.20, 0.36), n.math("ADD", n.math("MULTIPLY", t, 0.3), n.math("MULTIPLY", n.math("SUBTRACT", b, 0.5), 0.10)))
    return n.done(n.bsdf(col, rg, 1.0, normal=n.bump(n.math("ADD", n.math("MULTIPLY", a, 0.5), n.math("MULTIPLY", b, 0.2)), 0.10, 0.0005)))


def probe_name(room, m):
    """The one name of the light at one place in a room, for every picture of anybody there. The same in ../unreal/sitting.py."""
    return "probe-%s-%d-%d-%d" % (room, *(round(100 * v) for v in (*m["him"][:2], m.get("face", 1.25)))) + m.get("probe", "")      # a shot says "probe" where the lamps are hung otherwise than in another taken at that place


def still_views(room):
    """The cameras of the stills taken in this room (../shots.json): the same that ../unreal/sitting.py photographs the man by."""
    import json, os
    out = {}
    for n, s in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "shots.json"))).items():
        if s["room"] == room:
            out[n] = {"at": tuple(s["eye"]), "look": tuple(s["at"]), "lens": 36 / (2 * math.tan(math.radians(s["fov"] / 2)) * 16 / 9), "size": tuple(s.get("size", (2560, 1440))), **({"stop": s["stop"]} if "stop" in s else {})}
            for m in s.get("men", [s]):                             # all the light that comes to where his face is, every way round: he is lit by it in the studio (../unreal/sitting.py)
                if "him" in m: out[probe_name(room, {**s, **m})] = {"at": (m["him"][0], m["him"][1], m.get("face", 1.25)), "pano": (-180, 180, -90, 90), "size": (512, 256), "probe": True, "bend": (m.get("bend", 0), m.get("turn", s.get("turn", 0)))}
    return out

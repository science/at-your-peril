"""
An upper back room of the Fountain at Plymouth Dock, February 1797 (docs/design/scenes-in-pictures.md): the window over the
harbour, the wall it stands in, and what is always in the room. X is to the captain's right (north), Y is away from him, out
of the window (west), Z is up from the floor, in metres. He sits with his eyes at (0, 0, 1.20).

Outside the glass nothing is drawn: the page puts the harbour there. The window is of three lights, the middle one wide, as a
builder of the 1790s put in for a view; two rows of panes in the lower sash and one in the upper, so that no bar lies along
the horizon as it is seen from the chair.
"""
import math

import bpy
import bmesh
from mathutils import Matrix, Vector, noise as mnoise

from kit import *  # noqa: F403
from kit import _grime
from room import framed

X0, X1, Z0, Z1 = -1.35, 1.05, 0.86, 2.25     # the opening
WALL, GLASS = 2.00, 2.20                     # the room's face of the wall, and the glass
LEFT, RIGHT, BACK, CEIL = -1.75, 2.30, -1.80, 2.42
DADO = 0.86
TABLE = 0.74
TX0, TX1, TY0, TY1 = -0.98, 0.17, 0.36, 1.38

WHITE = (0.60, 0.565, 0.47)
DRAB = (0.165, 0.137, 0.088)
OAK_D, OAK_L = (0.034, 0.016, 0.0075), (0.165, 0.086, 0.040)
TOP_D, TOP_L = (0.070, 0.031, 0.012), (0.34, 0.175, 0.074)
ELM_D, ELM_L = (0.075, 0.040, 0.018), (0.26, 0.150, 0.072)


# ---------------------------------------------------------------- what it is made of


@once
def plaster(color=(0.50, 0.42, 0.29), smoke=0.6):
    """
    Lime plaster laid by hand and coloured with distemper, many coats: hollows and trowel marks that a low light finds, the
    colour rubbed off at shoulder height, brown runs of damp, smoke gathering toward the ceiling, cracks, and here and there a
    piece gone to the brown coat under it. Written in the room's own coordinates.
    """
    n = N("plaster")
    c = n.coords()
    _, _, z = n.sep(c)
    broad = n.noise(c, 1.1, 5, 0.6)
    mott = n.noise(n.vmath("ADD", c, n.comb(5.1, 2.2, 9.7)), 4.2, 7, 0.66)
    fine = n.noise(c, 55.0, 5, 0.65)
    trowel = n.noise(n.map(c, (7.0, 7.0, 2.6), rot=(0.5, 0.0, 0.6)), 1.0, 4, 0.55, 0.8)
    k = n.math("MULTIPLY", n.rng(broad, 0.30, 0.72, 1.10, 0.68), n.rng(mott, 0.30, 0.72, 1.08, 0.76))
    col = n.mix(1.0, color, n.comb(k, n.math("MULTIPLY", k, n.rng(mott, 0.3, 0.7, 1.0, 0.965)), n.math("MULTIPLY", k, n.rng(mott, 0.3, 0.7, 1.0, 0.90))), "MULTIPLY")
    # An older, paler coat where backs and shoulders have rubbed.
    rub = n.math("MULTIPLY", n.rng(n.noise(c, 2.7, 7, 0.68), 0.55, 0.63, 0, 1, True), n.math("MULTIPLY", n.rng(z, 0.85, 1.15), n.rng(z, 1.45, 1.85, 1.0, 0.0)))
    col = n.mix(n.math("MULTIPLY", rub, 0.72), col, (0.60, 0.545, 0.435))
    run = n.noise(n.map(c, (7.0, 7.0, 0.55)), 1.0, 5, 0.62)
    col = n.mix(n.math("MULTIPLY", n.rng(run, 0.53, 0.72), 0.62), col, (0.17, 0.110, 0.055))
    up = n.rng(n.math("ADD", z, n.math("MULTIPLY", n.math("SUBTRACT", broad, 0.5), 1.3)), 1.55, 2.60, 0.0, 1.0, True)
    col = n.mix(n.math("MULTIPLY", up, smoke), col, (0.085, 0.060, 0.036))
    gr = n.rng(n.math("ADD", _grime(n, 0.16), n.math("MULTIPLY", n.math("SUBTRACT", mott, 0.5), 0.6)), 0.30, 0.95)
    col = n.mix(n.math("MULTIPLY", gr, 0.62), col, (0.060, 0.043, 0.028))
    # Cracks: the edges of great uneven cells, and only where the wall has moved.
    cw = n.noise(c, 3.0, 4, 0.6, color=True)
    sc = n.node("ShaderNodeVectorMath", operation="SCALE")
    n.put(sc.inputs[0], cw)
    sc.inputs["Scale"].default_value = 0.42
    cell = n.voronoi(n.vmath("ADD", c, sc.outputs[0]), 1.5, "DISTANCE_TO_EDGE")
    crack = n.math("MULTIPLY", n.rng(cell, 0.0, 0.0034, 1.0, 0.0), n.rng(n.noise(c, 1.6, 3, 0.6), 0.50, 0.60))
    lost = n.math("MULTIPLY", n.rng(n.noise(c, 7.5, 8, 0.66), 0.625, 0.636), n.rng(broad, 0.47, 0.55))
    col = n.mix(lost, col, n.mix(fine, (0.20, 0.135, 0.078), (0.30, 0.215, 0.135)))
    col = n.mix(n.math("MULTIPLY", crack, 0.75), col, (0.055, 0.040, 0.026))
    h = n.math("SUBTRACT", n.math("ADD", n.math("MULTIPLY", trowel, 1.0), n.math("MULTIPLY", fine, 0.16)), n.math("ADD", n.math("MULTIPLY", crack, 0.5), n.math("MULTIPLY", lost, 0.9)))
    nm = n.bump(h, 0.85, 0.0055, n.bump(n.noise(c, 2.6, 4, 0.55), 0.55, 0.030))
    return n.done(n.bsdf(col, n.rng(mott, 0.3, 0.7, 0.86, 0.97), normal=nm, Specular_IOR_Level=0.2))


# ---------------------------------------------------------------- ways of building


def sheet_of(name, at, across, up, nu, nv, out, deep, mat, seed=0.0):
    """A piece of wall laid by hand: a rectangle from `at`, its hollows up to `deep` metres along `out`."""
    A, U, O = Vector(across), Vector(up), Vector(out)
    v, f = [], []
    for j in range(nv + 1):
        for i in range(nu + 1):
            p = Vector(at) + A * (i / nu) + U * (j / nv)
            q = p * 1.0
            h = 0.65 * mnoise.noise(q * 1.6 + Vector((seed, 0, 0))) + 0.35 * mnoise.noise(q * 5.0 + Vector((0, seed, 3)))
            v.append(p + O * deep * h)
    for j in range(nv):
        for i in range(nu):
            a = j * (nu + 1) + i
            f.append((a, a + 1, a + nu + 2, a + nu + 1))
    return mesh(name, v, f, mat, True)


def run_of(name, profile, a, b, out, mat):
    """A moulding: `profile` as (out from the wall, up) pairs, run from `a` to `b`; `out` is the way it stands from the wall."""
    A, B, O = Vector(a), Vector(b), Vector(out)
    n = len(profile)
    v = [P + O * d + Vector((0, 0, z)) for P in (A, B) for d, z in profile]
    f = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)] + [tuple(range(n)), tuple(reversed(range(n, 2 * n)))]
    o = mesh(name, v, f, mat)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(o.data)
    bm.free()
    return bevel(o, 0.0016, 2, 0.35)


def cut_out(name, pts, thick, mat, rounds=3, bev=0.004):
    """A board sawn to an outline in its own X-Z plane, `thick` along Y; the outline's corners are eased `rounds` times, but for those marked sharp."""
    p = [(q[0], q[1], len(q) > 2) for q in pts]
    for _ in range(rounds):
        o = []
        for i, a in enumerate(p):
            b = p[(i + 1) % len(p)]
            if a[2]:
                o.append(a)
            else:
                o.append((a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, False))
            if not b[2]:
                o.append((a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, False))
        p = o
    bm = bmesh.new()
    vs = [bm.verts.new((x, -thick / 2, z)) for x, z, _ in p]
    fc = bm.faces.new(vs)
    ex = bmesh.ops.extrude_face_region(bm, geom=[fc])
    bmesh.ops.translate(bm, vec=(0, thick, 0), verts=[g for g in ex["geom"] if isinstance(g, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(mat)
    return bevel(link(bpy.data.objects.new(name, me)), bev, 3, 0.5)


# ---------------------------------------------------------------- the room


def walls():
    pl = plaster()
    W, y = (0, -1, 0), WALL
    # Round the window, and above it.
    ox0, ox1, top = X0 - 0.10, X1 + 0.10, Z1 + 0.05
    sheet_of("wall", (LEFT, y, 0), (ox0 - LEFT, 0, 0), (0, 0, CEIL), 24, 80, W, 0.018, pl, 1)
    sheet_of("wall", (ox1, y, 0), (RIGHT - ox1, 0, 0), (0, 0, CEIL), 60, 90, W, 0.024, pl, 1)
    sheet_of("wall", (ox0, y, top), (ox1 - ox0, 0, 0), (0, 0, CEIL - top), 90, 10, W, 0.018, pl, 1)
    sheet_of("wall", (LEFT, BACK, 0), (0, WALL - BACK, 0), (0, 0, CEIL), 110, 80, (1, 0, 0), 0.026, pl, 2)
    sheet_of("wall", (RIGHT, WALL, 0), (0, BACK - WALL, 0), (0, 0, CEIL), 110, 80, (-1, 0, 0), 0.026, pl, 3)
    sheet_of("wall", (RIGHT, BACK, 0), (LEFT - RIGHT, 0, 0), (0, 0, CEIL), 60, 40, (0, 1, 0), 0.010, pl, 4)
    sheet_of("ceiling", (LEFT, BACK, CEIL), (RIGHT - LEFT, 0, 0), (0, WALL - BACK, 0), 110, 110, (0, 0, -1), 0.016, plaster((0.55, 0.50, 0.40), 0.75), 5)
    bm = timber((0.030, 0.017, 0.009), (0.115, 0.066, 0.034), "X", 48.0, 0.72, wear=0.35, dirt=0.7, var=0.2, knots=0.7)
    b = box("beam", (RIGHT - LEFT + 0.1, 0.26, 0.24), ((LEFT + RIGHT) / 2, 1.60, CEIL - 0.075), mat=bm, bev=0.022, seg=3)
    rough(b, 40, 0.006)
    # Outside: nothing lets in light but the window.
    dark = plain((0.02, 0.02, 0.02), 0.9)
    for size, at in (((0.3, 6, 4), (LEFT - 0.2, 0.2, 1.2)), ((0.3, 6, 4), (RIGHT + 0.2, 0.2, 1.2)), ((9, 6, 0.2), (0, 0, CEIL + 0.14)), ((9, 0.2, 4), (0, BACK - 0.14, 1.2))):
        box("shell", size, at, mat=dark, bev=0)


def rough(o, cuts, deep):
    """Hewn, and not planed: the faces cut up and moved a little."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if e.calc_length() > 1.0], cuts=cuts, use_grid_fill=True)
    for v in bm.verts:
        v.co += Vector((0, mnoise.noise(v.co * 3.1), mnoise.noise(v.co * 2.7 + Vector((4, 4, 4))))) * deep
    bm.to_mesh(o.data)
    bm.free()
    return o


def floor():
    """Broad oak boards run toward the window, worn hollow in the ways men walk, nailed at each joist."""
    mt = timber((0.050, 0.030, 0.017), (0.215, 0.140, 0.080), "Y", 42.0, 0.80, wear=0.75, dirt=0.95, var=0.45, knots=0.7, grey=0.62, pore=0.8, spec=0.14, use=0.55)
    nail = iron(0.7)
    x, boards = LEFT - 0.05, []
    while x < RIGHT:
        w = R.uniform(0.19, 0.31)
        cut = R.uniform(-0.6, 1.6)
        for y0, y1 in ((BACK, cut), (cut, WALL + 0.05)):
            if y1 - y0 < 0.05:
                continue
            boards.append(box("board", (w - 0.0035, y1 - y0 - 0.002, 0.03), (x + w / 2, (y0 + y1) / 2, -0.015 + jit(0.0016)), mat=mt, bev=0.0035, turn=0.0018, seg=3))
        for y in (0.42, 1.06, 1.70):
            for dx in (0.03, w - 0.03):
                lathe("nail", [(0.0048, 0.0), (0.0042, 0.0007), (0.0, 0.0009)], at=(x + dx + jit(0.004), y + jit(0.012), jit(0.0004)), mat=nail, seg=10)
        x += w
    box("under", (6, 5, 0.05), (0, 0, -0.10), mat=plain((0.01, 0.008, 0.006), 0.9), bev=0)
    return join(boards, "floor")


def dado():
    """Upright deal boards with a bead at each joint, painted drab so long ago that it is brown; a skirting and a moulded rail."""
    pz = oldpaint(DRAB, (0.075, 0.045, 0.022), "Z", 0.44, 0.9, 0.75, flake=0.30)
    px = oldpaint(DRAB, (0.075, 0.045, 0.022), "X", 0.42, 0.95, 0.75, flake=0.32)
    py = oldpaint(DRAB, (0.075, 0.045, 0.022), "Y", 0.42, 0.95, 0.75, flake=0.32)
    out = []

    def boards(length, place):
        s = 0.0
        while s < length - 0.02:
            w = min(R.uniform(0.135, 0.185), length - s)
            for o in (box("dado", (w - 0.0012, 0.018, DADO), (0, 0, DADO / 2), mat=pz, bev=0.0030, turn=0.0012, seg=3), curve("bead", [(w / 2 - 0.007, -0.0090, 0.10), (w / 2 - 0.007, -0.0090, DADO - 0.01)], 0.0042, pz, res=3)):
                place(o, s + w / 2)
                out.append(o)
            s += w

    def ahead(o, s):
        o.location.x += LEFT + s
        o.location.y += WALL - 0.012

    def right(o, s):
        o.rotation_euler.z += -math.pi / 2
        o.location.y += WALL - s
        o.location.x += RIGHT - 0.012

    def left(o, s):
        o.rotation_euler.z += math.pi / 2
        o.location.y += WALL - s
        o.location.x += LEFT + 0.012

    boards(RIGHT - LEFT, ahead)
    boards(2.6, right)
    boards(2.6, left)
    base = [(0.0, 0.0), (0.026, 0.0), (0.026, 0.105), (0.022, 0.118), (0.014, 0.126), (0.012, 0.135), (0.0, 0.135)]
    rail = [(0.0, -0.045), (0.010, -0.045), (0.013, -0.030), (0.022, -0.020), (0.030, -0.014), (0.036, -0.004), (0.036, 0.008), (0.030, 0.014), (0.0, 0.016)]
    for prof, z in ((base, 0.0), (rail, DADO)):
        s = 0.020
        if prof is base:
            out.append(run_of("skirting", prof, (LEFT, WALL - s, z), (RIGHT, WALL - s, z), (0, -1, 0), px))
        else:
            out.append(run_of("rail", prof, (LEFT, WALL - s, z), (X0 - 0.21, WALL - s, z), (0, -1, 0), px))
            out.append(run_of("rail", prof, (X1 + 0.21, WALL - s, z), (RIGHT, WALL - s, z), (0, -1, 0), px))
        out.append(run_of("side", prof, (RIGHT - s, WALL, z), (RIGHT - s, -0.6, z), (-1, 0, 0), py))
        out.append(run_of("side", prof, (LEFT + s, WALL, z), (LEFT + s, -0.6, z), (1, 0, 0), py))
    return out


def window():
    """The window: a frame of three lights, their sashes and bars, shutters folded into the reveals, and a deep sill."""
    pz = oldpaint(WHITE, (0.20, 0.13, 0.07), "Z", 0.50, 1.0, 0.95, flake=0.46)
    px = oldpaint(WHITE, (0.20, 0.13, 0.07), "X", 0.50, 1.0, 0.95, flake=0.46)
    fr = []
    f0, f1, zb, zt = X0, X1, 0.885, Z1
    yf = GLASS - 0.005
    MUL = 0.095
    side = 0.505
    lights = [(f0 + 0.045, f0 + 0.045 + side), (f0 + 0.045 + side + MUL, f1 - 0.045 - side - MUL), (f1 - 0.045 - side, f1 - 0.045)]
    for x in (f0 + 0.0225, f1 - 0.0225):
        fr.append(box("jamb", (0.047, 0.125, zt - zb), (x, yf, (zb + zt) / 2), mat=pz, bev=0.004))
    for x in (lights[0][1] + MUL / 2, lights[1][1] + MUL / 2):
        fr.append(box("mullion", (MUL, 0.125, zt - zb), (x, yf, (zb + zt) / 2), mat=pz, bev=0.007, seg=3))
        fr.append(box("reed", (MUL * 0.42, 0.016, zt - zb), (x, yf - 0.066, (zb + zt) / 2), mat=pz, bev=0.006, seg=4))
    fr.append(box("head", (f1 - f0, 0.125, 0.05), ((f0 + f1) / 2, yf, zt - 0.025), mat=px, bev=0.004))
    fr.append(box("foot", (f1 - f0, 0.135, 0.035), ((f0 + f1) / 2, yf, zb + 0.012), mat=px, bev=0.004))
    meet = 1.775
    for (a, b), cols in zip(lights, (2, 4, 2)):
        for low in (True, False):
            y = yf - 0.024 if low else yf + 0.016
            z0, z1 = (zb + 0.028, meet + 0.016) if low else (meet - 0.016, zt - 0.048)
            st, tr, br = 0.036, (0.032 if low else 0.042), (0.064 if low else 0.032)
            # Not quite square any longer: each sash has dropped a little in its own way.
            sag = jit(0.0015)
            for x in (a + st / 2, b - st / 2):
                fr.append(box("stile", (st, 0.036, z1 - z0), (x, y, (z0 + z1) / 2 + sag), mat=pz, bev=0.0035, turn=0.0008))
            fr.append(box("rail", (b - a - 2 * st + 0.001, 0.0355, tr), ((a + b) / 2, y, z1 - tr / 2 + sag), mat=px, bev=0.0035, turn=0.0008))
            fr.append(box("rail", (b - a - 2 * st + 0.001, 0.0355, br), ((a + b) / 2, y, z0 + br / 2 + sag), mat=px, bev=0.0035, turn=0.0008))
            gx0, gx1, gz0, gz1 = a + st, b - st, z0 + br, z1 - tr
            rows = 2 if low else 1
            for k in range(1, cols):
                x = gx0 + (gx1 - gx0) * k / cols
                fr.append(box("bar", (0.0165, 0.034, gz1 - gz0 + 0.002), (x + jit(0.0006), y, (gz0 + gz1) / 2 + sag), mat=pz, bev=0.0062, turn=0.0007, seg=3))
            for k in range(1, rows):
                z = gz0 + (gz1 - gz0) * k / rows
                for i in range(cols):
                    u0, u1 = (gx0 + (gx1 - gx0) * q / cols for q in (i, i + 1))
                    fr.append(box("bar", (u1 - u0 + 0.004, 0.0335, 0.0165), ((u0 + u1) / 2, y, z + sag + jit(0.0006)), mat=px, bev=0.0062, turn=0.0007, seg=3))
    br = oldbrass(0.55)
    # The fasteners on the meeting rails, and two finger lifts.
    for a, b in lights:
        x = (a + b) / 2 + (0.0 if b - a < 0.6 else 0.004)
        fr.append(box("fast", (0.052, 0.020, 0.005), (x, yf - 0.030, meet + 0.0185), mat=br, bev=0.0015))
        fr.append(lathe("knob", [(0.0, 0.020), (0.0055, 0.018), (0.0068, 0.013), (0.0050, 0.008), (0.0032, 0.004), (0.0050, 0.0)], at=(x + 0.017, yf - 0.036, meet + 0.0205), mat=br, seg=24))
        fr.append(box("arm", (0.040, 0.007, 0.004), (x, yf - 0.034, meet + 0.0232), rot=(0, 0, -0.35), mat=br, bev=0.0012))
    # The panes themselves are the page's: what is on them would hide what is beyond.
    w = join(fr, "sashes")
    # The reveals: a shutter folded into each, its panels showing; and a board over.
    L = math.hypot(0.09, 0.15)
    for s, x in ((1, X0), (-1, X1)):
        st, pn = framed("shutter", 0.0, L, 0.0, Z1 - Z0 + 0.02, [], [0.52, 1.02], pz, stile=0.034, thick=0.028)
        g = group([join(st + pn, "shutter")], name="shutters")
        a = math.atan2(0.15, 0.09)
        g.location = (x - 0.09, WALL - 0.020, Z0 + 0.01) if s > 0 else (x, WALL + 0.13, Z0 + 0.01)
        g.rotation_euler.z = a if s > 0 else -a
        box("ring", (0.012, 0.004, 0.030), (x - s * 0.040, WALL + 0.052, 1.32), rot=(0, 0, s * a), mat=br, bev=0.0015)
    box("soffit", (X1 - X0 + 0.20, 0.19, 0.02), ((X0 + X1) / 2, WALL + 0.055, Z1 + 0.012), mat=px, bev=0.003)
    # The architrave: a flat, with a stouter moulding round its outside.
    tr = []
    for x in (X0 - 0.145, X1 + 0.145):
        s = 1 if x > 0 else -1
        tr.append(box("trim", (0.10, 0.022, Z1 - Z0 + 0.12), (x, WALL - 0.012, (Z0 + Z1) / 2 + 0.06), mat=pz, bev=0.004, seg=3))
        tr.append(box("trim", (0.026, 0.040, Z1 - Z0 + 0.15), (x + s * 0.048, WALL - 0.020, (Z0 + Z1) / 2 + 0.075), mat=pz, bev=0.009, seg=5))
        tr.append(box("trim", (0.012, 0.030, Z1 - Z0 + 0.05), (x - s * 0.050, WALL - 0.014, (Z0 + Z1) / 2 + 0.03), mat=pz, bev=0.005, seg=4))
    tr.append(box("trim", (X1 - X0 + 0.40, 0.022, 0.10), ((X0 + X1) / 2, WALL - 0.0125, Z1 + 0.075), mat=px, bev=0.004))
    tr.append(box("trim", (X1 - X0 + 0.42, 0.040, 0.026), ((X0 + X1) / 2, WALL - 0.0205, Z1 + 0.125), mat=px, bev=0.009, seg=5))
    join(tr, "architrave")
    sill = box("sill", (X1 - X0 + 0.44, 0.262, 0.036), ((X0 + X1) / 2, WALL + 0.010, 0.878), mat=oldpaint(WHITE, (0.20, 0.13, 0.07), "X", 0.46, 1.0, 0.85, flake=0.50), bev=0.011, seg=5)
    box("apron", (X1 - X0 + 0.36, 0.018, 0.055), ((X0 + X1) / 2, WALL - 0.032, 0.835), mat=px, bev=0.006, seg=3)
    sill["id"] = "window"
    # The wall's outer face: rubble and lime, a slate sill weathered to the sky.
    st = plaster((0.33, 0.30, 0.25), 0.0)
    for size, at in (((6, 0.17, 1.62), (0, 2.345, 0.05)), ((6, 0.17, 1.2), (0, 2.345, Z1 + 0.59)), ((2.6, 0.17, 1.5), (X0 - 1.315, 2.345, 1.555)), ((2.6, 0.17, 1.5), (X1 + 1.315, 2.345, 1.555))):
        box("outer", size, at, mat=st, bev=0.012, seg=3)
    # And what fills the wall between its two faces, round the window.
    pk = plain((0.16, 0.13, 0.09), 0.9)
    for size, at in (((6, 0.24, 0.84), (0, 2.14, 0.42)), ((6, 0.24, 0.6), (0, 2.14, Z1 + 0.33)), ((2.6, 0.24, 1.6), (X0 - 1.42, 2.14, 1.6)), ((2.6, 0.24, 1.6), (X1 + 1.42, 2.14, 1.6))):
        box("fill", size, at, mat=pk, bev=0)
    return w


# ---------------------------------------------------------------- what stands in it


def table():
    """An old oak table that has stood in the window as long as the house: four thick planks clamped at the ends, square legs, a rail for the feet."""
    top_m = timber(TOP_D, TOP_L, "X", 40.0, 0.62, spec=0.16, use=1.0, wear=0.95, var=0.24, dirt=0.85, stains=1.0, pore=0.9, knots=0.5)
    end_m = timber(TOP_D, TOP_L, "Y", 40.0, 0.62, spec=0.16, use=1.0, wear=0.95, var=0.24, dirt=0.85, pore=0.9)
    leg_m = timber(OAK_D, tuple(q * 0.8 for q in OAK_L), "Z", 46.0, 0.50, wear=0.8, dirt=0.8, pore=0.8)
    rl_m = timber(OAK_D, tuple(q * 0.8 for q in OAK_L), "X", 46.0, 0.50, wear=0.8, dirt=0.8, pore=0.8)
    out, y, w = [], TY0, TY1 - TY0
    for d in (0.27, 0.235, 0.285, w - 0.79):
        out.append(box("plank", (TX1 - TX0 - 0.17, d - 0.0014, 0.038), ((TX0 + TX1) / 2, y + d / 2, TABLE - 0.019 + jit(0.0004)), mat=top_m, bev=0.0042, turn=0.0012, seg=3))
        rough(out[-1], 22, 0.0011)
        y += d
    for x in (TX0 + 0.042, TX1 - 0.042):
        out.append(box("clamp", (0.084, w + 0.006, 0.0385), (x, (TY0 + TY1) / 2, TABLE - 0.0192), mat=end_m, bev=0.006, turn=0.001, seg=4))
        rough(out[-1], 22, 0.0012)
    top = join(out, "tabletop")
    u = []
    for x in (TX0 + 0.13, TX1 - 0.13):
        for yy in (TY0 + 0.10, TY1 - 0.10):
            u.append(box("leg", (0.072, 0.072, TABLE - 0.038), (x, yy, (TABLE - 0.038) / 2), mat=leg_m, bev=0.007, turn=0.003, seg=3))
        u.append(box("rail", (0.026, w - 0.27, 0.105), (x, (TY0 + TY1) / 2, TABLE - 0.092), mat=end_m, bev=0.004))
        u.append(box("foot", (0.040, w - 0.27, 0.060), (x, (TY0 + TY1) / 2, 0.13), mat=end_m, bev=0.008, seg=3))
    for yy in (TY0 + 0.10, TY1 - 0.10):
        u.append(box("rail", (TX1 - TX0 - 0.33, 0.026, 0.105), ((TX0 + TX1) / 2, yy, TABLE - 0.092), mat=rl_m, bev=0.004))
    u.append(box("foot", (TX1 - TX0 - 0.30, 0.060, 0.040), ((TX0 + TX1) / 2, (TY0 + TY1) / 2, 0.145), mat=rl_m, bev=0.008, seg=3))
    return [top, join(u, "tableframe")]


def settle():
    """A high-backed oak settle along the south wall, its ends sawn to a curve and black with hands."""
    bz = timber((0.028, 0.0130, 0.0065), (0.140, 0.068, 0.031), "Z", 44.0, 0.40, wax=0.2, wear=0.85, dirt=0.8, var=0.28)
    by = timber((0.028, 0.0130, 0.0065), (0.140, 0.068, 0.031), "Y", 44.0, 0.38, wax=0.25, wear=0.95, dirt=0.8, var=0.25)
    y0, y1, D = 0.42, 1.80, 0.46
    x = LEFT + 0.045
    out = []
    prof = [(0.0, 0.0, 1), (0.0, 1.27, 1), (0.085, 1.285), (0.150, 1.235), (0.155, 1.06), (0.145, 0.90), (0.205, 0.80), (0.33, 0.755), (0.455, 0.750), (0.515, 0.700), (0.480, 0.625), (0.425, 0.560), (0.430, 0.44), (0.455, 0.25), (0.462, 0.0, 1), (0.36, 0.0, 1), (0.33, 0.085), (0.15, 0.085), (0.12, 0.0, 1)]
    for y in (y0, y1):
        e = cut_out("end", prof, 0.036, bz, 3, 0.005)
        e.location = (x, y, 0)
        out.append(e)
    s = y0 + 0.018
    while s < y1 - 0.03:
        w = min(R.uniform(0.17, 0.23), y1 - 0.018 - s)
        out.append(box("backboard", (0.018, w - 0.001, 1.18), (x + 0.045, s + w / 2, 0.665), rot=(0, -0.055, 0), mat=bz, bev=0.003, turn=0.0012))
        s += w
    out.append(box("toprail", (0.034, y1 - y0 - 0.034, 0.075), (x + 0.034, (y0 + y1) / 2, 1.215), mat=by, bev=0.008, seg=3))
    for d, xx in ((0.21, 0.165), (0.20, 0.372)):
        out.append(box("seat", (d - 0.001, y1 - y0 - 0.036, 0.028), (x + xx, (y0 + y1) / 2, 0.425), mat=by, bev=0.007, seg=4))
    out.append(box("front", (0.020, y1 - y0 - 0.036, 0.28), (x + 0.430, (y0 + y1) / 2, 0.270), mat=by, bev=0.003))
    o = join(out, "settle")
    o["id"] = "settle"
    return o


def chair(at, turn):
    """
    A hoop-backed Windsor, as the turners of High Wycombe were sending out by the waggon-load: a saddled elm seat, a bent yew
    hoop, plain tapering sticks, legs swelled a little in the middle and joined by an H of stretchers. It faces -Y as written.
    """
    seat_m = timber(ELM_D, ELM_L, "Y", 30.0, 0.34, wax=0.35, wear=0.95, dirt=0.75, var=0.1)
    st_m = wood((0.045, 0.019, 0.008), (0.150, 0.070, 0.030), "Z", 26.0, 0.32, 0.35, 0.6)
    H, W, D = 0.435, 0.225, 0.205
    v, f = [], []
    nr, na = 22, 96

    def edge(a):
        # A shield: broad and squared in front, narrower behind.
        c, s = math.cos(a), math.sin(a)
        k = (abs(c) ** 2.7 + abs(s) ** 2.7) ** (-1 / 2.7)
        return W * (1 - 0.14 * max(0, s)) * c * k, D * s * k

    def dish(x, y):
        r = min(1.0, math.hypot(x / W, y / D))
        d = 0.020 * (1 - r ** 3.2) * (0.75 + 0.45 * max(0, min(1, (y + 0.02) / 0.12)))
        ridge = 0.010 * math.exp(-(x / 0.030) ** 2) * max(0, min(1, (-y - 0.02) / 0.12))
        return -d + ridge

    rings = [(0.80, None), (0.97, 0.012), (1.0, 0.024), (0.995, 0.034), (0.975, 0.0395)] + [(k / nr, 0.040) for k in range(nr - 1, 0, -1)]
    for q, h in rings:
        for i in range(na):
            x, y = edge(2 * math.pi * i / na)
            x, y = x * q, y * q
            z = -0.004 if h is None else h + (dish(x, y) if h >= 0.0395 else 0)
            v.append((x, y, H - 0.040 + z))
    for j in range(len(rings) - 1):
        for i in range(na):
            a, b = j * na + i, j * na + (i + 1) % na
            f.append((a, b, b + na, a + na))
    f.append(tuple(reversed(range(na))))
    v.append((0, 0, H - 0.040 + 0.040 + dish(0, 0)))
    L = (len(rings) - 1) * na
    f += [(L + i, L + (i + 1) % na, len(v) - 1) for i in range(na)]
    out = [mesh("seat", v, f, seat_m, True)]
    # The hoop, raked back, its feet through the seat; the sticks stand under it.
    hoop, tall, rake = [], 0.505, 0.21
    for i in range(81):
        t = math.pi * i / 80
        x, z = 0.198 * math.copysign(abs(math.cos(t)) ** 0.62, math.cos(t)), tall * math.sin(t) ** 0.72
        q = min(1.0, z / 0.30)
        x *= 0.84 + 0.16 * q * q * (3 - 2 * q)
        hoop.append((x, 0.135 + 0.055 * (1 - (x / 0.2) ** 2) + z * rake + 0.03 * (z / tall) ** 2, H - 0.012 + z))
    out.append(curve("hoop", hoop, 0.0118, st_m, res=5, radii=[1.0 - 0.10 * math.sin(math.pi * i / 80) for i in range(81)]))
    for k in range(7):
        x = -0.132 + 0.264 * k / 6
        foot = Vector((x * 0.86, 0.128 + 0.048 * (1 - (x / 0.2) ** 2), H - 0.014))
        # Where the hoop is over this stick.
        top = min((Vector(p) for p in hoop[8:-8]), key=lambda p: abs(p.x - x * 1.16))
        top = Vector((x * 1.16, top.y, top.z))
        pts = [tuple(foot.lerp(top, i / 10)) for i in range(11)]
        out.append(curve("stick", pts, 0.0070, st_m, res=4, radii=[0.80, 0.95, 1.12, 1.18, 1.10, 1.0, 0.92, 0.85, 0.78, 0.72, 0.66]))
    legs = {}
    for sx in (-1, 1):
        for sy in (-1, 1):
            a = Vector((sx * 0.150, sy * 0.125 + 0.005, H - 0.030))
            b = Vector((sx * 0.215, sy * 0.195 + 0.012 * sy, 0.0))
            legs[sx, sy] = (a, b)
            pts = [tuple(a.lerp(b, i / 14)) for i in range(15)]
            out.append(curve("leg", pts, 0.0175, st_m, res=6, radii=[0.72, 0.80, 0.90, 1.0, 1.06, 1.08, 1.05, 1.0, 0.98, 1.0, 1.02, 0.98, 0.88, 0.76, 0.66]))
    mids = []
    for sx in (-1, 1):
        p, q = (legs[sx, sy][0].lerp(legs[sx, sy][1], 0.62) for sy in (-1, 1))
        mids.append(p.lerp(q, 0.5))
        out.append(curve("stretcher", [tuple(p.lerp(q, i / 8)) for i in range(9)], 0.0115, st_m, res=5, radii=[0.7, 0.85, 1.05, 1.25, 1.32, 1.25, 1.05, 0.85, 0.7]))
    out.append(curve("stretcher", [tuple(mids[0].lerp(mids[1], i / 8)) for i in range(9)], 0.0110, st_m, res=5, radii=[0.8, 0.85, 0.95, 1.1, 1.2, 1.1, 0.95, 0.85, 0.8]))
    g = group(out, (*at, 0.0), (0, 0, turn), "chair")
    g["id"] = "chair"
    return g

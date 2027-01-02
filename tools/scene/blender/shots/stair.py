"""
The turn of the stair in Mont Orgueil castle, Jersey, a December noon of 1796 (`places.stair` in ../../cards.json): steps in the thickness of the wall, as wide as one man and a half. We stand on them, below
somebody who has stopped at the turn; behind him they go up again to the right, into the dark. X is to our right, Y away from us, Z up from where he stands; metres. The one light comes in
from the left by a slit in five feet of wall, by his right side; the sun in it lies along that side of him, and the wall beyond him is bare stone, and dark. A rope for the hand hangs from rings along the right-hand wall, and is pulled out from it at HELD, where he has hold of it.
"""
import castle
import gun
import seated
from innroom import rough
from kit import *  # noqa: F403

GROUPS = ["sky", "sun"]
LEFT, RIGHT, BACK, NEAR, TOP = -0.78, 0.72, 3.75, -1.3, 2.75
IN0, IN1, OUT0, OUT1, SILL, HEAD, DEEP = 1.72, 2.62, 2.26, 2.44, 0.98, 2.16, 1.15      # the slit: its opening on the stair, along Y, and at the outer face
RISE, TREAD = 0.20, 0.30
HELD = (0.584, 2.221, 1.073)
VIEWS = {"stair": {"at": (0.15, -0.2, 1.35), "look": (0.0, 2.4, 1.35), "lens": 24, "size": (2560, 1440)}, **still_views("stair")}


def wall(name, a, b, c, d, seed, deep=0.030, mat=None):
    """Rubble between four corners, as many stones to a metre as in his room."""
    w, h = (Vector(b) - Vector(a)).length, (Vector(d) - Vector(a)).length; return castle.rubble(name, (a, b, c, d), max(8, int(w * 62)), max(8, int(h * 62)), deep, seed, mat)


def build(state, view):
    lime, bare = castle.limewash((0.62, 0.575, 0.48)), castle.granite((0.17, 0.145, 0.112), 0.95); L, O = LEFT, LEFT - DEEP
    for y0, y1, z0, z1, k in ((NEAR, IN0, -1.4, TOP, 1), (IN1, BACK, -1.4, TOP, 1), (IN0, IN1, -1.4, SILL, 1), (IN0, IN1, HEAD, TOP, 1)): wall("left", (L, y0, z0), (L, y1, z0), (L, y1, z1), (L, y0, z1), k, mat=lime)
    wall("jamb", (O, OUT1, SILL + 0.25), (L, IN1, SILL), (L, IN1, HEAD), (O, OUT1, HEAD - 0.16), 7, 0.012, lime); wall("jamb", (L, IN0, SILL), (O, OUT0, SILL + 0.25), (O, OUT0, HEAD - 0.16), (L, IN0, HEAD), 9, 0.012, lime)
    wall("slope", (L, IN0, SILL), (L, IN1, SILL), (O, OUT1, SILL + 0.25), (O, OUT0, SILL + 0.25), 5, 0.010, castle.granite()); wall("soffit", (O, OUT0, HEAD - 0.16), (O, OUT1, HEAD - 0.16), (L, IN1, HEAD), (L, IN0, HEAD), 3, 0.012, lime)
    for y, s in ((IN0, -1), (IN1, 1)):                                # dressed stones at the corners of the slit, limewashed with the rest and rubbed bare at the edge
        z = SILL - 0.02
        for k in range(6): h = (HEAD - SILL + 0.04) / 6; w = (0.27 if k % 2 else 0.17) + jit(0.03); rough(box("quoin", (0.18, w, h - 0.008), (L - 0.062 + jit(0.005), y + s * (w / 2 - 0.022), z + h / 2), mat=castle.granite((0.30, 0.265, 0.215)) if k % 3 else lime, bev=0.016, seg=3), 8, 0.007); z += h
    wall("back", (L, BACK, -0.4), (RIGHT + 2.4, BACK, -0.4), (RIGHT + 2.4, BACK, TOP + 1.6), (L, BACK, TOP + 1.6), 2, mat=lime)
    wall("right", (RIGHT, 2.72, -1.4), (RIGHT, NEAR, -1.4), (RIGHT, NEAR, TOP), (RIGHT, 2.72, TOP), 4, mat=bare); wall("pier", (RIGHT + 2.4, 2.72, -1.0), (RIGHT, 2.72, -1.0), (RIGHT, 2.72, TOP + 1.6), (RIGHT + 2.4, 2.72, TOP + 1.6), 6, mat=bare)
    step = castle.granite((0.21, 0.185, 0.155), 0.9)
    for k in range(7): rough(box("step", (RIGHT - LEFT + 0.1, TREAD + 0.03, RISE), ((LEFT + RIGHT) / 2, 1.95 - TREAD * (k + 0.5), -RISE * (k + 1.5) + 0.0), mat=step, bev=0.018, seg=3), 10, 0.008)
    rough(box("landing", (RIGHT - LEFT + 0.1, BACK - 1.95 + 0.1, 0.2), ((LEFT + RIGHT) / 2, (BACK + 1.95) / 2, -0.1), mat=step, bev=0.018, seg=3), 20, 0.008)
    for k in range(8): rough(box("step", (TREAD + 0.03, BACK - 2.62, RISE), (RIGHT - 0.35 + TREAD * (k + 0.5), (BACK + 2.72) / 2, RISE * (k + 0.5)), mat=step, bev=0.018, seg=3), 10, 0.008)
    box("vault", (RIGHT - LEFT + 0.2, BACK - NEAR, 0.1), ((LEFT + RIGHT) / 2, (BACK + NEAR) / 2, TOP + 0.03), mat=lime, bev=0); dark = plain((0.02, 0.02, 0.02), 0.9)
    for size, at in (((0.2, 6, 6), (RIGHT + 2.5, 2, 1.4)), ((5, 0.2, 6), (0.8, NEAR - 0.1, 0.5)), ((4, 2, 0.1), (RIGHT + 1.2, 3.2, TOP + 1.66)), ((0.1, 4.0, 5), (O - 0.06, OUT0 - 2.0, 1.4)), ((0.1, 4.0, 5), (O - 0.06, OUT1 + 2.0, 1.4)), ((0.1, 0.5, 2), (O - 0.06, (OUT0 + OUT1) / 2, SILL + 0.25 - 1.0)), ((0.1, 0.5, 2), (O - 0.06, (OUT0 + OUT1) / 2, HEAD - 0.16 + 1.0)), ((DEEP + 0.1, 6, 0.1), (L - DEEP / 2, 1.5, TOP + 0.05))): box("shell", size, at, mat=dark, bev=0)
    # The rope: from ring to ring up the wall, black with hands, and drawn out to where he holds it.
    ir, x = iron(0.6), RIGHT - 0.055; rings = [(x, y, 1.13 + (y - HELD[1]) * 0.62) for y in (-0.9, 0.75, 2.66)]; pts = []
    for (a, b) in ((rings[0], rings[1]), (rings[1], HELD), (HELD, rings[2])):
        for k in range(14): t = k / 14; sag = 0.10 * math.sin(math.pi * t) * (1 if a is rings[0] else 0.35); pts.append(tuple(a[j] * (1 - t) + b[j] * t - (sag if j == 2 else 0) for j in range(3)))
    gun.rope(pts + [rings[2]] + [(rings[2][0] - 0.01, rings[2][1] + 0.02, rings[2][2] - 0.10), (rings[2][0] - 0.005, rings[2][1] + 0.03, rings[2][2] - 0.26)], 0.0145, cloth((0.085, 0.060, 0.034), 260.0, 0.85, 0.25, 0.7))
    for q in rings: bpy.ops.mesh.primitive_torus_add(major_radius=0.034, minor_radius=0.006, location=q, rotation=(0.3, 0, 0)); o = bpy.context.object; o.data.materials.append(ir); box("staple", (0.07, 0.014, 0.014), (q[0] + 0.045, q[1], q[2] + 0.034), mat=ir, bev=0.003)
    c = ((OUT0 + OUT1) / 2, (SILL + HEAD) / 2 + 0.04); area("sky", (O - 3.0, c[0] + 0.3, c[1] + 1.2), (O, *c), (7.0, 5.0), 900.0, "sky")
    d = bpy.data.lights.new("sun", "SUN"); d.energy, d.angle = 5.0, 0.02; o = link(bpy.data.objects.new("sun", d)); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = Vector((0.95, -0.075, -0.13)).to_track_quat("-Z", "Y"); o.lightgroup, o.visible_camera = "sun", False
    seated.seat(state)
    return {}

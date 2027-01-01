"""
The surgeon's place below, on the night of the hurt (docs/design/night-pictures.md, `surgeon-below`): four sea chests pushed together in the space where her people sleep, planks and a doubled sail upon them, a
lantern hung over it from the beam, and hammocks and lying men in the dark all about. The table runs away from us along +Y; X is across her. Its deck is at nought, and the planks overhead are low: a man of six feet
stoops under the beams. The two surgeons are film figures (../../shots.json); with the state `plain`, or for the view `surgeon-plain`, plain ones (../folk.py) stand there, to try the light by or to paint over.
"""
import os

import numpy as np

import deck
import folk
import hurt
import props as P
import room
import seated
import week
from folk import person
from hurt import breton
from kit import *  # noqa: F403

GROUPS = ["lantern", "candle"]
VIEWS = {"surgeon-plain": {"at": (0.10, -0.42, 1.34), "look": (0.0, 2.0, 1.10), "lens": week.lens(32), "size": (3840, 2160)}, "cup-plain": {"at": (-0.05, 0.30, 0.86), "look": (0.20, 2.3, 0.79), "lens": week.lens(38), "size": (2048, 1152)}}
VIEWS.update(still_views("surgeon"))
BROWN = (0.080, 0.058, 0.038)                       # his own jacket, rolled under his head
TOP, OVER = 0.79, 1.80                              # how high the table and the planks overhead are


def sail(x0, x1, y0, y1):
    """The sail folded double on the planks and hanging a hand's breadth down both sides."""
    v, f, nx, ny = [], [], 60, 90
    for j in range(ny + 1):
        for i in range(nx + 1):
            a, b = i / nx * 2 - 1, j / ny; x = (x0 + x1) / 2 + a * ((x1 - x0) / 2 + 0.20); y = y0 - 0.03 + b * (y1 - y0 + 0.06); over = max(0, abs(x - (x0 + x1) / 2) - (x1 - x0) / 2); e = mnoise.noise((x * 4, y * 3, 1.0))
            v.append((x if over == 0 else (x0 + x1) / 2 + math.copysign((x1 - x0) / 2 + 0.018 + 0.030 * over + 0.02 * mnoise.noise((y * 7, a, 3)), a), y, TOP + 0.010 + 0.010 * e + 0.006 * abs(mnoise.noise((x * 9, y * 5, 4))) if over == 0 else TOP + 0.008 - over * (0.9 + 0.25 * mnoise.noise((y * 5, 2, a)))))
    for j in range(ny):
        for i in range(nx): q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
    o = mesh("sail", v, f, deck.canvas((0.47, 0.42, 0.33)), True); s = o.modifiers.new("t", "SOLIDIFY"); s.thickness = 0.005; return o


def chest(at, turn, seed):
    """A seaman's chest: wider below than above, with a rope becket at each end."""
    c = [(0.055, 0.075, 0.080), (0.090, 0.050, 0.028), (0.045, 0.060, 0.050), (0.075, 0.062, 0.045)][seed % 4]; m = oldpaint(c, (0.13, 0.08, 0.045), "X", 0.55, 0.7, 0.9); w, d, h = 0.92, 0.46, 0.46; o = box("chest", (w, d, h), (0, 0, h / 2), mat=m, bev=0.006)
    for q in o.data.vertices:
        if q.co.z > 0: q.co.x *= 0.94; q.co.y *= 0.88
    g = [o, box("lid", (w * 0.97, d * 0.93, 0.040), (0, 0, h + 0.020), mat=m, bev=0.008), box("lock", (0.06, 0.006, 0.07), (0, -d * 0.455, h - 0.05), mat=iron(0.4), bev=0.002)]
    for s in (-1, 1): g.append(curve("becket", [(s * w * 0.485, -0.09, h * 0.70), (s * (w * 0.485 + 0.045), 0, h * 0.60), (s * w * 0.485, 0.09, h * 0.70)], 0.013, cloth((0.20, 0.15, 0.085), 300.0, 0.95, 0.25, 0.5), res=5, kind="BEZIER"))
    return group(g, (*at, 0), (0, 0, turn), "chest")


def hammock(a, b, sag, seed, full=True):
    """A hammock slung from beam to beam with somebody in it, or empty and lashed flat."""
    a, b = Vector(a), Vector(b); d = b - a; side = Vector((-d.y, d.x, 0)).normalized(); v, f, nu, nv = [], [], 26, 60; m = deck.canvas((0.30, 0.27, 0.21))
    for j in range(nv + 1):
        t = 0.13 + 0.74 * j / nv; c = a + d * t; q = math.sin(math.pi * (t - 0.10) / 0.80) ** 0.55; wide = 0.10 + 0.42 * q; drop = sag * math.sin(math.pi * t); lump = 0.05 * mnoise.noise((t * 7, seed, 0))
        for i in range(nu + 1): u = i / nu * 2 - 1; arc = 1.35 * u; r = wide * 0.62; v.append(tuple(c + side * r * math.sin(arc) * (0.80 + 0.2 * full) + Vector((0, 0, -drop - (r * math.cos(arc) - r * 0.2) * (1.0 + lump) + 0.02 * mnoise.noise((t * 16, u * 3, seed))))))
    for j in range(nv):
        for i in range(nu): q = j * (nu + 1) + i; f.append((q, q + 1, q + nu + 2, q + nu + 1))
    mesh("hammock", v, f, m, True); hemp = cloth((0.20, 0.15, 0.085), 300.0, 0.95, 0.25, 0.5)
    for end, row in ((a, 0), (b, nv)):
        for i in range(0, nu + 1, 3): curve("clew", [tuple(end), v[row * (nu + 1) + i]], 0.0035, hemp, res=2)


def place(table=True):
    """Her planks, beams, posts and side, a floor that is wet, and what lies about; without the table, the part of the deck where those wait who have been seen to."""
    dark, floor = timber((0.045, 0.030, 0.019), (0.18, 0.120, 0.072), "X", 40.0, 0.6, wear=0.7, dirt=0.9, stains=0.6), timber((0.060, 0.043, 0.029), (0.230, 0.170, 0.110), "Y", 40.0, 0.5, wear=0.8, dirt=0.9, stains=0.8); white = oldpaint((0.40, 0.375, 0.31), (0.13, 0.08, 0.045), "Y", 0.6, 0.7, 0.95, smoke=0.6)
    out = []
    for k in range(-15, 16): out.append(box("floor", (0.196, 9.0, 0.04), (k * 0.2, 3.4, -0.02 + jit(0.001)), mat=floor, bev=0.002, seg=1))
    join(out, "floor"); out = []
    for k in range(-16, 17): out.append(box("overhead", (0.183, 9.0, 0.04), (k * 0.187, 3.4, OVER + 0.02 + jit(0.001)), mat=dark, bev=0.002, seg=1))
    join(out, "overhead")
    for y in (0.62, 1.98, 3.34, 4.70, 6.06): box("beam", (6.4, 0.185, 0.175), (0, y, OVER - 0.0875), mat=white if y < 1 else dark, bev=0.014, seg=3)
    for y in (3.30, 6.06): box("post", (0.14, 0.14, OVER - 0.17), (-0.02, y, (OVER - 0.17) / 2), mat=dark, bev=0.02, seg=3)
    for s in (-1, 1):
        for k in range(8): box("ceiling", (0.05, 9.0, 0.24), (s * (2.72 - 0.012 * (7 - k) ** 2), 3.4, 0.12 + k * 0.243), mat=dark, bev=0.004)
        for y in (0.9, 2.1, 3.3, 4.5, 5.7): box("rider", (0.14, 0.20, OVER), (s * 2.56, y, OVER / 2), mat=dark, bev=0.012)
    box("bulkhead", (6.0, 0.05, OVER), (0, 7.2, OVER / 2), mat=dark, bev=0)
    if not table: return
    # The four chests, two and two, planks along them, and the sail over all.
    for i, (x, y) in enumerate(((-0.13, 1.18), (0.13, 1.70), (-0.10, 2.20), (0.12, 2.70))): chest((x, y), 0.03 * (-1) ** i, i)
    raise_ = TOP - 0.03 - 0.50
    for y in (1.25, 2.55): box("batten", (0.86, 0.12, raise_), (0, y, 0.50 + raise_ / 2), mat=dark, bev=0.004)
    for x in (-0.27, 0.0, 0.27): box("plank", (0.255, 2.02, 0.030), (x, 1.92, TOP - 0.015), mat=floor, bev=0.003)
    sail(-0.40, 0.40, 0.93, 2.92)
    hammock((-2.3, 2.3, 1.62), (-1.35, 5.2, 1.62), 0.42, 1); hammock((1.45, 3.35, 1.62), (2.2, 6.1, 1.62), 0.42, 2); hammock((-0.95, 3.4, 1.62), (-0.45, 6.1, 1.62), 0.40, 3)


def things():
    """What they work with, at the near end of the table: a tin basin, a sponge, lint, rolls of linen, a bottle and a pair of scissors. No saw."""
    t, linen = P.tin(0.25, 0.5) if hasattr(P, "tin") else tin(0.25, 0.5), cloth((0.58, 0.55, 0.47), 700.0, 0.95, 0.2, 0.4)
    lathe("basin", [(0, 0.004), (0.090, 0.004), (0.150, 0.066), (0.168, 0.070), (0.168, 0.074), (0.148, 0.071), (0.088, 0.0), (0, 0)], at=(0.235, 1.10, TOP + 0.014), mat=t, seg=72); lathe("water", [(0, 0.044), (0.121, 0.044)], at=(0.235, 1.10, TOP + 0.014), mat=plain((0.16, 0.10, 0.075), 0.04), seg=48)
    for k, (x, y, a, r, l) in enumerate(((-0.26, 1.04, 0.3, 0.030, 0.10), (-0.19, 1.10, 1.2, 0.026, 0.11), (-0.33, 1.15, -0.4, 0.028, 0.09))): lathe("roll", [(0, 0), (r * 0.94, 0), (r, 0.004), (r, l - 0.004), (r * 0.94, l), (0, l)], at=(x, y, TOP + 0.014 + r), rot=(math.pi / 2, 0, a), mat=linen, seg=40, wobble=0.02)
    curve("tail", [(-0.24 + 0.012 * k, 1.03 - 0.022 * k + 0.004 * k * k * 0.3, TOP + 0.017 + 0.002 * math.sin(k)) for k in range(8)], 0.02, linen, res=2).scale.z = 0.98
    gl = glass((0.55, 0.66, 0.48), 0.05, 0.3); lathe("bottle", [(0, 0), (0.036, 0), (0.038, 0.01), (0.038, 0.11), (0.030, 0.135), (0.013, 0.155), (0.013, 0.19), (0.017, 0.192), (0.017, 0.20), (0, 0.20)], at=(-0.02, 1.04, TOP + 0.014), mat=plain((0.030, 0.045, 0.026), 0.10), seg=48); steel = metal((0.55, 0.55, 0.56), 0.28)
    for s in (-1, 1): curve("blade", [(-0.02, 1.20, TOP + 0.020), (0.045 + 0.012 * s, 1.235 + 0.02 * s, TOP + 0.020)], 0.0035, steel, radii=[1.2, 0.5], res=3); curve("bow", [(-0.055 + 0.016 * math.cos(q), 1.183 + 0.016 * s + 0.013 * math.sin(q), TOP + 0.020) for q in np.linspace(0, 6.28, 20)], 0.0028, steel, res=3)
    return gl


def people(plain_ones):
    """He who is being bound up, the eldest sister's arm with the candle, and those who wait."""
    linen = {"shirt": (0.44, 0.41, 0.34), "coat": (0.44, 0.41, 0.34), "breeches": (0.09, 0.075, 0.055)}
    e, q = person("AbbeTwo", {**folk.POSES["lies"], "arm_l": ((0.80, 0.20, -0.42), (0.55, 0.50, -0.30)), "arm_r": ((0.25, 0.15, -0.95), (-0.45, 0.40, -0.55)), "leg_l": ((0.10, 0.45, -0.85), (0.03, -0.40, -0.90)), "turn": 28, "nod": 12}, (0.06, 2.22), math.pi, TOP + 0.02, wear=("shirt", "breeches", "barefoot"), tone={**linen, "hair": (0.05, 0.03, 0.018)}, seed=1, laid="back"); hurt.blanket(e, 0.74, 0.80, 0.02, TOP + 0.02, (0.115, 0.10, 0.085), 3); lathe("pillow", [(0, -0.20), (0.06, -0.19), (0.085, -0.10), (0.09, 0), (0.085, 0.10), (0.06, 0.19), (0, 0.20)], at=(0.05, 1.36, TOP + 0.045), rot=(0, math.pi / 2, 0.1), mat=cloth(BROWN, 420.0, 0.95, 0.2, 0.6), seg=32, wobble=0.05).scale = (0.5, 1.0, 1.0)
    if plain_ones:
        s = {**folk.POSES["stoops"], "bend": 34, "nod": 20, "arm_l": ((0.10, 0.62, -0.75), (-0.10, 0.88, -0.10)), "arm_r": ((0.10, 0.62, -0.75), (-0.10, 0.88, -0.10))}; person("Penhallow", s, (-0.86, 2.02), hurt.face(1, 0.05), 0.0, wear=("shirt",), tone={**linen, "hair": (0.24, 0.17, 0.13), "breeches": (0.03, 0.03, 0.035)}, seed=2, tall=0.97); person("Armand", s, (0.88, 2.12), hurt.face(-1, -0.02), 0.0, wear=("shirt", "beard"), tone={**linen, "hair": (0.22, 0.062, 0.022), "breeches": (0.08, 0.06, 0.04)}, seed=3, tall=0.94)
    else:                                                                                   # the film figures are cut off at the hip: their legs, in the dark beside the table
        for x, y, way in ((-0.95, 2.02, 1), (0.97, 2.12, -1)):
            for s in (-1, 1): curve("leg", [(x, y + 0.105 * s, 0.88), (x + 0.03 * way, y + 0.12 * s, 0.48), (x - 0.02 * way, y + 0.13 * s, 0.06)], 0.085, cloth((0.035, 0.033, 0.034), 420.0, 0.95, 0.2, 0.6), radii=[1.15, 0.85, 0.62], res=6)
    _, q = person("Corlay", {"arm_l": ((0.15, 0.60, -0.70), (0.02, 0.80, 0.48)), "arm_r": ((0.10, 0.20, -0.95), (0.0, 0.5, -0.8)), "bend": 8}, (0.98, 0.62), hurt.face(-0.35, 1), 0.0, wear=("gown", "hat:coif"), tone={"gown": (0.075, 0.075, 0.080)}, seed=1, tall=0.95); h = q("middle_01_l"); wax_ = tallow()
    lathe("candle", [(0, -0.05), (0.011, -0.05), (0.0112, 0.085), (0.008, 0.090), (0, 0.088)], at=(h.x, h.y, h.z + 0.02), mat=wax_, seg=24); lathe("stick", [(0, -0.055), (0.045, -0.052), (0.047, -0.045), (0.016, -0.045), (0.015, -0.01), (0.0125, -0.01), (0, -0.05)], at=(h.x, h.y, h.z + 0.02), mat=oldbrass(0.5), seg=32); z = h.z + 0.02 + 0.105
    o = lathe("flame", [(0, -0.010), (0.0055, 0.0), (0.0045, 0.012), (0, 0.030)], at=(h.x, h.y, z), mat=deck.emit((1.0, 0.52, 0.17), 200), seg=12); o.lightgroup, o.visible_shadow = "candle", False; point("candlelight", (h.x, h.y, z + 0.005), 0.8, 0.008, "candle")
    for k, (x, y, t) in enumerate(((-1.75, 1.75, 1.2), (-1.55, 3.0, 0.9), (1.75, 2.6, -1.1), (1.55, 3.75, -0.8), (0.75, 4.3, -0.2), (-0.7, 4.5, 0.4))): hurt.breton(k + 1, [hurt.DOES[w] for w in ("nurses", "drinks", "sleeps", "hears", "ties", "tells")][k], (x, y), t, 0.0, hat=k % 2 == 0)      # each at something of his own


def giving(plain_ones):
    """The eldest sister gives one of them to drink (`sister-cup`, ../../shots.json; she is a film figure, or with `cup-plain` a plain one). He sits with his back to us and his head turned to the cup; the lantern stands on a chest beyond them; the boatswain's mate waits behind her with the can, in his stockings."""
    chest((-0.62, 3.20), 0.25, 1); hurt.light((-0.56, 3.16, 0.50), 3.6); point("spill", (0.35, 1.25, 0.45), 1.3, 0.12, "lantern")      # on a chest beyond him, so that her face has it and he is dark against it; and a little comes back from the wet planks
    breton(1, {**hurt.SITS, "turn": -34, "nod": -6, "bend": 10, "arm_r": ((0.34, 0.60, -0.55), (-0.10, 0.55, 0.80)), "arm_l": ((0.14, 0.42, -0.88), (-0.35, 0.80, 0.0)), "leg_l": ((0.16, 0.99, 0.04), (0.02, 1.0, -0.04))}, (-0.30, 2.34), hurt.face(0.42, 1), 0.0, hat=False, more=("bound:head:0",))
    t = tin(0.25, 0.5); group([lathe("cup", [(0, 0), (0.038, 0), (0.041, 0.078), (0.043, 0.080), (0.039, 0.078), (0.036, 0.006), (0, 0.006)], mat=t, seg=40), lathe("soup", [(0, 0.060), (0.0375, 0.060)], mat=plain((0.16, 0.10, 0.05), 0.08), seg=32), curve("ear", [(0.040, 0, 0.066), (0.066, 0, 0.060), (0.066, 0, 0.026), (0.039, 0, 0.018)], 0.0035, t, res=3)], (-0.005, 2.45, 0.760), (0, -0.60, 0), "cup")
    if plain_ones: person("Corlay", {"arm_l": ((0.30, 0.80, -0.48), (-0.05, 0.96, 0.20)), "arm_r": ((0.30, 0.48, -0.82), (-0.35, 0.24, 0.90)), "bend": 18, "nod": 18}, (0.41, 2.34), -1.30, -0.44, wear=("gown", "hat:coif"), tone={"gown": (0.075, 0.075, 0.080)}, seed=1, tall=0.94)
    # He carries the can before him with both hands, so that it shall not clank, stands upon the sides of his feet, and looks down at them.
    _, q = person("Renouf", {"arm_l": ((0.16, 0.30, -0.94), (-0.45, 0.80, 0.10)), "arm_r": ((0.16, 0.30, -0.94), (-0.45, 0.80, -0.05)), "bend": 16, "nod": 26, "lean": -4, "leg_l": ((0.10, 0.12, -1.0), (0.02, 0.0, -1.0)), "leg_r": ((0.06, -0.10, -1.0), (0.02, -0.10, -1.0))}, (1.30, 4.35), hurt.face(-0.75, -1), 0.0, wear=("jacket",), tone={**hurt.JACK, "shoes": hurt.JACK["stockings"]}, seed=2, tall=0.94); h = (q("middle_01_l") + q("middle_01_r")) / 2
    lathe("can", [(0, 0), (0.115, 0), (0.118, 0.02), (0.100, 0.24), (0.072, 0.29), (0.074, 0.32), (0.066, 0.32), (0, 0.30)], at=(h.x, h.y, h.z - 0.20), mat=t, seg=48); curve("bail", [(h.x - 0.10, h.y, h.z + 0.03), (h.x, h.y, h.z + 0.14), (h.x + 0.10, h.y, h.z + 0.03)], 0.005, iron(0.3), res=4)
    # Those behind: the next in the row holds out his hand for the cup already, one is asleep against the side, one ties up his foot, and one lies under a blanket.
    breton(5, {**hurt.DOES["looks"], "turn": 22, "arm_r": ((0.20, 0.80, -0.30), (0.0, 0.95, 0.15))}, (-1.45, 3.35), hurt.face(1, -0.45), 0.0, hat=False); breton(3, hurt.DOES["sleeps"], (-1.75, 4.55), hurt.face(0.9, -0.5), 0.0); breton(2, hurt.DOES["ties"], (-0.15, 5.05), hurt.face(0.3, -1), 0.0, hat=False); hurt.lying(6, (2.05, 3.10), 0.15, 0.0)
    chest((-0.95, 5.75), 0.1, 2); o = lathe("flame", [(0, -0.010), (0.0055, 0.0), (0.0045, 0.012), (0, 0.030)], at=(-0.95, 5.75, 0.66), mat=deck.emit((1.0, 0.52, 0.17), 120), seg=12); o.lightgroup, o.visible_shadow = "candle", False; lathe("candle", [(0, 0), (0.011, 0), (0.0112, 0.140), (0, 0.142)], at=(-0.95, 5.75, 0.50), mat=tallow(), seg=24); point("candlelight", (-0.95, 5.75, 0.67), 1.0, 0.008, "candle")


def build(state, view):
    bpy.context.scene.render.threads = int(os.environ.get("THREADS", 6)); s = set(state); w = bpy.data.worlds.new("dark"); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
    if "cup" in s or view == "cup-plain": place(False); giving(view == "cup-plain"); seated.seat(state); return {}
    place(); things(); hurt.light((0.03, 1.98, OVER - 0.19), 0.95, True); people("plain" in s or view == "surgeon-plain"); seated.seat(state); return {}

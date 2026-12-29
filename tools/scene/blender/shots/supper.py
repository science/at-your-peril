"""
The Pelican's cabin with company in it (docs/design/the-jersey-scenes.md): the cold supper at eleven at night, by two candles and a hanging lantern; and, for council.py, the same
table by day with the chart over it, under the skylight. The room is ../room.py's, built to her plans: it has no stern windows, and by night nothing shows but what is lit.
X is to the captain's right, Y aft, Z up. The table is a leaf longer than the one he writes at.
"""
import os

import cabin
import innroom as inn
import props as P
import room
import seated
from kit import *  # noqa: F403

GROUPS = ["candle", "lamp", "sky"]
T = 0.72
X0, X1, Y0, Y1 = -0.92, 0.92, 0.78, 1.52
VIEWS = {"table": {"at": (0.0, -0.55, 1.36), "look": (0.10, 2.0, 0.98), "lens": 20, "size": (3840, 2160)}, "top": {"at": (0, 0.5, 1.8), "look": (0, 1.2, T), "lens": 20, "size": (2560, 1440)}}
VIEWS.update(still_views("supper"))


def table(cloth_on=True):
    mah = timber(room.MAH_D, room.MAH_L, "X", 34.0, 0.44, wax=0.15, wear=0.75, var=0.22, dirt=0.75, stains=0.8, pore=0.8)
    y, out = Y0, []
    for d in (0.245, 0.25, 0.245): out.append(box("leaf", (X1 - X0, d - 0.0008, 0.021), (0, y + d / 2, T - 0.0105 + jit(0.0003)), mat=mah, bev=0.0022, turn=0.0008, seg=3)); y += d
    join(out, "table"); u = []
    for x in (X0 + 0.14, X1 - 0.14):
        for y in (Y0 + 0.08, Y1 - 0.08): u.append(box("leg", (0.045, 0.045, T - 0.022), (x, y, (T - 0.022) / 2), mat=mah, bev=0.004))
    for y in (Y0 + 0.08, Y1 - 0.08): u.append(box("rail", (X1 - X0 - 0.3, 0.022, 0.085), (0, y, T - 0.066), mat=mah, bev=0.003))
    join(u, "under")
    if not cloth_on: return
    linen, over, nx, ny, v, f = cloth((0.60, 0.575, 0.51), 900.0, 0.9, 0.25, 0.35), 0.16, 230, 120, [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = X0 - over + (X1 - X0 + 2 * over) * i / nx, Y0 - over + (Y1 - Y0 + 2 * over) * j / ny
            dx, dy = max(X0 - x, x - X1, 0), max(Y0 - y, y - Y1, 0); d = max(dx, dy); w = 0.012 * math.sin((x if dy > dx else y) * 24 + 1.7 * math.sin(y * 3 + x * 2)) * min(1, d / 0.09)
            crease = 0.0016 * (math.exp(-abs(math.fmod(abs(x) + 0.115, 0.23) - 0.115) / 0.004) + math.exp(-abs(y - 1.15) / 0.004))
            px, py = min(max(x, X0), X1) + (0.012 * (1 - math.exp(-dx / 0.012)) + w if dx >= dy and dx else 0) * (1 if x > 0 else -1), min(max(y, Y0), Y1) + (0.012 * (1 - math.exp(-dy / 0.012)) + w if dy > dx else 0) * (1 if y > 1.1 else -1)
            v.append((px, py, T + 0.0025 + crease + 0.0012 * mnoise.noise((x * 9, y * 9, 0)) - max(0, d - 0.006)))
    for j in range(ny):
        for i in range(nx): q = j * (nx + 1) + i; f.append((q, q + 1, q + nx + 2, q + nx + 1))
    mesh("cloth", v, f, linen, True)


def meat(name, a, b, scale):
    n = N(name); c = n.coords(); m = n.noise(c, scale, 6, 0.65); return n.done(n.bsdf(n.mix(m, a, b), 0.55, normal=n.bump(n.noise(c, scale * 5, 4, 0.6), 0.4, 0.002)))


def lump(name, size, at, mat, turn=0.0, rough=0.12, seed=0.0, flat=0.0, power=2.0):
    """A loaf, or a ham: an egg of its own roughness, sat upon the table."""
    v, f, nu, nv = [], [], 64, 32
    for j in range(nv + 1):
        for i in range(nu):
            a, b = i / nu * 2 * math.pi, (j / nv - 0.5) * math.pi; d = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b)))
            k = 1 / (abs(d.x) ** power + abs(d.y) ** power + abs(d.z) ** power) ** (1 / power) * (1 + rough * mnoise.noise(d * 1.6 + Vector((seed, 0, 0))) + 0.25 * rough * mnoise.noise(d * 6 + Vector((0, seed, 0))))
            v.append((d.x * k * size[0] / 2, d.y * k * size[1] / 2, max(-size[2] * (0.5 - flat), d.z * k * size[2] / 2)))
    for j in range(nv):
        for i in range(nu): f.append((j * nu + i, j * nu + (i + 1) % nu, (j + 1) * nu + (i + 1) % nu, (j + 1) * nu + i))
    o = mesh(name, v, f, mat, True); o.location, o.rotation_euler.z = (at[0], at[1], T + size[2] * (0.5 - flat) + (at[2] if len(at) > 2 else 0.003)), turn; return o


def plate(at, r=0.118):
    pewter = metal((0.42, 0.41, 0.39), 0.34) if False else tin(0.32, 0.30)
    return lathe("plate", [(0, 0.004), (r * 0.62, 0.0035), (r * 0.70, 0.009), (r * 0.98, 0.0165), (r, 0.0180), (r * 0.985, 0.0150), (r * 0.70, 0.0055), (r * 0.60, 0.0), (0, 0.0)], at=(*at, T + 0.003), mat=pewter, seg=80, wobble=0.002)


def decanter(at):
    g = glass((0.95, 0.97, 0.94), 0.02, 0.1)
    lathe("decanter", [(0, 0), (0.044, 0), (0.047, 0.006), (0.0465, 0.05), (0.042, 0.10), (0.022, 0.145), (0.0135, 0.165), (0.0125, 0.20), (0.0215, 0.214), (0.0205, 0.216), (0.0105, 0.200), (0.0115, 0.165), (0.020, 0.143), (0.0395, 0.099), (0.0435, 0.05), (0.043, 0.010), (0, 0.008)], at=(*at, T + 0.003), mat=g, seg=96)
    lathe("wine", [(0, 0.0085), (0.0425, 0.0105), (0.043, 0.05), (0.0415, 0.078), (0, 0.078)], at=(*at, T + 0.003), mat=glass((0.33, 0.030, 0.018), 0.0, 0.0), seg=72)
    lathe("stopper", [(0, 0.198), (0.0095, 0.198), (0.0105, 0.214), (0.006, 0.219), (0.013, 0.232), (0.015, 0.243), (0.009, 0.254), (0, 0.256)], at=(*at, T + 0.003), mat=g, seg=48)


def food():
    """A ham cut into, a loaf, a Jersey cheese, the captain's madeira, and pewter for six."""
    ham, fat, crust = meat("ham", (0.20, 0.052, 0.030), (0.33, 0.115, 0.065), 30), meat("rind", (0.24, 0.115, 0.045), (0.36, 0.20, 0.090), 22), meat("crust", (0.16, 0.070, 0.022), (0.33, 0.175, 0.068), 26)
    lathe("dish", [(0, 0.006), (0.15, 0.005), (0.17, 0.014), (0.205, 0.022), (0.207, 0.020), (0.17, 0.008), (0.15, 0.0), (0, 0)], at=(0.10, 1.30, T + 0.003), mat=tin(0.32, 0.30), seg=96)
    o = lump("ham", (0.30, 0.19, 0.155), (0.10, 1.30, 0.010), fat, 0.45, 0.10, 3.0, 0.06, 2.2)
    knife = box("cut", (0.2, 0.4, 0.4), (0.10 - 0.170, 1.30 - 0.085, T + 0.1), (0, 0, 0.45), ham); m = o.modifiers.new("cut", "BOOLEAN"); m.object, m.operation = knife, "DIFFERENCE"; m.material_mode = "TRANSFER"; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier="cut"); bpy.data.objects.remove(knife)
    lathe("bone", [(0, 0), (0.013, 0), (0.012, 0.06), (0.017, 0.085), (0.014, 0.096), (0, 0.098)], at=(0.225, 1.36, T + 0.075), rot=(0, 1.45, 0.45), mat=meat("bone", (0.45, 0.37, 0.26), (0.60, 0.53, 0.40), 30), seg=24)
    lump("loaf", (0.27, 0.15, 0.115), (-0.33, 1.30), crust, -0.4, 0.16, 8.0, 0.10, 2.5); lump("heel", (0.10, 0.10, 0.075), (-0.52, 1.18), crust, 0.8, 0.22, 5.0, 0.14, 2.6)
    lathe("cheese", [(0, 0), (0.082, 0), (0.088, 0.012), (0.088, 0.062), (0.080, 0.074), (0, 0.076)], at=(0.47, 1.26, T + 0.003), mat=meat("cheese", (0.42, 0.27, 0.080), (0.56, 0.40, 0.155), 14), seg=72, wobble=0.012)
    decanter((-0.08, 1.02)); steel, horn = metal((0.50, 0.50, 0.50), 0.30), plain((0.05, 0.033, 0.018), 0.45)
    for k, (x, y) in enumerate(((-0.72, 1.18), (-0.45, 1.41), (0.13, 1.44 - 0.4), (0.62, 1.42), (0.74, 1.06))):
        if k != 2: plate((x, y))
        gx, gy = x + (0.15 if x < 0 else -0.15), y + 0.02
        group(P.wineglass(f"glass{k}", (0.45, 0.3, 0.6, 0.2, 0.5)[k], (0.45, 0.05, 0.02), (0.5, 0.08, 0.03)), (gx, gy - 0.10, T + 0.004), name="wine")
        if k != 2:
            box("blade", (0.10, 0.014, 0.0014), (x + 0.02, y - 0.05, T + 0.022), (0, 0, 0.5 + k), steel, 0.0004); box("haft", (0.075, 0.014, 0.010), (x + 0.02 + 0.085 * math.cos(0.5 + k), y - 0.05 + 0.085 * math.sin(0.5 + k), T + 0.022), (0, 0, 0.5 + k), horn, 0.003)


def wax_flame(at):
    """A flame to be seen: the live page draws its own, and a photograph wants one."""
    n = N("flameglow"); m = n.done(n.shader("ShaderNodeEmission", Color=(1.0, 0.70, 0.32, 1.0), Strength=95.0)); o = lathe("burning", [(0.0, -0.004), (0.0042, 0.002), (0.0058, 0.009), (0.0048, 0.019), (0.0022, 0.030), (0.0, 0.037)], at=at, mat=m, seg=24)
    o.lightgroup = "candle"; o.visible_diffuse = o.visible_shadow = False; return o


def company(state):
    """The room and what is in it whoever sits there."""
    room.after_bulkhead(state); room.lockers(); room.partitions(); room.overhead(state); room.deck(); room.shell(); room.stove(state)
    for q in (x.split(":") for x in state if x.startswith("chair:")): inn.chair((float(q[1]), float(q[2])), float(q[3]))


def build(state, view):
    s = set(state); company(s); table(); food()
    for q in (x.split(":") for x in state if x.startswith("candle:")):
        things, top = P.candlestick(burnt=0.075); at = (float(q[1]), float(q[2])); group(things, (*at, T + 0.003), (0, 0, R.random() * 6), "candle"); P.flame_light((*at, T + 0.003 + top + 0.008), 1.0); print("RENDERED candle's flame at", T + 0.011 + top)
        if not view.startswith("probe"): wax_flame((*at, T + 0.003 + top))
    parts, panes, fl = room.lantern("hanging"); at = next(((float(q[1]), float(q[2]), cabin.LANTERN[2]) for q in (x.split(":") for x in state) if q[0] == "hung"), cabin.LANTERN); group(parts + panes, at, (0, 0, 0.3), "hang"); curve("lanyard", [at, (at[0], at[1], at[2] + 0.10)], 0.0022, plain((0.10, 0.07, 0.04), 0.9)); point("flame-hanging", (at[0], at[1], at[2] + fl), 1.0, 0.0075, "lamp")
    seated.seat(state)
    return {}

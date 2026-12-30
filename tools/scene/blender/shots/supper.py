"""
The Pelican's cabin with company in it (docs/design/the-jersey-scenes.md): the supper at eleven at night, by two candles and a hanging lantern; and, for council.py, the same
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
    linen, over, nx, ny, v, f = cloth((0.60, 0.575, 0.51), 900.0, 0.9, 0.25, 0.35), 0.27, 260, 150, [], []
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


def bowl(at, r=0.088, deep=0.062, full=None):
    """A deep pewter bowl, its rim turned out: what is eaten at sea is eaten out of these."""
    out = [lathe("bowl", [(0, 0.004), (r * 0.52, 0.004), (r * 0.80, deep * 0.42), (r * 0.90, deep * 0.93), (r, deep), (r * 1.005, deep * 0.955), (r * 0.935, deep * 0.88), (r * 0.85, deep * 0.38), (r * 0.58, 0.0), (0, 0)], at=(*at, T + 0.003), mat=tin(0.32, 0.30), seg=80, wobble=0.002)]
    if full: out.append(lathe("broth", [(0, deep * 0.66), (r * 0.60, deep * 0.665), (r * 0.853, deep * 0.66)], at=(*at, T + 0.003), mat=full, seg=64))
    return out


def ships_decanter(at):
    """Broad in the foot, so that it stands when she rolls."""
    g = glass((0.95, 0.97, 0.94), 0.02, 0.1); k = lambda ps: [(x, z) for x, z in ps]
    lathe("decanter", k([(0, 0), (0.078, 0), (0.081, 0.008), (0.076, 0.022), (0.050, 0.070), (0.030, 0.115), (0.0165, 0.150), (0.0150, 0.192), (0.0235, 0.204), (0.0225, 0.207), (0.0125, 0.194), (0.0140, 0.150), (0.0275, 0.113), (0.0475, 0.068), (0.0735, 0.021), (0.0770, 0.010), (0, 0.009)]), at=(*at, T + 0.003), mat=g, seg=96)
    lathe("wine", k([(0, 0.0095), (0.0765, 0.0105), (0.0730, 0.021), (0.0470, 0.068), (0.0405, 0.083), (0, 0.083)]), at=(*at, T + 0.003), mat=glass((0.33, 0.030, 0.018), 0.0, 0.0), seg=72)
    lathe("stopper", k([(0, 0.188), (0.0115, 0.188), (0.0125, 0.206), (0.007, 0.211), (0.015, 0.224), (0.017, 0.235), (0.010, 0.247), (0, 0.249)]), at=(*at, T + 0.003), mat=g, seg=48)


PLACES = ((-0.66, 1.18), (-0.45, 1.40), (0.02, 1.40), (0.49, 1.40), (0.66, 1.10), (0.0, 0.93))      # Mademoiselle Corlay, the abbe, the count, Mr Ashby, the chevalier; and the captain's own, from which this is seen


def food():
    """What is eaten at sea, in what will not slide: a deep tureen of lobscouse with its ladle, salt beef in a deep dish, ship's biscuit in a bread barge, a cheese in a bowl, the captain's madeira, and a deep pewter bowl for each."""
    pew, stew, beef, bis = tin(0.32, 0.30), meat("stew", (0.120, 0.060, 0.022), (0.330, 0.200, 0.085), 60), meat("beef", (0.130, 0.040, 0.026), (0.250, 0.105, 0.065), 34), meat("biscuit", (0.20, 0.115, 0.045), (0.34, 0.215, 0.100), 90); H = T + 0.003
    x, y = -0.02, 1.17
    lathe("tureen", [(0, 0.012), (0.075, 0.012), (0.118, 0.055), (0.130, 0.108), (0.142, 0.117), (0.143, 0.111), (0.135, 0.100), (0.124, 0.050), (0.085, 0.010), (0.088, 0.0), (0, 0.0)], at=(x, y, H), mat=pew, seg=96, wobble=0.002); lathe("stew", [(0, 0.090), (0.06, 0.092), (0.128, 0.088)], at=(x, y, H), mat=stew, seg=72)
    for s in (-1, 1): curve("lug", [(x + s * 0.128, y - 0.030, H + 0.090), (x + s * 0.166, y - 0.022, H + 0.095), (x + s * 0.166, y + 0.022, H + 0.095), (x + s * 0.128, y + 0.030, H + 0.090)], 0.0055, pew, res=10)
    for k in range(11): a, r = k * 2.4, 0.03 + 0.085 * R.random(); lump("piece", (0.034, 0.028, 0.022), (x + r * math.cos(a), y + r * math.sin(a), 0.082), beef if k % 3 else meat("potato", (0.42, 0.33, 0.15), (0.55, 0.45, 0.24), 30), a, 0.3, 2.0 + k, 0.1, 2.6)
    curve("ladle", [(x + 0.05, y - 0.02, H + 0.085), (x + 0.10, y - 0.05, H + 0.135), (x + 0.19, y - 0.10, H + 0.215), (x + 0.215, y - 0.112, H + 0.212)], 0.0042, pew, radii=[1.3, 1.0, 1.0, 1.4], res=12)
    x, y = 0.30, 1.22                                               # a square of salt beef, cut into, standing deep in its dish
    lathe("dish", [(0, 0.006), (0.105, 0.005), (0.128, 0.030), (0.138, 0.052), (0.150, 0.056), (0.151, 0.052), (0.142, 0.046), (0.132, 0.026), (0.110, 0.0), (0, 0)], at=(x, y, H), mat=pew, seg=96); lump("beef", (0.185, 0.130, 0.105), (x, y, 0.012), beef, 0.35, 0.14, 4.0, 0.08, 3.2); lump("fat", (0.165, 0.105, 0.030), (x - 0.004, y + 0.004, 0.100), meat("fat", (0.42, 0.33, 0.20), (0.58, 0.48, 0.32), 26), 0.35, 0.16, 6.0, 0.10, 2.6)
    x, y = -0.31, 1.24                                              # the bread barge: a little tub of staves, heaped with biscuit
    oak = timber((0.10, 0.052, 0.022), (0.27, 0.155, 0.075), "Z", 60.0, 0.6, wear=0.6, dirt=0.6)
    for k in range(20): a = k / 20 * 2 * math.pi; box("stave", (0.039, 0.010, 0.094), (x + 0.120 * math.cos(a), y + 0.092 * math.sin(a), H + 0.047), (0.0, 0.0, math.atan2(0.120 * math.sin(a), 0.092 * math.cos(a)) + math.pi / 2), oak, 0.0015)
    for z in (0.018, 0.076): curve("hoop", [(x + 0.1265 * math.cos(q / 60 * 2 * math.pi), y + 0.0985 * math.sin(q / 60 * 2 * math.pi), H + z) for q in range(60)], 0.0028, oldbrass(0.5), cyclic=True)
    for k in range(20): a, r = k * 2.4, 0.088 * math.sqrt((k % 10 + 0.5) / 10); lathe("biscuit", [(0, 0), (0.031, 0), (0.035, 0.003), (0.034, 0.009), (0, 0.010)], at=(x + 1.1 * r * math.cos(a), y + 0.75 * r * math.sin(a), H + 0.088 - 0.25 * r + 0.020 * (k // 10) + 0.004 * (k % 3)), rot=(0.55 * math.sin(k * 1.9), 0.50 * math.cos(k * 1.3), k), mat=bis, seg=40, wobble=0.02)
    x, y = 0.53, 1.18
    lathe("bowl", [(0, 0.004), (0.06, 0.004), (0.098, 0.030), (0.112, 0.056), (0.114, 0.052), (0.102, 0.026), (0.066, 0.0), (0, 0)], at=(x, y, H), mat=oak, seg=80); lathe("cheese", [(0, 0), (0.066, 0), (0.072, 0.010), (0.072, 0.060), (0.064, 0.072), (0, 0.074)], at=(x, y, H + 0.016), mat=meat("cheese", (0.42, 0.27, 0.080), (0.56, 0.40, 0.155), 14), seg=72, wobble=0.012)
    ships_decanter((0.19, 1.00)); steel, horn = metal((0.50, 0.50, 0.50), 0.30), plain((0.05, 0.033, 0.018), 0.45)
    for k, (x, y) in enumerate(PLACES):
        bowl((x, y), full=stew); cx, cy = 0.0, 1.15; d = math.hypot(cx - x, cy - y); out_, side = ((x - cx) / d, (y - cy) / d), (-(y - cy) / d, (x - cx) / d)
        group(P.wineglass(f"glass{k}", (0.45, 0.3, 0.6, 0.2, 0.5, 0.4)[k], (0.45, 0.05, 0.02), (0.5, 0.08, 0.03)), (x + 0.125 * side[0] - 0.05 * out_[0], y + 0.125 * side[1] - 0.05 * out_[1], T + 0.004), name="wine")
        a = math.atan2(out_[1], out_[0]); sx, sy = x - 0.125 * side[0], y - 0.125 * side[1]
        box("blade", (0.10, 0.014, 0.0014), (sx - 0.03 * out_[0], sy - 0.03 * out_[1], T + 0.008), (0, 0, a), steel, 0.0004); box("haft", (0.075, 0.014, 0.010), (sx + 0.055 * out_[0], sy + 0.055 * out_[1], T + 0.010), (0, 0, a), horn, 0.003)
    lathe("biscuit", [(0, 0), (0.043, 0), (0.048, 0.004), (0.047, 0.012), (0, 0.013)], at=(0.86, 1.30, T + 0.004), mat=bis, seg=48, wobble=0.02)


def wax_flame(at):
    """A flame to be seen: the live page draws its own, and a photograph wants one."""
    n = N("flameglow"); m = n.done(n.shader("ShaderNodeEmission", Color=(1.0, 0.70, 0.32, 1.0), Strength=95.0)); o = lathe("burning", [(0.0, -0.004), (0.0042, 0.002), (0.0058, 0.009), (0.0048, 0.019), (0.0022, 0.030), (0.0, 0.037)], at=at, mat=m, seg=24)
    o.lightgroup = "candle"; o.visible_diffuse = o.visible_shadow = False; return o


def company(state):
    """The room and what is in it whoever sits there."""
    room.after_bulkhead(state); room.lockers(); room.partitions(); room.overhead(state); room.deck(); room.shell(); room.stove(state)
    for q in (x.split(":") for x in state if x.startswith("chair:")): inn.chair((float(q[1]), float(q[2])), float(q[3]))
    if "far" in state:                                                  # taken from beyond the forward bulkhead, through where it would stand, with a long lens: at the length of her cabin whoever is nearest looms
        for o in [o for o in bpy.data.objects if o.name.startswith("shell") and o.location.y < -1.2 and o.dimensions.y < 0.1]: o.visible_camera = False


def build(state, view):
    s = set(state); company(s); table(); food(); soft = next((float(q[5:]) for q in state if q.startswith("soft:")), 0.0075)      # how large the flames are as lights, in metres: a painter's candle, whose shadows melt
    for q in (x.split(":") for x in state if x.startswith("candle:")):
        things, top = P.candlestick(burnt=0.075); at = (float(q[1]), float(q[2])); group(things, (*at, T + 0.003), (0, 0, R.random() * 6), "candle"); point("flame", (*at, T + 0.003 + top + 0.008), float(q[3]) if len(q) > 3 else 1.0, soft, "candle"); print("RENDERED candle's flame at", T + 0.011 + top)
        if not view.startswith("probe"): wax_flame((*at, T + 0.003 + top))
    parts, panes, fl = room.lantern("hanging"); at = next(((float(q[1]), float(q[2]), cabin.LANTERN[2]) for q in (x.split(":") for x in state) if q[0] == "hung"), cabin.LANTERN); group(parts + panes, at, (0, 0, 0.3), "hang"); curve("lanyard", [at, (at[0], at[1], at[2] + 0.10)], 0.0022, plain((0.10, 0.07, 0.04), 0.9)); point("flame-hanging", (at[0], at[1], at[2] + fl), 1.0, soft, "lamp")
    seated.seat(state)
    return {}

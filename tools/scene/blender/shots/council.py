"""
The council over the bay of Saint-Brieuc (docs/design/the-jersey-scenes.md), by grey morning light: the cabin of supper.py with the chart unrolled on the table, held down by the book
of sailing directions, the lead with its line, and the dividers. Her cabin has no stern windows (../room.py): the day comes down by the skylight, and by the door behind the captain.
State `breakfast`: plates, cups and the coffee-pot stand on it (`pot:x:y`: there). State `list:x:y:turn`: a folded paper. State `sleeves`: a man in blue sits at each side. State `cover`: the chart is rolled up on the far side as high as a man's wrists. State `off`: the dividers are in somebody's hand.
"""
import os

import cabin
import props as P
import room
import seated
import supper
from castle import chart_sheet
from kit import *  # noqa: F403
from supper import T, X0, X1, Y0, Y1

GROUPS = ["sky"]
ROSE = os.path.expanduser("~/dev/at-your-peril/tools/scene/raw/jersey/chart/bay-rose.png")      # the sheet with the engraved rose (../../rose.ts)
VIEWS = {"table": {"at": (0.0, -0.35, 1.45), "look": (0.12, 1.9, 1.02), "lens": 20, "size": (3840, 2160)}, "top": {"at": (0.0, 0.95, 1.78), "look": (0.0, 1.16, T), "lens": 26, "size": (2560, 1440)}}
VIEWS.update(still_views("council"))


def roll(at, long, r, turn=0.0, seed=0.0):
    """The rest of the chart, not unrolled: a loose scroll, its layers to be seen at the end."""
    v, f, nu, nv = [], [], 26, 150
    for j in range(nv + 1):
        a = j / nv * 2 * math.pi * 2.6; q = r * (0.62 + 0.38 * j / nv)
        for i in range(nu + 1): x = (i / nu - 0.5) * long; v.append((x, q * math.cos(a - math.pi / 2) , r + q * math.sin(a - math.pi / 2) + 0.0012 * mnoise.noise((x * 7, a, seed))))
    for j in range(nv):
        for i in range(nu): k = j * (nu + 1) + i; f.append((k, k + 1, k + nu + 2, k + nu + 1))
    o = mesh("roll", v, f, paper((0.80, 0.745, 0.61), 0.4), True); o.location, o.rotation_euler.z = (at[0], at[1], T + (at[2] if len(at) > 2 else 0)), turn; m = o.modifiers.new("t", "SOLIDIFY"); m.thickness = 0.0006; return o


def lead(at):
    """A hand lead of seven pounds, and its line in a coil with the marks in it."""
    lathe("lead", [(0, 0), (0.030, 0.0), (0.031, 0.006), (0.027, 0.09), (0.021, 0.18), (0.014, 0.205), (0.010, 0.225), (0, 0.228)], at=(at[0], at[1], T + 0.031), rot=(math.pi / 2, 0, 1.1), mat=metal((0.17, 0.17, 0.18), 0.55), seg=40, wobble=0.015)
    line, pts = cloth((0.26, 0.19, 0.105), 900.0, 0.95, 0.3, 0.4), []
    for k in range(560): a = k * 0.095; r = 0.075 + 0.020 * math.sin(k * 0.021) + 0.006 * math.sin(k * 0.31); pts.append((at[0] + 0.19 + r * math.cos(a), at[1] - 0.02 + 0.85 * r * math.sin(a), T + 0.005 + 0.030 * (k / 560) + 0.004 * math.sin(k * 0.17)))
    curve("line", pts, 0.0034, line, res=2)
    for k, c in ((180, (0.55, 0.52, 0.45)), (330, (0.30, 0.03, 0.02)), (470, (0.05, 0.03, 0.02))): x, y, z = pts[k]; box("mark", (0.045, 0.012, 0.0015), (x + 0.02, y, z + 0.004), (0.2, 0.3, k), cloth(c, 700.0, 0.95, 0.2, 0.3), 0)


def directions(at, turn):
    """A quarto lying open: two leaning pages of small print."""
    ink = N("print"); uv = ink.coords("UV"); u, w, _ = ink.sep(uv); lines = ink.math("GREATER_THAN", ink.math("FRACT", ink.math("MULTIPLY", w, 38.0)), 0.52)
    words = ink.math("GREATER_THAN", ink.noise(ink.comb(ink.math("MULTIPLY", u, 46.0), ink.math("FLOOR", ink.math("MULTIPLY", w, 38.0)), 0.0), 1.0, 2, 0.5), 0.40); page = ink.math("MULTIPLY", ink.math("MULTIPLY", ink.math("GREATER_THAN", u, 0.12), ink.math("LESS_THAN", u, 0.88)), ink.math("MULTIPLY", ink.math("GREATER_THAN", w, 0.09), ink.math("LESS_THAN", w, 0.90)))
    m = ink.done(ink.bsdf(ink.mix(ink.math("MULTIPLY", ink.math("MULTIPLY", lines, words), ink.math("MULTIPLY", page, 0.72)), (0.62, 0.55, 0.41), (0.055, 0.042, 0.030)), 0.85, Specular_IOR_Level=0.15)); out = []
    for s in (-1, 1):
        v, uvs, f = [], [], []
        for j in range(25):
            for i in range(33): a, b = i / 32, j / 24; v.append((s * a * 0.205, (b - 0.5) * 0.262, 0.004 + 0.024 * math.exp(-((a - 0.16) / 0.22) ** 2) * (1 if a > 0.16 else 0.35 + 0.65 * (a / 0.16)) + 0.012 * (1 - a))); uvs.append((a if s > 0 else 1 - a, b))
        for j in range(24):
            for i in range(32): q = j * 33 + i; f.append((q, q + 1, q + 34, q + 33) if s > 0 else (q, q + 33, q + 34, q + 1))
        out.append(mesh("page", v, f, m, True, uvs)); out.append(box("board", (0.215, 0.275, 0.004), (s * 0.107, 0, 0.002), mat=leather((0.10, 0.045, 0.020), 0.5, 0.6), bev=0.001))
    group(out, (*at, T + 0.003), (0, 0, turn), "directions")


def breakfast(pot=(0.02, 1.36)):
    """Pewter and coffee on the bay of Saint-Brieuc, as there is no other table."""
    pew, coffee = supper.tin(0.32, 0.30), plain((0.012, 0.006, 0.003), 0.12); bacon, crumb = supper.meat("bacon", (0.17, 0.040, 0.020), (0.34, 0.19, 0.11), 60), supper.meat("biscuit", (0.30, 0.19, 0.085), (0.42, 0.29, 0.15), 40)
    H = T + 0.0045
    for k, (x, y) in enumerate(((-0.36, 1.33), (0.40, 1.36), (-0.40, 0.90))):
        supper.plate((x, y)).location.z = H
        for i in range(2 + k % 2): b = supper.lump("rasher", (0.105, 0.026, 0.007), (x - 0.03 + 0.02 * i, y - 0.03 + 0.030 * i, 0.012), bacon, 0.3 + 0.5 * k + 0.2 * i, 0.30, 5.0 + i, 0.05, 2.4)
        lathe("biscuit", [(0, 0), (0.040, 0), (0.044, 0.004), (0.043, 0.011), (0, 0.012)], at=(x + 0.05, y - 0.045, T + 0.013), rot=(0.05, 0.08, k), mat=crumb, seg=48, wobble=0.02)
    for k, (x, y) in enumerate(((-0.17, 1.42), (0.22, 1.43), (0.50, 0.98))):
        lathe("cup", [(0, 0.004), (0.030, 0.004), (0.036, 0.03), (0.038, 0.072), (0.040, 0.074), (0.042, 0.072), (0.039, 0.03), (0.034, 0.0), (0, 0)], at=(x, y, H), mat=pew, seg=64); lathe("coffee", [(0, 0.054), (0.0365, 0.054)], at=(x, y, H), mat=coffee, seg=48)
        curve("ear", [(x + 0.039, y, H + 0.060), (x + 0.066, y + 0.004, H + 0.058), (x + 0.066, y + 0.004, H + 0.026), (x + 0.037, y, H + 0.018)], 0.0036, pew, res=8)
    x, y = pot
    lathe("pot", [(0, 0), (0.058, 0), (0.062, 0.006), (0.060, 0.05), (0.047, 0.13), (0.043, 0.165), (0.047, 0.172), (0.044, 0.180), (0.028, 0.196), (0.008, 0.202), (0.010, 0.212), (0, 0.216)], at=(x, y, H), mat=pew, seg=96)
    curve("spout", [(x - 0.052, y - 0.02, H + 0.05), (x - 0.095, y - 0.04, H + 0.085), (x - 0.105, y - 0.045, H + 0.140), (x - 0.125, y - 0.052, H + 0.158)], 0.012, pew, radii=[1.5, 1.0, 0.7, 0.6], res=10)
    curve("handle", [(x + 0.044, y + 0.015, H + 0.150), (x + 0.110, y + 0.035, H + 0.150), (x + 0.112, y + 0.036, H + 0.070), (x + 0.056, y + 0.018, H + 0.045)], 0.0062, plain((0.05, 0.033, 0.018), 0.45), res=10)
    for k in range(70): a, r = R.random() * 6.28, 0.05 + 0.16 * R.random(); box("crumb", (0.0025 + 0.002 * R.random(), 0.002, 0.0016), (-0.24 + r * math.cos(a), 1.16 + 0.6 * r * math.sin(a), H + 0.001), (0, 0, a), crumb)
    # Where a wet cup has stood, on the sea to the north.
    curve("ring", [(0.24 + 0.041 * math.cos(q / 48 * 6.283), 1.20 + 0.041 * math.sin(q / 48 * 6.283), H) for q in range(47)], 0.0016, plain((0.20, 0.115, 0.045), 0.7), radii=[0.6 + 0.4 * math.sin(q * 0.4) for q in range(47)], res=2)


def build(state, view):
    s = set(state); supper.company(s); supper.table(False)
    chart_sheet("chart", 1.12, 0.95, (0.0, 1.14, T + 0.002), 0.0, ROSE, curl=0.02)
    if "breakfast" in s: breakfast(next((tuple(map(float, q.split(":")[1:])) for q in state if q.startswith("pot:")), (0.02, 1.36)))
    for q in state:
        if q.startswith("list:"):           # a folded paper under his hand, with names on it
            x, y, t = map(float, q.split(":")[1:]); o = P.sheet("list", 0.155, 0.200, folds=(0.5,), mat=paper((0.70, 0.65, 0.52), 0.5), curl=0.004, seed=3.0); o.location, o.rotation_euler.z = (x, y, T + 0.007), t
    if "sleeves" in s:                      # a man in blue at each side of him: the cabin is full
        import hurt
        for x, k, t in ((-0.72, 1, 0.3), (1.12, 3, -0.35)): hurt.person(("Ashby", "Penhallow")[k // 2], {**hurt.folk.POSES["sits"], "arm_l": ((0.20, 0.45, -0.85), (-0.45, 0.88, 0.0)), "arm_r": ((0.20, 0.45, -0.85), (-0.45, 0.88, 0.0))}, (x, 1.98), t, 0.55, wear=("coat",), tone={"coat": hurt.NAVY}, seed=k, ground=False)
    if "cover" in s: roll((0.0, 1.50, 0.0), 1.18, 0.038)
    directions((-0.66, 1.02), 0.22); lead((0.56, 1.02))
    br = oldbrass(0.7)
    for q in () if "off" in s else (-1, 1): curve("divider", [(0.13 + 0.004 * q, 1.30, T + 0.017), (0.13 + 0.030 * q - 0.05, 1.15, T + 0.010)], 0.0030, br, radii=[1.3, 0.35], res=4)
    if "off" not in s: lathe("joint", [(0, 0), (0.0075, 0), (0.0075, 0.009), (0, 0.010)], at=(0.13, 1.302, T + 0.013), mat=br, seg=24)
    x0, x1, y0, y1 = room.SKY
    area("sky", ((x0 + x1) / 2, (y0 + y1) / 2 + 0.25, room.PLANKS + 1.1), ((x0 + x1) / 2, (y0 + y1) / 2 + 0.05, room.PLANKS), (2.2, 2.2), 60.0, "sky", 2.2)
    area("door", (-0.55, -0.45, 1.35), (0.0, 2.2, 0.98), (1.5, 1.0), 9.0, "sky")
    seated.seat(state)
    return {}

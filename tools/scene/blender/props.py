"""
Small things, each a program, written at the origin and placed by the room (docs/design/scenes-in-pictures.md).
Sizes are the period's where one is known; the notes say what each stands on.
"""
import math
import os
import random

import bpy
import bmesh
from mathutils import Vector, noise as mnoise

from kit import *  # noqa: F403

BRASS = ((0.72, 0.47, 0.17), 0.24)
GILT = ((0.95, 0.62, 0.20), 0.30)


def sheet(name, w=0.200, h=0.320, nx=40, ny=64, curl=0.006, folds=(), mat=None, seed=0.0, fold_h=0.0022, lift=0.0):
    """
    A leaf of writing paper (foolscap folio, about 8 by 13 inches), lying not quite flat: it lifts at the corners, waves a
    little, and keeps the creases it was folded on. UV runs from the bottom left, so the page can lay its writing on it.
    """
    v, uv, f = [], [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            s, t = i / nx, j / ny
            x, y = (s - 0.5) * w, (t - 0.5) * h
            corner = (abs(2 * s - 1) ** 5) * (abs(2 * t - 1) ** 5)
            z = curl * corner * (1.2 + 0.8 * mnoise.noise((s * 2 + seed, t * 2, 4.0)))
            z += 0.0016 * (mnoise.noise((x * 14 + seed, y * 11, seed)) + 0.6)
            z += lift * t * t
            for ft in folds:
                d = abs(t - ft) * h
                z += fold_h * math.exp(-(d / 0.007)) + fold_h * 0.9 * math.exp(-(d / 0.045))
            v.append((x, y, z + 0.0008))
            uv.append((s, t))
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            f.append((a, a + 1, a + nx + 2, a + nx + 1))
    o = mesh(name, v, f, mat or paper(), True, uv)
    o["paper"] = 1
    o["grid"] = (nx, ny)
    return o


def candlestick(burnt=0.115, name="stick"):
    """A brass chamber candlestick: a pan with a ring to carry it by, a short stem, and a tallow candle with its runs."""
    br = metal(*BRASS)
    pan = lathe(name + "-pan", [(0.0, 0.004), (0.02, 0.0035), (0.052, 0.003), (0.066, 0.007), (0.0725, 0.0145), (0.0745, 0.0155), (0.0757, 0.0143), (0.0745, 0.0125),
                                (0.068, 0.0045), (0.055, 0.0), (0.0, 0.0)], mat=br, seg=96, wobble=0.0022)
    stem = lathe(name + "-stem", [(0.021, 0.003), (0.020, 0.007), (0.013, 0.010), (0.0105, 0.016), (0.0125, 0.022), (0.0155, 0.026), (0.0165, 0.030), (0.0135, 0.034),
                                  (0.0125, 0.040), (0.0128, 0.066), (0.0165, 0.069), (0.0205, 0.0705), (0.0212, 0.0722), (0.0200, 0.0735), (0.0118, 0.0735), (0.0115, 0.060)], mat=br, seg=64, wobble=0.002)
    ring = curve(name + "-ring", [(0.074 + 0.018 + 0.018 * math.cos(a), 0, 0.012 + 0.018 * math.sin(a)) for a in [2 * math.pi * i / 40 for i in range(40)]], 0.0026, br, cyclic=True)
    top = 0.0735 + burnt
    r = 0.0108
    prof = [(r * 0.98, 0.062), (r, 0.075), (r * 1.01, top - 0.02), (r * 1.03, top - 0.006), (r * 1.0, top - 0.001), (r * 0.86, top + 0.0005), (r * 0.62, top - 0.0035), (r * 0.25, top - 0.005), (0, top - 0.005)]
    cand = lathe(name + "-candle", prof, mat=tallow(), seg=72, wobble=0.012)
    runs = []
    for k, (a, l, w) in enumerate([(0.5, 0.055, 0.0024), (0.85, 0.028, 0.0019), (2.6, 0.075, 0.0027), (4.2, 0.036, 0.0021), (4.6, 0.017, 0.0017), (5.6, 0.048, 0.0023)]):
        pts = [((r + 0.0004) * math.cos(a + 0.05 * math.sin(i)), (r + 0.0004) * math.sin(a + 0.05 * math.sin(i)), top - 0.001 - l * i / 9) for i in range(10)]
        runs.append(curve(f"{name}-run{k}", pts, w, tallow(), radii=[0.55, 0.7, 0.75, 0.7, 0.72, 0.7, 0.78, 0.9, 1.15, 0.8]))
    wick = curve(name + "-wick", [(0, 0, top - 0.006), (0.0002, 0, top + 0.004), (0.0012, 0.0004, top + 0.009), (0.0032, 0.0008, top + 0.0125)], 0.0011, plain((0.012, 0.01, 0.009), 0.9))
    return [pan, stem, ring, cand, wick, *runs], top + 0.022


def inkstand():
    """A pewter standish: a square well with a broad flat foot, a lidless pot of iron-gall ink, and quill holes in the shoulder."""
    pw = metal((0.50, 0.49, 0.46), 0.36, (0.10, 0.10, 0.095), 0.55, 24.0, 0.18)
    foot = lathe("ink-foot", [(0.0, 0.0), (0.052, 0.0), (0.0545, 0.0015), (0.055, 0.0035), (0.052, 0.0052), (0.036, 0.0065), (0.031, 0.009), (0.0295, 0.014), (0.0292, 0.030), (0.0305, 0.034),
                              (0.0300, 0.0372), (0.0265, 0.039), (0.0165, 0.040), (0.0152, 0.0385), (0.0150, 0.020), (0.0, 0.020)], mat=pw, seg=96, wobble=0.002)
    ink = lathe("ink", [(0.0152, 0.029), (0.0, 0.0288)], mat=plain((0.004, 0.004, 0.006), 0.05), seg=48)
    holes = []
    for k in range(3):
        a = 0.6 + k * 2.1
        holes.append(lathe(f"ink-hole{k}", [(0.0036, 0.0392), (0.0036, 0.0398), (0.0, 0.0398)], at=(0.0213 * math.cos(a), 0.0213 * math.sin(a), 0), mat=plain((0.004, 0.004, 0.004), 0.9), seg=20))
    return [foot, ink, *holes]


def quill(name="quill", length=0.235):
    """A goose quill cut for a pen, its barbs stripped near the hand, written along +Z from the nib."""
    shaft_m = N("shaft")
    a = shaft_m.rng(shaft_m.sep(shaft_m.coords())[2], 0.0, 0.02)
    shaft = shaft_m.done(shaft_m.bsdf(shaft_m.mix(a, (0.02, 0.016, 0.014), (0.78, 0.70, 0.52)), 0.35, Subsurface_Weight=0.2, Subsurface_Radius=(0.003, 0.002, 0.001)))
    bend = lambda t: (0.020 * t * t, 0.004 * math.sin(t * 2.2))  # noqa: E731
    pts, rad = [], []
    for i in range(33):
        t = i / 32
        x, y = bend(t)
        pts.append((x, y, t * length))
        rad.append((0.18 + 0.82 * min(1, t / 0.06)) * (1 - 0.82 * max(0, (t - 0.28) / 0.72)))
    sh = curve(name + "-shaft", pts, 0.0024, shaft, radii=rad)
    vm = N("vane")
    uv = vm.coords("UV")
    s, t, _ = vm.sep(uv)
    barb = vm.math("SINE", vm.math("MULTIPLY", vm.math("ADD", t, vm.math("MULTIPLY", vm.math("ABSOLUTE", vm.math("SUBTRACT", s, 0.5)), -0.18)), 1500.0))
    grey = vm.mix(vm.rng(t, 0.2, 1.0), (0.72, 0.68, 0.60), (0.42, 0.39, 0.35))
    col = vm.mix(vm.rng(barb, -1, 1, 0, 0.35), grey, (0.26, 0.23, 0.2))
    split = vm.rng(vm.noise(vm.comb(0.0, vm.math("ADD", t, vm.math("MULTIPLY", vm.math("ABSOLUTE", vm.math("SUBTRACT", s, 0.5)), -0.18)), 0.0), 60, 2, 0.5), 0.67, 0.69)
    far = vm.rng(vm.math("ABSOLUTE", vm.math("SUBTRACT", s, 0.5)), 0.18, 0.3)
    nm = vm.bump(barb, 0.4, 0.0004)
    solid = vm.mixsh(0.35, vm.bsdf(col, 0.6, normal=nm), vm.shader("ShaderNodeBsdfTranslucent", Color=col))
    vane_m = vm.done(vm.mixsh(vm.math("MULTIPLY", split, far), solid, vm.shader("ShaderNodeBsdfTransparent")))
    v, uvs, f = [], [], []
    n, m = 60, 8
    for i in range(n + 1):
        t = i / n
        tt = 0.36 + 0.66 * t
        x, y = bend(min(1.0, tt))
        z = tt * length
        for j in range(m + 1):
            q = j / m * 2 - 1
            wide = 0.0125 if q > 0 else 0.0072
            env = math.sin(math.pi * min(1, 0.08 + t * 0.94)) ** 0.42 * (1 - 0.35 * t)
            off = q * wide * env
            v.append((x + abs(off) * 0.25, y + off, z + abs(off) * 0.9))
            uvs.append((j / m, t))
    for i in range(n):
        for j in range(m):
            a = i * (m + 1) + j
            f.append((a, a + 1, a + m + 2, a + m + 1))
    va = mesh(name + "-vane", v, f, vane_m, True, uvs)
    return [sh, va]


def waxstick(name="waxstick", length=0.105, burnt=True):
    """A stick of vermilion sealing wax, its end already melted, with black smoke in it from the flame."""
    w = wax((0.42, 0.018, 0.010), 0.3, 0.25)
    b = box(name + "-bar", (length, 0.0095, 0.0075), (0, 0, 0.0038), mat=w, bev=0.0016, seg=3)
    out = [b]
    if burnt:
        end = lathe(name + "-end", [(0.0, -0.007), (0.0045, -0.0055), (0.0062, -0.001), (0.0058, 0.004), (0.003, 0.0066), (0.0, 0.007)], at=(length / 2 + 0.001, 0, 0.0052), rot=(0.4, 1.35, 0), mat=wax((0.30, 0.012, 0.008), 0.18, 0.25), seg=32, wobble=0.09)
        out.append(end)
    return out


def handseal(name="handseal"):
    """A desk seal: a turned lignum handle on a brass matrix."""
    lig = wood((0.018, 0.010, 0.005), (0.075, 0.04, 0.016), "Z", 60.0, 0.22, 0.6, 0.2)
    h = lathe(name + "-handle", [(0.0, 0.066), (0.006, 0.0655), (0.0108, 0.062), (0.0122, 0.056), (0.0112, 0.049), (0.0075, 0.043), (0.0058, 0.036), (0.0062, 0.028), (0.0085, 0.020), (0.0098, 0.0165), (0.0098, 0.013)], mat=lig, seg=64)
    b = lathe(name + "-brass", [(0.0100, 0.0145), (0.0108, 0.013), (0.0105, 0.010), (0.0112, 0.007), (0.0122, 0.004), (0.0122, 0.0006), (0.0115, 0.0), (0.0, 0.0)], mat=metal(*BRASS), seg=64)
    return [h, b]


def pounce(name="pounce"):
    """The sand-box: a turned box with a pierced dished top, for the pounce that keeps ink from running."""
    pw = metal((0.50, 0.49, 0.46), 0.36, (0.10, 0.10, 0.095), 0.55, 24.0, 0.18)
    b = lathe(name, [(0.0, 0.0), (0.026, 0.0), (0.0275, 0.0015), (0.027, 0.004), (0.0235, 0.007), (0.0225, 0.012), (0.0225, 0.040), (0.0245, 0.044), (0.0272, 0.0485), (0.0278, 0.0505), (0.0265, 0.051), (0.018, 0.0465), (0.0, 0.0445)], mat=pw, seg=80, wobble=0.002)
    out = [b]
    for ring, n in ((0.006, 6), (0.0125, 11)):
        for k in range(n):
            a = 2 * math.pi * k / n
            out.append(lathe(f"{name}-h{ring}{k}", [(0.0009, 0.0), (0.0, 0.0)], at=(ring * math.cos(a), ring * math.sin(a), 0.0451 + ring * ring * 7.5), mat=plain((0.003, 0.003, 0.003), 0.9), seg=8))
    return out


def ball(d=0.079, name="shot"):
    """A round shot: a French 4-pounder's is about 81 mm across; cast in two halves, so it carries a seam, and pitted."""
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=6, radius=d / 2)
    o = bpy.context.object
    o.name = name
    for v in o.data.vertices:
        p = v.co.normalized()
        k = 1 + 0.004 * mnoise.noise(p * 5) + 0.003 * mnoise.noise(p * 17)
        pit = mnoise.noise(p * 11 + Vector((3, 1, 9)))
        if pit > 0.42:
            k -= 0.05 * (pit - 0.42)
        if abs(p.z) < 0.016:
            k += 0.006
        v.co = p * (d / 2) * k
    o.data.materials.append(iron(0.5))
    shade(o)
    o.location.z = d / 2
    return [o]


def book(w, h, t, color, name="book", bands=5, page=(0.62, 0.55, 0.40)):
    """A calf-bound book lying on its board: boards, a rounded spine with raised bands, and the block of leaves a little smaller."""
    lea = leather(color)
    out = []
    bd = 0.0032
    for z in (bd / 2, t - bd / 2):
        out.append(box(f"{name}-board", (w, h, bd), (0, 0, z), mat=lea, bev=0.0011, turn=0.004))
    pg = N("leaves")
    c = pg.coords()
    lines = pg.wave(pg.map(c, (0.0, 0.0, 1.0)), 260, 1.4, 3, 6, "Z")
    pm = pg.done(pg.bsdf(pg.mix(pg.rng(lines, 0.2, 0.8), tuple(x * 0.62 for x in page), page), 0.85, normal=pg.bump(lines, 0.4, 0.0006)))
    out.append(box(f"{name}-leaves", (w - 0.008, h - 0.010, t - 2 * bd), (0.001, 0, t / 2), mat=pm, bev=0.0008))
    v, f = [], []
    n, m = 14, 40
    for j in range(m + 1):
        y = (j / m - 0.5) * h
        lump = max([math.exp(-(((j / m) - (k + 1) / (bands + 1)) * h / 0.0032) ** 2) for k in range(bands)] or [0])
        for i in range(n + 1):
            a = math.pi * (0.5 + i / n)
            r = t / 2 * (1 + 0.0)
            v.append((-w / 2 + 0.002 + math.cos(a) * (r * 0.42 + 0.0016 * lump), y, t / 2 + math.sin(a) * (r + 0.0012 * lump)))
    for j in range(m):
        for i in range(n):
            a = j * (n + 1) + i
            f.append((a, a + 1, a + n + 2, a + n + 1))
    out.append(mesh(f"{name}-spine", v, f, lea, True))
    return out


def flame_light(at, power=1.0, grp="candle"):
    """The flame itself is drawn by the page, which moves it; here it is only the light it gives."""
    return point("flame", at, power, 0.0075, grp)


# ---------------------------------------------------------------- the cabin's things


def spyglass(name="spyglass", L=0.62):
    """A day telescope: a long barrel covered in stitched leather, brass at both ends and one short draw."""
    br, le = oldbrass(0.75), leather((0.05, 0.022, 0.012), 0.42, 0.8)
    out = [lathe(name + "-barrel", [(0.0265, 0.03), (0.0265, L - 0.06)], mat=le, seg=64),
           lathe(name + "-obj", [(0.0, 0.004), (0.024, 0.004), (0.0275, 0.0), (0.0295, 0.001), (0.0295, 0.020), (0.0275, 0.024), (0.0275, 0.038)], mat=br, seg=64),
           lathe(name + "-ring", [(0.0275, L - 0.07), (0.029, L - 0.066), (0.029, L - 0.052), (0.0275, L - 0.048), (0.022, L - 0.046)], mat=br, seg=64),
           lathe(name + "-draw", [(0.0215, L - 0.05), (0.0215, L + 0.045)], mat=br, seg=64),
           lathe(name + "-eye", [(0.0215, L + 0.044), (0.0245, L + 0.047), (0.0245, L + 0.058), (0.015, L + 0.068), (0.006, L + 0.066), (0.0, L + 0.060)], mat=br, seg=64)]
    return out


def wineglass(name="glass", fill=0.45, wine=(0.70, 0.23, 0.045), through=(0.75, 0.33, 0.09)):
    """A drinking glass of the 1790s: a small ovoid bowl on a plain stem, with madeira in it."""
    g = glass((0.96, 0.98, 0.95), 0.012, 0.12)
    outer = [(0.0, 0.0), (0.031, 0.0), (0.0325, 0.0012), (0.031, 0.0026), (0.010, 0.0065), (0.0046, 0.012), (0.0040, 0.030), (0.0052, 0.052), (0.0065, 0.056), (0.017, 0.064), (0.0245, 0.079), (0.0268, 0.097), (0.0262, 0.116), (0.0254, 0.1235)]
    inner = [(0.0244, 0.1235), (0.0252, 0.116), (0.0257, 0.097), (0.0234, 0.080), (0.0160, 0.0665), (0.006, 0.0615), (0.0, 0.0608)]
    o = lathe(name, outer + inner, mat=g, seg=96, wobble=0.004)
    top = 0.0615 + (0.116 - 0.0615) * fill
    prof = [(0.0, 0.0612), (0.0055, 0.0618), (0.0155, 0.0668), (0.0229, 0.0800)]
    prof = [p for p in prof if p[1] < top]
    def rad(z):
        for (r0, z0), (r1, z1) in zip(inner[::-1], inner[::-1][1:]):
            if z0 <= z <= z1:
                return r0 + (r1 - r0) * (z - z0) / max(1e-6, z1 - z0)
        return 0.024
    prof += [(rad(top) - 0.0003, top), (rad(top) - 0.0016, top - 0.0006), (0.0, top - 0.0006)]
    n = N("madeira")
    lp = n.node("ShaderNodeLightPath")
    w = n.bsdf(wine, 0.0, Transmission_Weight=1.0, IOR=1.36)
    m = n.done(n.mixsh(lp.outputs["Is Shadow Ray"], w, n.shader("ShaderNodeBsdfTransparent", Color=through)))
    return [o, lathe(name + "-wine", prof, mat=m, seg=96)]


def sword(name="sword"):
    """A French officer's sword in its scabbard: a black grip bound with wire, a plain brass guard, brass-mounted black leather."""
    br, le = oldbrass(0.8), leather((0.014, 0.011, 0.010), 0.34, 0.7)
    grip = N("grip")
    c = grip.coords()
    w = grip.wave(c, 90, 0.2, 0, 1, "X")
    gm = grip.done(grip.bsdf(grip.mix(grip.rng(w, 0.75, 0.95), (0.012, 0.010, 0.010), (0.45, 0.32, 0.14)), grip.rng(w, 0.7, 0.95, 0.5, 0.28), grip.rng(w, 0.75, 0.95), normal=grip.bump(w, 0.5, 0.0009)))
    L = 0.74
    out = []
    # Scabbard: a flat oval section, a little curved.
    n, m = 60, 20
    v, f = [], []
    for i in range(n + 1):
        t = i / n
        k = 1 - 0.42 * t
        z = 0.030 * math.sin(math.pi * t) - 0.030 * t
        for j in range(m):
            a = 2 * math.pi * j / m
            v.append((0.04 + t * L, z + 0.0165 * k * math.cos(a), 0.0068 * math.sin(a) * (0.8 + 0.2 * k)))
    for i in range(n):
        for j in range(m):
            a, b = i * m + j, i * m + (j + 1) % m
            f.append((a, b, b + m, a + m))
    f += [tuple(range(m)), tuple(n * m + j for j in range(m))]
    out.append(shade(mesh(name + "-scabbard", v, f, le)))
    for t0, t1 in ((0.0, 0.10), (0.28, 0.33), (0.80, 1.0)):
        vv, ff = [], []
        q = 10
        for i in range(q + 1):
            t = t0 + (t1 - t0) * i / q
            k = 1 - 0.42 * t
            z = 0.030 * math.sin(math.pi * t) - 0.030 * t
            for j in range(m):
                a = 2 * math.pi * j / m
                vv.append((0.04 + t * L, z + 0.0178 * k * math.cos(a), 0.0081 * math.sin(a) * (0.8 + 0.2 * k)))
        for i in range(q):
            for j in range(m):
                a, b = i * m + j, i * m + (j + 1) % m
                ff.append((a, b, b + m, a + m))
        ff += [tuple(range(m)), tuple(q * m + j for j in range(m))]
        out.append(bevel(shade(mesh(name + "-mount", vv, ff, br)), 0.0012, 2))
    for t in (0.045, 0.305):
        k = 1 - 0.42 * t
        z = 0.030 * math.sin(math.pi * t) - 0.030 * t + 0.0178 * k
        out.append(curve(name + "-carry", [(0.04 + t * L + 0.011 * math.cos(a), z + 0.010 + 0.011 * math.sin(a), 0) for a in [2 * math.pi * i / 24 for i in range(24)]], 0.0015, br, cyclic=True))
    # Hilt.
    gp = lathe(name + "-grip", [(0.0, 0.0), (0.0125, 0.0), (0.0118, 0.02), (0.0138, 0.05), (0.0128, 0.085), (0.0108, 0.105), (0.0, 0.106)], mat=gm, seg=40)
    gp.rotation_euler = (0, -math.pi / 2, 0)
    gp.location = (0.028, 0, 0)
    pm = lathe(name + "-pommel", [(0.0, 0.0), (0.012, 0.001), (0.0165, 0.010), (0.0160, 0.020), (0.0090, 0.029), (0.0045, 0.031), (0.0040, 0.036), (0.0, 0.037)], mat=br, seg=48)
    pm.rotation_euler = (0, -math.pi / 2, 0)
    pm.location = (-0.076, 0, 0)
    gu = [(-0.085, -0.004, 0), (-0.080, -0.030, 0), (-0.055, -0.052, 0), (-0.015, -0.058, 0), (0.018, -0.046, 0), (0.030, -0.020, 0), (0.031, 0.0, 0), (0.030, 0.020, 0), (0.037, 0.040, 0), (0.030, 0.047, 0)]
    out += [gp, pm, curve(name + "-guard", gu, 0.0040, br, kind="BEZIER", radii=[0.7, 0.8, 0.95, 1.1, 1.15, 1.2, 1.4, 1.1, 1.1, 1.5])]
    cross = lathe(name + "-shell", [(0.0, 0.0), (0.019, 0.0), (0.027, 0.0018), (0.0285, 0.0035), (0.026, 0.004), (0.012, 0.0045), (0.0, 0.0045)], mat=br, seg=56)
    cross.rotation_euler = (0, -math.pi / 2, 0)
    cross.location = (0.036, 0, 0)
    cross.scale = (0.62, 1.25, 1)
    out.append(cross)
    return out


def watch(name="watch"):
    """A silver pair-cased watch, hung open-faced on a hook: enamel dial, a quarter past seven by its blued hands."""
    sv = metal((0.72, 0.70, 0.66), 0.24, (0.12, 0.11, 0.10), 0.35, 60.0, 0.06)
    dial = plain((0.80, 0.78, 0.70), 0.25)
    ink = plain((0.012, 0.012, 0.02), 0.35)
    out = [lathe(name + "-case", [(0.0, 0.0), (0.020, 0.0), (0.0262, 0.004), (0.0272, 0.008), (0.0262, 0.0115), (0.0245, 0.0128), (0.0232, 0.0122)], mat=sv, seg=80),
           lathe(name + "-dial", [(0.0232, 0.0116), (0.012, 0.0121), (0.0, 0.0122)], mat=dial, seg=64),
           lathe(name + "-bow-knop", [(0.0032, 0.0), (0.0035, 0.004), (0.0024, 0.008), (0.0, 0.0085)], at=(0, 0.0268, 0.007), rot=(-math.pi / 2, 0, 0), mat=sv, seg=24),
           curve(name + "-bow", [(0.0075 * math.cos(a), 0.041 + 0.0075 * math.sin(a), 0.007) for a in [2 * math.pi * i / 32 for i in range(32)]], 0.0011, sv, cyclic=True)]
    for h in range(12):
        a = 2 * math.pi * h / 12
        out.append(box(name + "-hour", (0.0010, 0.0040, 0.0002), (0.0178 * math.sin(a), 0.0178 * math.cos(a), 0.0123), rot=(0, 0, -a), mat=ink, bev=0))
    for a, l, w in ((2 * math.pi * 7.25 / 12, 0.0105, 0.0011), (2 * math.pi * 0.25, 0.0165, 0.0007)):
        out.append(box(name + "-hand", (w, l, 0.0003), (math.sin(a) * l / 2, math.cos(a) * l / 2, 0.0128), rot=(0, 0, -a), mat=ink, bev=0))
    return out


def roll(l=0.6, r=0.022, name="chart"):
    """A chart rolled, its outer edge sprung a little open."""
    v, uv, f = [], [], []
    n, m = 90, 10
    for i in range(n + 1):
        t = i / n
        a = t * 2 * math.pi * 3.1
        q = r * (0.62 + 0.38 * t) + (0.006 * max(0, (t - 0.93) / 0.07) ** 2)
        for j in range(m + 1):
            v.append(((j / m - 0.5) * l, q * math.cos(a), q * math.sin(a)))
            uv.append((t, j / m))
    for i in range(n):
        for j in range(m):
            a = i * (m + 1) + j
            f.append((a, a + 1, a + m + 2, a + m + 1))
    return [mesh(name, v, f, paper((0.70, 0.63, 0.47), 0.7, False), True, uv)]


def packet(w=0.125, h=0.082, name="packet", sealed=True):
    """A letter folded and shut: three layers seen at its edges, a flap over, not lying quite flat."""
    out = []
    pm = paper()
    for k, (dw, dh, z, off) in enumerate(((0, 0, 0.0000, 0), (-0.002, -0.001, 0.0011, 0.0006), (-0.001, -0.0015, 0.0022, -0.0004))):
        o = sheet(f"{name}-{k}", w + dw, h + dh, 24, 18, curl=0.0016 + 0.0008 * k, mat=pm, seed=3.0 + k)
        o.location = (off, off, z)
        out.append(o)
    # The flap: tucked over from the far side, its edge a shadow across the middle.
    fl = sheet(f"{name}-flap", w - 0.0025, h * 0.54, 24, 14, curl=0.0008, mat=pm, seed=9.0)
    fl.location = (0.0003, h * 0.225, 0.0033)
    out.append(fl)
    return out


def sealwax(name="blob", r=0.0125, pressed=True, broken=False, device="anchor"):
    """The wax as it sets: a puddle with a raised rim where the matrix was pushed in, and the device standing up from the hollow."""
    n = 120
    v, f = [], []
    rr = random.Random(5)
    ph = [rr.uniform(0, 6.28) for _ in range(5)]
    for j in range(n + 1):
        for i in range(n + 1):
            x, y = (i / n * 2 - 1) * r * 1.6, (j / n * 2 - 1) * r * 1.6
            a, d = math.atan2(y, x), math.hypot(x, y)
            edge = r * (1.22 + 0.07 * math.sin(2 * a + ph[0]) + 0.05 * math.sin(3 * a + ph[1]) + 0.03 * math.sin(5 * a + ph[2]))
            t = d / edge
            z = 0.0026 * max(0.0, 1 - t ** 4) ** 0.5 if t < 1 else -0.001
            if pressed and t < 1:
                q = d / r
                if q < 0.86:
                    z = 0.0010 + 0.00035 * anchor(x / r, y / r)
                elif q < 0.98:
                    z = 0.0010 + (z + 0.0006 - 0.0010) * ((q - 0.86) / 0.12) ** 0.7
                else:
                    z += 0.0006 * max(0.0, 1 - (q - 0.98) / 0.25)
            v.append((x, y, z))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            q = (a, a + 1, a + n + 2, a + n + 1)
            # Only the puddle, and the edge where it goes down into the paper.
            if any(v[k][2] >= 0 for k in q):
                f.append(q)
    v = [(x, y, z if z >= 0 else -0.0022) for x, y, z in v]
    return [mesh(name, v, f, wax((0.40, 0.016, 0.010), 0.27, 0.3), True)]


def anchor(x, y):
    """A foul anchor's height at a point of the seal, 0 to 1: shank, stock, ring, arms and flukes."""
    def line(ax, ay, bx, by, w):
        px, py, dx, dy = x - ax, y - ay, bx - ax, by - ay
        t = max(0.0, min(1.0, (px * dx + py * dy) / (dx * dx + dy * dy)))
        return max(0.0, 1 - math.hypot(px - t * dx, py - t * dy) / w)
    h = max(line(0, -0.55, 0, 0.42, 0.085), line(-0.30, 0.30, 0.30, 0.30, 0.075))
    d = math.hypot(x, y - 0.53)
    h = max(h, max(0.0, 1 - abs(d - 0.10) / 0.05))
    a = math.atan2(y - 0.05, x)
    d = math.hypot(x, y - 0.05)
    if -math.pi * 0.86 < a < -math.pi * 0.14:
        h = max(h, max(0.0, 1 - abs(d - 0.58) / 0.085))
    for s in (-1, 1):
        h = max(h, line(s * 0.52, -0.20, s * 0.36, -0.26, 0.09), line(s * 0.52, -0.20, s * 0.60, -0.34, 0.07))
    return min(1.0, h * 1.6)


def simcloth(key, w, h, nx, ny, start, obstacles, mat, frames=90, thick=0.0012, uv_flip=False, stiff=6.0):
    """
    Cloth let fall and kept: `start(s, t)` gives each point's place before it falls, `obstacles` what it falls on. The
    fallen shape is kept in raw/cache so that a room is built in seconds; delete the file to drop it again.
    """
    import numpy as np
    here = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(here, "..", "raw", "cache", key + ".npy")
    v = [start(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    uv = [(i / nx, j / ny) for j in range(ny + 1) for i in range(nx + 1)]
    f = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    if os.path.exists(path):
        o = mesh(key, [tuple(p) for p in np.load(path)], f, mat, True, uv)
    elif not os.environ.get("SCENE_CLOTH"):
        print(f"NO CLOTH {key}: run cloth.py")
        return None
    else:
        o = mesh(key, v, f, mat, True, uv)
        for b in obstacles:
            c = b.modifiers.new("collide", "COLLISION")
            b.collision.thickness_outer = 0.004
            b.collision.cloth_friction = 18
            del c
        m = o.modifiers.new("cloth", "CLOTH")
        st = m.settings
        st.quality = 5
        st.mass = 0.18
        st.tension_stiffness = st.compression_stiffness = 14
        st.shear_stiffness = 6
        st.bending_stiffness = stiff * 0.05
        st.air_damping = 1.2
        cs = m.collision_settings
        cs.use_self_collision = True
        cs.self_distance_min = 0.004
        cs.distance_min = 0.004
        cs.collision_quality = 2
        m.point_cache.frame_end = frames
        sc = bpy.context.scene
        for fr in range(1, frames + 1):
            sc.frame_set(fr)
            if fr % 10 == 0:
                print("CLOTH", key, fr, flush=True)
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = ev.to_mesh()
        pts = [tuple(o.matrix_world @ q.co) for q in me.vertices]
        os.makedirs(os.path.dirname(path), exist_ok=True)
        np.save(path, np.array(pts, dtype=np.float32))
        ev.to_mesh_clear()
        o.modifiers.remove(m)
        for q, p in zip(o.data.vertices, pts):
            q.co = p
        for b in obstacles:
            b.modifiers.remove(b.modifiers["collide"])
        sc.frame_set(1)
    s = o.modifiers.new("thick", "SOLIDIFY")
    s.thickness = thick
    d = o.modifiers.new("sub", "SUBSURF")
    d.levels = d.render_levels = 2
    shade(o)
    return o


def bunting(colors, name="bunting"):
    """An ensign's stuff: loosely woven wool in cloths sewn side by side, let light through, soiled by powder and weather. `colors` run along U."""
    n = N(name)
    uv = n.coords("UV")
    s, t, _ = n.sep(uv)
    k = len(colors)
    col = colors[-1]
    for i in range(k - 2, -1, -1):
        col = n.mix(n.math("GREATER_THAN", s, (i + 1) / k), colors[i], col)
    c = n.coords()
    mott = n.noise(c, 9.0, 6, 0.65)
    col = n.mix(n.rng(mott, 0.40, 0.80, 0, 0.6), col, (0.12, 0.105, 0.085))
    seam = n.rng(n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", n.math("MULTIPLY", t, 6.0)), 0.5)), 0.485, 0.5)
    seam2 = n.math("MULTIPLY", n.rng(n.math("ABSOLUTE", n.math("SUBTRACT", n.math("FRACT", n.math("MULTIPLY", s, float(k))), 0.5)), 0.488, 0.5), 1.0)
    sm = n.math("MAXIMUM", seam, seam2)
    col = n.mix(n.math("MULTIPLY", sm, 0.45), col, (0.05, 0.045, 0.04))
    wv = n.math("MULTIPLY", n.wave(uv, 180, 0.3, 1, 3, "X"), n.wave(uv, 120, 0.3, 1, 3, "Y"))
    nm = n.bump(n.math("ADD", n.math("MULTIPLY", wv, 0.6), n.math("MULTIPLY", sm, 1.0)), 0.35, 0.0009)
    d = n.bsdf(col, 0.88, normal=nm, Sheen_Weight=0.35, Sheen_Roughness=0.5, Specular_IOR_Level=0.15)
    return n.done(n.mixsh(0.22, d, n.shader("ShaderNodeBsdfTranslucent", Color=col, Normal=nm)))

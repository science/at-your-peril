"""
One short job of one picture: the shot named is built and rendered at a few samples with one seed, and kept as a
multi-layer EXR with a pass for each light. `drive.mjs` runs this through the machine's gate, seed after seed; `develop.py`
averages the seeds, takes out the noise and writes what the page loads.

  blender -b --factory-startup -P render.py -- <shot> <out.exr> [--view name] [--seed N] [--spp N] [--scale 0.25] [--state a,b] [--crop x0,y0,x1,y1] [--blend file]
"""
import importlib
import json
import math
import os
import sys
import time

here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.join(here, "shots")]
sys.dont_write_bytecode = True

import bpy  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

import kit  # noqa: E402


def opt(args, name, default=None):
    return args[args.index(name) + 1] if name in args else default


def look_from(v):
    """The camera of one view: an eye in a chair seeing a band of the sphere, or a lens."""
    r = bpy.context.scene.render
    r.resolution_x, r.resolution_y = v["size"]
    if "pano" in v:
        cam = kit.camera(v["at"], (v["at"][0], v["at"][1] + 1, v["at"][2]), 18)
        cam.data.type = "PANO"
        cam.data.panorama_type = "EQUIRECTANGULAR"
        if (v.get("bend") or (0,))[0]:                                  # he bends forward, and what comes to him from above comes to the back of his head: Unreal turns such a picture level only (../unreal/sitting.py)
            b, a = math.radians(v["bend"][0]), v["bend"][1]; bpy.context.view_layer.update()
            cam.matrix_world = Matrix.Translation(v["at"]) @ (Matrix.Rotation(a, 3, "Z") @ Matrix.Rotation(b, 3, "X") @ Matrix.Rotation(-a, 3, "Z") @ cam.matrix_world.to_3x3()).to_4x4()
        lo0, lo1, la0, la1 = (math.radians(a) for a in v["pano"])
        cam.data.longitude_min, cam.data.longitude_max, cam.data.latitude_min, cam.data.latitude_max = lo0, lo1, la0, la1
    else:
        cam = kit.camera(v["at"], v["look"], v["lens"], roll=v.get("roll", 0.0))
        if "stop" in v:
            cam.data.dof.use_dof = True
            cam.data.dof.focus_distance = (Vector(v["look"]) - Vector(v["at"])).length
            cam.data.dof.aperture_fstop = v["stop"]
    return cam


def layout(shot, view, info, path):
    """What the page must know of the room: the camera, the papers it writes on, and the places the shot names."""
    s = bpy.context.scene
    cam = s.camera
    dg = bpy.context.evaluated_depsgraph_get()
    out = {"size": list(view["size"]), "groups": shot.GROUPS,
           "camera": {"matrix": [[round(c, 6) for c in r] for r in cam.matrix_world], "lens": cam.data.lens, "sensor": cam.data.sensor_width, **({"pano": view["pano"]} if "pano" in view else {})},
           "papers": {}, "ids": {}, "places": {k: list(v) for k, v in info.items() if isinstance(v, (tuple, list, Vector))}}
    for o in s.objects:
        if "live" in o:
            me = o.evaluated_get(dg).to_mesh()
            nx, ny = o["grid"]
            out["papers"][o["live"]] = {"nx": nx, "ny": ny, "points": [[round(c, 5) for c in (o.matrix_world @ v.co)] for v in me.vertices], "rows": list(o["rows"]) if "rows" in o else [0, 1]}
        if "id" in o:
            out["ids"][o["id"]] = o.pass_index
    with open(path, "w") as f:
        json.dump(out, f)


def main():
    args = sys.argv[sys.argv.index("--") + 1:]
    name, out = args[0], os.path.abspath(args[1])
    seed, spp, scale = int(opt(args, "--seed", 1)), int(opt(args, "--spp", 32)), float(opt(args, "--scale", 1))
    state = [x for x in opt(args, "--state", "").split(",") if x]
    s = kit.reset()
    shot = importlib.import_module(name)
    vname = opt(args, "--view", next(iter(shot.VIEWS)))
    view = shot.VIEWS[vname]
    s.render.resolution_percentage = round(scale * 100)
    kit.lightgroups(shot.GROUPS)
    t0 = time.time()
    info = shot.build(state, vname) or {}
    look_from(view)
    if view.get("probe"):                                           # the lamps themselves are to be seen in it, though no picture shows them; but not the flames, too small for it and too near him, which ../unreal/sitting.py lights
        for o in s.objects:
            if o.type == "LIGHT" and o.data.type != "SUN" and not o.name.startswith("flame"): o.visible_camera = True
    # Hands on ids: each thing the player can point at, by its name, over everything it is made of.
    k = 0
    for o in list(s.objects):
        if "id" in o:
            k += 1
            for c in [o, *o.children_recursive]:
                c.pass_index = k
    bpy.context.view_layer.update()
    os.makedirs(os.path.dirname(out), exist_ok=True)
    layout(shot, view, info, os.path.splitext(out)[0] + ".json")
    if "--blend" in args:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt(args, "--blend")))
    if spp == 0:
        return
    vl = bpy.context.view_layer
    vl.use_pass_z = True
    vl.use_pass_object_index = True
    vl.cycles.denoising_store_passes = True
    s.cycles.samples = spp
    s.cycles.seed = seed
    im = s.render.image_settings
    im.file_format = "OPEN_EXR_MULTILAYER"
    im.color_depth = "16"
    im.exr_codec = "ZIPS"
    if crop := opt(args, "--crop"):
        x0, y0, x1, y1 = (float(v) for v in crop.split(","))
        r = s.render
        r.use_border = True
        r.use_crop_to_border = True
        w, h = view["size"]
        # The crop is given in the picture's own pixels, from the top left.
        r.border_min_x, r.border_max_x = x0 / w, x1 / w
        r.border_min_y, r.border_max_y = 1 - y1 / h, 1 - y0 / h
    s.render.filepath = out + ".part.exr"
    t1 = time.time()
    bpy.ops.render.render(write_still=True)
    os.replace(out + ".part.exr", out)
    peak = [l for l in open("/proc/self/status") if l.startswith("VmHWM")][0].split()[1]
    print(f"RENDERED {name} seed {seed} spp {spp}: built {t1 - t0:.1f} s, rendered {time.time() - t1:.1f} s, peak {int(peak) // 1024} MB")


main()

"""The free finish of a still: its light and shade drawn together into strokes that run with the forms (Blender's own Kuwahara filter, the kind that follows edges),
broad where the picture is soft and fine where there is something to see; then the pub picture's warm varnish and a little of the canvas.
  blender -b --factory-startup -P wash.py -- <folder> <name>,<name>      reads <name>.png, writes <name>-wash.png"""
import os, sys
import bpy, numpy as np
import OpenImageIO as oiio

folder, names = sys.argv[sys.argv.index("--") + 1:][:2]


def rd(f):
    i = oiio.ImageInput.open(f); s = i.spec(); a = i.read_image(0, 0, 0, s.nchannels, oiio.FLOAT); i.close(); return a[..., :3]


def wr(f, a):
    o = oiio.ImageOutput.create(f); o.open(f, oiio.ImageSpec(a.shape[1], a.shape[0], 3, oiio.UINT8)); o.write_image((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); o.close()


def strokes(src, size, sharp, long, out):
    sc = bpy.data.scenes.new("s"); sc.use_nodes = True; t = sc.node_tree; t.nodes.clear()
    im = bpy.data.images.load(src); im.colorspace_settings.name = "Non-Color"
    a, k, c = (t.nodes.new(f"CompositorNode{n}") for n in ("Image", "Kuwahara", "Composite")); a.image = im
    k.variation = "ANISOTROPIC"; k.inputs["Size"].default_value = size
    for n, v in (("Uniformity", 3), ("Sharpness", sharp), ("Eccentricity", long)):
        if n in k.inputs: k.inputs[n].default_value = v
        else: setattr(k, n.lower(), v)
    t.links.new(a.outputs[0], k.inputs[0]); t.links.new(k.outputs[0], c.inputs[0])
    r = sc.render; r.resolution_x, r.resolution_y, r.resolution_percentage = *im.size, 100; r.filepath = out; r.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "Raw"; sc.display_settings.display_device = "sRGB"; sc.camera = bpy.data.objects["Camera"]; r.compositor_device = os.environ.get("COMPOSE", "CPU")
    bpy.ops.render.render(write_still=True, scene=sc.name); return rd(out)


def blur(a, n):
    for ax in (0, 1):
        c = np.cumsum(np.concatenate([np.repeat(np.take(a, [0], ax), n + 1, ax), a, np.repeat(np.take(a, [-1], ax), n, ax)], ax), ax); w = 2 * n + 1
        a = (np.take(c, range(w, c.shape[ax]), ax) - np.take(c, range(0, c.shape[ax] - w), ax)) / w
    return a


for n in names.split(","):
    src = f"{folder}/{n}.png"; a = rd(src); h, w, _ = a.shape; m = h / 1080
    fine, broad = (strokes(src, float(z) * m, .9, 1.4, f"/tmp/wash-{os.getpid()}{x}.png") for x, z in zip("ab", os.environ.get("BRUSH", "5,13").split(",")))
    g = a.mean(-1); busy = np.abs(g - blur(g, int(3 * m))); busy = np.clip(blur(busy, int(12 * m)) / .010, 0, 1)[..., None]
    p = fine * busy + broad * (1 - busy)
    # The edges of the strokes drawn up, as a loaded brush leaves them, and the lights and darks kept that the brush would level.
    p = p + .55 * (p - blur(p, max(1, int(2 * m)))); p = p + .25 * (blur(a, max(1, int(m))) - blur(p, max(1, int(m)))) * busy
    p = np.clip(p, 0, 1) ** np.array([1.0, 1.03, 1.10]) * np.array([1.01, .985, .93]) + np.array([.012, .008, .004])      # the varnish
    wr(f"{folder}/{n}-wash.png", p); print("AYP washed", n)
for x in "ab":
    f = f"/tmp/wash-{os.getpid()}{x}.png"
    if os.path.exists(f): os.remove(f)

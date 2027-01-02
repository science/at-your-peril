"""Develops the stills of ../shots.json: the room (../blender/render.py) and the man in it (sitting.py with SHOTS), photographed from one place, as one picture.
  blender -b --factory-startup -P still.py -- <folder> <name>,<name>
In the folder: room/<name>.exr, him/<name>.exr (he alone, for a shot with `front`), man/<name>.<light>.exr; it writes <name>.png.
A shot of several people has him/<name>.<who>.exr and man/<name>.<who>.<light>.exr for each, and the furthest off is laid in first. beyond/<name>.exr, if it is there, is what is
seen through the window (../blender/shots/roads.py for the castle)."""
import json, math, os, sys
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + "/../blender"]
import complexion
dev = {"__name__": "develop", "__file__": HERE + "/../blender/develop.py"}
exec(compile(open(dev["__file__"]).read().rsplit("\nmain()", 1)[0], "develop.py", "exec"), dev)
folder, names = sys.argv[sys.argv.index("--") + 1:][:2]
SHOTS = json.load(open(HERE + "/../shots.json"))
# How strong each light is and its colour, in the room; and by how much of that he is lit, Unreal's lamps not being the room's.
ROOM = {"inn": dict(sky=(2.4, (.78, .87, 1)), sun=(.8, (1, .66, .36)), fire=(.55, (1, .60, .34)), candle=(3, (1, .60, .30))),
        "flagship": dict(sky=(4.2, (.86, .94, 1)), sun=(.9, (1, .74, .45)), water=(3, (.9, 1, .96)), lamp=(7, (1, .58, .28)), candle=(7, (1, .58, .28)))}
ROOM["castle"] = dict(sky=(9.0, (.86, .93, 1)), sun=(6.0, (1, .92, .76)), fire=(.34, (1, .62, .34)))
ROOM["stair"] = dict(sky=(9.0, (1, .93, .80)), sun=(6.0, (1, .84, .58)))
ROOM["deck dawn"] = dict(sky=(1.6, (1, 1, 1)), sun=(0, (1, 1, 1)), town=(1, (1, .6, .3)))
ROOM["deck night"] = dict(sky=(4.5, (.75, .85, 1)), lantern=(110, (1, .56, .24)), town=(2.2, (1, .6, .3)))
ROOM["deck morning"] = dict(sky=(1.5, (.93, .97, 1)), sun=(1.6, (1, .93, .84)))
ROOM["deck sunup"] = dict(sky=(1.1, (1, .97, .93)), sun=(1.5, (1, .76, .48)))
ROOM["deck dusk"] = dict(sky=(1.0, (1, 1, 1)), lantern=(.9, (1, .58, .26)), town=(2.0, (1, .6, .3)))
ROOM["supper"] = dict(candle=(8.5, (1, .60, .30)), lamp=(3.0, (1, .58, .28)))
ROOM["surgeon"] = dict(lantern=(9, (1, .58, .26)), candle=(10, (1, .58, .28)))
ROOM["castlenight"] = dict(candle=(9, (1, .60, .30)), fire=(.30, (1, .58, .30)))
ROOM["study"] = dict(candle=(9, (1, .60, .30)), fire=(.30, (1, .58, .30)), sky=(1.0, (.95, .97, 1)))
ROOM["council"] = dict(sky=(2.6, (1, .945, 1.0)))
# In a room whose own light he is lit by, one number does for them all: what Unreal's picture is short of Blender's.
LIT = float(os.environ.get("LIT", "1"))
HIM = {"deck sunup": dict(sky=1.9, sun=1.4), "deck dusk": dict(sky=2.6, lantern=5.0, town=1), "supper": dict(candle=1.7, lamp=1.6), "council": dict(sky=1.55), "stair": dict(sky=1.55, sun=1.55), "castlenight": dict(candle=1.7, fire=2.0), "study": dict(candle=1.7, fire=2.0, sky=1.55), "surgeon": dict(lantern=1.7, candle=1.7), "deck night": dict(sky=3.0, lantern=3.3, town=1), "castle": dict(sky=1.9, sun=1.4, fire=2.0), "inn": dict(sky=.17, sun=.35, fire=.35, candle=.40), "flagship": dict(sky=.10, sun=1, lamp=.15)}
BEYOND = {"castle": dict(sky=(.85, (1, 1, 1)), sun=(.75, (1, .92, .8)))}

# How bright the harbour is through the glass.
PANES = {"inn": 1.0, "flagship": 2.0, "castle": 1.0}


def exr(f):
    d = f[:-4] + ".one"; os.makedirs(d, exist_ok=True)
    if not os.path.lexists(d + "/1.exr"): os.symlink(os.path.abspath(f), d + "/1.exr")
    return dev["read"](d)


def flat(f):
    i = dev["oiio"].ImageInput.open(f); s = i.spec(); a = i.read_image(0, 0, 0, s.nchannels, dev["oiio"].FLOAT); i.close(); return a[..., :3]


def small(a, h, w):
    """Made smaller, every point of it the average of what it covers."""
    for ax, n in ((0, h), (1, w)):
        c = np.concatenate([np.zeros_like(np.take(a, [0], ax)), np.cumsum(a, ax, dtype=np.float64)], ax); e = np.linspace(0, a.shape[ax], n + 1); i = np.minimum(e.astype(int), a.shape[ax] - 1)
        s = [1] * a.ndim; s[ax] = -1; f = (e - i).reshape(s); v = np.take(c, i, ax) * (1 - f) + np.take(c, i + 1, ax) * f; a = np.diff(v, axis=ax) * n / a.shape[ax]
    return a.astype(np.float32)


def beyond(s, h, w, n=""):
    f = f"{folder}/beyond/{n}.exr"
    if os.path.exists(f):
        b = exr(f); al, no = o.run(np.clip(b["albedo"], 0, 1)), o.run(b["normal"])
        return small(sum(np.maximum(o.run(b["groups"][g], al, no, True), 0) * k * np.array(c, np.float32) for g, (k, c) in BEYOND[s["room"]].items()), h, w)
    f = f"{folder}/panes/{n}.rgba"
    if os.path.exists(f):                                                   # the harbour itself, photographed by ../panes.ts from the same place
        y = small((np.fromfile(f, np.uint8).reshape(1080, 1920, 4)[::-1, :, :3] / 255.0).astype(np.float32) ** 2, h, w) if h <= 1080 else (np.fromfile(f, np.uint8).reshape(1080, 1920, 4)[::-1, :, :3] / 255.0) ** 2
        y = np.clip(y, 0, .985); a = 2.51 - 2.43 * y; b = .03 - .59 * y; y = (-b + np.sqrt(np.maximum(b * b + .56 * a * y, 0))) / (2 * a) / 1.25      # its film undone, as the page does it
        if s.get("stop"):                                                   # out of focus, as the room behind him is
            r = max(1, int(h * .011 * 2.0 / s["stop"] * 21 / s["fov"]))
            for _ in range(3):
                for ax in (0, 1):
                    q = np.concatenate([np.repeat(np.take(y, [0], ax), r + 1, ax), y, np.repeat(np.take(y, [-1], ax), r, ax)], ax).cumsum(ax); L = q.shape[ax]
                    y = (np.take(q, range(2 * r + 1, L), ax) - np.take(q, range(0, L - 2 * r - 1), ax)) / (2 * r + 1)
        return (y * PANES[s["room"]]).astype(np.float32)
    """What is seen through the open window: a pale sky down to the horizon, and the water under it."""
    e, a = np.array(s["eye"]), np.array(s["at"]); f = (a - e) / np.linalg.norm(a - e); x = np.cross(f, (0, 0, 1)); x /= np.linalg.norm(x); y = np.cross(x, f); t = math.tan(math.radians(s["fov"] / 2))
    j, i = np.mgrid[0:h, 0:w]; d = f + ((i + .5) / w * 2 - 1)[..., None] * t * w / h * x + (1 - (j + .5) / h * 2)[..., None] * t * y
    up = np.degrees(np.arcsin(d[..., 2] / np.linalg.norm(d, axis=-1)))[..., None]; k = np.clip(up / 30, 0, 1) ** .7
    sky = (1 - k) * np.array([.62, .55, .45]) + k * np.array([.26, .33, .42]); sea = np.array([.20, .225, .23]) * (1 + np.clip(up / 25, -.6, 0))
    m = np.clip(up / .6 + .5, 0, 1); return (sky * m + sea * (1 - m)).astype(np.float32)


o = dev["Oidn"]()
for n in names.split(","):
    s = SHOTS[n]; r = exr(f"{folder}/room/{n}.exr"); h, w = r["alpha"].shape; key = f"{s['room']} {s.get('state', '').split(',')[0]}"; key = key if key in ROOM else s["room"]; light = ROOM[key]; lit = HIM.get(key) or dict.fromkeys(light, LIT)
    light = {g: (k * s.get("lights", {}).get(g, 1), c) for g, (k, c) in light.items()}      # `lights`: this one light stronger or weaker in this picture
    alb, nor = o.run(np.clip(r["albedo"], 0, 1)), o.run(r["normal"])
    pic = sum(np.maximum(o.run(r["groups"][g], alb, nor, True), 0) * k * np.array(c, np.float32) for g, (k, c) in light.items() if g in r["groups"])
    # One mask for all three colours, and what is all but solid is solid: the denoiser gives it in steps, not the same in each, and seven times as bright as the wall the harbour drew them there in green.
    if s["room"] not in PANES: r["alpha"][:] = 1          # out of doors: the sky is in the picture already
    al = np.clip((o.run(np.repeat(r["alpha"][..., None], 3, -1)).mean(-1, keepdims=True) - .01) / .98, 0, 1); pic = pic + (1 - al) * beyond(s, h, w, n)
    if "tint" in s: pic = pic * np.array(s["tint"], np.float32)      # the day a little warmer or colder than the skylight has it, on all that is in the picture
    if "flag" in s: x = np.clip((np.arange(w) / w - .50) / .38, 0, 1)[None, :, None]; pic *= 1 - (1 - s["flag"]) * x * x * (3 - 2 * x)      # a black flag set to the lamps, so that it is quiet where the words will lie
    men = [] if os.environ.get("EMPTY") else sorted(({**s, **m, "file": f"{n}.{m['man']}"} for m in s["men"]), key=lambda m: -math.dist(m["him"][:2], s["eye"][:2])) if "men" in s else [{**s, "file": n}] if s.get("man") else []
    laid = np.full((h, w), np.inf, np.float32)                          # how far off is whoever has been laid here already: an arm held out before his neighbour is before him, though he sits further off
    for m in men:
        away = flat(f"{folder}/man/{m['file']}.away.exr").mean(-1); a = np.clip(1 - away / np.percentile(away, 99), 0, 1)[..., None]
        skin = lambda c: np.array(c, np.float32) ** (.38 if key in HIM else .7)      # his lamps are the room's, less coloured: skin is red enough of itself
        man = sum(flat(f"{folder}/man/{m['file']}.{g}.exr") * light[g][0] * v * m.get("gain", {}).get(g, 1) * skin(light[g][1]) for g, v in lit.items())
        if "low" in m: t0, t1, k = m["low"]; y = np.clip((np.arange(man.shape[0]) / man.shape[0] - t0) / (t1 - t0), 0, 1)[:, None, None]; man *= 1 - (1 - k) * y * y * (3 - 2 * y)      # and one before a lantern on the deck, or their legs are brighter than their faces
        if "tint" in s: man = man * np.array(s["tint"], np.float32)
        man = complexion.put_right(man, m["man"], share=m.get("pale", 1.0))
        if man.shape[0] != h:      # the room was tried at less than its size
            man, a = small(man, h, w), small(a, h, w)
        see = np.ones((h, w), np.float32)
        if s.get("front"):
            zr, zm = r["depth"], exr(f"{folder}/him/{m['file']}.exr")["depth"].copy()
            for _ in range(h // 60):                                    # Unreal's outline of him is not quite Blender's: past it he is as far off as his edge is
                near = np.min([np.roll(zm, d, x) for d in (1, -1) for x in (0, 1)], 0); zm = np.where(zm < 50, zm, near)
            see = np.where(zm < 50, (zr > zm - .012) & (laid > zm - .03), True).astype(np.float32); laid = np.where((zm < 50) & (a[..., 0] * see > .5), zm, laid)
            for _ in range(1): see = (see + np.roll(see, 1, 0) + np.roll(see, 1, 1) + np.roll(np.roll(see, 1, 0), 1, 1)) / 4
        pic = pic * (1 - a * see[..., None]) + man * see[..., None]
    dev["write"](f"{folder}/{n}{'-empty' if os.environ.get('EMPTY') else ''}.png", dev["u8"](dev["to_srgb"](dev["film"](pic * 1.05 * s.get("exposure", 1)))))
    print("AYP still", n, w, h)

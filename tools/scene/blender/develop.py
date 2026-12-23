"""
Develops what `render.py` made: averages the seeds of one picture, takes the noise out of each light's pass (Open Image
Denoise, which Blender carries), and writes a preview, or the pictures the page loads.

  blender -b --factory-startup -P develop.py -- <folder of EXRs> <out> [--preview "candle=1:1,.5,.18;sky=1:.45,.6,1"] [--exposure 1] [--plates] [--no-denoise]

A plate is one light's picture, white-lit, kept as light divided by its own scale and raised to 1/2.2, so that eight
bits hold the shadows. The page undoes both, and does the tinting, the adding and the film.
"""
import ctypes
import glob
import json
import os
import sys

import bpy
import numpy as np
import OpenImageIO as oiio

here = os.path.dirname(os.path.abspath(__file__))


def opt(args, name, default=None):
    return args[args.index(name) + 1] if name in args else default


class Oidn:
    """The denoiser's C interface, called straight from the library Blender ships."""

    def __init__(self):
        lib = os.path.join(os.path.dirname(bpy.app.binary_path), "lib", "libOpenImageDenoise.so.2")
        L = self.L = ctypes.CDLL(lib)
        vp = ctypes.c_void_p
        L.oidnNewDevice.restype = vp
        L.oidnNewDevice.argtypes = [ctypes.c_int]
        for f in ("oidnCommitDevice", "oidnReleaseFilter", "oidnCommitFilter", "oidnExecuteFilter"):
            getattr(L, f).argtypes = [vp]
        L.oidnSetDeviceInt.argtypes = [vp, ctypes.c_char_p, ctypes.c_int]
        L.oidnNewFilter.restype = vp
        L.oidnNewFilter.argtypes = [vp, ctypes.c_char_p]
        L.oidnSetFilterBool.argtypes = [vp, ctypes.c_char_p, ctypes.c_bool]
        sz = ctypes.c_size_t
        L.oidnSetSharedFilterImage.argtypes = [vp, ctypes.c_char_p, vp, ctypes.c_int, sz, sz, sz, sz, sz]
        L.oidnGetDeviceError.argtypes = [vp, ctypes.POINTER(ctypes.c_char_p)]
        L.oidnGetDeviceError.restype = ctypes.c_int
        L.oidnGetNumPhysicalDevices.restype = ctypes.c_int
        # The graphics card (3 is CUDA) if the library can reach one, else the processor (1).
        err = ctypes.c_char_p()
        self.dev = None
        for kind in ((1,) if os.environ.get("DENOISE") == "cpu" else (3, 1)):
            dev = L.oidnNewDevice(kind)
            if not dev:
                continue
            if kind == 1:
                L.oidnSetDeviceInt(dev, b"numThreads", 6)
            L.oidnCommitDevice(dev)
            if L.oidnGetDeviceError(dev, ctypes.byref(err)) == 0:
                self.dev, self.gpu = dev, kind == 3
                break
        if not self.dev:
            raise RuntimeError("no denoiser")
        for f in ("oidnNewBuffer",):
            getattr(L, f).restype = vp
            getattr(L, f).argtypes = [vp, sz]
        L.oidnReleaseBuffer.argtypes = [vp]
        L.oidnWriteBuffer.argtypes = [vp, sz, sz, vp]
        L.oidnReadBuffer.argtypes = [vp, sz, sz, vp]
        L.oidnSetFilterImage.argtypes = [vp, ctypes.c_char_p, vp, ctypes.c_int, sz, sz, sz, sz, sz]

    def run(self, color, albedo=None, normal=None, clean=False):
        L = self.L
        h, w, _ = color.shape
        f = L.oidnNewFilter(self.dev, b"RT")
        keep = []

        def put(n, a, send=True):
            a = np.ascontiguousarray(a, dtype=np.float32)
            buf = L.oidnNewBuffer(self.dev, a.nbytes)
            if send:
                L.oidnWriteBuffer(buf, 0, a.nbytes, a.ctypes.data)
            keep.append(buf)
            L.oidnSetFilterImage(f, n, buf, 3, w, h, 0, 0, 0)
            return a, buf

        put(b"color", color)
        if albedo is not None:
            put(b"albedo", albedo)
            put(b"normal", normal)
        out, back = put(b"output", np.zeros_like(color), False)
        L.oidnSetFilterBool(f, b"hdr", True)
        if clean:
            L.oidnSetFilterBool(f, b"cleanAux", True)
        L.oidnCommitFilter(f)
        L.oidnExecuteFilter(f)
        msg = ctypes.c_char_p()
        if L.oidnGetDeviceError(self.dev, ctypes.byref(msg)):
            raise RuntimeError(msg.value)
        L.oidnReadBuffer(back, 0, out.nbytes, out.ctypes.data)
        L.oidnReleaseFilter(f)
        for x in keep:
            L.oidnReleaseBuffer(x)
        return out


def read(folder):
    """Every seed's EXR averaged, by pass; depth and ids are the first seed's, being no matter of chance."""
    files = sorted(f for f in glob.glob(os.path.join(folder, "*.exr")) if not f.endswith(".part.exr"))
    if not files:
        raise SystemExit(f"no EXRs in {folder}")
    total, names = None, None
    first = None
    for f in files:
        i = oiio.ImageInput.open(f)
        spec = i.spec()
        px = i.read_image(0, 0, 0, spec.nchannels, oiio.FLOAT)
        i.close()
        names = list(spec.channelnames)
        first = px if first is None else first
        total = px.astype(np.float64) if total is None else total + px
    total = (total / len(files)).astype(np.float32)

    def get(p, ch="RGB", src=total):
        return np.stack([src[..., names.index(f"ViewLayer.{p}.{c}")] for c in ch], -1)

    groups = [n.split(".")[1][len("Combined_"):] for n in names if n.startswith("ViewLayer.Combined_") and n.endswith(".R")]
    z = next(n for n in names if n.startswith("ViewLayer.Depth."))
    ix = next((n for n in names if n.startswith("ViewLayer.IndexOB.")), None)
    return {
        "n": len(files),
        "groups": {g: get("Combined_" + g) for g in groups},
        "alpha": get("Combined", "A")[..., 0],
        "albedo": get("Denoising Albedo"),
        "normal": get("Denoising Normal", "XYZ"),
        "depth": first[..., names.index(z)],
        "ids": first[..., names.index(ix)] if ix else None,
    }


def film(x):
    """The film curve the page is to use too (the page is not written yet): a soft toe and shoulder."""
    x = np.maximum(x, 0)
    return np.clip((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0, 1)


def to_srgb(x):
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * np.power(np.maximum(x, 1e-9), 1 / 2.4) - 0.055)


def write(path, a):
    """8-bit picture, or 16-bit if the array is uint16."""
    a = np.ascontiguousarray(a)
    if a.ndim == 2:
        a = a[..., None]
    t = oiio.UINT16 if a.dtype == np.uint16 else oiio.UINT8
    o = oiio.ImageOutput.create(path)
    spec = oiio.ImageSpec(a.shape[1], a.shape[0], a.shape[2], t)
    o.open(path, spec)
    o.write_image(a)
    o.close()


def u8(x, dither=False):
    v = np.clip(x, 0, 1) * 255
    if dither:
        v = v + np.random.default_rng(7).uniform(-0.5, 0.5, v.shape)
    return np.clip(np.round(v), 0, 255).astype(np.uint8)


def main():
    args = sys.argv[sys.argv.index("--") + 1:]
    folder, out = args[0], args[1]
    d = read(folder)
    os.makedirs(os.path.dirname(os.path.abspath(out)) or ".", exist_ok=True)
    if "--no-denoise" not in args:
        dn = Oidn()
        alb = dn.run(np.clip(d["albedo"], 0, 1))
        nor = dn.run(d["normal"])
        for g in d["groups"]:
            d["groups"][g] = np.maximum(dn.run(d["groups"][g], alb, nor, True), 0)
        a3 = np.repeat(d["alpha"][..., None], 3, -1)
        d["alpha"] = np.clip(dn.run(a3)[..., 0], 0, 1)
    if pv := opt(args, "--preview"):
        exp = float(opt(args, "--exposure", 1))
        tot = 0
        for part in pv.split(";"):
            g, v = part.split("=")
            k, tint = v.split(":") if ":" in v else (v, "1,1,1")
            if g in d["groups"]:
                tot = tot + d["groups"][g] * float(k) * np.array([float(c) for c in tint.split(",")], np.float32)
        if bk := opt(args, "--behind"):
            # What stands in for the view through a window, where the picture is open.
            tot = tot + (1 - d["alpha"][..., None]) * np.array([float(c) for c in bk.split(",")], np.float32)
        if "--green" in args:
            # The openings filled with one flat colour, to be cut out again.
            a = d["alpha"][..., None]
            a = np.where(a < 0.02, 0, np.where(a > 0.98, 1, a))
            pic = to_srgb(film(tot * exp / np.maximum(a, 0.05))) * a + (1 - a) * np.array([0, 1, 0], np.float32)
            write(out, u8(pic))
            return
        write(out, u8(to_srgb(film(tot * exp)), True))
        print("PREVIEW", out, "from", d["n"], "seeds;", {g: round(float(v.mean()), 4) for g, v in d["groups"].items()})
    if "--plates" in args:
        # `out` is a folder. Each light's picture; those named by --half at half the size, which the page uses only for how
        # they differ from a whole one. Alpha, depth (one over the distance, 16 bits in two) and ids go small. make.sh turns them to webp.
        os.makedirs(out, exist_ok=True)
        half = opt(args, "--half", "").split(",")
        dead = opt(args, "--drop", "").split(",")
        h, w = d["alpha"].shape
        meta = {"seeds": d["n"], "size": [int(w), int(h)], "scale": {}, "half": []}

        def small(a, k):
            a = a[: h // k * k, : w // k * k]
            return a.reshape(h // k, k, w // k, k, -1).mean((1, 3))

        for g, v in d["groups"].items():
            if g in dead or float(v.max()) < 1e-5:
                continue
            s = float(max(np.percentile(v.max(-1), 99.8) * 1.3, 1e-4))
            meta["scale"][g] = s
            if g == "stove" and float(v.max()) > 8 * s:
                # Coals are hundreds of times brighter than the light they throw, and one picture of 8 bits cannot hold both: what
                # is over the top of this one goes in another, with a scale of its own.
                over = small(np.maximum(v - s, 0), 2)
                top = float(np.percentile(over.max(-1)[over.max(-1) > s], 99.5))
                meta["scale"]["coals"] = top
                meta["half"].append("coals")
                write(os.path.join(out, "coals.png"), u8(np.power(np.clip(over / top, 0, 1), 1 / 2.2), True))
            if g in half:
                v = small(v, 2)
                meta["half"].append(g)
            write(os.path.join(out, g + ".png"), u8(np.power(np.clip(v / s, 0, 1), 1 / 2.2), True))
        if float(d["alpha"].min()) < 0.98:
            meta["open"] = True
            write(os.path.join(out, "alpha.png"), u8(d["alpha"]))
        near, far, k = 0.15, 12.0, 8
        # The nearest thing in each block, so that an edge keeps to the thing in front.
        z = d["depth"][: h // k * k, : w // k * k].reshape(h // k, k, w // k, k).transpose(0, 2, 1, 3).reshape(h // k, w // k, -1)
        z = np.partition(z, k * k // 4, -1)[..., k * k // 4]
        q = np.round(np.clip((1 / np.clip(z, near, far) - 1 / far) / (1 / near - 1 / far), 0, 1) * 65535).astype(np.uint32)
        write(os.path.join(out, "depth.png"), np.stack([q >> 8, q & 255, np.zeros_like(q)], -1).astype(np.uint8))
        meta["near"], meta["far"] = near, far
        if d["ids"] is not None:
            write(os.path.join(out, "ids.png"), np.clip(np.round(d["ids"][2::4, 2::4]), 0, 255).astype(np.uint8))
        with open(os.path.join(out, "meta.json"), "w") as f:
            json.dump(meta, f)
        print("PLATES", out, meta)


main()

"""A row of plain figures to be looked at: the postures of ../folk.py, those named in ROW, or all of them."""
import os

import folk
import week
from kit import *  # noqa: F403

GROUPS = week.GROUPS
VIEWS = {"row": week.view((0.0, -6.4, 1.7), (0.0, 0.0, 0.95), 42), "side": week.view((-9.5, -1.0, 1.9), (0.0, 0.0, 0.75), 46)}


def build(state, name):
    bpy.context.scene.render.threads = int(os.environ.get("THREADS", 3)); week.night((0.5, 0.5, 0.5), (0.35, 0.37, 0.4), 2.0); box("floor", (40, 40, 0.1), (0, 0, -0.05), mat=plain((0.25, 0.24, 0.22), 0.9), bev=0)
    row = [q.split(":") for q in os.environ.get("ROW", "").split(",") if q] or [[k] for k in folk.POSES]; n = 5
    for i, (pose, *more) in enumerate(row):
        x, y = (i % n - (min(n, len(row)) - 1) / 2) * 1.25, (i // n) * 3.4; woman = "gown" in more; laid = "back" if pose == "lies" else None
        folk.person(("Corlay" if woman else ("Armand", "Renouf", "AbbeTwo", "Ashby", "Penhallow")[i % 5]), pose, (x, y), float(os.environ.get("TURN", 0.6)), 0.0 + 0.6 * (i // n), wear=("gown", "hat:coif") if woman else ("jacket", "breeches", ("hat:breton", "hat:cap", "hat:cocked", "hat:round")[i % 4]) + (("fleece",) if i % 3 == 0 else ()) + (("bound:leg_l:0.6",) if i % 4 == 1 else ()) + (("beard",) if i % 2 else ()), seed=i, laid=laid)
    return {}

"""
Captain d'Auvergne's room over the gate at Gorey before daylight, 19 December 1796 (docs/design/level-3-the-news.md): the room of castle.py with its window black, the fire burnt low at the
right, and one candle. State `candle:x:y:power:z`: the candle, its flame so high above the floor, for he holds it in his hand; `sheet:x:y:z:turn:lean`: the paper that he reads, its middle there.
"""
import castle
import props as P
import seated
from kit import *  # noqa: F403

GROUPS = ["candle", "fire"]
VIEWS = {**still_views("castlenight")}


def held(state, view, paper_=(0.78, 0.71, 0.56)):
    """What is in somebody's hands: candlesticks and sheets of paper, each where the state says. study.py has them from here."""
    for q in (x.split(":") for x in state if x.startswith("candle:")):
        x, y, k, z = float(q[1]), float(q[2]), float(q[3]), float(q[4]); things, top = P.candlestick(burnt=0.075); group(things, (x, y, z - top - 0.008), (0, 0, 1.2), "candle"); point("flame", (x, y, z), k, 0.010, "candle")
        if not view.startswith("probe"):
            import supper
            supper.wax_flame((x, y, z - 0.008))
    for k, q in enumerate(x.split(":") for x in state if x.startswith("sheet:")):
        x, y, z, turn, lean = map(float, q[1:6]); n = N("held%d" % k); c = n.coords("UV"); u, v, _ = n.sep(c)      # written over in lines, and thin enough for the candle to come through
        line = n.math("GREATER_THAN", n.math("FRACT", n.math("MULTIPLY", v, 24.0)), 0.60); word = n.math("GREATER_THAN", n.noise(n.comb(n.math("MULTIPLY", u, 26.0), n.math("FLOOR", n.math("MULTIPLY", v, 24.0)), float(k)), 1.0, 3, 0.6), 0.42)
        ink = n.math("MULTIPLY", n.math("MULTIPLY", line, word), n.math("MULTIPLY", n.math("LESS_THAN", u, 0.90), n.math("GREATER_THAN", u, 0.12))); col = n.mix(n.math("MULTIPLY", ink, 0.55), paper_, (0.10, 0.07, 0.045))
        m = n.done(n.mixsh(0.35, n.bsdf(col, 0.9, Specular_IOR_Level=0.1), n.shader("ShaderNodeBsdfTranslucent", Color=col)))
        o = P.sheet("held", 0.20, 0.25, 30, 40, 0.012, (0.5,), m, 11.0 + k, 0.004); o.location, o.rotation_mode = (x, y, z), "XYZ"; o.rotation_euler = (lean, 0, turn)


def build(state, view):
    s = set(state); castle.walls(); castle.window(); castle.floor(); castle.ceiling(); castle.hearth(); castle.table(); castle.about(s)
    for o in bpy.data.objects:                                           # the fire has been let go down since midnight
        if o.type == "LIGHT" and o.name.startswith(("fire", "embers")): o.data.energy *= 0.35
    held(state, view); seated.seat(state)
    return {}

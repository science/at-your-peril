"""What a night of pictures has still to do, worked out from the files on disk and from what the eye has said; nothing is run here (night.py runs it). See docs/design/how-a-picture-is-made.md.

A picture goes through these stages. The capital words are the stops, at which somebody must look at a contact sheet and say good or again (`verdict`):
  a face that is not made: sheet, FACES, made, film        its clothes: coat, worn, head        then: try, TRIES, room, man, still, STILLS, words, paint, PAINTINGS
A stage is done when everything it writes is there and whole. Said `again`, a picture goes on under a new name (its attempt), and nothing is written over what there was."""
import ast, json, os, re, struct
from dataclasses import dataclass, field

STOPS = ("faces", "tries", "stills", "paintings")
RUNG = {k: i for i, k in enumerate(("sheet", "made", "coat", "worn", "try", "film", "head", "port", "words", "paint", "link", "room", "scene", "still", "man"))}      # of two stages that can begin, the one named first here does: the cheapest proof first
UNREAL, FILM, MADE = 16600, 25000, 21000                                  # megabytes that must be free: job.sh waits for the first of itself; the others by what they were measured to take (23.8 and 19.9 GB)
SIZE, TRACE, SCALE, SPP, PSPP = "1440", "300", ".75", "220", "400"        # the full photographs, as the nine of T286 were taken
TRY_SCALE, TRY_SPP = ".35", "48"


@dataclass
class Stage:
    kind: str; what: str; lane: str; minutes: float; mb: int
    out: list = field(default_factory=list); needs: list = field(default_factory=list)
    run: list = field(default_factory=list)      # commands, one after another: (arguments, further environment, folder)
    names: list = field(default_factory=list)    # the pictures (or faces) that hang upon it
    stop: str = "stills"                         # the stop it leads to
    cost: float = 0
    @property
    def key(self): return f"{self.kind} {self.what}"


@dataclass
class Place:
    code: str; raw: str; ue: str; run: str       # this checkout; the main checkout's tools/scene/raw; ~/.local/opt/unreal; the night's name
    @property
    def night(self): return f"{self.raw}/jersey/nights/{self.run}"
    @property
    def stills(self): return f"{self.raw}/jersey/stills"
    @property
    def painted(self): return f"{self.raw}/jersey/painted"
    @property
    def work(self): return f"{self.ue}/work"
    @property
    def content(self): return f"{self.ue}/projects/Portrait/Content"
    def photo(self, attempt): return self.run if attempt == 1 else f"{self.run}.{attempt}"


# ---- what is known of the scenes, read from where it is kept

def table(path, name):
    """The keys of a table of a script that cannot be run here (it wants Unreal), or the whole of it if it is plain."""
    body = [n for n in ast.parse(open(path).read()).body if isinstance(n, ast.Assign)]
    for n in body:
        if getattr(n.targets[0], "id", "") == name:
            try: return ast.literal_eval(n.value)
            except ValueError: return {**{k.value: None for k in n.value.keys if isinstance(k, ast.Constant)}, **{t.slice.value: None for m in body for t in m.targets if isinstance(t, ast.Subscript) and getattr(t.value, "id", "") == name and isinstance(t.slice, ast.Constant)}}      # and those written in below it
    raise KeyError(name)


def lights_of(sitting):
    """The lights of each room that is lit by its own probe (ROOMS in ../unreal/sitting.py)."""
    return {m[1]: tuple(ast.literal_eval(f"({m[2]})")) for m in re.finditer(r'^ROOMS\["(\w+)"\] = dict\(.*?probe=\(([^)]*)\)', open(sitting).read(), re.M)}


@dataclass
class Book:
    shots: dict; cards: dict; cast: dict; recipes: set; cuts: set; poses: set; worn: dict; lights: dict
    @staticmethod
    def read(code):
        t = f"{code}/tools/scene"; u = t + "/unreal"
        cast = json.load(open(t + "/night/cast.json")); cast.pop("_", None)
        cards = json.load(open(t + "/cards.json")); cards = {**cards, "pictures": {**cards.get("planned", {}), **cards["pictures"]}}      # those that no scene asks for yet are made like the others
        return Book(json.load(open(t + "/shots.json")), cards, cast, set(table(u + "/people.py", "PEOPLE")), set(table(u + "/coat/coat.py", "CUTS")), set(table(u + "/coat/coat.py", "POSES")) | {"standing-cloak"},
                    table(u + "/wardrobe.py", "WORN"), lights_of(u + "/sitting.py"))


def read_list(path):
    """The night's list: names, or a table of names with what is to be told of each (how-a-picture-is-made.md)."""
    a = json.load(open(path)); a = {"pictures": a} if isinstance(a, list) else a
    p = a["pictures"]; return {**a, "pictures": {n: {} for n in p} if isinstance(p, list) else p, "people": a.get("people", {})}


def men_of(shot): return [{**shot, **m} for m in shot.get("men", [shot]) if m.get("man")]
def cut_of(who, pose): return who.get("cuts", {}).get(pose, who["cut"])      # a surgeon has his coat off when he works
def layer(name, shot, m): return f"{name}.{m['man']}" if "men" in shot else name
def probe_of(room, m): return "probe-%s-%d-%d-%d" % (room, *(round(100 * v) for v in (*m["him"][:2], m.get("face", 1.25)))) + m.get("probe", "")      # as shoot.py names it


# ---- the files

LINES = {0: 1, 1: 1, 2: 1, 3: 16, 4: 32, 5: 16, 6: 32, 7: 32, 8: 32, 9: 256}      # of an EXR, how many lines are kept together, by its compression


def whole(path):
    """Whether a file was written to its end: a picture that Unreal was closed in the middle of has its name already, and must not be taken for one that is done."""
    try:
        size = os.path.getsize(path)
        if os.path.isdir(path): return True
        if not size: return False
        with open(path, "rb") as f:
            if path.endswith(".png"):      # from part to part to its end mark: Unreal writes notes of its own behind that
                f.seek(8)
                while len(h := f.read(8)) == 8:
                    if h[4:] == b"IEND": return True
                    f.seek(int.from_bytes(h[:4], "big") + 4, 1)
                return False
            if path.endswith(".json"): json.load(f); return True
            if not path.endswith(".exr"): return True
            magic, version = struct.unpack("<II", f.read(8))
            if magic != 20000630: return False
            if version & 0x1A00: return True      # in tiles, deep or in parts: not of our making
            def text():
                s = b""
                while (c := f.read(1)) not in (b"\0", b""): s += c
                return s
            box, lines = None, 1
            while a := text():
                text(); n, = struct.unpack("<i", f.read(4)); v = f.read(n)
                if a == b"dataWindow": box = struct.unpack("<4i", v)
                if a == b"compression": lines = LINES.get(v[0], 1)
            n = -(-(box[3] - box[1] + 1) // lines); at = struct.unpack(f"<{n}Q", f.read(8 * n))
            if not all(at): return False
            f.seek(max(at)); _, last = struct.unpack("<ii", f.read(8)); return max(at) + 8 + last <= size
    except (OSError, ValueError, struct.error, TypeError): return False


class World:
    """The disk, the journal and the verdicts as they are now. `broken` holds what a stage that never ended was to write."""
    def __init__(self, journal=(), verdicts=()):
        self.broken, self.fails, begun = set(), {}, {}
        for e in journal:
            if e["what"] == "begun": begun[e["key"]] = e.get("out", [])
            if e["what"] == "done": begun.pop(e["key"], None)
            if e["what"] == "failed":
                for n in e["names"]: self.fails[(e["kind"], n)] = self.fails.get((e["kind"], n), 0) + 1
            if e["what"] == "retry": self.fails = {k: v for k, v in self.fails.items() if e.get("names") and k[1] not in e["names"]}
        for out in begun.values(): self.broken |= {o for o in out if not o.endswith((".exr", ".png"))}      # pictures are looked into; a figure or a coat cannot be
        self.said = {}
        for v in verdicts: self.said.setdefault((v["stop"], v["name"]), []).append(v)
        self.seen = {}
    def has(self, path):
        if path in self.broken: return False
        if not self.seen.get(path): self.seen[path] = whole(path)
        return self.seen[path]
    def verdict(self, stop, name):
        """(which attempt it is at, what was said of that one: good, drop or nothing yet, the last `again`)."""
        a, now, last = 1, None, {}
        for v in self.said.get((stop, name), []):
            if v["say"] == "again": a, now, last = a + 1, None, v
            else: now = v["say"]
        return a, now, last
    def failed(self, kind, name): return self.fails.get((kind, name), 0)
    def read(self, path): return json.load(open(path))


# ---- the stages

def wrap(p, lane, mb, cores, label, args, env=None, cwd="", lock=False):
    """A command under the machine's gate, on the card (one thing at a time has it, by its lock) or on the processor alone."""
    return ([*(["flock", "/tmp/ayp-unreal.lock"] if lock else []), "nice", "-n", "10", p.code + "/scripts/gate.sh", "--mb", str(mb), "--cores", str(cores), "--label", label, "--", *args], {**(env or {}), **({} if lane == "card" else {"CUDA_VISIBLE_DEVICES": ""})}, cwd or p.code + "/tools/scene/unreal")


def unreal(p, who, script, seconds, env, mb=12000, cores=2):      # measured 2026-12-30: a head takes 175 s of the processor in 165 s
    return wrap(p, "card", mb, cores, "unreal: " + who, ["./job.sh", script, str(seconds)], {"AYP_PROJECT": f"{p.ue}/projects/Portrait/Portrait.uproject", **env}, lock=True)


BLENDER = os.path.expanduser("~/.local/opt/blender-4.5.9/blender")


def stages(night, book, p, w):
    """(everything that is still to be done as far as the eye has said so, {picture: why it cannot go on}, {stop: [(name, attempt, picture, words)]} of what waits to be looked at)."""
    todo, held, look = [], {}, {s: [] for s in STOPS}
    cast = {**book.cast, **night["people"]}; unreal_dir = p.code + "/tools/scene/unreal"; scene = p.code + "/tools/scene"
    pictures = {}
    for n, more in night["pictures"].items():      # what can be known to be wrong before anything is begun
        how = more.get("how", "people"); s = book.shots.get(n)
        if how == "head": s = {"room": "studio", "man": more["man"], "pose": None}
        if how == "scene": s = {"room": more.get("set", "week")}
        if s is None: held[n] = "it has no shot in shots.json: its camera and its people are to be written first"; continue
        if how in ("people", "blocks") and s["room"] not in book.lights: held[n] = f"the room {s['room']} is not lit by its own probe: not a room the night can photograph"; continue
        men = men_of(s); bad = [m["pose"] for m in men if m["pose"] and m["pose"] not in book.poses] + [f"no line for {m['man']} in night/cast.json" for m in men if m["man"] not in cast] + [f"no cut {cut_of(cast[m['man']], m['pose'])}" for m in men if m["man"] in cast and cut_of(cast[m["man"]], m["pose"]) not in book.cuts]
        if bad: held[n] = "not known: " + ", ".join(bad); continue
        if not n.startswith("face-") and n not in book.cards["pictures"] and not more.get("seen"): held[n] = "it has no card in cards.json, and no `seen` in the list: the paint could not be told what it is"; continue
        if "drop" in [w.verdict(s_, n)[1] for s_ in STOPS]: held[n] = "dropped by the eye"; continue
        if how == "scene" and not os.path.exists(f"{scene}/blender/shots/{s['room']}.py"): held[n] = f"there is no set {s['room']} in blender/shots"; continue
        pictures[n] = (how, s, men, more)
    bp = lambda who: f"{p.content}/Cine/{who}/BP_{who}.uasset"

    # The people: a face that is not built is seen on a quick sheet first, then made with its rig, and after the small tries built for film.
    waits_for = {}
    for n, (_, _, men, _) in pictures.items():
        for m in men: waits_for.setdefault(m["man"], []).append(n)
    fresh, sheets = [], {}
    films = []
    for who, ns in waits_for.items():
        if w.has(bp(who)): continue
        fresh.append(who)
        if who not in book.recipes:
            for n in ns: held[n] = f"{who} has no recipe in people.py"
            continue
        a, said, _ = w.verdict("faces", who); d = f"{p.raw}/jersey/tries/{p.run}-f{a}"; views = [f"{d}/{who}.{r}.png" for r in (0, 40, 88)]
        if said == "drop":
            for n in ns: held[n] = f"{who} was dropped by the eye"
        elif said != "good":
            if all(map(w.has, views)): look["faces"].append((who, a, views, "the quick figure: is it he?"))
            elif w.failed("sheet", who) < 2: sheets.setdefault((a, w.failed("sheet", who)), []).append((who, d, views, ns))
            else:
                for n in ns: held[n] = f"the sheet of {who} failed twice"
        else:
            made = [f"{p.work}/{who}-{f}" for f in ("joints.json", "Body.obj", "Face.obj")]
            todo.append(Stage("made", who, "card", 3.2, MADE, made, [], [unreal(p, f"{who} made and rigged", "born.py", 420, {"MAN": who, "OUT": p.work}, 20000, 8)], ns, "tries"))
            if any(w.verdict("tries", n)[1] == "good" or pictures[n][0] in ("head", "scene") for n in ns) and (all(map(w.has, made)) or not films): films.append((who, made, ns))
    # Those who are ready are made one after another under one word from the gate, or a suite of tests would begin between two of them and each would wait again (2026-12-30: an hour lost).
    ripe = [f for f in films if all(map(w.has, f[1]))] or films
    if ripe:
        names = [f[0] for f in ripe]; each = 'bad=0; for m in "$@"; do MAN=$m ./job.sh cine.py 900 || bad=1; done; exit $bad'
        todo.append(Stage("film", ",".join(names), "card", 4.5 * len(ripe), FILM, [bp(x) for x in names], sum((f[1] for f in ripe), []), [wrap(p, "card", 24000, 8, "unreal: built for film: " + ", ".join(names), ["bash", "-c", each, "film", *names], {"AYP_PROJECT": f"{p.ue}/projects/Portrait/Portrait.uproject", "SKIN": "8k", "NEED": str(FILM), "WAIT_MEM": "600"}, lock=True)], sorted({n for f in ripe for n in f[2]})))
    for (a, f), group in sheets.items():
        for g in ([group] if not f else [[x] for x in group]):      # once all together; those that failed, one by one
            names = [x[0] for x in g]; todo.append(Stage("sheet", ",".join(names) + f" ({a})", "card", 1.4 + .35 * len(g), UNREAL, [v for x in g for v in x[2]], [], [(["mkdir", "-p", g[0][1]], {}, p.code), unreal(p, "a quick sheet of faces", "sheet.py", 600, {"CAST": ",".join(names), "BUILD": "1", "OUT": g[0][1], "FRAMES": "1"})], names, "faces"))
    held = {**held}; live = {n: v for n, v in pictures.items() if n not in held}

    # Their clothes, cut once for each way a person holds himself.
    coats, worns = {}, {}
    def coat(who, pose): return f"{p.work}/{who}{'-' + pose if pose else ''}-coat.fbx"
    def wears(m): return m.get("worn", book.worn.get(m["man"], []))
    for n, (how, _, men, _) in live.items():
        for m in men: coats.setdefault((m["man"], m["pose"]), []).append(n); [worns.setdefault((m["man"], x), []).append(n) for x in wears(m) if how != "blocks"]
    for (who, pose), ns in coats.items():
        env = {"WORK": p.work, **({"POSE": pose.removesuffix("-cloak")} if pose else {}), **({"CLOAK": "1"} if (pose or "").endswith("-cloak") else {})}; stem = f"{p.work}/{who}-{pose}"
        todo.append(Stage("coat", f"{who} {pose or 'for his portrait'}", "cpu", 1.6, 3000, [coat(who, pose)] + ([stem + ".npz", stem + ".json"] if pose else []), [f"{p.work}/{who}-joints.json"], [wrap(p, "cpu", 1500, 3, f"blender: a coat for {who}", [BLENDER, "-b", "--factory-startup", "-t", "4", "-P", "coat/coat.py", "--", who, cut_of(cast[who], pose)], env)], ns, "tries"))
    for (who, x), ns in worns.items():
        todo.append(Stage("worn", f"{who} {x}", "cpu", .5, 3000, [f"{p.work}/{who}-{x}-coat.fbx"], [f"{p.work}/{who}-joints.json"], [wrap(p, "cpu", 1500, 3, f"blender: {x} for {who}", [BLENDER, "-b", "--factory-startup", "-t", "4", "-P", "coat/worn.py", "--", who, x], {"WORK": p.work})], ns, "tries"))

    def shoot(lane, run, steps, names, raw=p.stills, **env):      # shoot.py takes the gate, and the card's lock, for itself
        return (["python3", "shoot.py", run, steps, *names], {"RAW": raw, "CORES": "2" if lane == "card" else "4", "THREADS": "12" if lane == "card" else "4", "CPU": "0" if lane == "card" else "1", **{k: str(v) for k, v in env.items()}}, unreal_dir)
    groups = {}
    for n, (how, s, men, more) in live.items():
        small = p.night + "/try"
        # A small picture of where everybody is and how the light falls, with plain figures: a quarter of a minute.
        t, said, _ = w.verdict("tries", n)
        if how != "head" and said != "good":
            png = f"{small}/{t}/{n}.png" if how == "scene" else f"{small}/{t}/{n}-empty.png"
            if w.has(png): look["tries"].append((n, t, [png], more.get("try", "where everybody is, the camera and the light; the people are only shapes")))
            elif how == "scene": todo.append(Stage("try", f"{n} ({t})", "cpu", 1.5, 6500, [png], [], [wrap(p, "cpu", 6000, 4, f"blender: a quick {n}", ["./week.sh", n, f"{small}/{t}", "24", ".25"], {"THREADS": "4", "SET": s["room"]}, scene + "/blender")], [n], "tries"))
            else: todo.append(Stage("try", f"{n} ({t})", "card", .5, 7000, [png], [f"{p.work}/{m['man']}-{m['pose']}.npz" for m in men], [shoot("card", str(t), "try", [n], small, SCALE=TRY_SCALE, SPP=TRY_SPP)], [n], "tries"))
            continue
        # The photograph.
        a, said, last = w.verdict("stills", n); r = p.photo(a); d = f"{p.stills}/{r}"
        png = {"head": f"{p.raw}/jersey/cast/{r}/{s.get('man')}-plain.0.png", "blocks": f"{d}/{n}-empty.png"}.get(how, f"{d}/{n}.png")
        if said != "good":
            if w.has(png): look["stills"].append((n, a, [png] if how != "head" else [png, png.replace(".0.png", ".-36.png"), png.replace(".0.png", ".72.png")], more.get("still", "faces, hands, the light, the right-hand third"))); continue
            if how == "head":
                who = s["man"]; c = f"{p.raw}/jersey/cast/{r}"; turns = ("0", "-36", "72"); exrs = [f"{c}/{who}-plain-studio-traced.{q}.exr" for q in turns]
                todo.append(Stage("head", f"{who} ({a})", "card", 3.5, UNREAL, exrs, [bp(who), coat(who, None)] + [f"{p.work}/{who}-{x}-coat.fbx" for x in wears(s)], [(["mkdir", "-p", c], {}, p.code), unreal(p, f"{who}'s head", "portrait.py", 900, {"MAN": who, "LOOK": "plain", "OUT": c, "SIZE": "1080", "WAYS": "traced", "SPP": "320", "LIGHT": "studio", "ROUND": ",".join(turns), "FRAMES": "1", "MOST": "400", "COATS": p.work, "COAT": who})], [n]))
                todo.append(Stage("port", f"{who} ({a})", "cpu", .5, 3000, [f"{c}/{who}-plain.{q}.png" for q in turns], exrs, [wrap(p, "cpu", 1500, 2, f"blender: {who}'s head developed", [BLENDER, "-b", "--factory-startup", "-t", "4", "-P", "port.py", "--", e, f"{c}/{who}-plain.{q}.png"]) for q, e in zip(turns, exrs)], [n]))
                continue
            if how == "scene": 
                card = os.environ.get("NIGHT_SCENES") == "card"      # half a minute there and eight on the processor, but nothing of Unreal's beside it: for a night when the card would only wait for memory
                todo.append(Stage("scene", f"{n} ({a})", "card" if card else "cpu", 1.5 if card else 8, 6500, [png], [], [wrap(p, "card" if card else "cpu", 6000, 2 if card else 6, f"blender: {n}", ["./week.sh", n, d, "96", ".75"], {"THREADS": "12" if card else "6", "SET": s["room"], **({"CARD": "1"} if card else {})}, scene + "/blender", lock=card)], [n])); continue
            if how == "blocks": todo.append(Stage("scene", f"{n} ({a})", "card", 2.0, 7000, [png], [], [shoot("card", r, "try", [n], SCALE=SCALE, SPP=SPP)], [n])); continue
            L = book.lights[s["room"]]; ks = [layer(n, s, m) for m in men]; room = [f"{d}/room/{n}.exr"]; him = [f"{d}/him/{k}.exr" for k in ks] if s.get("front") else []; far = [f"{d}/beyond/{n}.exr"] if s["room"] == "castle" else []
            hdr = {m["man"]: [f"{p.stills}/probes/{probe_of(s['room'], m)}.{g}.hdr" for g in L] for m in men}; steps = [k for k, o in (("probe", sum(hdr.values(), [])), ("room", room), ("him", him), ("beyond", far)) if not all(map(w.has, o))]
            stale = [m["man"] for m in men if old_light(p, s, m, w)]
            if stale: held[n] = f"the light where {', '.join(stale)} stands was photographed with another `state`: give a new word in `probe`, or the old light is used again"; continue
            if steps: todo.append(Stage("room", f"{n} ({a})", "card", .6 + .25 * len(steps) + .5 * len(men), 7000, room + him + far + sum(hdr.values(), []), [f"{p.work}/{m['man']}-{m['pose']}.npz" for m in men], [shoot("card", r, ",".join(steps), [n], SCALE=SCALE, SPP=SPP, PSPP=PSPP)], [n]))
            layers = {m["man"]: [f"{d}/man/{layer(n, s, m)}.{g}.exr" for g in (*L, "away")] for m in men}
            for m in men:
                o = layers[m["man"]]
                if all(map(w.has, o)): continue
                if last.get("only") and m["man"] not in last["only"]:      # nothing is changed of him: his layers of the last photograph serve
                    old = [f.replace(f"/{r}/man/", f"/{p.photo(a - 1)}/man/") for f in o]; todo.append(Stage("link", f"{n} {m['man']} ({a})", "cpu", .1, 0, o, old, [(["mkdir", "-p", d + "/man"], {}, p.code)] + [(["ln", "-s", x, y], {}, p.code) for x, y in zip(old, o) if not w.has(y)], [n])); continue
                groups.setdefault((r, s["room"], m["man"]), []).append((n, o, [bp(m["man"]), coat(m["man"], m["pose"])] + [f"{p.work}/{m['man']}-{x}-coat.fbx" for x in wears(m)] + hdr[m["man"]], len(L)))
            todo.append(Stage("still", f"{n} ({a})", "cpu", .7, 4000, [png], room + him + far + sum(layers.values(), []), [wrap(p, "cpu", 3500, 3, f"blender: {n} developed", ["python3", "shoot.py", r, "still", n], {"RAW": p.stills})], [n]))
            continue
        # The painting. Its name is settled when its words are written, and is one that nothing has.
        b, said, _ = w.verdict("paintings", n); job = f"{p.night}/jobs/{n}.{a}.{b}.json"
        if said == "good": continue
        if not w.has(job): todo.append(Stage("words", f"{n} ({a}.{b})", "cpu", 0, 0, [job], [f"the portrait {x}, found good" for x in portraits_wanted(n, men, cast, night, held, w)], [("words", n, png, job)], [n], "paintings")); continue
        j = w.read(job); name = next(iter(j["pictures"])); out = f"{p.painted}/{name}.png"
        if w.has(out): look["paintings"].append((n, b, [out, png], more.get("look", "is it the same people; hands, eyes and spectacles counted at three times the size"))); continue
        big = j["size"] == "3840x2160"; todo.append(Stage("paint", name, "paint", 1.1 if big else .8, 0, [out], [job], [(["npx", "tsx", "paint.ts", job, "all"], {}, p.raw + "/..")], [n], "paintings", .20 if big else .11))
    for (r, room, who), group in groups.items():      # all the pictures of one person in one room at a sitting, for Unreal takes a minute to open; those that failed, one by one
        good = [g for g in group if not w.failed("man", g[0])]
        for g in ([good] if good else []) + [[x] for x in group if w.failed("man", x[0])]:
            ns = [x[0] for x in g]; todo.append(Stage("man", f"{who} in {room} ({r}): {', '.join(ns)}", "card", .9 + sum(.3 + .4 * x[3] for x in g), UNREAL, sum((x[1] for x in g), []), sum((x[2] for x in g), []), [shoot("card", r, "man", ns, MAN=who, SIZE=SIZE, TRACE=TRACE)], ns))
    todo = [s for s in todo if not all(map(w.has, s.out))]; kept = []
    for s in todo:      # what has failed twice is set aside with the pictures that hang upon it, and the others go on
        bad = [n for n in s.names if w.failed(s.kind, n) >= 2]
        if bad and s.kind != "sheet": held.update({n: held.get(n) or f"set aside: '{s.key}' failed twice" for n in bad})
        if not bad: kept.append(s)
    kept = [s for s in kept if s.kind == "sheet" or any(n not in held for n in s.names)]
    return sorted(kept, key=lambda s: RUNG[s.kind]), held, look


def portraits(p, w, night, cast):
    """{who: the painting in painted/} of those whose portrait was painted this night and found good."""
    out = {}
    for m, c in cast.items():
        f = "face-" + c["who"]; b, said, _ = w.verdict("paintings", f); job = f"{p.night}/jobs/{f}.{w.verdict('stills', f)[0]}.{b}.json"
        if f in night["pictures"] and said == "good" and w.has(job): out[c["who"]] = next(iter(w.read(job)["pictures"]))
    return out


def portraits_wanted(n, men, cast, night, held, w):
    """A person with no approved portrait has one painted in the same night, if the list has it (`face-<who>`, how `head`), and the scenes wait until it is found good."""
    out = []
    for m in men:
        c = cast[m["man"]]; f = "face-" + c["who"]
        if f != n and not c.get("portrait") and f in night["pictures"] and f not in held and w.verdict("paintings", f)[1] not in ("good", "drop"): out.append(f)
    return out


def old_light(p, s, m, w):
    f = f"{p.stills}/probe/{probe_of(s['room'], m)}.state"
    return w.has(f) and open(f).read().strip() != (s.get("state") or "none")


def ready(todo, w): return [s for s in todo if all(map(w.has, s.needs))]

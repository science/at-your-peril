"""python3 shoot.py <run> <try,room,probe,him,beyond,man,still> <name>...    Stills of shots.json from end to end, in <raw>/<run>. RAW, SCALE, SPP, PSPP, TRACE, SIZE, THREADS, EMPTY; MAN for one person of several.
room, him, beyond, probe: Blender (on the processor; CPU=0 for the graphics card, HELD=1 when its lock is held already). man: Unreal, all the stills of one person in one room at a sitting.
try: the room with everybody in it as a plain figure, bald and in blue, to see where they are before Unreal is begun: <name>-empty.png (../night/night.py makes its small tries and its pictures of `blocks` so). still: laid together and developed. One thing at a time has the card: all that use it wait for LOCK, and ask the machine's gate."""
import glob, json, os, subprocess, sys
W = os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + "/../../.."); LOCK = os.environ.get("LOCK", "/tmp/ayp-unreal.lock"); B = os.path.expanduser("~/.local/opt/blender-4.5.9/blender")
run, steps, names = sys.argv[1], sys.argv[2].split(","), sys.argv[3:]; F = os.path.abspath(os.environ.get("RAW", W + "/tools/scene/raw/jersey/stills")) + "/" + run
shots = json.load(open(W + "/tools/scene/shots.json")); E = os.environ; scale, spp, trace = E.get("SCALE", "0.4"), E.get("SPP", "96"), E.get("TRACE", "300")
P = os.path.dirname(F)
for d in ("room", "him", "beyond", "man"): os.makedirs(f"{F}/{d}", exist_ok=True)
cpu = E.get("CPU", "1") == "1"
def blender(shot, out, view, state, scale, spp, label, **more):
    env = {**E, **more, **({"CUDA_VISIBLE_DEVICES": ""} if cpu else {})}
    r = subprocess.run([*([] if cpu or E.get("HELD") else ["flock", LOCK]), "nice", "-n", "10", W + "/scripts/gate.sh", "--mb", E.get("MB", "1500" if cpu else "6000"), "--cores", E.get("CORES", "3"), "--label", "blender: " + label, "--", B, "-b", "--factory-startup", "-t", E.get("THREADS", "10"), "-P", "render.py", "--", shot, out, "--view", view, "--scale", str(scale), "--spp", str(spp), *(["--state", state] if state else [])], cwd=W + "/tools/scene/blender", env=env, capture_output=True, text=True)
    print(*[l for l in (r.stdout + r.stderr).splitlines() if l.startswith("RENDERED") or "Error" in l or "error:" in l], sep="\n", flush=True)
def seat(m): return f"man:{m['man']}:{m['pose']}:{m['him'][0]}:{m['him'][1]}:{m['turn']}" + (f":{m.get('drop', 0)}" + (f":{m.get('bend', 0)}" + (f":{m['lean']}" if m.get("lean") else "") if m.get("bend") or m.get("lean") else "") if m.get("drop") or m.get("bend") or m.get("lean") else "")
def probe(room, m): return "probe-%s-%d-%d-%d" % (room, *(round(100 * v) for v in (*m["him"][:2], m.get("face", 1.25)))) + m.get("probe", "")
people = {}
for n in names:
    s = shots[n]; men = [{**s, **m} for m in s.get("men", [s]) if m.get("man")]; state = [s["state"]] if s.get("state") else []; full = ",".join(state + [seat(m) for m in men])
    for m in men: people.setdefault((s["room"], m["man"]), []).append(n)
    if "try" in steps:
        blender(s["room"], f"{F}/room/{n}.exr", n, full, scale, spp, "a quick " + n, SHOWN="1")
        subprocess.run([B, "-b", "--factory-startup", "-t", "4", "-P", W + "/tools/scene/unreal/still.py", "--", F, n], cwd=W + "/tools/scene/unreal", env={**E, "EMPTY": "1", "CUDA_VISIBLE_DEVICES": ""}); continue
    if "room" in steps: blender(s["room"], f"{F}/room/{n}.exr", n, full, scale, spp, n)
    if "beyond" in steps and s["room"] == "castle": blender("roads", f"{F}/beyond/{n}.exr", n, "", scale, 48, n + " beyond")
    for m in men:
        k = f"{n}.{m['man']}" if "men" in s else n
        if "him" in steps and s.get("front"): blender(s["room"], f"{F}/him/{k}.exr", n, ",".join(state + [seat(m), "only"]), scale, 4, k + " alone")
        p = probe(s["room"], m); done = f"{P}/probe/{p}.exr"
        if "probe" in steps and not os.path.exists(done):       # without him, or he would stand in his own light
            others = [seat(q) for q in men if q is not m]
            blender(s["room"], done, p, ",".join(state + others), 1, E.get("PSPP", "192"), p); os.path.exists(done) and open(f"{P}/probe/{p}.state", "w").write(s.get("state") or "none")      # what it was lit by, so that another light at the same place is noticed (../night/plan.py)
        if "probe" in steps and not glob.glob(f"{P}/probes/{p}.*.hdr"):
            print(*[l for l in subprocess.run([B, "-b", "--factory-startup", "-P", W + "/tools/scene/blender/probe.py", "--", done, P + "/probes"], cwd=W + "/tools/scene/blender", env={**E, "CUDA_VISIBLE_DEVICES": ""}, capture_output=True, text=True).stdout.splitlines() if l.startswith("PROBE")], sep="\n", flush=True)
if "man" in steps:
    for (room, who), ns in people.items():
        if E.get("MAN", who) != who: continue
        env = {"AYP_PROJECT": os.path.expanduser("~/.local/opt/unreal/projects/Portrait/Portrait.uproject"), **E, "MAN": who, "ROOM": room, "OUT": F + "/man", "PROBES": P + "/probes", "COATS": os.path.expanduser("~/.local/opt/unreal/work"), "SHOTS": W + "/tools/scene/shots.json", "ONLY": ",".join(ns), "TRACE": trace, "SIZE": E.get("SIZE", "1080"), "FRAMES": "1"}
        r = subprocess.run(["flock", LOCK, W + "/scripts/gate.sh", "--mb", "12000", "--cores", "2", "--label", f"unreal: {who} in {room}", "--", "./job.sh", "sitting.py", str(400 + 420 * len(ns))], cwd=W + "/tools/scene/unreal", env=env, capture_output=True, text=True); open(f"{F}/man/{who}-{room}.txt", "a").write(r.stdout + r.stderr)
        print(*[l[-230:] for l in (r.stdout + r.stderr).splitlines() if "Error" in l or "AYP in " in l or "peak" in l or "took" in l][-14:], sep="\n", flush=True)
if "still" in steps:
    r = subprocess.run([B, "-b", "--factory-startup", "-P", W + "/tools/scene/unreal/still.py", "--", F, ",".join(names)], cwd=W + "/tools/scene/unreal", env={**E, "CUDA_VISIBLE_DEVICES": ""}, capture_output=True, text=True); print(*[l for l in (r.stdout + r.stderr).splitlines() if "AYP" in l or "Error" in l or "line " in l], sep="\n")

#!/usr/bin/env python3
"""The pictures made by themselves through a night, as far as a machine can make them (docs/design/how-a-picture-is-made.md, which says how the list is written and what the eye looks for).
  night.py plan  <run> --list <list.json> [--money 5] [--until 07:00] [--at 21:00] [--eye 10]     the whole night on paper, with its times: nothing is run (start --dry is the same)
  night.py start <run> --list <list.json> [--money 5] [--until 07:00]      begins it, or goes on where it was (then without --list); --here keeps it in this window; --processor: only what Blender makes without the card, and it does not wait for the user's game
  night.py wait  <run>      ends when there is a sheet to be looked at, or the night is over or stopped, and says which: run it in the background to be called
  night.py go    <run> <faces|tries|stills|paintings> [--good NAME...] [--again NAME WHY]... [--only NAME PERSON,PERSON]... [--drop NAME WHY]... [--rest] [--paste FILE]
                            what the eye says of a sheet; --rest: every other that was shown is good; --only: of this one only these persons are photographed again
  night.py status <run>     what is done, what runs, what waits and why, what is set aside, what is spent
  night.py stop  [run]      no stage is begun any more; the one that runs is finished. --now closes that too, and Unreal with it
  night.py retry <run> [NAME...]      what was set aside for failing twice is tried again
A night is a folder, raw/jersey/nights/<run> of the main checkout: list.json, journal.jsonl, verdicts.jsonl, logs/, jobs/ (for the paint), try/, look-*.html and .jpg. Nothing in it need be cleared: begin another night under another name."""
import argparse, json, os, signal, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import guards, pages, plan, words

CODE = os.path.abspath(HERE + "/../../.."); MAIN = CODE.split("/.claude/worktrees/")[0]
ASK = {"faces": ("The faces, quickly made", "Is each the person the card tells of, and like nobody who is made already?"), "tries": ("Where everybody is", "The people are plain shapes. Look at the camera, the places, the light and the dark right-hand third."),
       "stills": ("The photographs", "Look at each face, count the fingers, and see that nothing is cut through or in the air: the paint keeps every fault."), "paintings": ("The paintings", "Is it the same person, of the same age? Count eyes and fingers. Flags, lamps, hammock cloths, buttons.")}
LANES = ("card", "cpu", "paint")
clock = lambda t: time.strftime("%H:%M", time.localtime(t))


def lines(path):
    try: return [json.loads(l) for l in open(path) if l.strip()]
    except FileNotFoundError: return []


def hour(text, now):
    """The next time that the clock says so."""
    h, m = map(int, text.split(":")); t = time.localtime(now); at = now - (t.tm_hour * 3600 + t.tm_min * 60 + t.tm_sec) + h * 3600 + m * 60
    return at if at > now else at + 86400


class Night:
    def __init__(self, run, main=MAIN, code=CODE, ue=os.path.expanduser("~/.local/opt/unreal"), book=None):
        self.p = plan.Place(code, main + "/tools/scene/raw", ue, run); self.main, self.f = main, self.p.night; self.book_, self.busy = book, {}
    def path(self, n): return f"{self.f}/{n}"
    def note(self, what, **more):
        with open(self.path("journal.jsonl"), "a") as f: f.write(json.dumps({"at": time.strftime("%F %T"), "what": what, **more}) + "\n")
    def look(self):
        """(world, stages, held, what waits for the eye), all read afresh: the list, the shots and the recipes may be mended while the night runs."""
        w = plan.World(lines(self.path("journal.jsonl")), lines(self.path("verdicts.jsonl")))
        return (w, *plan.stages(plan.read_list(self.path("list.json")), self.book_ or plan.Book.read(self.p.code), self.p, w))
    def spent(self):
        jobs = self.path("jobs"); mine = {n for f in (os.listdir(jobs) if os.path.isdir(jobs) else []) for n in json.load(open(f"{jobs}/{f}"))["pictures"]}
        return sum(l["cost"] for l in lines(self.p.raw + "/stills/spent.jsonl") if l["name"] in mine)
    def sheets(self): return sorted((f[:-5] for f in os.listdir(self.f) if f.startswith("look-") and f.endswith(".json")), key=lambda f: os.path.getmtime(self.path(f + ".json")))
    def shown(self, stop):
        """The newest attempt at each picture that has been on a sheet of this stop."""
        got = {}
        for f in self.sheets():
            if f.split("-")[1] == stop: got.update({n: a for n, a in json.load(open(self.path(f + ".json")))})
        return got
    def waiting(self, look):
        """What has been shown and not been judged yet."""
        return {s: [x[0] for x in look[s] if self.shown(s).get(x[0]) == x[1]] for s in plan.STOPS}


def due(look, shown, todo, runnable, running):
    """The stops for which a sheet is to be made now: something new is there to be seen, and nothing that runs, or can run, will bring more to the same sheet."""
    out = []
    for s in plan.STOPS:
        new = [x for x in look[s] if shown(s).get(x[0]) != x[1]]
        if new and not any(x.stop == s for x in runnable + running): out.append(s)
    return out


# ---- the night on paper

class Paper(plan.World):
    """A world in which what a stage writes is there as soon as it ends, and the eye finds everything good."""
    def __init__(self, journal, verdicts): super().__init__(journal, verdicts); self.made, self.jobs = set(), {}
    def has(self, path): return path in self.made or super().has(path)
    def read(self, path): return self.jobs[path] if path in self.jobs else super().read(path)
    def good(self, stop, name): self.said.setdefault((stop, name), []).append({"stop": stop, "name": name, "say": "good"})


def on_paper(night, start, until, money, eye, say=print):
    """Plays the night by its measured times, with the same choice of stages as the real one, and says what does not fit."""
    w = Paper(lines(night.path("journal.jsonl")), lines(night.path("verdicts.jsonl"))); lst = plan.read_list(night.path("list.json")); book = night.book_ or plan.Book.read(night.p.code)
    now, busy, shown, eyes, spent, short, count, over = start, {}, {}, {}, night.spent(), {}, {}, []
    while True:
        todo, held, look = plan.stages(lst, book, night.p, w); todo = [s for s in todo if s.key not in {b[1].key for b in busy.values()}]; can = []
        for s in plan.ready(todo, w):
            if s.lane == "paint" and spent + s.cost > money: short[s.key] = "the night's money is at its end"; continue
            if now + s.minutes * 60 > until: short[s.key] = f"would end after {clock(until)}"; continue
            if s.mb >= 20000 and guards.in_backup(now, s.minutes): over.append(s.key); continue
            short.pop(s.key, None); can.append(s)
        for lane in LANES:
            s = next((s for s in can if s.lane == lane), None)
            if lane in busy or not s: continue
            can.remove(s); spent += s.cost; busy[lane] = (now + s.minutes * 60, s); count[s.kind] = count.get(s.kind, 0) + 1
            if s.minutes: say(f"  {clock(now)}  {lane:5}  {s.minutes:4.1f} min  {s.key}" + (f"   about ${s.cost:.2f}" if s.cost else ""))
        for stop in due(look, lambda s: {x: a for (q, x), a in shown.items() if q == s}, todo, can, [b[1] for b in busy.values()]):
            new = [x for x in look[stop] if shown.get((stop, x[0])) != x[1]]; shown.update({(stop, x[0]): x[1] for x in new}); eyes[stop] = (now + eye * 60, [x[0] for x in new] + eyes.get(stop, (0, []))[1])
            say(f"  {clock(now)}  THE EYE   {stop}: " + ", ".join(x[0] for x in new))
        times = [b[0] for b in busy.values()] + [t for t, _ in eyes.values()]
        if not times:
            if over: now, over = now + 300, []; continue      # the backup is waited out
            break
        now = max(now, min(times))
        for lane, (t, s) in list(busy.items()):
            if t <= now:
                w.made |= set(s.out); del busy[lane]
                if s.kind == "words": w.jobs[s.out[0]] = {"size": book.cards["pictures"].get(s.names[0], {}).get("size", "1536x1536" if s.names[0].startswith("face-") else "2048x1152"), "pictures": {f"{s.names[0]} as painted": {}}}
        for stop, (t, names) in list(eyes.items()):
            if t <= now: [w.good(stop, n) for n in names]; del eyes[stop]
    done = [n for n in lst["pictures"] if w.verdict("paintings", n)[1] == "good"]
    say(f"\nIt would end at {clock(now)}: {len(done)} of {len(lst['pictures'])} painted, about ${spent:.2f} of the night's ${money:.2f} spent. The eye is given {eye:g} minutes for each sheet. Waiting for other people's tests at the gate is not counted.")
    if short: say("\nWhat does not fit:"); [say(f"  {k}: {v}") for k, v in short.items()]
    left = [n for n in lst["pictures"] if n not in done and n not in held]
    if left: say("\nNot finished by then: " + ", ".join(left))
    if held: say("\nWhat cannot be begun, or is set aside:"); [say(f"  {n}: {why}") for n, why in held.items()]
    return {"end": now, "done": done, "short": short, "held": held, "left": left, "count": count, "spent": spent}


# ---- the night itself

def free_name(p, base, taken):
    """A name in painted/ that nothing has, and no job has been given: base, base.b, base.c ..."""
    for x in ["", *(f".{c}" for c in "bcdefghijklmnopqrstuvwxyz")]:
        if not os.path.exists(f"{p.painted}/{base}{x}.png") and base + x not in taken: return base + x
    raise RuntimeError("every name for " + base + " is taken")


def write_words(night, w, _, name, photo, job):
    lst = plan.read_list(night.path("list.json")); jobs = os.path.dirname(job); os.makedirs(jobs, exist_ok=True)
    taken = {n for f in os.listdir(jobs) for n in json.load(open(f"{jobs}/{f}"))["pictures"]}; last = w.verdict("paintings", name)[2]
    j = words.write(name, photo, lst, night.book_ or plan.Book.read(night.p.code), w, night.main + "/tools/scene", last.get("why", ""), plan.portraits(night.p, w, lst, {**(night.book_ or plan.Book.read(night.p.code)).cast, **lst["people"]})); out = free_name(night.p, name, taken)
    with open(job + ".part", "w") as f: json.dump({"out": "raw/jersey/painted", "quality": "high", "size": j["size"], "pictures": {out: {"prompt": j["prompt"], "from": j["from"]}}}, f, indent=1)
    os.rename(job + ".part", job); return out


class Runner:
    def __init__(self, night, until, money, say=print, why=guards.reasons, plays=guards.user_plays, now=time.time, nap=time.sleep, processor=False, shut=guards.close_unreal):
        self.processor = processor      # nothing on the card and no paint; then the user's game is no reason to wait
        self.shut = shut                # how Unreal is closed: handed in, so that no test can close the one that is at work
        self.n, self.until, self.money, self.why, self.plays, self.now, self.nap = night, until, money, why, plays, now, nap; self.busy, self.told, self.say_ = {}, {}, say
    def say(self, text): self.say_(f"{time.strftime('%T')} {text}", flush=True)
    def tell(self, key, text):      # once, and again only when it is otherwise
        if self.told.get(key) != text: self.told[key] = text; text and self.say(f"{key}: {text}")

    def begin(self, s):
        n = self.n; log = n.path("logs/" + "".join(c if c.isalnum() or c in ".-" else "_" for c in s.key)[:120] + f".{int(self.now())}.txt"); os.makedirs(os.path.dirname(log), exist_ok=True)
        n.note("begun", key=s.key, kind=s.kind, names=s.names, out=s.out, log=log); self.say(f"begins {s.key} (about {s.minutes:.1f} min)")
        out = open(log, "w"); script = "".join(f"cd {q(c)} && env {' '.join(q(f'{k}={v}') for k, v in e.items())} {' '.join(map(q, a))} || exit 1\n" for a, e, c in s.run); out.write(script + "\n"); out.flush()      # a log can be run again by hand
        self.busy[s.lane] = (s, subprocess.Popen(["bash", "-c", script], stdout=out, stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, start_new_session=True), log, self.now())

    def end(self, lane):
        s, job, log, began = self.busy.pop(lane); w = plan.World(); missing = [o for o in s.out if not w.has(o)]; took = round(self.now() - began)
        # Of a sitting with several pictures, those that have all their layers are done, whatever became of the others.
        bad = [x for x in s.names if any(o in missing for o in s.out if f"/{x}." in o)] or (s.names if missing else []) if s.kind in ("man", "sheet") else s.names if missing else []
        if job.returncode and s.kind in ("made", "film", "coat", "worn"): bad = bad or s.names      # what these write cannot be looked into: their word is taken
        if not bad: self.n.note("done", key=s.key, took=took); return self.say(f"done   {s.key} in {took} s")
        busy_elsewhere = s.lane == "paint" and job.returncode == 5      # somebody else was painting: no fault of the picture
        self.n.note("stopped" if busy_elsewhere else "failed", key=s.key, kind=s.kind, names=bad, log=log, took=took); tail = open(log, errors="replace").read()[-400:].strip().splitlines()[-1:]
        self.say(f"FAILED {s.key} ({', '.join(bad)}): {' '.join(tail)[:200]}   {log}")

    def close(self, why, lanes=LANES):
        """Everything of ours that is running is closed, Unreal first and in its own way, and is still to be done."""
        for lane in [x for x in lanes if x in self.busy]:
            s, job, log, _ = self.busy.pop(lane); self.say(f"closes {s.key}: {why}")
            if lane == "card" and s.kind in ("man", "sheet", "made", "film", "head"): self.shut()
            try: os.killpg(job.pid, signal.SIGTERM)      # its queue at the gate goes with it, or that would still open Unreal later
            except ProcessLookupError: pass
            job.wait(); self.n.note("stopped", key=s.key, why=why)

    def switch(self): return next((f for f in (self.n.path("STOP"), os.path.dirname(self.n.f) + "/STOP") if os.path.exists(f)), None)

    def turn(self):
        """One look round: what has ended, what must be closed, what can be begun, what is to be shown. False when the night is over."""
        for lane in [x for x, b in self.busy.items() if b[1].poll() is not None]: self.end(lane)
        stop = self.switch(); game = self.plays() if not self.processor and any(x in self.busy for x in ("card", "cpu")) else None
        if stop and "now" in open(stop).read(): self.close("stopped by hand")
        if game: self.close(game, ("card", "cpu"))
        w, todo, held, look = self.n.look(); keys = {b[0].key for b in self.busy.values()}
        for n, why in held.items(): self.tell(n, why)
        if stop and not self.busy: self.say(f"stopped by {stop}"); return False
        can = [s for s in plan.ready(todo, w) if s.key not in keys]; kept = []
        heavy = [b[0] for b in self.busy.values() if b[0].mb > 1000]; first = any(s.kind == "film" for s in heavy) or any(s.kind == "film" and not self.barred(s) for s in can)      # the figures for film want nearly all the memory there is
        for s in [] if stop else list(can):
            if s.kind == "words": self.say(f"words written for {write_words(self.n, w, *s.run[0])}"); return True
            why = self.why(s, self.n.p.raw, "card" in self.busy, self.now()) if s.lane not in self.busy else []
            if self.processor: why = [x for x in why if "user's game" not in x]
            if self.processor and s.lane != "cpu": why, _ = ["only the processor is used in this run"], can.remove(s)
            elif self.now() + s.minutes * 60 > self.until: why, _ = [f"would end after {clock(self.until)}"], can.remove(s)
            elif s.lane == "paint" and self.n.spent() + s.cost > self.money: why, _ = [f"the night's money is at its end (${self.n.spent():.2f} of ${self.money:.2f})"], can.remove(s)
            if first and s in can and s.mb > 1000 and (s.kind != "film" or heavy): why = ["what is running ends first"] if s.kind == "film" else ["the figures for film go first"]
            if s.lane not in self.busy and not why: self.begin(s); can.remove(s)
            elif why: kept.append(s); self.tell(s.key, "waits: " + "; ".join(why))
        running = [b[0] for b in self.busy.values()]; new = due(look, self.n.shown, todo, can, running)
        for s in new: self.show(s, look[s])
        waits = self.n.waiting(look)
        if not self.busy and not can and not stop and not new:
            if self.now() > self.until or not any(waits.values()): self.say("the night is over: " + ("the time is up" if self.now() > self.until else "there is nothing more that it can do")); return False
        return True

    def barred(self, s):
        """What keeps this stage back that is none of our own doing."""
        return self.processor or self.now() + s.minutes * 60 > self.until or self.why(s, self.n.p.raw, "card" in self.busy, self.now())

    def show(self, stop, items):
        k = 1 + len([f for f in self.n.sheets() if f.split("-")[1] == stop]); cards = (self.n.book_ or plan.Book.read(self.n.p.code)).cards["pictures"]
        kin = [f for c in (self.n.book_ or plan.Book.read(self.n.p.code)).cast.values() if (f := f"{self.n.p.painted}/{c.get('portrait')}.png") and os.path.exists(f)] if stop == "faces" else []
        f = pages.sheet(self.n.f, stop, k, [(*x, cards.get(x[0], {}).get("title", x[0])) for x in items], *ASK[stop], kin); self.n.note("shown", stop=stop, sheet=f); self.say(f"A SHEET TO BE LOOKED AT: {f}.jpg and .html ({', '.join(x[0] for x in items)})")

    def go(self):
        self.n.note("started", until=clock(self.until), money=self.money)
        try:
            while True:
                try:
                    if not self.turn(): break
                except ValueError as e: self.tell("the list, the shots or the cards", f"cannot be read just now ({e}): asked again")      # somebody is in the middle of writing them, or of a rebase
                self.nap(3)
        finally: self.close("the runner ended"); self.n.note("ended")


def q(s): import shlex; return shlex.quote(str(s))


def runner_of(night):
    """The runner's own process, if it lives."""
    try: pid = int(open(os.path.dirname(night.f) + "/runner.pid").read()); return pid if "night.py" in open(f"/proc/{pid}/cmdline").read() else None
    except (OSError, ValueError): return None


# ---- what is typed

def main(argv):
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter); a.add_argument("do", choices=("plan", "start", "wait", "go", "status", "stop", "retry", "_run")); a.add_argument("run", nargs="?"); a.add_argument("more", nargs="*")
    for k in ("--list", "--until", "--at", "--paste"): a.add_argument(k)
    a.add_argument("--money", type=float); a.add_argument("--eye", type=float, default=10); a.add_argument("--good", nargs="*", default=[])
    for k in ("--dry", "--here", "--rest", "--now", "--processor"): a.add_argument(k, action="store_true")
    for k in ("--again", "--only", "--drop"): a.add_argument(k, nargs=2, action="append", default=[])
    o = a.parse_args(argv); nights = MAIN + "/tools/scene/raw/jersey/nights"
    if o.do == "stop":
        d = f"{nights}/{o.run}" if o.run else nights
        if not os.path.isdir(d): return print("there is no such night") or 1
        open(d + "/STOP", "w").write("now\n" if o.now else "after this stage\n"); print(f"{d}/STOP is written: " + ("all is closed within seconds" if o.now else "nothing new is begun")); return 0
    if not o.run: a.error("which night?")
    n = Night(o.run); now = time.time()
    if o.do in ("plan", "start"):
        dry = o.dry or o.do == "plan"
        if dry and o.list and not os.path.isdir(n.f):      # on paper nothing is left behind
            import tempfile; paper = tempfile.TemporaryDirectory(prefix="night-"); n = OnPaper(o.run, paper.name)
        elif not os.path.isdir(n.f):
            if not o.list: return print(f"there is no night {o.run}: begin it with --list") or 1
            os.makedirs(n.f)
        if o.list: text = open(o.list).read(); json.loads(text); open(n.path("list.json"), "w").write(text)
        old = json.load(open(n.path("start.json"))) if os.path.exists(n.path("start.json")) else {}
        money = o.money if o.money is not None else old.get("money", 0); until = o.until or old.get("until", "07:00")
        if dry:
            start = hour(o.at, now) if o.at else now; print(f"The night {o.run}, begun at {clock(start)}, to end by {clock(hour(until, start))}.\n"); on_paper(n, start, hour(until, start), money, o.eye)
            g = guards.user_plays(); free = guards.free_mb(); print(f"\nAs the machine is now: {g or 'no game is open'}; {free} MB of memory free (Unreal wants {plan.UNREAL}, a new face {plan.MADE}, a figure for film {plan.FILM}).")
            total = sum(l["cost"] for l in lines(n.p.raw + "/stills/spent.jsonl")); print(f"The ledger of all pictures stands at ${total:.2f}."); return 0
        if pid := runner_of(n): return print(f"a night is running already (process {pid}): stop it first") or 1
        for f in (n.path("STOP"), nights + "/STOP"):
            if os.path.exists(f): os.rename(f, f"{f}.of-{int(os.path.getmtime(f))}")
        json.dump({"money": money, "until": until, "processor": o.processor}, open(n.path("start.json"), "w")); args = [sys.executable, os.path.abspath(__file__), "_run", o.run]
        if o.here: os.execv(sys.executable, args)
        subprocess.Popen(args, stdout=open(n.path("run.txt"), "a"), stderr=subprocess.STDOUT, stdin=subprocess.DEVNULL, start_new_session=True)
        print(f"The night {o.run} runs until {until}, with ${money:.2f} for the paint.\n  what it says: {n.path('run.txt')}\n  be called when it wants an eye: python3 {sys.argv[0]} wait {o.run}\n  stop it: python3 {sys.argv[0]} stop {o.run}"); return 0
    if not os.path.isdir(n.f): return print(f"there is no night {o.run}") or 1
    if o.do == "_run":
        import fcntl; lock = open(nights + "/runner.lock", "w")
        try: fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError: return print("a night is running already") or 1
        os.set_inheritable(lock.fileno(), False); open(nights + "/runner.pid", "w").write(str(os.getpid())); s = json.load(open(n.path("start.json"))); r = Runner(n, hour(s["until"], now), s["money"], processor=s.get("processor", False)); signal.signal(signal.SIGTERM, lambda *_: sys.exit(1)); r.go(); return 0
    w, todo, held, look = n.look(); waits = n.waiting(look)
    if o.do == "wait":
        while True:
            w, todo, held, look = n.look(); waits = {s: v for s, v in n.waiting(look).items() if v}
            if waits:
                for s, v in waits.items(): f = [x for x in n.sheets() if x.split("-")[1] == s][-1]; print(f"To be looked at, {s}: {', '.join(v)}\n  {n.path(f)}.jpg   (one by one: {n.path('img')}/{s}-<name>-<attempt>.jpg; to judge in a browser: {n.path(f)}.html)")
                return 0
            if not runner_of(n): print("The night is not running: " + (open(n.path("run.txt")).read().strip().splitlines() or ["it never began"])[-1]); return 0
            time.sleep(5)
    if o.do == "go": return judge(n, look, o)
    if o.do == "retry": n.note("retry", names=o.more); print("to be tried again: " + (", ".join(o.more) or "all that failed")); return 0
    pid = runner_of(n); print(f"{'Running' if pid else 'Not running'}. Spent this night: ${n.spent():.2f}.\nTo be done, as far as the eye has said: {len(todo)} stages, about {sum(s.minutes for s in todo if s.lane == 'card'):.0f} min of the card")
    for s in todo: print(f"  {s.minutes:4.1f} min  {s.key}")
    for s, v in waits.items(): v and print(f"Waits for the eye, {s}: {', '.join(v)}")
    for k, v in held.items(): print(f"Held: {k}: {v}")
    if os.path.exists(n.path("run.txt")): print("Last said:\n  " + "\n  ".join(open(n.path("run.txt")).read().strip().splitlines()[-6:]))
    return 0


class OnPaper(Night):
    """A night that is only to be reckoned: its folder is a temporary one, and all else as it would be."""
    def __init__(self, run, folder): super().__init__(run); self.f = folder


def judge(n, look, o):
    stop = (o.more or [""])[0]
    if stop not in plan.STOPS: return print("of which sheet? " + ", ".join(plan.STOPS)) or 1
    open_ = n.waiting(look)[stop]; got = [{"name": x, "say": "good"} for x in o.good] + [{"name": x, "say": "again", "why": y} for x, y in o.again] + [{"name": x, "say": "drop", "why": y} for x, y in o.drop]
    if o.paste: t = pages.answers(open(o.paste).read()); got += [{"name": x, "say": "good", "why": y} for x, y in t["good"].items()] + [{"name": x, "say": "again", "why": y} for x, y in t["again"].items()]
    names = [g["name"] for g in got]; only = dict(o.only)
    if o.rest: got += [{"name": x, "say": "good"} for x in open_ if x not in names]
    wrong = [x for x in names if x not in open_] + [x for x in names if names.count(x) > 1] + [x for x in only if x not in [g["name"] for g in got if g["say"] == "again"]]
    if wrong or not got: return print((f"not waiting to be judged, or named twice: {', '.join(wrong)}. " if wrong else "nothing said. ") + f"Waiting: {', '.join(open_) or 'nothing'}. Nothing is written") or 1
    with open(n.path("verdicts.jsonl"), "a") as f:
        for g in got: f.write(json.dumps({"at": time.strftime("%F %T"), "stop": stop, **g, **({"only": only[g["name"]].split(",")} if g["name"] in only else {})}) + "\n")
    print(f"{stop}: " + "; ".join(f"{g['name']} {g['say']}" for g in got)); return 0


if __name__ == "__main__": sys.exit(main(sys.argv[1:]))

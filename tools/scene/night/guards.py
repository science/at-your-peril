"""What must hold before a heavy stage of the night is begun, and what closes one that runs. Each looks at the machine as it is and says a reason in words, or nothing."""
import glob, os, re, shutil, subprocess, time

PORTS = ("5174", "5180", "5190")                  # where the game and the harbour are played
BUSY_CARD = 2600                                  # MB of the card in use beside us: the desktop, a browser and a meeting took 1,100 to 1,500
BACKUP, BACKUP_ENDS = (3, 8), (3, 55)             # borgmatic begins at 03:15 and up to half an hour later, and takes seven minutes
SCOPE = "unreal-editor.scope"


def processes():
    """(number, arguments, folder, whether it has a terminal) of everything running that we may look at."""
    for d in glob.glob("/proc/[0-9]*"):
        try:
            args = open(d + "/cmdline", "rb").read().replace(b"\0", b" ").decode(errors="replace").strip()
            if args: yield int(d[6:]), args, os.readlink(d + "/cwd"), os.readlink(d + "/fd/0").startswith("/dev/pts/")
        except OSError: pass


def game(ps, sockets=""):
    """The user's own game: one begun in the scenes' folder or at a terminal, or a browser open on it. Those that tests and agents begin have neither."""
    for _, args, cwd, terminal in ps:
        if not terminal and "--no-journal" in args and re.search(r"--viz 0\b", args): continue      # a browser test's, in whatever folder: the user's keeps its journal
        if re.search(r"(^|[ /])src/cli/main\.ts", args) and ("/scenes-16" in cwd or "at-your-peril-scenes" in cwd or terminal): return f"the user's game is open ({cwd.rsplit('/', 1)[-1]})"
    for l in sockets.splitlines():
        if re.search(r'"(firefox|chrome|chromium|brave)(?!-headless)', l) and re.search(r":(%s)\s" % "|".join(PORTS), l): return "a browser is open on the game"
    return None


def said(*args, wait=10):
    try: return subprocess.run(args, capture_output=True, text=True, timeout=wait).stdout
    except (OSError, subprocess.TimeoutExpired): return ""


def user_plays(): return game(list(processes()), said("ss", "-tnp", "state", "established"))


def free_mb(): return next(int(l.split()[1]) // 1024 for l in open("/proc/meminfo") if l.startswith("MemAvailable"))


def in_backup(now, minutes=0.0, over=False):
    """Whether a stage of so many minutes begun at `now` (seconds) would lie over the backup. `over`: tonight's is finished already."""
    if over: return False
    t = time.localtime(now); day = now - (t.tm_hour * 3600 + t.tm_min * 60 + t.tm_sec); a, b = (day + h * 3600 + m * 60 for h, m in (BACKUP, BACKUP_ENDS))
    if now > b: a, b = a + 86400, b + 86400
    return now < b and now + minutes * 60 > a


def backup_over(now):
    """borgmatic has ended since three this morning, and is not running."""
    s = said("systemctl", "show", "borgmatic.service", "-p", "ActiveState", "-p", "ExecMainExitTimestamp")
    m = re.search(r"ExecMainExitTimestamp=\w+ (\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)", s)
    if not m or "ActiveState=inactive" not in s: return False
    t = time.localtime(now); return time.mktime(time.strptime(m[1], "%Y-%m-%d %H:%M:%S")) > now - (t.tm_hour * 3600 + t.tm_min * 60 + t.tm_sec) + 3 * 3600


def reasons(stage, where, ours, now):
    """Why this stage may not begin now. `ours`: whether a stage of this night is on the card already (what the card holds is then partly ours)."""
    out = []
    if stage.lane == "paint": return [f"another paint job is running (process {n})" for n, a, _, _ in processes() if re.search(r"(^|[ /])paint\.ts ", a)][:1]
    if stage.mb == 0: return []
    ps = list(processes()); g = game(ps, said("ss", "-tnp", "state", "established")); g and out.append(g)
    if any(re.match(r"\S*qemu", a) for _, a, _, _ in ps): out.append("a virtual machine (dev-1) is running")
    if stage.lane == "card":
        if not ours:
            if said("systemctl", "--user", "is-active", SCOPE).strip() == "active": out.append("somebody has Unreal open")
            used = re.findall(r"\d+", said("nvidia-smi", "--query-gpu=memory.used", "--format=csv,noheader,nounits"))
            if not used: out.append("the card does not answer")
            elif int(used[0]) > BUSY_CARD: out.append(f"something else has {used[0]} MB of the card")
    # A figure for film: a film figure takes its place at the gate first, and job.sh waits there for the memory: nothing new can then begin before it
    if stage.kind != "film" and free_mb() < stage.mb: out.append(f"{free_mb()} MB of memory free of the {stage.mb} it wants")
    if stage.mb >= 20000 and in_backup(now, stage.minutes, backup_over(now)): out.append("it would lie over the backup at 03:15")
    room = shutil.disk_usage(where).free / 1e9; want = 60 if stage.kind in ("made", "film") else 15
    if room < want: out.append(f"{room:.0f} GB of disk free of the {want} wanted")
    return out


def close_unreal():
    if said("systemctl", "--user", "is-active", SCOPE).strip() != "active": return False
    said("systemctl", "--user", "kill", "--signal=TERM", SCOPE); return True

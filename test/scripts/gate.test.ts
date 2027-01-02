import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

// The gate (scripts/gate.sh; tickets.md, T173 part 1): one machine-wide count of memory and cores that every heavy job
// asks before it starts. Each test has a gate of its own in a temporary folder, with a small budget and the machine's
// available memory given, so nothing here depends on what dev-1 is doing.
const GATE = fileURLToPath(new URL("../../scripts/gate.sh", import.meta.url));

/** A job at the gate: `done` when it has ended and all it printed is read; `exited` when its main process has ended. */
interface Job { child: ChildProcess; out: () => string; done: Promise<number | null>; exited: Promise<number | null> }

describe("the gate for heavy jobs", () => {
  const dirs: string[] = [], jobs: Job[] = [];
  afterEach(() => {
    // Each job is a process group of its own, killed whole: nothing of a test outlives it.
    for (const j of jobs.splice(0)) try { process.kill(-j.child.pid!, "SIGKILL"); } catch { /* already gone */ }
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  /** A gate folder with a budget (MB, cores) and the memory the machine is said to have available. */
  const gate = (mb = 1024, cores = 4, available = 100_000) => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-gate-test-"));
    dirs.push(dir);
    const env = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", GATE_DIR: join(dir, "gate"), GATE_MB: String(mb), GATE_CORES: String(cores), GATE_AVAILABLE_MB: String(available), GATE_MARGIN_MB: "0", GATE_POLL: "0.05", GATE_SMALL_MB: "0", GATE_SMALL_CORES: "0", GATE_QUICK_MB: "0", GATE_QUICK_CORES: "0" };
    const run = (args: string[], command: string, more: Record<string, string> = {}): Job => {
      let text = "";
      const child = spawn("bash", [GATE, ...args, "--", "bash", "-c", command], { cwd: dir, detached: true, env: { ...env, ...more } });
      child.stdout.on("data", (d) => { text += d; });
      child.stderr.on("data", (d) => { text += d; });
      const job = { child, out: () => text, done: new Promise<number | null>((resolve) => child.on("close", resolve)), exited: new Promise<number | null>((resolve) => child.on("exit", resolve)) };
      jobs.push(job);
      return job;
    };
    /** A job that says it has started and holds what it was given until it is let go, or till the test's folder is gone: one that the kill missed looped for ever, and thirty-three did (2026-12-30). */
    const hold = (name: string, args: string[], more: Record<string, string> = {}) =>
      run(args, `echo "workers=$AYP_GATE_WORKERS"; touch started.${name}; while [ -e started.${name} ] && [ ! -e go.${name} ]; do sleep 0.02; done`, more);
    const started = (name: string) => existsSync(join(dir, `started.${name}`));
    const letGo = (name: string) => writeFileSync(join(dir, `go.${name}`), "");
    /** What `scripts/gate.sh status` prints for this gate. */
    const status = () => spawnSync("bash", [GATE, "status"], { encoding: "utf8", env: { ...env, GATE_AVAILABLE_MB: "5000" } }).stdout;
    return { dir, run, hold, started, letGo, status };
  };
  const until = async (what: () => boolean, ms = 10_000) => {
    const end = Date.now() + ms;
    while (!what()) {
      if (Date.now() > end) throw new Error("waited too long");
      await new Promise((r) => setTimeout(r, 20));
    }
  };

  it("runs a command that fits at once, gives it its exit status, and tells it the gate is held", async () => {
    const g = gate();
    const ok = g.run(["--mb", "512", "--cores", "1", "--label", "a small job"], 'echo "held=$AYP_GATE_HELD"; exit 7');
    expect(await ok.done).toBe(7);
    expect(ok.out()).toContain("held=1");
    expect(ok.out()).not.toMatch(/waits/);
  });

  it("holds back a job that does not fit beside one running, says in one line what it waits for, and starts it when the first ends", async () => {
    const g = gate(1024, 4);
    const a = g.hold("a", ["--mb", "768", "--cores", "1", "--label", "the first job"]);
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "768", "--cores", "1", "--label", "the second job"]);
    await until(() => /waits/.test(b.out()));
    expect(g.started("b")).toBe(false);
    expect(b.out()).toMatch(/gate: the second job waits for 768 MB and 1 core; held now: the first job \(768 MB, 1 core/);
    expect(b.out().match(/waits/g)!.length).toBe(1);
    g.letGo("a");
    expect(await a.done).toBe(0);
    await until(() => g.started("b"));
    g.letGo("b");
    expect(await b.done).toBe(0);
    expect(b.out()).toMatch(/gate: the second job starts after waiting \d+ s/);
  });

  it("lets a small job through beside a large one", async () => {
    const g = gate(1024, 4);
    const big = g.hold("big", ["--mb", "768", "--cores", "2", "--label", "a table"]);
    await until(() => g.started("big"));
    const small = g.run(["--mb", "256", "--cores", "1", "--label", "a check"], "echo ran");
    expect(await small.done).toBe(0);
    expect(small.out()).toContain("ran");
    expect(small.out()).not.toMatch(/waits/);
    g.letGo("big");
    await big.done;
  });

  it("counts cores as it counts memory", async () => {
    const g = gate(4096, 2);
    const a = g.hold("a", ["--mb", "256", "--cores", "2", "--label", "two cores"]);
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "256", "--cores", "1", "--label", "one more"]);
    await until(() => /waits/.test(b.out()));
    expect(g.started("b")).toBe(false);
    g.letGo("a"); g.letGo("b");
    expect(await b.done).toBe(0);
  });

  it("gives a job as many workers as fit just now, between the fewest and the most it can use", async () => {
    const g = gate(2048, 8);
    const a = g.hold("a", ["--mb", "1024", "--cores", "1", "--label", "half the memory"]);
    await until(() => g.started("a"));
    // 1024 MB left: 256 for the job itself and 256 a worker leaves room for three of the six it would take.
    const b = g.run(["--mb", "256", "--cores", "1", "--workers", "1-6", "--mb-each", "256", "--label", "an area run"], 'echo "workers=$AYP_GATE_WORKERS"');
    expect(await b.done).toBe(0);
    expect(b.out()).toContain("workers=3");
    g.letGo("a");
    await a.done;
    const c = g.run(["--mb", "256", "--cores", "1", "--workers", "1-6", "--mb-each", "256", "--label", "an area run"], 'echo "workers=$AYP_GATE_WORKERS"');
    expect(await c.done).toBe(0);
    expect(c.out()).toContain("workers=6");
  });

  it("gives fewer workers, not the whole budget, to a job whose most would be more than the budget", async () => {
    const g = gate(1024, 8);
    // Six workers would be 1,792 MB of a budget of 1,024: three fit (256 + 3 x 256).
    const a = g.run(["--mb", "256", "--cores", "1", "--workers", "1-6", "--mb-each", "256", "--label", "an area run"], 'echo "workers=$AYP_GATE_WORKERS"');
    expect(await a.done).toBe(0);
    expect(a.out()).toContain("workers=3");
    // And no more workers than there are cores to give them.
    const few = gate(4096, 3);
    const b = few.run(["--mb", "256", "--cores", "1", "--workers", "1-6", "--mb-each", "256", "--label", "an area run"], 'echo "workers=$AYP_GATE_WORKERS"');
    expect(await b.done).toBe(0);
    expect(b.out()).toContain("workers=2");
  });

  it("lets go of what a job held when the job is killed", async () => {
    const g = gate(1024, 4);
    const a = g.hold("a", ["--mb", "1024", "--cores", "1", "--label", "the killed job"]);
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "1024", "--cores", "1", "--label", "the next job"]);
    await until(() => /waits/.test(b.out()));
    a.child.kill("SIGKILL");
    await until(() => g.started("b"));
    g.letGo("b");
    expect(await b.done).toBe(0);
  });

  it("is the job itself: a signal to the gate ends the command, and what it held is free at once", async () => {
    const g = gate(1024, 4);
    const a = g.run(["--mb", "1024", "--cores", "1", "--label", "the job"], "echo $$ > pid; touch started.a; exec sleep 30");
    await until(() => g.started("a"));
    // The command runs as the process that was started as the gate.
    expect(Number(readFileSync(join(g.dir, "pid"), "utf8"))).toBe(a.child.pid);
    a.child.kill("SIGTERM");
    await a.done;
    const b = g.run(["--mb", "1024", "--cores", "1", "--label", "the next job"], "echo ran");
    expect(await b.done).toBe(0);
    expect(b.out()).not.toMatch(/waits/);
  });

  it("goes on counting what a job's workers hold after its main process is killed, and names them", async () => {
    const g = gate(1024, 4);
    // The job starts a worker and waits for it; the main process is then killed, and the worker lives on.
    const a = g.run(["--mb", "1024", "--cores", "1", "--label", "a job with a worker"], "(touch started.worker; while [ -e started.worker ] && [ ! -e go.worker ]; do sleep 0.02; done) & wait");
    await until(() => g.started("worker"));
    a.child.kill("SIGKILL");
    await a.exited;
    const b = g.hold("b", ["--mb", "512", "--cores", "1", "--label", "the next job"]);
    await until(() => /waits/.test(b.out()));
    expect(b.out()).toMatch(/processes that jobs left behind/);
    expect(g.started("b")).toBe(false);
    const status = g.status();
    expect(status).toMatch(/gate: 1024 of 1024 MB and 1 of 4 cores held/);
    expect(status).toMatch(/left behind by jobs that have ended[^]*pid \d+: bash -c/);
    // The worker ends: its share is free.
    g.letGo("worker");
    await until(() => g.started("b"));
    g.letGo("b");
    expect(await b.done).toBe(0);
  });

  it("runs a job that asks for more than the whole budget alone, not never", async () => {
    const g = gate(1024, 2);
    const a = g.run(["--mb", "9000", "--cores", "16", "--label", "a giant"], "echo ran");
    expect(await a.done).toBe(0);
    expect(a.out()).toContain("ran");
  });

  it("holds a job back while the machine has too little memory available, whatever the count says, unless nothing else is running", async () => {
    // 300 MB available and a margin of 200: a 256 MB job would leave less than the margin.
    const g = gate(4096, 4, 300);
    const a = g.hold("a", ["--mb", "128", "--cores", "1", "--label", "a holder"], { GATE_MARGIN_MB: "100" });
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "256", "--cores", "1", "--label", "a hungry job"], { GATE_MARGIN_MB: "200" });
    await until(() => /waits/.test(b.out()));
    expect(b.out()).toMatch(/the machine has only 300 MB available/);
    expect(g.started("b")).toBe(false);
    // With nothing else running there is nothing to wait for: it starts, and says so.
    g.letGo("a");
    await a.done;
    await until(() => g.started("b"));
    expect(b.out()).toMatch(/alone/);
    g.letGo("b");
    await b.done;
  });

  it("keeps large jobs in the order they came, while small ones pass", async () => {
    const g = gate(2048, 8);
    const a = g.hold("a", ["--mb", "1536", "--cores", "1", "--label", "the suite"], { GATE_LARGE_MB: "1024" });
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "2048", "--cores", "1", "--label", "the first waiting"], { GATE_LARGE_MB: "1024" });
    await until(() => /waits/.test(b.out()));
    const c = g.hold("c", ["--mb", "1024", "--cores", "1", "--label", "the second waiting"], { GATE_LARGE_MB: "1024" });
    await until(() => /waits/.test(c.out()));
    // The suite ends. The second would fit at once (1024 of 2048), but the first came first and needs it all.
    g.letGo("a");
    await a.done;
    await until(() => g.started("b"));
    expect(g.started("c")).toBe(false);
    // A small job is not kept behind them.
    g.letGo("b");
    await b.done;
    await until(() => g.started("c"));
    const small = g.run(["--mb", "256", "--cores", "1", "--label", "a check"], "echo ran", { GATE_LARGE_MB: "1024" });
    expect(await small.done).toBe(0);
    g.letGo("c");
    await c.done;
  });

  it("while the job all the others wait for is waiting, a small job has only what is kept for small jobs, and a large one waits behind it", async () => {
    // 2,048 MB and 4 cores, with 512 MB and one core more kept for small jobs. The night of 2026-12-25: runs of three and four
    // workers, each small enough to pass, kept the suite on staging waiting ten minutes, and every landing with it.
    const g = gate(2048, 4), kept = { GATE_SMALL_MB: "512", GATE_SMALL_CORES: "1", GATE_LARGE_MB: "1024" };
    const a = g.hold("a", ["--mb", "1024", "--cores", "3", "--label", "a folder of tests"], kept);
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "1536", "--cores", "1", "--label", "a table"], kept);
    await until(() => /waits/.test(b.out()));
    const suite = g.hold("suite", ["--first", "--mb", "1024", "--cores", "4", "--label", "the suite"], kept);
    await until(() => /waits/.test(suite.out()));
    // Another folder would fit in the core that is free, and is not to have it; it is given one worker of what is kept.
    const next = g.hold("next", ["--mb", "256", "--cores", "0", "--workers", "1-3", "--mb-each", "128", "--label", "another folder"], kept);
    await until(() => g.started("next"));
    expect(next.out()).toContain("workers=1");
    const more = g.hold("more", ["--mb", "256", "--cores", "2", "--label", "a third folder"], kept);
    await until(() => /the suite waits first/.test(more.out()));
    // The first folder ends: the suite has its place, before the table that has waited longer.
    g.letGo("a");
    await a.done;
    await until(() => g.started("suite"));
    expect(g.started("b")).toBe(false);
    expect(g.started("more")).toBe(false);
    for (const n of ["suite", "next", "more", "b"]) g.letGo(n);
    expect(await b.done).toBe(0);
    expect(await more.done).toBe(0);
  });

  it("keeps part of the budget for small jobs: a small job starts beside a large one that took all it may", async () => {
    // 2,048 MB and 2 cores, of which 512 MB is kept for small jobs, who may also take one core more than there are.
    const g = gate(2048, 2);
    const kept = { GATE_SMALL_MB: "512", GATE_SMALL_CORES: "1", GATE_LARGE_MB: "1024" };
    // A large job asking for everything is given all but what is kept.
    const big = g.hold("big", ["--mb", "4096", "--cores", "2", "--label", "a giant"], kept);
    await until(() => g.started("big"));
    const small = g.run(["--mb", "384", "--cores", "1", "--label", "a check"], "echo ran", kept);
    expect(await small.done).toBe(0);
    expect(small.out()).not.toMatch(/waits/);
    // A second large job has no room: what is kept is not for it.
    const next = g.hold("next", ["--mb", "1024", "--cores", "1", "--label", "another large job"], kept);
    await until(() => /waits/.test(next.out()));
    expect(g.started("next")).toBe(false);
    g.letGo("big"); g.letGo("next");
    expect(await next.done).toBe(0);
  });

  it("a small job takes what is kept for small jobs first, and leaves the rest to the large", async () => {
    const g = gate(2048, 4);
    const kept = { GATE_SMALL_MB: "512", GATE_SMALL_CORES: "1", GATE_LARGE_MB: "1024" };
    const small = g.hold("small", ["--mb", "512", "--cores", "1", "--label", "a check"], kept);
    await until(() => g.started("small"));
    // The large job still finds its 1,536 MB and its four cores.
    const big = g.run(["--mb", "1536", "--cores", "4", "--label", "a large job"], "echo ran", kept);
    expect(await big.done).toBe(0);
    expect(big.out()).not.toMatch(/waits/);
    g.letGo("small");
    await small.done;
  });

  // The evening of 2026-12-27: golden runs and played nights, one core each and minutes long, were small enough to fill
  // what was kept for small jobs, and a check of two seconds waited over two minutes behind them.
  const LANE = { GATE_SMALL_MB: "768", GATE_SMALL_CORES: "2", GATE_LARGE_MB: "1024", GATE_QUICK_MB: "512", GATE_QUICK_CORES: "1" };
  it("keeps a lane for quick jobs, which small jobs that are not quick may not fill", async () => {
    // 2,048 MB and 2 cores, two cores more for small jobs, and the last 512 MB and the last core of it for quick ones.
    const g = gate(2048, 2);
    for (const n of ["a", "b", "c"]) { g.hold(n, ["--mb", "256", "--cores", "1", "--label", `golden ${n}`], LANE); await until(() => g.started(n)); }
    const more = g.hold("d", ["--mb", "256", "--cores", "1", "--label", "golden d"], LANE);
    await until(() => /waits/.test(more.out()));
    expect(g.started("d")).toBe(false);
    const quick = g.run(["--quick", "--mb", "512", "--cores", "1", "--label", "a check"], "echo ran", LANE);
    expect(await quick.done).toBe(0);
    expect(quick.out()).not.toMatch(/waits/);
  });

  it("a quick job waits behind another quick one when all else is taken, and passes the job that all others wait for", async () => {
    const g = gate(2048, 2);
    g.hold("suite", ["--mb", "1280", "--cores", "2", "--label", "a suite"], LANE);
    await until(() => g.started("suite"));
    const next = g.hold("next", ["--first", "--mb", "1280", "--cores", "2", "--label", "the next suite"], LANE);
    await until(() => /waits/.test(next.out()));
    const one = g.hold("one", ["--quick", "--mb", "512", "--cores", "2", "--label", "check one"], LANE);
    await until(() => g.started("one"));
    const two = g.hold("two", ["--quick", "--mb", "512", "--cores", "1", "--label", "check two"], LANE);
    await until(() => /waits/.test(two.out()));
    g.letGo("one");
    expect(await one.done).toBe(0);
    await until(() => g.started("two"));
  });

  it("a quick job may ask for longer in the lane than the rest have", async () => {
    const g = gate(2048, 2), lane = { ...LANE, GATE_QUICK_SECONDS: "1" };
    const guard = g.hold("guard", ["--quick-for", "30", "--mb", "512", "--cores", "1", "--label", "the guard"], lane);
    const check = g.hold("check", ["--quick", "--mb", "512", "--cores", "1", "--label", "a check"], lane);
    await until(() => /a check has run over 1 s/.test(check.out()));
    expect(guard.out()).not.toMatch(/run over/);
    g.letGo("guard"); g.letGo("check");
    expect(await guard.done).toBe(0);
    expect(await check.done).toBe(0);
  });

  // For `./scripts/test.sh traffic` (scripts/traffic.ts): who waited, how long, and behind whom.
  it("keeps a line for each job in the runs log: how long it waited, behind whom, and in which lane", async () => {
    const g = gate(1024, 4), log = join(g.dir, "runs.log"), more = { RUNS_LOG: log };
    const first = g.hold("a", ["--mb", "768", "--cores", "1", "--label", "a long\tjob"], more);
    await until(() => g.started("a"));
    const second = g.run(["--mb", "768", "--cores", "1", "--label", "check b"], 'echo "run=$AYP_GATE_RUN"', more);
    await until(() => /waits/.test(second.out()));
    await new Promise((r) => setTimeout(r, 300));
    g.letGo("a");
    await first.done; await second.done;
    const [a, b] = readFileSync(log, "utf8").split("\n").filter(Boolean).map((l) => l.split("\t"));
    expect(a!.slice(0, 1).concat(a!.slice(4, 10))).toEqual(["start", "a long job", "0", "768", "1", "line", ""]);
    expect(a![10]).toMatch(/^\d+\/\d+$/); // the processors' time since the machine started: at work, and in all
    expect([b![0], b![4], b![8], b![9]]).toEqual(["start", "check b", "line", "a long job"]);
    expect(Number(b![5])).toBeGreaterThanOrEqual(300);
    expect(second.out()).toContain(`run=${b![2]}`);
  });

  it("writes to no log from a gate of a test's own, nor for a job inside another", async () => {
    const g = gate(), log = join(g.dir, "runs.log");
    await g.run(["--mb", "128", "--cores", "1"], "true").done;
    const inner = g.run(["--mb", "128", "--cores", "1"], 'echo "run=[$AYP_GATE_RUN]"', { RUNS_LOG: log, AYP_GATE_HELD: "1", AYP_GATE_RUN: "outer" });
    await inner.done;
    expect(inner.out()).toContain("run=[]");
    expect(existsSync(log)).toBe(false);
  });

  // The user, 2026-12-27: whoever thinks his job quick may try; one that is not, by the clock, goes to the long line.
  it("a quick job that runs over its time goes on in the ordinary line when there is room, and its lane is free again", async () => {
    const g = gate(2048, 2), log = join(g.dir, "runs.log"), lane = { ...LANE, GATE_QUICK_SECONDS: "1", RUNS_LOG: log };
    const slow = g.hold("slow", ["--quick", "--mb", "512", "--cores", "1", "--label", "a long check"], lane);
    await until(() => /a long check has run over 1 s/.test(slow.out()));
    expect(readFileSync(log, "utf8")).toMatch(/^over\t\d+\t\S+\t\S+\ta long check\tmoved$/m);
    expect(slow.out()).toMatch(/goes on in the ordinary line/);
    const next = g.run(["--quick", "--mb", "512", "--cores", "1", "--label", "a check"], "echo ran", lane);
    expect(await next.done).toBe(0);
    expect(next.out()).not.toMatch(/waits/);
    expect(g.status()).toContain("a long check");
    g.letGo("slow");
    expect(await slow.done).toBe(0);
    expect(slow.out().match(/workers=/g)).toHaveLength(1); // never begun again
  });

  it("with no room there it is stopped, waits its turn like any other, and begins again; its lane is free meanwhile", async () => {
    const g = gate(2048, 2), lane = { ...LANE, GATE_QUICK_SECONDS: "1" };
    for (const n of ["a", "b", "c"]) { g.hold(n, ["--mb", "384", "--cores", "1", "--label", `golden ${n}`], lane); await until(() => g.started(n)); }
    const slow = g.run(["--quick", "--mb", "512", "--cores", "1", "--label", "a long check"], "echo begun; [ -e go.slow ] || sleep 30; exit 3", lane);
    await until(() => /a long check waits/.test(slow.out()));
    expect(slow.out()).toMatch(/has run over 1 s.*stopped/);
    const next = g.run(["--quick", "--mb", "512", "--cores", "1", "--label", "a check"], "echo ran", lane);
    expect(await next.done).toBe(0);
    expect(next.out()).not.toMatch(/waits/);
    g.letGo("slow");
    g.letGo("a"); g.letGo("b");
    expect(await slow.done).toBe(3);
    expect(slow.out().match(/begun/g)).toHaveLength(2);
  });

  it("a job that ran over is not weighed again: the same command goes straight to the ordinary line", async () => {
    const g = gate(2048, 2), lane = { ...LANE, GATE_QUICK_SECONDS: "1" };
    const job = (name: string) => g.run(["--quick", "--mb", "512", "--cores", "1", "--label", "a long check"], "echo ran; [ -e go.fast ] || sleep 1.5", { ...lane, NAME: name });
    expect(await job("first").done).toBe(0);
    for (const n of ["a", "b", "c"]) { g.hold(n, ["--mb", "384", "--cores", "1", "--label", `golden ${n}`], lane); await until(() => g.started(n)); }
    g.letGo("fast");
    const again = job("again");
    await until(() => /waits/.test(again.out()));
    expect(again.out()).toMatch(/ran over 1 s when last tried/);
    g.letGo("a"); g.letGo("b");
    expect(await again.done).toBe(0);
  });

  it("a quick job gives its exit status, and a signal to the gate ends all it started", async () => {
    const g = gate(2048, 2);
    expect(await g.run(["--quick", "--mb", "512", "--cores", "1"], "exit 7", LANE).done).toBe(7);
    const job = g.run(["--quick", "--mb", "512", "--cores", "1", "--label", "a check"], "touch started.x; (sleep 5; touch lived) & wait", LANE);
    await until(() => g.started("x"));
    process.kill(job.child.pid!, "SIGTERM");
    expect(await job.exited).not.toBe(0);
    const next = g.run(["--mb", "1280", "--cores", "2", "--label", "a suite"], "echo ran", LANE);
    expect(await next.done).toBe(0);
    await new Promise((r) => setTimeout(r, 200));
    expect(g.status()).not.toContain("a check");
  });

  it("a background job takes only the workers that leave room for a suite on its fewest", async () => {
    // 4,096 MB and 8 cores; a suite's fewest is said to be 1,024 MB and 3 cores.
    const g = gate(4096, 8);
    const suite = { GATE_SUITE_MB: "1024", GATE_SUITE_CORES: "3" };
    const table = g.hold("table", ["--background", "--mb", "256", "--cores", "0", "--workers", "1-8", "--mb-each", "256", "--label", "a table"], suite);
    await until(() => g.started("table"));
    // Five workers of the eight: 8 cores less the suite's 3. A job that is not background takes the rest.
    expect(table.out()).toContain("workers=5");
    const all = g.run(["--mb", "256", "--cores", "0", "--workers", "1-3", "--mb-each", "256", "--label", "the suite"], 'echo "workers=$AYP_GATE_WORKERS"', suite);
    expect(await all.done).toBe(0);
    expect(all.out()).toContain("workers=3");
    g.letGo("table");
    await table.done;
    // With the room already taken, a background job still gets its fewest.
    const first = g.hold("first", ["--mb", "256", "--cores", "0", "--workers", "6-6", "--mb-each", "256", "--label", "the suite"], suite);
    await until(() => g.started("first"));
    const second = g.run(["--background", "--mb", "256", "--cores", "0", "--workers", "1-8", "--mb-each", "256", "--label", "a table"], 'echo "workers=$AYP_GATE_WORKERS"', suite);
    expect(await second.done).toBe(0);
    expect(second.out()).toContain("workers=1");
    g.letGo("first");
    await first.done;
  });

  // The whole run in the background took its next part at once, and a render and a build waited behind it for an hour (T322).
  const LAST = ["--last", "--mb", "256", "--cores", "1", "--label", "the whole run"];
  it("a job marked --last lets in whoever waits, large or small, though there is room for it", async () => {
    for (const [mb, cores] of [["1536", "1"], ["256", "6"]] as const) {
      const g = gate(2048, 8), more = { GATE_LARGE_MB: "1024" };
      const a = g.hold("a", ["--mb", "1024", "--cores", "3", "--label", "at work"], more);
      await until(() => g.started("a"));
      const b = g.hold("b", ["--mb", mb, "--cores", cores, "--label", "a render"], more);
      await until(() => /waits/.test(b.out()));
      const last = g.hold("last", LAST, more);
      await until(() => /waits/.test(last.out()));
      expect(last.out()).toContain("a render waits, and goes before it");
      g.letGo("a");
      await until(() => g.started("b"));
      if (cores === "6") expect(g.started("last")).toBe(false); // beside six cores there would be one left, and it leaves two
      else await until(() => g.started("last"));
      g.letGo("b");
      await until(() => g.started("last"));
      g.letGo("last");
      expect(await last.done).toBe(0);
    }
  });

  it("a job marked --last, waiting, stands in nobody's way", async () => {
    const g = gate(2048, 8), more = { GATE_LARGE_MB: "512" };
    const a = g.hold("a", ["--mb", "1024", "--cores", "5", "--label", "at work"], more);
    await until(() => g.started("a"));
    const last = g.hold("last", ["--last", "--mb", "512", "--cores", "2", "--label", "the whole run"], more);
    await until(() => /waits/.test(last.out()));
    const b = g.hold("b", ["--mb", "1024", "--cores", "3", "--label", "a render"], more);
    await until(() => g.started("b"));
    expect(b.out()).not.toMatch(/waits/);
    for (const n of ["a", "b"]) g.letGo(n);
    await until(() => g.started("last"));
    g.letGo("last");
    expect(await last.done).toBe(0);
  });

  it("a job marked --last leaves two cores free, and takes the fewer workers for it", async () => {
    const g = gate(4096, 8), workers = ["--last", "--mb", "256", "--cores", "1", "--workers", "1-4", "--mb-each", "256", "--label", "the whole run"];
    const a = g.hold("a", ["--mb", "256", "--cores", "4", "--label", "at work"]);
    await until(() => g.started("a"));
    const last = g.hold("last", workers);
    await until(() => g.started("last"));
    expect(last.out()).toContain("workers=1");
    g.letGo("last"); await last.done;
    const b = g.hold("b", ["--mb", "256", "--cores", "1", "--label", "one more"]);
    await until(() => g.started("b"));
    const again = g.hold("again", workers);
    await until(() => /waits/.test(again.out()));
    expect(again.out()).toContain("it leaves 2 cores free");
    g.letGo("a"); g.letGo("b");
    await until(() => g.started("again"));
    g.letGo("again");
    expect(await again.done).toBe(0);
  });

  // Work that gives way to everybody can wait for ever: so long, and it has its turn.
  it("a job that has waited behind all others for its time takes its turn in the ordinary line, and still leaves two cores free", async () => {
    const g = gate(2048, 8), more = { GATE_LARGE_MB: "1024" };
    const a = g.hold("a", ["--mb", "1024", "--cores", "5", "--label", "at work"], more);
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "1536", "--cores", "1", "--label", "a render"], more);
    await until(() => /waits/.test(b.out()));
    const last = g.hold("last", ["--last-for", "0", "--mb", "256", "--cores", "2", "--label", "the whole run"], more);
    await until(() => /waits/.test(last.out()));
    const c = g.hold("c", ["--mb", "1536", "--cores", "1", "--label", "a later render"], more);
    await until(() => /waits/.test(c.out()));
    g.letGo("a");
    await until(() => g.started("b") && g.started("last")); // the older render went before it, and it before the later one
    expect(g.started("c")).toBe(false);
    g.letGo("b");
    await until(() => g.started("c"));
    const d = g.hold("d", ["--mb", "256", "--cores", "3", "--label", "a check"], more); // two cores are left beside these, and no more
    await until(() => g.started("d"));
    g.letGo("last"); await last.done;
    const again = g.hold("again", ["--last-for", "0", "--mb", "256", "--cores", "3", "--label", "the whole run"], more);
    await until(() => /waits/.test(again.out()));
    expect(again.out()).toContain("it leaves 2 cores free");
    for (const n of ["c", "d"]) g.letGo(n);
    await until(() => g.started("again"));
    g.letGo("again");
    expect(await again.done).toBe(0);
  });

  it("its time may run out while it waits", async () => {
    const g = gate(2048, 8), more = { GATE_LARGE_MB: "1024" };
    const a = g.hold("a", ["--mb", "1024", "--cores", "1", "--label", "at work"], more);
    await until(() => g.started("a"));
    const b = g.hold("b", ["--mb", "256", "--cores", "8", "--label", "one who wants every core"], more);
    await until(() => /waits/.test(b.out()));
    const last = g.hold("last", ["--last-for", "1", "--mb", "256", "--cores", "2", "--label", "the whole run"], more);
    await until(() => /goes before it/.test(last.out()));
    await until(() => g.started("last"));
    for (const n of ["a", "b", "last"]) g.letGo(n);
    expect(await last.done).toBe(0);
  });

  it("passes a job straight through when the gate is already held by the job that started it, or is switched off", async () => {
    const g = gate(1024, 4);
    const a = g.hold("a", ["--mb", "1024", "--cores", "4", "--label", "everything"]);
    await until(() => g.started("a"));
    const inner = g.run(["--mb", "1024", "--cores", "1", "--workers", "2-5", "--mb-each", "256", "--label", "inside"], 'echo "workers=$AYP_GATE_WORKERS"', { AYP_GATE_HELD: "1" });
    expect(await inner.done).toBe(0);
    expect(inner.out()).toContain("workers=2");
    const off = g.run(["--mb", "1024", "--cores", "1", "--workers", "2-5", "--mb-each", "256", "--label", "switched off"], 'echo "workers=$AYP_GATE_WORKERS"', { AYP_GATE: "off" });
    expect(await off.done).toBe(0);
    expect(off.out()).toContain("workers=5");
    g.letGo("a");
    await a.done;
  });

  it("says who holds what when asked", async () => {
    const g = gate(1024, 4);
    const a = g.hold("a", ["--mb", "512", "--cores", "2", "--label", "the smoke set"]);
    await until(() => g.started("a"));
    const text = g.status();
    expect(text).not.toMatch(/left behind/);
    expect(text).toMatch(/gate: 512 of 1024 MB and 2 of 4 cores held/);
    expect(text).toMatch(/the smoke set \(512 MB, 2 cores/);
    g.letGo("a");
    await a.done;
    expect(readFileSync(GATE, "utf8")).toContain("flock");
  });
});

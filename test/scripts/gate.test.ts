import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

// The gate (scripts/gate.sh; tickets.md, T173 part 1): one machine-wide count of memory and cores that every heavy job
// asks before it starts. Each test has a gate of its own in a temporary folder, with a small budget and the machine's
// available memory given, so nothing here depends on what dev-1 is doing.
const GATE = fileURLToPath(new URL("../../scripts/gate.sh", import.meta.url));

interface Job { child: ChildProcess; out: () => string; done: Promise<number | null> }

describe("the gate for heavy jobs", () => {
  const dirs: string[] = [], jobs: Job[] = [];
  afterEach(() => {
    for (const j of jobs.splice(0)) j.child.kill("SIGKILL");
    for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
  });

  /** A gate folder with a budget (MB, cores) and the memory the machine is said to have available. */
  const gate = (mb = 1024, cores = 4, available = 100_000) => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-gate-test-"));
    dirs.push(dir);
    const env = { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", GATE_DIR: join(dir, "gate"), GATE_MB: String(mb), GATE_CORES: String(cores), GATE_AVAILABLE_MB: String(available), GATE_MARGIN_MB: "0", GATE_POLL: "0.05" };
    const run = (args: string[], command: string, more: Record<string, string> = {}): Job => {
      let text = "";
      const child = spawn("bash", [GATE, ...args, "--", "bash", "-c", command], { cwd: dir, env: { ...env, ...more } });
      child.stdout.on("data", (d) => { text += d; });
      child.stderr.on("data", (d) => { text += d; });
      const job = { child, out: () => text, done: new Promise<number | null>((resolve) => child.on("close", resolve)) };
      jobs.push(job);
      return job;
    };
    /** A job that says it has started and holds what it was given until it is let go. */
    const hold = (name: string, args: string[], more: Record<string, string> = {}) =>
      run(args, `touch started.${name}; while [ ! -e go.${name} ]; do sleep 0.02; done`, more);
    const started = (name: string) => existsSync(join(dir, `started.${name}`));
    const letGo = (name: string) => writeFileSync(join(dir, `go.${name}`), "");
    return { dir, run, hold, started, letGo };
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
    const status = spawn("bash", [GATE, "status"], { env: { PATH: process.env.PATH ?? "", GATE_DIR: join(g.dir, "gate"), GATE_MB: "1024", GATE_CORES: "4", GATE_AVAILABLE_MB: "5000" } });
    let text = "";
    status.stdout.on("data", (d) => { text += d; });
    await new Promise((r) => status.on("close", r));
    expect(text).toMatch(/gate: 512 of 1024 MB and 2 of 4 cores held/);
    expect(text).toMatch(/the smoke set \(512 MB, 2 cores/);
    g.letGo("a");
    await a.done;
    expect(readFileSync(GATE, "utf8")).toContain("flock");
  });
});

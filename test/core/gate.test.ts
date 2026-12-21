import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { gateArgs, grantedWorkers } from "../../src/core/gate.ts";

// A tool written in TypeScript asks the gate (scripts/gate.sh; tickets.md, T173 part 1) by running itself again
// under it: src/core/gate.ts.
const ROOT = fileURLToPath(new URL("../..", import.meta.url));

describe("a tool asking the gate", () => {
  it("asks for its memory, its cores and its workers by the gate's own options", () => {
    expect(gateArgs({ mb: 640, label: "a fight measure" }, {})).toEqual(["--mb", "640", "--cores", "1", "--label", "a fight measure"]);
    expect(gateArgs({ mb: 400, cores: 0, workers: [1, 11], mbEach: 300, label: "the cutter's sail table" }, {}))
      .toEqual(["--mb", "400", "--cores", "0", "--workers", "1-11", "--mb-each", "300", "--label", "the cutter's sail table"]);
  });

  it("says when it is background work, which leaves room for the suite", () => {
    expect(gateArgs({ mb: 400, cores: 0, workers: [1, 11], mbEach: 300, background: true, label: "a table" }, {}))
      .toEqual(["--background", "--mb", "400", "--cores", "0", "--workers", "1-11", "--mb-each", "300", "--label", "a table"]);
  });

  it("asks nothing when the gate is already held or switched off", () => {
    expect(gateArgs({ mb: 640, label: "x" }, { AYP_GATE_HELD: "1" })).toBeNull();
    expect(gateArgs({ mb: 640, label: "x" }, { AYP_GATE: "off" })).toBeNull();
  });

  it("reads the workers it was granted, or takes its own figure where there is no gate", () => {
    expect(grantedWorkers(5, { AYP_GATE_WORKERS: "3" })).toBe(3);
    expect(grantedWorkers(5, {})).toBe(5);
    expect(grantedWorkers(5, { AYP_GATE_WORKERS: "" })).toBe(5);
  });

  it("takes no more workers than it can use, and one where a job that holds the gate started it and asked for none", () => {
    // Granted more than it has tasks for (the script that started it asked for every processor).
    expect(grantedWorkers(2, { AYP_GATE_WORKERS: "7", AYP_GATE_HELD: "1" })).toBe(2);
    // The gate is held by whatever started this tool, which asked for no workers: it has leave for none of its own.
    expect(grantedWorkers(5, { AYP_GATE_HELD: "1" })).toBe(1);
    // The gate switched off: its own figure.
    expect(grantedWorkers(5, { AYP_GATE: "off" })).toBe(5);
  });

  it("runs itself again under the gate, with its arguments, its granted workers and its exit status", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-gate-tool-"));
    try {
      const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith("VITEST") && !k.startsWith("AYP_GATE") && !k.startsWith("GATE_")));
      // A budget with room for the tool itself and two of the three workers it would take.
      const gate = { GATE_DIR: join(dir, "gate"), GATE_MB: "384", GATE_CORES: "8", GATE_AVAILABLE_MB: "100000", GATE_MARGIN_MB: "0", GATE_SMALL_MB: "0", GATE_SMALL_CORES: "0" };
      const r = spawnSync(join(ROOT, "node_modules", ".bin", "tsx"), [join(ROOT, "test", "core", "fixtures", "gated.ts"), "3", "more"], { cwd: dir, encoding: "utf8", env: { ...env, ...gate } });
      expect(r.stdout.trim()).toBe("workers=2 held=1 args=3,more");
      expect(r.status).toBe(3);
      // Switched off, it runs as it is and nothing is granted.
      const off = spawnSync(join(ROOT, "node_modules", ".bin", "tsx"), [join(ROOT, "test", "core", "fixtures", "gated.ts")], { cwd: dir, encoding: "utf8", env: { ...env, ...gate, AYP_GATE: "off" } });
      expect(off.stdout.trim()).toBe("workers=none held=no args=");
      expect(off.status).toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 60_000);
});

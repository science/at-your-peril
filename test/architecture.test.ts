import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { checkImports, LAYER_RANK } from "./support/layers.ts";
import { checkMaths, checkModuleState, checkTestLeaks } from "./support/shared.ts";

const SRC = join(import.meta.dirname, "..", "src");
const TEST = import.meta.dirname;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith(".ts") ? [p] : [];
  });
}

describe("dependency rule", () => {
  it("rejects an import from a higher layer", () => {
    const violations = checkImports("sailing/physics.ts", ['import { x } from "../cli/repl.ts";']);
    expect(violations).toHaveLength(1);
  });

  it("allows imports from the same or lower layers", () => {
    const violations = checkImports("sailing/physics.ts", [
      'import { a } from "../core/angles.ts";',
      'import { b } from "./forces.ts";',
      'import type { C } from "../ship/types.ts";',
    ]);
    expect(violations).toEqual([]);
  });

  it("every source folder has a layer rank", () => {
    const folders = new Set(
      walk(SRC).map((f) => relative(SRC, f).split(sep)[0]!).filter((f) => !f.endsWith(".ts")),
    );
    for (const folder of folders) expect(LAYER_RANK, `missing rank for ${folder}`).toHaveProperty(folder);
  });

  it("the source tree obeys the dependency rule", () => {
    const all = walk(SRC).flatMap((file) => {
      const rel = relative(SRC, file).split(sep).join("/");
      return checkImports(rel, readFileSync(file, "utf8").split("\n"));
    });
    expect(all).toEqual([]);
  });
});

/**
 * A test worker keeps its modules from one test file to the next (`isolate: false` in
 * vitest.config.ts; decisions.md, 2026-12-06). These rules are what makes that sound.
 */
describe("nothing is carried from one test file to the next", () => {
  it("rejects a variable at the top of a module, and a container that fills as the game runs", () => {
    expect(checkModuleState("orders/x.ts", ["let count = 0;"])).toHaveLength(1);
    expect(checkModuleState("orders/x.ts", ["export let last: World | null = null;"])).toHaveLength(1);
    expect(checkModuleState("orders/x.ts", ["const seen = new Map<string, number>();"])).toHaveLength(1);
    expect(checkModuleState("orders/x.ts", ["const seen = new Set<string>();"])).toHaveLength(1);
    expect(checkModuleState("orders/x.ts", ["const log: string[] = [];"])).toHaveLength(1);
    expect(checkModuleState("orders/x.ts", ["export const byId: Record<string, Vessel> = {};"])).toHaveLength(1);
  });

  it("allows constants, variables inside functions, and a memo kept by object in a WeakMap", () => {
    expect(checkModuleState("orders/x.ts", [
      "const LIMIT = 3 * 3600;",
      'const FILLERS = new Set(["her", "us"]);',
      "const POINTS = new Map<string, number>(",
      "const strengths = new WeakMap<ShipClass, Record<string, number>>();",
      "export function f() {",
      "  let n = 0;",
      "  const seen = new Map<string, number>();",
      "}",
    ])).toEqual([]);
  });

  it("rejects a test that mocks a module, fakes the clock, or alters the environment or a ship class", () => {
    for (const line of [
      'vi.mock("../../src/core/rng.ts");',
      "vi.useFakeTimers();",
      'vi.stubEnv("LIVE_JEV", "1");',
      'process.env.LIVE_JEV = "1";',
      "delete process.env.LIVE_JEV;",
      'process.chdir("/tmp");',
      "APOLLO.rig.leeSheets = false;",
      "CUTTER.sails.push(extra);",
      "Object.assign(APOLLO.hull, { beam: 12 });",
    ]) expect(checkTestLeaks("orders/x.test.ts", [line]), line).toHaveLength(1);
  });

  it("allows a test to read the environment and to make a class of its own from a shared one", () => {
    expect(checkTestLeaks("orders/x.test.ts", [
      'const LIVE = process.env.LIVE_JEV === "1";',
      "const lee = { ...APOLLO, rig: { ...APOLLO.rig, leeSheets: true } };",
      "expect(APOLLO.rig.squareLimit).toBe(34);",
      "const plan = APOLLO.sails.filter((s) => !s.studding);",
      "if (APOLLO.rig.leeSheets === true) return;",
    ])).toEqual([]);
  });

  it("the source tree keeps no state at the top of a module, nor do the fixtures the tests share", () => {
    // test/command/report.ts is a script run by hand (`npx tsx`), imported by no test: its tally is its own run's.
    const shared = [...walk(SRC), ...walk(TEST).filter((file) => !file.endsWith(".test.ts") && file !== join(TEST, "command", "report.ts"))];
    const all = shared.flatMap((file) => checkModuleState(relative(join(TEST, ".."), file).split(sep).join("/"), readFileSync(file, "utf8").split("\n")));
    expect(all).toEqual([]);
  });

  it("no test alters what another would see", () => {
    const all = walk(TEST)
      .filter((file) => file !== join(TEST, "architecture.test.ts"))
      .flatMap((file) => checkTestLeaks(relative(TEST, file).split(sep).join("/"), readFileSync(file, "utf8").split("\n")));
    expect(all).toEqual([]);
  });
});


/** The same orders must give the same game in every browser and in Node (src/core/maths.ts; T296): test/site/same-game.test.ts plays it in three. */
describe("the same sums everywhere", () => {
  it("rejects what Math leaves to the browser, and any power but a square", () => {
    for (const line of [
      "const s = Math.sin(a);",
      "return Math.hypot(x, y);",
      "const { sin } = Math;",
      "const f = Math[name];",
      "const roll = Math.random();",
      "const k = (a / b) ** 3;",
      "const k = a ** 1.5;",
      "const k = a ** 2.1;",
      "const k = 10 ** places;",
      "k **= 3;",
    ]) expect(checkMaths("sailing/x.ts", line), line).toHaveLength(1);
  });

  it("allows the exact ones, a square, our own, and whatever is said in a comment", () => {
    expect(checkMaths("sailing/x.ts", [
      "/**",
      " * - **How far** she rolls: Math.sin, and x ** 3",
      " */",
      "const s = Maths.sin(a) + Math.sqrt(a ** 2 + b ** 2) * Math.PI; // not Math.hypot",
      "const n = Math.min(Math.abs(a), Math.floor(b), Math.round(c)) ** 2;",
    ].join("\n"))).toEqual([]);
  });

  it("nothing in the source tree does a sum that differs from browser to browser", () => {
    expect(walk(SRC).flatMap((file) => checkMaths(relative(SRC, file).split(sep).join("/"), readFileSync(file, "utf8")))).toEqual([]);
  });
});

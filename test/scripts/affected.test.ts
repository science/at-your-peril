import { describe, expect, it } from "vitest";
import { affected, graphOf, reachOf, type Sources } from "../../scripts/affected.ts";

// Which tests a change can break (scripts/affected.ts): the staging suite runs those, and not all of them.
const TREE: Sources = {
  "src/core/angles.ts": "export const a = 1;",
  "src/crew/master.ts": 'import { a } from "../core/angles.ts";\nexport * from "./helm.ts";',
  "src/crew/helm.ts": "export const h = 1;",
  "src/cli/story.ts": 'const x = await import("../exercise/tale.ts");',
  "src/exercise/tale.ts": 'import sheet from "../../data/sheet.json" with { type: "json" };',
  "test/crew/support.ts": 'import { h } from "../../src/crew/master.ts";',
  "test/crew/master.test.ts": 'import { it } from "vitest";\nimport { s } from "./support.ts";',
  "test/cli/story.test.ts": 'import "../../src/cli/story.ts";',
  "test/docs/links.test.ts": 'import { readFileSync } from "node:fs";',
  "tools/deck/src/main.ts": "export {};",
};
const has = (p: string) => p in TREE || p === "data/sheet.json";
const run = (...changed: string[]) => affected(TREE, changed, has);
const tests = (...changed: string[]) => { const r = run(...changed); return r.all ? "all" : r.tests; };

describe("the tests a change can break", () => {
  it("follows imports all the way: through a support file, a re-export, an import() and a sheet of data", () => {
    const g = graphOf(TREE, has);
    expect([...reachOf(g, "test/crew/master.test.ts")].sort()).toEqual(["src/core/angles.ts", "src/crew/helm.ts", "src/crew/master.ts", "test/crew/master.test.ts", "test/crew/support.ts"]);
    expect(reachOf(g, "test/cli/story.test.ts").has("data/sheet.json")).toBe(true);
  });

  it("picks the tests that reach what changed, and always those that read files", () => {
    expect(tests("src/crew/helm.ts")).toEqual(["test/crew/master.test.ts", "test/docs/links.test.ts"]);
    expect(tests("data/sheet.json")).toEqual(["test/cli/story.test.ts", "test/docs/links.test.ts"]);
    expect(tests("test/crew/support.ts")).toEqual(["test/crew/master.test.ts", "test/docs/links.test.ts"]);
  });

  it("runs only the tests that read files for a page of its own or a document", () => {
    expect(tests("tools/deck/src/main.ts", "docs/player/chart.md")).toEqual(["test/docs/links.test.ts"]);
  });

  it("runs everything when it cannot tell: the packages, the settings, or a file of the game that no test imports", () => {
    for (const f of ["package-lock.json", "vitest.config.ts", "tsconfig.json", "scripts/test.sh", "src/crew/gone.ts", "data/other.bin"]) expect(tests(f), f).toBe("all");
    expect(tests()).toBe("all");
  });
});

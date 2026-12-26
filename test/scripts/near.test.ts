import { describe, expect, it } from "vitest";
import { importsOf, nearTests, within } from "../../scripts/near.ts";

/** A small tree: a hub every test imports, a module two import, one reached through a shared file, one no test imports. */
const TREE = new Map<string, string[]>(Object.entries({
  "src/hub.ts": [],
  "src/rare.ts": [],
  "src/shared-only.ts": [],
  "src/alone.ts": [],
  "test/support/ship.ts": ["src/shared-only.ts"],
  "test/a/one.test.ts": ["src/hub.ts", "src/rare.ts"],
  "test/a/two.test.ts": ["src/hub.ts", "src/rare.ts"],
  "test/b/three.test.ts": ["src/hub.ts", "test/support/ship.ts"],
  "test/b/four.test.ts": ["src/hub.ts"],
}));
const seconds = (f: string) => ({ "test/a/one.test.ts": 10, "test/a/two.test.ts": 2 })[f] ?? 1;
const files = (changed: string[]) => nearTests(changed, TREE, seconds).map((n) => n.file);

describe("the tests nearest to a change", () => {
  it("reads what a file imports, by the path from the root", () => {
    const text = 'import { a } from "../../src/core/a.ts";\nimport "./support.ts";\nexport * from "../b.ts";\nconst c = await import("../../src/c.ts");\nimport { it } from "vitest";';
    expect(importsOf("test/x/y.test.ts", text)).toEqual(["src/core/a.ts", "test/x/support.ts", "test/b.ts", "src/c.ts"]);
  });

  it("finds the tests that import a changed file, and those that reach it through a file tests share", () => {
    expect(files(["src/rare.ts"])).toEqual(["test/a/two.test.ts", "test/a/one.test.ts"]);
    expect(files(["src/shared-only.ts"])).toEqual(["test/b/three.test.ts"]);
    expect(files(["src/alone.ts"])).toEqual([]);
  });

  it("puts a changed test first, then those that import what few others do", () => {
    expect(files(["src/hub.ts", "src/shared-only.ts", "test/b/four.test.ts"]).slice(0, 2)).toEqual(["test/b/four.test.ts", "test/b/three.test.ts"]);
  });

  it("forgets a test that is gone", () => {
    expect(files(["test/b/gone.test.ts"])).toEqual([]);
  });

  it("takes them while they fit the time, a changed test whatever it takes, and says which it left", () => {
    const { run, left, work } = within(nearTests(["src/rare.ts", "test/b/four.test.ts"], TREE, seconds), 5);
    expect(run.map((n) => n.file)).toEqual(["test/b/four.test.ts", "test/a/two.test.ts"]);
    expect(left.map((n) => n.file)).toEqual(["test/a/one.test.ts"]);
    expect(work).toBe(2);
    expect(within(nearTests(["test/a/one.test.ts"], TREE, seconds), 5).run).toHaveLength(1);
  });
});

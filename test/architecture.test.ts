import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { checkImports, LAYER_RANK } from "./support/layers.ts";

const SRC = join(import.meta.dirname, "..", "src");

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

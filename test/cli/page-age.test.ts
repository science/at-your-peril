/**
 * At start with --viz, a page older than its source is said so (the user's UAT, 2026-12-18: a stale page showed no
 * coast).
 */
import { mkdirSync, mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { pageNote } from "../../src/cli/page-age.ts";

function tree(srcAge: number, distAge: number | null): { src: string; dist: string } {
  const root = mkdtempSync(join(tmpdir(), "page-age-")), src = join(root, "src"), dist = join(root, "dist");
  mkdirSync(join(src, "deep"), { recursive: true });
  writeFileSync(join(src, "deep", "main.ts"), "x");
  const now = Date.now() / 1000;
  utimesSync(join(src, "deep", "main.ts"), now - srcAge, now - srcAge);
  if (distAge !== null) {
    mkdirSync(dist);
    writeFileSync(join(dist, "index.html"), "x");
    utimesSync(join(dist, "index.html"), now - distAge, now - distAge);
  }
  return { src, dist };
}

describe("a page older than its source", () => {
  it("is said so, with the command that builds it", () => {
    const t = tree(60, 3600);
    expect(pageNote("god view", [t.src], t.dist, "npm run viz:build")).toBe("(The god view page is older than its source: npm run viz:build, then reload the page.)");
  });

  it("says nothing when the page is newer than every source file, or not built at all", () => {
    const t = tree(3600, 60);
    expect(pageNote("god view", [t.src], t.dist, "npm run viz:build")).toBeNull();
    const u = tree(60, null);
    expect(pageNote("god view", [u.src], u.dist, "npm run viz:build")).toBeNull();
  });
});

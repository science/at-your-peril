/**
 * The parser taken into a program by itself, as a script or a tool takes it, with nothing of the game loaded before it: a constant made from another module's, in a ring of imports, stopped it (2027-01-02).
 * Under vitest such a constant is only undefined, and no test fell.
 */
import { spawnSync } from "node:child_process";
import { expect, it } from "vitest";

it("src/command/interpret.ts loads with nothing loaded before it", { timeout: 60_000 }, () => {
  const r = spawnSync(process.execPath, ["--import", "tsx", "--input-type=module", "-e", 'const { interpretOffline } = await import("./src/command/interpret.ts"); console.log(typeof interpretOffline);'], { encoding: "utf8" });
  expect(r.stderr).toBe("");
  expect(r.stdout.trim()).toBe("function");
});

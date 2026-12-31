/** The pictures made by themselves through a night (tools/scene/night, docs/design/how-a-picture-is-made.md). It is Python, as Blender and Unreal are, and so are its tests: night_test.py. */
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

it("goes through every stage, stops for an eye, for the user and for the money, and paints nothing over", () => {
  const r = spawnSync("python3", [fileURLToPath(new URL("night_test.py", import.meta.url))], { encoding: "utf8", env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
  expect(r.stderr + r.stdout).toMatch(/\nOK\n/);
  expect(r.status).toBe(0);
}, 120_000);

/** The rope a gun's crew haul on (tools/deck/src/fine/fall.ts, docs/design/the-naval-view.md). */
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { fallLine } from "../../tools/deck/src/fine/fall.ts";

const block = new Vector3(1.2, 0.5, 0), ahead = new Vector3(0.6, 0.9, 0.05), behind = new Vector3(0.45, 0.95, -0.05);
const near = (line: Vector3[], p: Vector3) => Math.min(...line.map((q) => q.distanceTo(p)));

describe("the fall of a gun's tackle", () => {
  it("comes from its block through one fist and then the other, and its end lies on the deck behind him", () => {
    const line = fallLine(block, ahead, behind, 0);
    expect(line[0]!.distanceTo(block)).toBeLessThan(1e-6);
    expect(near(line, ahead)).toBeLessThan(0.01); expect(near(line, behind)).toBeLessThan(0.01);
    expect(line.findIndex((p) => p.distanceTo(ahead) < 0.01)).toBeLessThan(line.findIndex((p) => p.distanceTo(behind) < 0.01));
    const end = line.at(-1)!; expect(end.y).toBeLessThan(0.03); expect(end.x).toBeLessThan(behind.x);
  });
  it("is taut from the block to his hands, never goes through the deck, and has as many points whatever he does", () => {
    const line = fallLine(block, ahead, behind, 0), n = line.findIndex((p) => p.distanceTo(ahead) < 0.01), way = ahead.clone().sub(block).normalize();
    for (const p of line.slice(1, n)) expect(p.clone().sub(block).cross(way).length()).toBeLessThan(0.03);
    for (const p of line) expect(p.y).toBeGreaterThan(0);
    expect(fallLine(block, ahead.clone().setY(1.1), behind.clone().setY(1.2), 0).length).toBe(line.length);
  });
});

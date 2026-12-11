/**
 * The quick-order wheel (first-person-view.md, P9): common orders on a ring, opened by the right
 * button on the picture. Each is sent as its words through the order line, so the parser reads it.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WHEEL, WHEEL_DEAD, wheelChoice } from "../../tools/deck/src/wheel.ts";

describe("the quick-order wheel", () => {
  it("holds eight common orders, each in words the lexicon reads offline", () => {
    expect(WHEEL).toHaveLength(8);
    const fixture = JSON.parse(readFileSync("test/command/fixtures/commands.json", "utf8")) as { groups: { status: string; lexicon?: string[] }[] };
    const read = new Set(fixture.groups.filter((g) => g.status === "active").flatMap((g) => g.lexicon ?? []));
    for (const o of WHEEL) expect(read.has(o.order), o.order).toBe(true);
  });

  it("chooses nothing near the centre, and the slice the pointer is in beyond it, the first straight up and the rest clockwise", () => {
    expect(wheelChoice(0, 0)).toBeNull();
    expect(wheelChoice(WHEEL_DEAD - 1, 0)).toBeNull();
    expect(wheelChoice(0, -80)).toBe(0);
    expect(wheelChoice(80, 0)).toBe(2);
    expect(wheelChoice(0, 80)).toBe(4);
    expect(wheelChoice(-80, 0)).toBe(6);
    expect(wheelChoice(60, -60)).toBe(1);
    expect(wheelChoice(-60, -60)).toBe(7);
    // The edges of a slice are half way to its neighbours.
    const a = (22.5 - 1) * (Math.PI / 180);
    expect(wheelChoice(80 * Math.sin(a), -80 * Math.cos(a))).toBe(0);
  });
});

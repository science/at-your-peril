/**
 * The first command with the sloop's other battery (T99): the 24-pounder carronades in place of the 32s, refitted by
 * src/ship/refit.ts. Until the user's choice between the officers' advice and the hull's strain (T99, A or B), only
 * the measures start it so (scripts/escorts.ts --armament 24s).
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { ours } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

describe("the first command's armament", () => {
  it("is the class's 32-pounder carronades unless asked otherwise", () => {
    const us = ours(createFirstCommand(1));
    expect(us.cls).toBe(ALBATROSS);
    expect(us.cls.armament!.filter((g) => g.kind === "carronade-32")).toHaveLength(16);
  });

  it("with the 24s carries sixteen 24-pounder carronades and her long 6s, and is lighter", () => {
    const us = ours(createFirstCommand(1, { armament: "24s" }));
    expect(us.cls.armament!.filter((g) => g.kind === "carronade-24")).toHaveLength(16);
    expect(us.cls.armament!.filter((g) => g.kind === "carronade-32")).toHaveLength(0);
    expect(us.cls.armament!.filter((g) => g.kind === "long-6")).toHaveLength(2);
    expect(us.cls.hull.displacement).toBeLessThan(ALBATROSS.hull.displacement);
    expect(us.cls.name).toMatch(/24-pounder carronades/);
  });
});

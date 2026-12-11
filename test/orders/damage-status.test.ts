/**
 * Playtest (2026-12-11, games 2, 5, 1, 7): `status` showed the true killed and wounded, credited to the
 * surgeon, before he had counted them; and one wounded mast reported twice was listed as two masts wounded.
 * Status gives the surgeon's figures as he gave them, and each mast once.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours } from "../../src/orders/world.ts";
import { damageStatus } from "../../src/present/text.ts";

describe("status: the damage as it has been told", () => {
  it("the surgeon's count as he gave it, not men struck since", () => {
    const w = createFirstCommand(1), r = rulingsOf(ours(w));
    r.told = [{ t: 0, items: [{ what: "men", by: "first-lieutenant", after: 0, men: 4 }] }];
    r.killed = 3; r.wounded = 2;
    r.counted = 4; r.countedAs = { killed: 2, wounded: 2 };
    expect(damageStatus(w)).toContain("two killed and two wounded (the surgeon)");
    expect(damageStatus(w)).toContain("more men down since");
  });

  it("a mast wounded twice is one mast wounded", () => {
    const w = createFirstCommand(1), r = rulingsOf(ours(w));
    const hit = { what: "mast" as const, by: "carpenter" as const, after: 0, mast: "main", away: false };
    r.told = [{ t: 0, items: [hit] }, { t: 10, items: [hit] }];
    expect(damageStatus(w)).toContain("one mast wounded");
  });
});

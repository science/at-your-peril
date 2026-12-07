import { describe, expect, it } from "vitest";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";

describe("the quarter bill (gunnery.md, model 1; D2)", () => {
  const bill = quarterBill(APOLLO);

  it("stations every man of her complement once", () => {
    expect(bill.groups.reduce((n, g) => n + g.men, 0)).toBe(APOLLO.complement);
  });

  it("gives one crew to each pair of guns, one on either side, sized for the gun", () => {
    const crews = bill.groups.filter((g) => g.kind === "gun-crew");
    expect(crews).toHaveLength(22); // 44 guns in pairs
    const first = crews.find((g) => g.id === "upper-1")!;
    expect(first.guns).toEqual(["upper-larboard-1", "upper-starboard-1"]);
    expect(first.men).toBe(10);
    expect(crews.find((g) => g.id === "quarterdeck-1")!.men).toBe(4); // a carronade's crew
  });

  it("has about two thirds of her people at the guns, and the rest at the sails, the marines and the officers and idlers", () => {
    const at = (kind: string) => bill.groups.filter((g) => g.kind === kind).reduce((n, g) => n + g.men, 0);
    expect(at("gun-crew") / APOLLO.complement).toBeGreaterThan(0.6);
    expect(at("gun-crew") / APOLLO.complement).toBeLessThan(0.7);
    expect(at("sail-trimmers")).toBeGreaterThan(10);
    expect(at("marines")).toBeGreaterThan(0);
    expect(at("officers")).toBeGreaterThan(0);
  });

  it("finds the crew of a gun", () => {
    expect(bill.crewOf["upper-starboard-5"]).toBe("upper-5");
    expect(bill.crewOf["upper-larboard-5"]).toBe("upper-5");
  });

  it("is only her sail trimmers and officers in a boat with no guns", () => {
    const b = quarterBill(CUTTER);
    expect(b.groups.filter((g) => g.kind === "gun-crew")).toHaveLength(0);
    expect(b.groups.reduce((n, g) => n + g.men, 0)).toBe(CUTTER.complement);
  });
});

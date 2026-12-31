import { describe, expect, it } from "vitest";
import { boatHolds, boatKeepers } from "../../src/ship/boat-holds.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";

describe("what a boat holds (docs/design/all-her-boats.md)", () => {
  it("is May's total for a cutter of 20, 26 and 34 feet, and the Navy's of 1905 for the small boats", () => {
    expect([13.5, 16, 20, 26, 34].map((lengthFt) => boatHolds({ lengthFt }))).toEqual([10, 14, 21, 36, 66]);
  });

  it("goes by the square of her length between them", () => {
    expect(boatHolds({ lengthFt: 18 })).toBe(17);
    expect(boatHolds({ lengthFt: 21 })).toBe(23);
  });

  it("is more in a launch, who is broader than a cutter of her length", () => {
    expect(boatHolds({ lengthFt: 22, heavy: true })).toBe(30);
  });

  it("gives the Pelican's three boats sixty-seven places, her people's among them", () => {
    expect(ALBATROSS.boats!.map(boatHolds)).toEqual([30, 23, 14]);
  });

  it("leaves a third of a boat's crew to keep her at the beach", () => {
    expect(ALBATROSS.boats!.map(boatKeepers)).toEqual([4, 4, 2]);
  });
});

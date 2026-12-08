import { describe, expect, it } from "vitest";
import { awayBoat } from "../../src/orders/boat-officer.ts";
import { boatAlongside, boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { boatOfficerOf, command } from "../../src/orders/commander.ts";
import { addVessel, envOf, ours } from "../../src/orders/world.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

describe("commanders (people-aboard.md, M3)", () => {
  it("leaves a ship with no commander uncommanded: nothing said, no order given", () => {
    const w = frigateAtSea();
    const v = addVessel(w, { id: "stranger", cls: APOLLO, name: "Stranger", preset: "topsails", heading: 90, speedKn: 6, x: 2000, y: 0, weatherliness: F5_WEATHERLINESS });
    expect(v.officer ?? null).toBeNull();
    expect(command(w, v, envOf(w))).toEqual([]);
    expect(v.order).toBeNull();
  });

  it("names the boat's officer as a commander of the kind 'boat'", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5 });
    expect(hoistOut(w).ok).toBe(true);
    sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
    const id = boatAlongside(w)!;
    expect(awayBoat(w, id).ok).toBe(true);
    const boat = boatVessel(w, id)!;
    expect(boat.officer?.kind).toBe("boat");
    expect(boatOfficerOf(boat)?.duty).toBe("making-sail");
    expect(boatOfficerOf(ours(w))).toBeNull();
  });
});

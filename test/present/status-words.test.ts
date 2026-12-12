/**
 * Ticket T28 (the playtest's "Status words"): the point of sail flipped between "running before the wind"
 * and "sailing large" with the wind "two points on the quarter" both times, because the wind's words round
 * to the nearest point and the point of sail used angles of its own. And "all plain sail" was shown with
 * three sails shot away: the plan's name, less what is gone, said as if all were set.
 */
import { describe, expect, it } from "vitest";
import { describeRelative } from "../../src/core/angles.ts";
import { perceive, pointOfSail } from "../../src/present/view.ts";
import { frigateAtSea } from "../orders/support.ts";

describe("the point of sail agrees with the wind's words (T28)", () => {
  it("at every angle: a point on the quarter or right astern is running; abaft the beam to two points on the quarter, large; on the beam, abeam", () => {
    for (let twa = 90; twa <= 180; twa += 0.25) {
      const wind = describeRelative(twa), point = pointOfSail(twa, 62);
      const want = /right astern|^a point on the/.test(wind) ? "running before the wind"
        : /abaft the|on the starboard quarter|points on the/.test(wind) ? "sailing large, starboard tack"
        : /on the starboard beam/.test(wind) ? "with the wind abeam, starboard tack" : null;
      if (want) expect(`${twa}: ${point}`).toBe(`${twa}: ${want}`);
    }
  });
});

describe("the sails in the status with sails shot away (T28)", () => {
  it("all plain sail with the fore topsail split is said with what is missing", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 90, windFrom: 0, speedKn: 6 });
    expect(perceive(w).sails).toBe("all plain sail");
    w.ships[0]!.ship.sails["fore-topsail"]!.split = true;
    expect(perceive(w).sails).toBe("all plain sail but the fore topsail");
    for (const id of ["main-topsail", "jib"]) w.ships[0]!.ship.sails[id]!.split = true;
    expect(perceive(w).sails).toBe("all plain sail but three sails");
  });
});

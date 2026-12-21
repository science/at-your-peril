/**
 * T170 step 4 (docs/design/the-jersey-nights.md): the pickup on the 6th of December, a day before the half moon, and
 * the three nights after if they are not taken off; the friends' light shown from eight each night. Not taken off by
 * the 9th: they are left ashore, an honest attempt, played again from the 6th.
 */
import { describe, expect, it } from "vitest";
import { newCareer, serviceDate, type Career } from "../../src/exercise/career.ts";
import { pickupEnded, SERVICE } from "../../src/exercise/service.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { pickupLevel } from "../../src/cli/landing-level.ts";

const atPickup = (night?: 6 | 7 | 8 | 9): Career => ({
  ...newCareer("Thomas Hale"), path: [SERVICE],
  service: { part: "pickup", landed: "landed", week: createWeek(3), ...(night ? { pickupNight: night } : {}) },
});

describe("the pickup's nights (T170)", () => {
  it("is the 6th first, a day before the half moon", () => {
    expect(serviceDate(atPickup())).toBe(6);
    expect(new Date(pickupLevel(1, 6).epoch!).toISOString()).toBe("1796-12-06T08:10:00.000Z");
  });

  it("shows the friends' light from eight on each of the four nights", () => {
    for (const night of [6, 7, 8, 9] as const) {
      const w = pickupLevel(1, night);
      expect(new Date(w.epoch!).getUTCDate()).toBe(night);
      expect(w.lanterns![0]).toMatchObject({ from: 12 * 3600, party: "passengers" });
    }
  });

  it("not taken off: she waits the next night, to the 9th, nothing counted", () => {
    for (const [night, next] of [[6, 7], [7, 8], [8, 9]] as const) {
      const c = pickupEnded(atPickup(night), "not-landed");
      expect(c.service!.pickupNight).toBe(next);
      expect(c.missions[SERVICE]?.attempts ?? 0).toBe(0);
      expect(c.service!.evening).toMatch(/again tonight/);
    }
  });

  it("not taken off by the 9th: left ashore, an honest attempt, from the 6th again", () => {
    const c = pickupEnded(atPickup(9), "not-landed");
    expect(c.missions[SERVICE]!.honest).toBe(true);
    expect(c.service!.pickupNight).toBe(6);
    expect(c.service!.evening).toMatch(/left ashore/);
  });
});

describe("the pickup's orders by its night (T170)", () => {
  it("name the night, a day before the half moon, and the nights she may still wait", () => {
    const sixth = pickupLevel(1, 6).levelOrders!.lines.join(" ");
    expect(sixth).toMatch(/On the night of the 6th of December, a day before the half moon/);
    expect(sixth).toMatch(/three nights following, and no more/);
    expect(pickupLevel(1, 9).levelOrders!.lines.join(" ")).toMatch(/This is the last night you are to wait for them/);
  });
});

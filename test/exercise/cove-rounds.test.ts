/** Which weeks have rounds kept at the cove on the pickup's nights (docs/design/the-rounds-at-the-cove.md; T278), and that the last morning says so whenever there are. */
import { describe, expect, it } from "vitest";
import { pickupOptionsFor } from "../../src/cli/career-day.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { roundsAtCove } from "../../src/exercise/cove-kept.ts";
import { createWeek, type DayLog, type Week } from "../../src/exercise/week.ts";
import { weekReport } from "../../src/exercise/week-day.ts";

const over = (o: Partial<Week> = {}): Week => Object.assign(createWeek(3, 29, { three: true }), { day: 7 }, o);
const raid = (battery: string, outcome: DayLog["outcome"]): DayLog[] => [{ day: 1, choice: { kind: "raid", battery } as DayLog["choice"], how: "in-hand", outcome, words: "" }];
const erquy = (n: number): Week["attention"] => ({ ...over().attention, erquy: n });

describe("rounds at the cove", () => {
  it("are kept after any raid made at Erquy, on a coast that saw her on the sand, and where there are soldiers about; and on no other", () => {
    expect(roundsAtCove(over())).toBeUndefined();
    expect(roundsAtCove(over({ log: raid("brehat", "destroyed") }))).toBeUndefined();
    expect(roundsAtCove(over({ log: raid("erquy", "withdrawn") }))).toBeUndefined();
    for (const o of ["destroyed", "spiked", "beaten-off"] as const) expect(roundsAtCove(over({ log: raid("erquy", o) }))).toEqual({ why: "raid" });
    expect(roundsAtCove(over({ alarmed: true }))).toEqual({ why: "seen" });
    expect(roundsAtCove(over({ attention: erquy(0.4) }))).toEqual({ why: "soldiers" });
    expect(roundsAtCove(over({ attention: erquy(0.6), log: raid("erquy", "destroyed") }))).toEqual({ why: "raid", many: true });
  });

  it("are told of on the last morning whenever they are kept, and never when they are not", () => {
    for (const station of ["erquy", "offing"] as const) for (const [w, kept] of [[over(), false], [over({ alarmed: true }), true], [over({ log: raid("erquy", "destroyed") }), true], [over({ attention: erquy(0.4) }), true], [over({ attention: erquy(0.6) }), true]] as const) {
      expect(/a round of the militia .*by night/.test(weekReport(Object.assign(w, { station })).at(-1)!), `${station} ${w.attention.erquy}`).toBe(kept);
    }
  });

  it("go with the career to the pickup, and into its log", () => {
    const c = { ...newCareer("Thomas Hale"), service: { part: "pickup" as const, landed: "landed" as const, week: over({ alarmed: true }) } };
    expect(pickupOptionsFor(c)).toMatchObject({ rounds: { why: "seen" } });
    c.service.week = over();
    expect(pickupOptionsFor(c)).not.toHaveProperty("rounds");
  });
});

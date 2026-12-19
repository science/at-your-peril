/**
 * The raid on Erquy played from the week (mission-2-joined.md, J3): its result, as the raid level gives it, put into
 * the week as the day taken in hand: the battery, the hurt, the coast's attention, and the next morning.
 */
import { describe, expect, it } from "vitest";
import { createWeek } from "../../src/exercise/week.ts";
import { raidPlayed } from "../../src/exercise/week-day.ts";

const RAID = { kind: "raid" as const, district: "erquy" as const, battery: "erquy" };

describe("a raid played from the week", () => {
  it("destroyed: the battery is gone for the rest of the week, the hurt counted, the day in hand, the next morning come", () => {
    const w = createWeek(3);
    const r = raidPlayed(w, RAID, { ended: "back", state: "destroyed", killed: 1, wounded: 3, missing: 0, seen: true });
    expect(r.outcome).toBe("destroyed");
    expect(w.targets.erquy).toBe("destroyed");
    expect(w.killed).toBe(1);
    expect(w.wounded).toBe(3);
    expect(w.day).toBe(2);
    expect(w.station).toBe("erquy");
    expect(w.log.at(-1)).toMatchObject({ day: 1, how: "in-hand", outcome: "destroyed" });
    expect(r.words).toMatch(/^First lieutenant: .*blown/);
    expect(w.attention.erquy).toBeGreaterThan(createWeek(3).attention.erquy);
  });

  it("spiked: the guns are served again within the day, so the battery stands, and the day is told so", () => {
    const w = createWeek(3);
    const r = raidPlayed(w, RAID, { ended: "back", state: "spiked", killed: 0, wounded: 1, missing: 0, seen: true });
    expect(r.outcome).toBe("spiked");
    expect(w.targets.erquy).toBe("standing");
    expect(r.words).toMatch(/spiked/);
    // True of a raid by night as by day (the agent's UAT, 2026-12-19: "served again by tonight" after a night raid).
    expect(r.words).toMatch(/drilled out and served again within the day\./);
  });

  it("withdrawn with no party sent: nothing gained, little noise, and the day passes", () => {
    const w = createWeek(3), before = w.attention.erquy;
    const r = raidPlayed(w, RAID, null);
    expect(r.outcome).toBe("withdrawn");
    expect(w.targets.erquy).toBe("standing");
    expect(w.attention.erquy).toBeGreaterThanOrEqual(before);
    expect(w.day).toBe(2);
  });

  it("beaten off: men lost and missing counted among the killed, the battery standing", () => {
    const w = createWeek(3);
    const r = raidPlayed(w, RAID, { ended: "lost", state: "standing", killed: 4, wounded: 0, missing: 6, seen: true });
    expect(r.outcome).toBe("beaten-off");
    expect(w.killed).toBe(10);
    expect(r.words).toMatch(/missing|lost/);
  });
});

/**
 * T91: the officers' answers from T90's questions (docs/review/raid-anchorage-agent-uat-2026-12-17.md, "Questions for
 * the main session"), each built with the answer recommended there.
 */
import { describe, expect, it } from "vitest";
import { compassName } from "../../src/core/angles.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";

const meanWindDir = (w: World) => w.wind.meanDir + w.wind.veer;

describe("full and by, taken without asking when it is the course ordered (fault 23)", () => {
  it("a course that rounds to the nearest she will lie is taken as full and by on that tack", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    const w = s.clock.world, close = ours(w).crew.weatherliness.closeHauledTwa, wind = meanWindDir(w);
    // On the starboard tack the nearest she lies is the wind less her closest; a course two degrees inside it.
    const nearest = wind - close, course = ((nearest + 2) % 360 + 360) % 360;
    expect(compassName(course)).toBe(compassName(nearest));
    const said = execute(s, `steer ${compassName(course)}`).join(" ");
    expect(said).not.toMatch(/Shall I keep her so/);
    // She is on the other tack in the sail drill, so she goes about for it.
    expect(said).toMatch(new RegExp(`^Master: Full and by on the starboard tack, sir: ${compassName(nearest)}\\. Ready about!$`));
    expect(ours(w).order?.spec).toMatchObject({ kind: "full-and-by", tack: "starboard" });
  });

  it("on the tack she is on, he says the course she lies: \"Full and by, sir: N by W.\"", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    const w = s.clock.world, wind = meanWindDir(w);
    // Her closest set a degree wider than the point next her nearest on the larboard tack, so that point is inside it.
    const point = Math.round((wind + ours(w).crew.weatherliness.closeHauledTwa) / 11.25) * 11.25;
    // A new object: the estimate is memoised for the class and shared by every world (never altered in place).
    const crew = ours(w).crew;
    crew.weatherliness = { ...crew.weatherliness, closeHauledTwa: point - wind + 1 };
    expect(execute(s, `steer ${compassName(point)}`).join(" ")).toBe(`Master: Full and by, sir: ${compassName(point)}.`);
    expect(ours(w).order?.spec).toMatchObject({ kind: "full-and-by", tack: "larboard" });
  });

  it("a course a point or more inside it is still questioned", () => {
    const s = createSession(SCENARIOS["sail-drill"]!.create(1), { autoPause: "off" });
    const w = s.clock.world, close = ours(w).crew.weatherliness.closeHauledTwa, wind = meanWindDir(w);
    const course = (((wind - close + 12) % 360) + 360) % 360;
    expect(execute(s, `steer ${compassName(course)}`).join(" ")).toMatch(/Shall I keep her so, sir\?$/);
  });
});

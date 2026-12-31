/** The pilot's marks as the captain's page has them, the glass held on one, and the chart brought on deck (the-pilots-channel.md, PC5). */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { PILOTS_ENTRY, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { ours, type World } from "../../src/orders/world.ts";

const at = (hour: number): World => {
  const w = pilotsLevel(1);
  Object.assign(ours(w).ship, PILOTS_ENTRY, { heading: PILOTS_LINE, u: 2, v: 0 });
  w.t = (hour - 8) * 3600;
  return w;
};
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("the marks in the captain's frame", () => {
  it("lie where they are from her, standing on the land, while they can be made out", () => {
    const f = captainFrame(at(16.25)), spire = f.landmarks!.find((m) => m.id === "spire")!;
    expect(f.landmarks!.map((m) => m.kind).sort()).toEqual(["mill", "rock", "spire", "tree"]);
    expect(((Math.atan2(spire.dx, spire.dy) * 180) / Math.PI + 360) % 360).toBeCloseTo(140.6, 0);
    expect(spire.top).toBeGreaterThan(spire.foot + 8);
    for (const m of f.landmarks!) expect(m.air, m.id).toBeGreaterThan(0.1);
  });
  it("in the dark are none he can tell or take a bearing of, and stand there still as shapes on the land (the user's UAT, 2026-12-28)", () => {
    const s = session(at(16.25));
    say(s, "study spire steady");
    s.clock.world.t = 9.5 * 3600;
    const f = captainFrame(s.clock.world);
    expect(f.landmarks).toEqual([]);
    expect(f.landShapes!.map((m) => m.kind).sort()).toEqual(["mill", "rock", "spire", "tree"]);
    // Nothing he took of them by day goes with a shape.
    for (const m of f.landShapes!) expect(m).not.toHaveProperty("taken");
    expect(say(s, "study spire steady")).not.toMatch(/bears/);
  });
  it("by day they are not sent twice, and no other level has any", () => {
    expect(captainFrame(at(16.25)).landShapes).toBeUndefined();
    const f = captainFrame(landingLevel(1));
    expect([f.landmarks, f.landShapes]).toEqual([undefined, undefined]);
  });
});

describe("the glass held on a mark", () => {
  it("finds it, and gives it its name, with no bearing had and nothing said (the user, 2026-12-31)", () => {
    const s = session(at(16.25)), spire = () => captainFrame(s.clock.world).landmarks!.find((m) => m.id === "spire")!;
    expect(spire().found).toBeUndefined(); expect(say(s, "study spire found")).toBe(""); expect(spire()).toMatchObject({ found: true }); expect(spire().taken).toBeUndefined();
    expect(chartOf(s.clock.world).marks.filter((m) => m.kind === "bearing")).toEqual([]); expect(captainFrame(s.clock.world).landmarks!.filter((m) => m.found).map((m) => m.id)).toEqual(["spire"]);
    say(s, "what does the lone tree bear?"); expect(captainFrame(s.clock.world).landmarks!.find((m) => m.id === "tree")).toMatchObject({ found: true, taken: {} });
  });
  it("takes its bearing, as the order does, and once a hold", () => {
    const s = session(at(16.25));
    expect(say(s, "study spire steady")).toMatch(/ruined spire bears .*141 degrees/);
    expect(chartOf(s.clock.world).marks.filter((m) => m.kind === "bearing").length).toBe(1);
    expect(say(s, "study spire harm steady")).toBe("");
    const seen = captainFrame(s.clock.world).landmarks!.find((m) => m.id === "spire")!;
    expect(seen.taken).toEqual({ bearing: 141, t: s.clock.world.t });
  });
});

describe("the chart on deck", () => {
  it("is to hand while the pilot is aboard in his channel, and read and rubbed there", () => {
    const s = session(at(16.25));
    say(s, "take a bearing of the spire");
    expect(say(s, "chart")).toMatch(/ruined spire bore .*141/);
    expect(say(s, "erase all")).toMatch(/Rubbed out/);
  });
  it("in every other level it is below", () => {
    const s = createSession(landingLevel(1), { scenario: "landing", seed: 1, autoPause: "normal" });
    expect(say(s, "chart")).toMatch(/chart is below/);
  });
});

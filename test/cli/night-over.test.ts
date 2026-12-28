/**
 * The night's service over and not done (T218): the officers say so, and what ends it. A captain who asked "what do I do
 * now?" at ten in the morning was told, for hours, to lie off until the surf went down.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { pickupStep } from "../../src/orders/pickup-aims.ts";
import { awayBoat, officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { landingStep } from "../../src/orders/landing-aims.ts";

function overAs(w: World, scenario: string, how: "left-ashore" | "not-landed") {
  w.service!.ended = how;
  return createSession(w, { scenario, seed: 1, autoPause: "off" });
}

describe("daybreak, and the night's work not done", () => {
  it("the pickup: they are left ashore, and he asks to stand out to sea, which ends it", () => {
    const w = pickupLevel(1, 9), s = overAs(w, "pickup", "left-ashore");
    expect(pickupStep(w)!.remind).toMatch(/\(stand out to sea\)$/);
    expect(execute(s, "what do I do now?").join("\n")).toMatch(/stand out to sea/);
    execute(s, "stand out to sea");
    expect(s.dayEnded).toBe(true);
  });

  it("the landing: they are still aboard, and he asks the same", () => {
    const w = landingLevel(1), s = overAs(w, "landing", "not-landed");
    expect(landingStep(w)!.remind).toMatch(/\(stand out to sea\)$/);
    execute(s, "stand out to sea");
    expect(s.dayEnded).toBe(true);
  });

  it("the boat not back: he is told so, and the order given again leaves her and ends the night", () => {
    const w = pickupLevel(1, 9), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" });
    w.officers.enabled = false;
    expect(hoistOut(w).ok).toBe(true);
    execute(s, "wait 15");
    expect(awayBoat(w).ok).toBe(true);
    const o = officerOf(w)!;
    Object.assign(o, { due: w.t - 7200, landing: { how: "take-off" } });
    Object.assign(boatVessel(w, "first-cutter")!.ship, { x: ours(w).ship.x + 9000 }); // out of sight, as a boat long overdue is
    expect(pickupStep(w)!.remind).toMatch(/long overdue, sir.*\(take us closer to the land\)$/);
    w.service!.ended = "left-ashore";
    expect(pickupStep(w)!.remind).toMatch(/cutter's not back.*\(stand out to sea\)$/);
    expect(execute(s, "stand out to sea").join("\n")).toMatch(/cutter's not back to us, sir\. Shall we leave her\?/);
    expect(s.dayEnded).toBe(false);
    expect(execute(s, "stand out to sea").join("\n")).toMatch(/still ashore, and the cutter is not back/);
    expect(s.dayEnded).toBe(true);
  });
});

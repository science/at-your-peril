/**
 * How far our guns reach (the user's UAT of the first command, 2026-12-18): "what is the range of our guns/carronades"
 * answered for every kind of gun aboard and every shot, from the game's own flight of the shot.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { reachWords, shotRange } from "../../src/orders/gun-range.ts";
import { grazeOf } from "../../src/ballistics/flight.ts";
import { GUN_KINDS } from "../../src/ship/guns.ts";
import { CABLE } from "../../src/core/units.ts";

const brig = () => createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: "off" });

describe("the range of our guns (the user's UAT)", () => {
  it("the first lieutenant gives each kind aboard, every shot, round shot's point blank, good work and extreme", () => {
    const said = execute(brig(), "what's the range of our guns?").join("\n");
    expect(said).toMatch(/first lieutenant: /);
    expect(said).toContain("32-pounder carronades");
    expect(said).toContain("long 6-pounders in the chase ports");
    for (const shot of ["round shot point blank", "good work to", "at the most elevation", "double shot to", "chain to", "grape to", "canister to"]) expect(said).toContain(shot);
  });

  it("a kind named, that kind only", () => {
    const s = brig();
    const carronades = execute(s, "how far do our carronades reach?").join("\n");
    expect(carronades).toContain("carronades");
    expect(carronades).not.toContain("6-pounders");
    const chasers = execute(s, "how far will the chasers carry?").join("\n");
    expect(chasers).toContain("6-pounders in the chase ports");
    expect(chasers).not.toContain("carronades");
    expect(execute(s, "what's our range with grape?").join("\n")).toContain("grape to");
  });

  it("is worked from the game's own flight: point blank is where a level shot first grazes; good work falls short of extreme, and longer for a long gun than a carronade", () => {
    const long6 = GUN_KINDS["long-6"]!, car32 = GUN_KINDS["carronade-32"]!, h = 2.5;
    expect(shotRange(long6, "round", h).pointBlank).toBeCloseTo(grazeOf(long6, "round", 0, h), 6);
    for (const k of [long6, car32]) {
      const r = shotRange(k, "round", h);
      expect(r.pointBlank).toBeLessThan(r.effective);
      expect(r.effective).toBeLessThanOrEqual(r.extreme);
      expect(shotRange(k, "grape", h).effective).toBeLessThan(r.effective);
      expect(shotRange(k, "canister", h).effective).toBeLessThan(shotRange(k, "grape", h).effective);
    }
    expect(shotRange(long6, "round", h).effective).toBeGreaterThan(shotRange(car32, "round", h).effective);
  });

  it("says a range as an officer would, to the half cable, in miles past ten cables", () => {
    expect(reachWords(0.5 * CABLE)).toBe("half a cable");
    expect(reachWords(1.5 * CABLE)).toBe("a cable and a half");
    expect(reachWords(3 * CABLE)).toBe("three cables");
    expect(reachWords(4.5 * CABLE)).toBe("four and a half cables");
    expect(reachWords(1852)).toBe("ten cables");
    expect(reachWords(2000)).toBe("a mile");
  });
});

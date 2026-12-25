/**
 * The anchor weighed for a passage, and the deep-sea lead cast on the way (T218): the plain captain's pickup, where she
 * lay under bare poles for eight hours with her anchor up and nobody said a word.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { isSet } from "../../src/ship/ship.ts";
import { toKnots } from "../../src/core/units.ts";
import { ours } from "../../src/orders/world.ts";

const setUp = () => {
  const w = landingLevel(1), s = createSession(w, { scenario: "landing", seed: 1, autoPause: "off" });
  w.officers.enabled = false;
  Object.assign(ours(w).ship, { x: 0, y: 3200 });
  w.reckoned = { ...w.reckoned!, x: 0, y: 3200 };
  return { w, s, say: (l: string) => execute(s, l).join("\n") };
};

describe("weighing to make for a place", () => {
  it("sets sail once the anchor is up, the order given again while it was coming up", () => {
    const p = setUp();
    p.say("have the cables bent"); p.say("wait 12");
    p.say("come to an anchor"); p.say("wait 40");
    expect(isSet(ours(p.w).ship.sails["main-topsail"]!), "under bare poles at anchor").toBe(false);
    p.say("weigh anchor"); p.say("wait 5");
    p.say("make for the cove");
    p.say("wait 90");
    expect(tackleOf(ours(p.w)).some((a) => a.where === "down")).toBe(false);
    expect(isSet(ours(p.w).ship.sails["main-topsail"]!)).toBe(true);
  });
});

describe("the deep-sea lead on the way to a place", () => {
  it("she stands on again when it is up, and he does not offer to anchor meanwhile", () => {
    const p = setUp();
    p.w.officers.enabled = true;
    p.say("make for the cove"); p.say("wait 3");
    expect(p.say("get a cast of the deep-sea lead")).toMatch(/heave her to for the deep-sea lead/);
    let said = "";
    for (let i = 0; i < 16; i++) { expect(p.w.officers.inquiry?.kind).not.toBe("anchor-to-wait"); said += p.say("wait 1"); if (/deep-sea lead, /.test(said)) break; }
    expect(said).toMatch(/stand on for the cove/);
    expect(ours(p.w).order?.spec.kind).toMatch(/make-for|under-way/);
    p.say("wait 3");
    expect(toKnots(ours(p.w).ship.u)).toBeGreaterThan(1);
  });
  it("but an order of the captain's in the meantime stands", () => {
    const p = setUp();
    p.say("make for the cove"); p.say("wait 3");
    p.say("get a cast of the deep-sea lead"); p.say("wait 1");
    p.say("steer north");
    let said = "";
    for (let i = 0; i < 16; i++) said += p.say("wait 1");
    expect(said).not.toMatch(/stand on for the cove/);
  });
});

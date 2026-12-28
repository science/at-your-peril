/**
 * "Make for the cove, then anchor" (found 2026-12-26 from a playtest's "anchor a mile off the cove"): the anchoring was begun where she lay, was lost in the passage, and she then stood ten
 * miles out to sea. The order to anchor is kept until she is where she was sent.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours } from "../../src/orders/world.ts";

const off = () => { const w = landingLevel(2, 29, "flood"), s = createSession(w, { scenario: "landing", seed: 2, autoPause: "off" }); return { w, v: ours(w), say: (l: string) => execute(s, l).join("\n") }; };

describe("an anchor ordered for the place she is sent to", () => {
  /** Given the line where she lies: he makes for the cove, and anchors there. */
  const sent = (line: string) => {
    const p = off(), said = p.say(line);
    expect(said).toMatch(/Make for the cove, aye aye, sir\./); expect(said).toMatch(/bring her to an anchor (?:in twelve fathoms )?when we're there/);
    expect(p.v.order?.spec.kind).toBe("make-for"); expect(p.v.comingTo).toBeUndefined(); expect(tackleOf(p.v)[0]!.work?.kind).toBe("bend");
    return p;
  };
  // The same world to the last thing in it, the dice and all, sails the same passage: it is sailed once, for the first of them.
  it.each(["make for the cove and anchor there", "anchor off the cove"])("%s: the same order as \"make for the cove, then anchor\"", (line) => {
    expect(sent(line).w).toEqual(sent("make for the cove, then anchor").w);
  });
  it.each(["make for the cove, then anchor", "anchor off the cove in twelve fathoms"])("%s: she goes there first, the cables bent on the way, and is brought to an anchor", (line) => {
    const p = sent(line);
    for (let i = 0; i < 30 && !tackleOf(p.v).some((a) => a.where === "down" && !a.dragging); i++) p.say("wait 10");
    expect(tackleOf(p.v).some((a) => a.where === "down" && !a.dragging)).toBe(true);
    expect(Math.hypot(p.v.ship.x, p.v.ship.y)).toBeLessThan(2.5 * 1852);
  });
  it("sent elsewhere on the way, he does not anchor", () => {
    const p = off(); p.say("make for the cove, then anchor"); p.say("wait 5"); p.say("steer north"); p.say("wait 60");
    expect(p.v.anchorThere).toBeUndefined(); expect(tackleOf(p.v).some((a) => a.where === "down")).toBe(false);
  });
});

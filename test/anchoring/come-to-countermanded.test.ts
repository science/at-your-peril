/** The master bringing her to an anchor, and the captain ordering otherwise (a scripted evening in the pilot's channel, 2026-12-28): he sailed her for the entry as he was told, and let go the anchor at the next tack, when her way came off. */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { comeTo, tackleOf } from "../../src/orders/anchors.ts";
import { belayables } from "../../src/orders/belay.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { describeEvent } from "../../src/present/text.ts";
import { rideFor, sloopOnTheAnchorage } from "./support.ts";

function standingIn(y = 0) {
  const w = sloopOnTheAnchorage({ heading: 0, speedKn: 4, preset: "topsails", y }), v = w.ships[0]!, s = createSession(w);
  for (const a of tackleOf(v)) if (a.id === "best-bower" || a.id === "small-bower") { a.bent = true; a.where = "cock-billed"; }
  return { w, v, say: (l: string) => execute(s, l).join("\n") };
}

describe("an anchoring the captain orders otherwise", () => {
  it("is given up at a new course, and no anchor is let go when she slows in stays", () => {
    const { w, v, say } = standingIn();
    expect(say("anchor here")).toMatch(/I'll bring her to here/);
    rideFor(w, 0.4);
    say("steer north");
    const told = rideFor(w, 1).filter((e) => e.type === "AnchoringGivenUp").map((e) => describeEvent(e, w));
    expect(told).toEqual(["Master: We'll not bring her to an anchor, then, sir."]);
    say("tack");
    rideFor(w, 12);
    expect(tackleOf(v).every((a) => a.where !== "down")).toBe(true);
  });

  it("is given up on the way to the berth he chose, and he does not heave her to", () => {
    const { w, v } = standingIn(-1100), say = createSession(w);
    expect(comeTo(w, v, { depth: 9 * FATHOM })).toEqual({ ok: true });
    rideFor(w, 1);
    execute(say, "steer north by east");
    rideFor(w, 3);
    expect(v.comingTo).toBeUndefined();
    expect(v.crew.manoeuvre?.kind).not.toBe("heave-to");
  });

  it("goes on through his own heaving to, a sail order or the boats", () => {
    const { w, v, say } = standingIn();
    say("anchor here"); say("hoist out the cutter"); say("darken ship");
    const told = rideFor(w, 20);
    expect(told.some((e) => e.type === "BroughtUp")).toBe(true);
    expect(told.some((e) => e.type === "AnchoringGivenUp")).toBe(false);
    expect(tackleOf(v)[0]!.where).toBe("down");
  });

  it("is one thing to belay, by its own name, and she lies as she is with the anchor at the cathead", () => {
    const { w, v, say } = standingIn();
    say("anchor here"); rideFor(w, 0.4);
    expect(belayables(w).filter((b) => b.key === "anchor" || b.key === "course").map((b) => b.label)).toEqual(["coming to an anchor"]);
    expect(say("belay that")).toMatch(/anchor/);
    expect(v.comingTo).toBeUndefined();
    rideFor(w, 12);
    expect(tackleOf(v).every((a) => a.where !== "down")).toBe(true);
  });
});

/**
 * A point given from a named place (J6's UAT: "stand in to a mile north of the cove" was not understood; the agent
 * worked out a course and distance by hand). The coordinator's go-ahead, 2026-12-18.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { contextFor } from "../../src/command/context.ts";
import { ours } from "../../src/orders/world.ts";
import { placeTarget } from "../../src/orders/level-orders.ts";
import { FIX_DOUBT } from "../../src/orders/dead-reckoning.ts";

describe("a point given from a named place", () => {
  it("is read by the lexicon: the place, the bearing from it and the distance", () => {
    const w = landingLevel(3), ctx = contextFor(w);
    for (const [line, bearing, nm] of [
      ["stand in to a mile north of the cove", 0, 1],
      ["make for two cables east of the cove", 90, 0.2],
      ["steer for a mile and a half to the northwest of the cove", 315, 1.5],
    ] as const) {
      expect(interpretOffline(line, ctx).reply, line).toMatchObject({ kind: "directive", directive: { intent: { kind: "make-for", target: "cove", off: { bearing, nm } } } });
    }
  });

  it("the master makes for that point, where his reckoning puts the place, and says so", () => {
    const w = landingLevel(3), s = createSession(w, { autoPause: "off" });
    // Just fixed, so the lee room he wants is not widened by his doubt (doubtMargin, J7 4) and the end is the point. A mile off,
    // by a true reckoning, there is not the room: he lies two cables farther out.
    Object.assign(w.reckoned!, { x: ours(w).ship.x, y: ours(w).ship.y });
    w.reckoned!.doubt = { t: w.t, base: FIX_DOUBT, run: 0, by: { kind: "fix" } };
    const said = execute(s, "stand in to a mile and a half north of the cove");
    expect(said.join("\n")).toMatch(/a mile and a half north of the cove/);
    const o = ours(w).order!.spec;
    expect(o).toMatchObject({ kind: "make-for", target: "cove", name: "a mile and a half north of the cove", off: { bearing: 0, nm: 1.5 } });
    // Its end: a mile and a half north of where he reckons the cove.
    const cove = placeTarget(w, "cove")!, end = ours(w).crew.route!.legs.at(-1)! as { point: { x: number; y: number } };
    expect(Math.hypot(end.point.x - cove.x, end.point.y - (cove.y + 1.5 * 1852))).toBeLessThan(10);
  });
});

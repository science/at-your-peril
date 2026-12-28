/** "Are we close enough?", "how close can we get?", asked in the raid (a newcomer's play of mission 2, 2026-12-28): not understood, though the landing's help teaches both. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const kept = { raid: keptWorld(() => SCENARIOS.raid!.create(1)), "raid-night": keptWorld(() => SCENARIOS["raid-night"]!.create(1)), landing: keptWorld(() => SCENARIOS.landing!.create(1)) };
/** Her place moved, and the master's reckoning with her: so far (nm) north of the cove. */
function off(w: World, nm: number): World {
  const c = w.shorePlaces!.find((p) => p.id === "cove")!, s = ours(w).ship, to = { x: c.x, y: c.y + nm * NAUTICAL_MILE };
  if (w.reckoned) { w.reckoned.x += to.x - s.x; w.reckoned.y += to.y - s.y; }
  Object.assign(s, to);
  return w;
}
const ask = (w: World, line: string, scenario = "raid") => execute(createSession(w, { scenario, seed: 1, autoPause: "off" }), line).join(" ").replace(/\s+/g, " ");

describe("how near, in the raid", () => {
  it("too far for the boats: how far from the cove and the battery, the pull, their guns, and the master on the water", () => {
    const said = ask(off(kept.raid(), 4), "are we close enough?");
    expect(said).toMatch(/^First lieutenant: Not yet, sir, for the boats\. We're about four miles north of the cove under the cape, and about three and a half miles from the battery on the cape\. The boat would be about [a-z -]+ pulling in from here: within three miles would do\./);
    expect(said).toMatch(/of the cove under the cape/);
    expect(said).toMatch(/from the battery on the cape/);
    expect(said).toMatch(/pull/);
    expect(said).toMatch(/carry a mile and a half/);
    expect(said).toMatch(/Master: .*(?:cables|mile)[^.]* of the cove under the cape/);
    expect(said).toMatch(/\(make for the cove\)/);
  });
  it("near enough, and out of their reach: heave to and hoist out the cutter", () => {
    const said = ask(off(kept.raid(), 2.5), "how close can we get?");
    expect(said).toMatch(/^First lieutenant: Near enough, sir, for the boats\./);
    expect(said).toMatch(/\(heave to; then hoist out the cutter\)/);
  });
  it("within the reach of their guns, he says so", () => {
    expect(ask(off(kept.raid(), 1), "are we close enough?")).toMatch(/We're within reach of their guns, which carry a mile and a half/);
  });
  it("in the words a player may use, by day and by night", () => {
    const lines = ["are we near enough to send the boats?", "how close can we get to the battery?", "are we close enough to land?", "are we close enough to attack?", "how near can we go to the cape?", "should we get closer?", "close enough?", "can we go any nearer?", "are we too far out?"];
    for (const level of ["raid", "raid-night"] as const) for (const line of lines) expect(ask(off(kept[level](), 4), line, level), `${level}: ${line}`).toMatch(/^First lieutenant: Not yet, sir, for the boats\./);
  });
  it("the landing's answer is the master's, as it was; and 'take us in closer' is still an order", () => {
    expect(ask(kept.landing(), "how close can we get?", "landing")).toMatch(/^Master: /);
    expect(ask(kept.raid(), "take us in closer")).toMatch(/Make for/);
  });
});

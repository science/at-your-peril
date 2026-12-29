/** "Are we close enough?", "how close can we get?", asked in the raid (a newcomer's play of mission 2, 2026-12-28): not understood, though the landing's help teaches both. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { raidStep } from "../../src/orders/raid-aims.ts";
import { shoalStop } from "../../src/orders/shoal-stop.ts";
import { issueOrder } from "../../src/orders/orders.ts";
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

describe("turned from the cove by the lead (a newcomer's play of mission 2, 2026-12-28; T275): he does not advise what the master will not do", () => {
  /** Making for the cove, and the lead gives three fathoms. */
  const turned = (w: World): World => {
    const c = w.shorePlaces!.find((p) => p.id === "cove")!;
    issueOrder(w, { kind: "make-for", target: "cove", name: c.name });
    expect(shoalStop(w, [{ t: w.t, type: "Sounding", significance: 1, data: { fathoms: 3 } }]).map((e) => e.type)).toEqual(["MasterStandsOff"]);
    return w;
  };
  const night = () => { const w = off(kept["raid-night"](), 3.6); ours(w).lights = "darkened"; return w; };
  it("once, the master is to say when he can try for it again, and no order is put in the captain's mouth", () => {
    const w = night(); expect(raidStep(w)?.remind).toMatch(/\(make for the cove\)/);
    const said = raidStep(turned(w))?.remind; expect(said).toMatch(/The master has stood off for want of water, and he'll tell you when he can try for it again\./); expect(said).not.toMatch(/make for the cove/);
  });
  it("twice in the one place, the boat goes from where she is, and how long a pull it is", () => {
    const w = turned(turned(night())), said = raidStep(w)?.remind;
    expect(said).toMatch(/The master has been turned back twice by the lead, and won't take her closer/); expect(said).toMatch(/pull of about an hour/); expect(said).toMatch(/\(heave to; then hoist out the cutter\)/); expect(said).not.toMatch(/make for the cove/);
    const asked = ask(w, "are we close enough?", "raid-night"); expect(asked).toMatch(/\(heave to; then hoist out the cutter\)/); expect(asked).not.toMatch(/make for the cove|three miles would do/);
    // Come away from there, and it is another matter.
    issueOrder(w, { kind: "steer", heading: 0 });
    expect(raidStep(off(w, 9))?.remind).toMatch(/\(make for the cove\)/);
  });
  it("a shoal in one place and a shoal in another are not twice", () => {
    const w = turned(off(turned(night()), 8)); expect(raidStep(off(w, 3.6))?.remind).not.toMatch(/twice/);
  });
});

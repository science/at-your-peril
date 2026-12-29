/**
 * The night with the patrol lugger, played as a player would type it (docs/design/the-patrol-lugger.md): the level's start,
 * the code of lights to the boat, the count's answer to her hail, and one night through to its end.
 */
import { describe, expect, it } from "vitest";
import { patrolAtAnchor, patrolLevel } from "../../src/cli/patrol-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { keptGame } from "../support/kept.ts";
import { ours } from "../../src/orders/world.ts";
import { patrolOf, patrolVessel } from "../../src/orders/patrol.ts";
import { errandBoat, partyOf } from "../../src/orders/landing.ts";
import { snapshot } from "../../src/inspect/frame.ts";

const fresh = (seed: number) => () => createSession(patrolAtAnchor(seed), { scenario: "landing-patrol", seed, autoPause: "normal" });
const say = (s: Session, l: string) => execute(s, l).join("\n");
/** "next" until `until` is read, or the night is `most` stops long; all that was read. */
function on(s: Session, until: RegExp, most = 25): string {
  let read = "";
  for (let i = 0; i < most && !until.test(read); i++) read += `\n${say(s, "next")}`;
  expect(read).toMatch(until);
  return read;
}

const begun = keptGame(fresh(9), (s) => on(s, /Three flashes/));

describe("the patrol lugger, played", () => {
  it("begins at an anchor, dark, the master sure of his berth, and the lugger's commander named in the god view", () => {
    const s = fresh(9)(), w = s.clock.world;
    expect(ours(w).crew.moored).toBeTruthy();
    expect(say(s, "status")).toMatch(/Place: within a cable/);
    expect(say(s, "orders")).toMatch(/three lights shown toward the shore, danger, lie close; one light, come off/);
    expect(snapshot(w).ships.find((x) => x.name === "Courlis")!.patrol).toBe("on her beat; lit");
  });

  it("a night of lying still and dark, the boat warned and called off: landed unseen", () => {
    const { s, played } = begun(), w = s.clock.world;
    expect(played).toMatch(/A light on the shore, sir/);
    expect(say(s, "answer with one light")).toMatch(/One light toward the shore/);
    expect(say(s, "land the passengers at the cove")).toMatch(/I'll hoist out the cutter/);
    on(s, /Mr Lisle is taking the passengers into her/);
    expect(say(s, "show three lights")).toMatch(/Three lights toward the shore, aye aye, sir/);
    expect(errandBoat(w)).toBeTruthy();
    say(s, "show one light");
    on(s, /landed unseen/i);
    expect(partyOf(w, "passengers")!.where).toBe("ashore");
    expect(w.patrol!.shipSeen).toBeUndefined();
  });

  it("challenged, two lights bring her within hail, and the count answers for the ship; her force is not to be made out by night", () => {
    const { s } = begun(), w = s.clock.world, me = ours(w).ship, v = patrolVessel(w)!, c = patrolOf(v)!;
    Object.assign(v.ship, { x: me.x - 900, y: me.y + 500, heading: 90 });
    Object.assign(c, { phase: "beat", nextLook: 0, leg: { side: 1, to: 5000, off: 1200, lookIn: false } });
    w.lanterns = [];
    say(s, "show lights");
    on(s, /showing a light, once and twice and once again.*\(show two lights; or slip the cable; or beat to quarters\)/);
    expect(say(s, "what do you make of the lugger?")).not.toMatch(/ports|colours/);
    expect(say(s, "hail her in French")).not.toMatch(/answers her/); // not within hail yet
    expect(say(s, "show two lights")).toMatch(/It's a guess/);
    on(s, /She's hailing us in French/);
    expect(say(s, "hail her in French")).toMatch(/The count answers her: the brig Deux Frères, of Saint-Malo/);
    on(s, /She has taken it, sir|there go two rockets/);
  });

  // Seed 13 of the plan "nothing, further out" (scripts/patrol-plans.ts; unseen on 21 nights of 24, 2026-12-28): the lugger never within three quarters of a mile.
  it("from dusk: the berths asked again, the outer chosen, and the passengers landed unseen from it", () => {
    const s = createSession(patrolLevel(13), { scenario: "landing-patrol", seed: 13, autoPause: "normal" }), w = s.clock.world;
    on(s, /There are three berths on the chart, sir/);
    expect(say(s, "what would you advise?")).toMatch(/I'd lie in the outer/);
    expect(say(s, "make for the outer berth")).toMatch(/Make for the outer berth, aye aye, sir/);
    on(s, /We're at the outer berth, sir/);
    say(s, "come to an anchor");
    if (!w.lanterns![0]!.watch?.reported) on(s, /Three flashes/);
    say(s, "answer with one light");
    expect(say(s, "land the passengers at the cove")).toMatch(/I'll hoist out the cutter/);
    on(s, /landed unseen/i, 60);
    expect(ours(w).crew.moored).toBeTruthy();
    expect(w.patrol!.roused).toBeUndefined();
  });
});

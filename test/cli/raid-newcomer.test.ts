/** The raid at Erquy played on the page (docs/review/mission-2-newcomer-2.md, 30 December): what was found there, each held. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { levelAim } from "../../src/orders/level-orders.ts";
import { ours } from "../../src/orders/world.ts";
import { raidReportWords } from "../../src/present/raid-words.ts";
import { keptWorld } from "../support/kept.ts";

const kept = keptWorld(() => SCENARIOS["raid-night"]!.create(1));
const begun = (): Session => createSession(kept(), { scenario: "raid-night", seed: 1, autoPause: "normal" });
const say = (s: Session, line: string) => execute(s, line).join(" ").replace(/\s+/g, " ");

describe("the raid at Erquy, as a newcomer plays it", () => {
  it("'what now?' puts an order to him, and a yes gives it", () => {
    const s = begun(), w = s.clock.world;
    say(s, "darken ship");
    expect(say(s, "what now?")).toMatch(/\(make for the cove\)/);
    w.officers.inquiry = null;
    expect(say(s, "yes")).toMatch(/Make for the cove under the cape, aye aye/);
    expect(ours(w).order?.spec.kind).toBe("make-for");
  });
  it("two orders in one proposal: a yes for each", () => {
    const s = createSession(SCENARIOS.raid!.create(1), { scenario: "raid", seed: 1, autoPause: "normal" }), w = s.clock.world;
    say(s, "what now?");
    expect(say(s, "yes")).toMatch(/And then, sir\? \(make for the cove\)/);
    say(s, "yes");
    expect(ours(w).order?.spec.kind).toBe("make-for");
  });
  it("heaving to already, he is not told to heave to for the cutter", () => {
    const s = begun(), w = s.clock.world;
    say(s, "full and by"); tick(s, 900);
    say(s, "heave to");
    hoistOut(w, "first-cutter");
    let said = "";
    for (let i = 0; i < 600 && !/swayed out ready/.test(said); i++) { ours(w).ship.u = 2.4; said += tick(s, 1).join(" "); }
    expect(said).toMatch(/swayed out ready/);
    expect(said).not.toMatch(/heave to; or/);
  });
  it("the raid over, the status no longer says that the party is away", () => {
    const w = kept();
    w.levelOrders!.aim = "The party is away: bring them off when they come down.";
    w.raidLevel!.ended = "back";
    expect(levelAim(w)).toBeNull();
  });
  it("one man is killed, or wounded, and not both", () => {
    const D = { name: "the battery on the cape", taken: true, done: true, work: "spike", lost: 1, dead: "brought-off" }, none = { killed: 0, wounded: 0, taken: 0 };
    expect(raidReportWords({ ...D, own: none, royalists: { ...none, wounded: 1 } })).toMatch(/with none of ours, and one of the royalists wounded\./);
    expect(raidReportWords({ ...D, own: { ...none, killed: 1 }, royalists: none })).toMatch(/with one of ours killed, and none of the royalists\./);
    expect(raidReportWords(D)).toMatch(/with the loss of one man\./);
  });
  it("what he types of getting there, and of what is proposed, is understood", () => {
    for (const line of ["how do I get to the cape?", "how do we get there?", "mr ashby, what do you propose?", "what do you suggest?", "what's the plan?", "what should we do first?"]) {
      expect(say(begun(), line), line).not.toMatch(/I don't understand/);
    }
    for (const line of ["take me in to the cove", "take us to the cove", "bring us in to the cove", "get us to the cove"]) {
      const s = begun(); say(s, line);
      const o = ours(s.clock.world).order?.spec;
      expect(o?.kind === "make-for" && o.target, line).toBe("cove");
    }
  });
});

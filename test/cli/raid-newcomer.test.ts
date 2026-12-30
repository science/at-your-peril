/** The raid at Erquy played on the page (docs/review/mission-2-newcomer-2.md, 30 December): what was found there, each held. */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { levelAim } from "../../src/orders/level-orders.ts";
import { ours } from "../../src/orders/world.ts";
import { beginReckoning } from "../../src/orders/dead-reckoning.ts";
import { raidStep } from "../../src/orders/raid-aims.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { stepWorld } from "../../src/orders/world.ts";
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
  it("with another question open, it is what was last told him that a yes gives", () => {
    const s = begun(), w = s.clock.world;
    say(s, "darken ship"); tick(s, 5);
    expect(w.officers.inquiry).not.toBeNull(); // the cables, to be bent
    say(s, "what now?");
    expect(say(s, "yes")).toMatch(/Make for the cove under the cape, aye aye/);
  });
  it("the party sent with no boat out: the first lieutenant has one out for them, and they go down into her", () => {
    const s = begun(), w = s.clock.world;
    say(s, "darken ship"); say(s, "storm the battery");
    expect(say(s, "carry on")).toMatch(/I'll have the cutter out, and they'll go down into her as soon as she's alongside/);
    for (let i = 0; i < 20 && !w.raid; i++) { say(s, "next 5"); tick(s, 300); }
    expect(w.raid).toBeDefined();
  });
  it("and if she cannot be got out then, he asks for her", () => {
    const w = kept();
    w.raidDue = { plan: { battery: "erquy", leader: "first-lieutenant", men: 20, marines: 0, boats: ["first-cutter"], place: "cove", work: "spike" }, at: w.t };
    ours(w).boatRope = undefined as never;
    expect(raidStep(w)).toMatchObject({ atOnce: true, remind: expect.stringMatching(/\(hoist out the cutter\)$/) });
  });
  it("told off to go from four miles, he says what a pull it is, and that he would stand in first", () => {
    const s = begun();
    say(s, "darken ship");
    expect(say(s, "storm the battery")).toMatch(/First lieutenant: It's a pull of about [a-z ]+ from here, sir, and as long back again\. I'd stand in nearer before I sent them\. \(belay; then make for the cove\)/);
  });
  it("taken toward the strand, it is the strand that he speaks of, and there that the party lands", () => {
    const s = begun(), w = s.clock.world;
    say(s, "darken ship"); say(s, "make for the strand"); tick(s, 5);
    expect(w.raidLevel!.toward).toBe("strand");
    expect(say(s, "what now?")).toMatch(/The strand below the town bears/);
    expect(say(s, "storm the battery")).toMatch(/Where: the strand below the town/);
  });
  it("two thirds of an hour beating within three miles of the place, and the boats may go from there: said once", () => {
    const s = begun(), w = s.clock.world, cove = w.shorePlaces!.find((p) => p.id === "cove")!;
    say(s, "darken ship"); say(s, "make for the cove");
    Object.assign(ours(w).ship, { x: cove.x - 0.5 * 1852, y: cove.y + 2 * 1852 }); beginReckoning(w);
    tick(s, 5); w.raidLevel!.near = w.t - 3600;
    let said = "";
    for (let i = 0; i < 200 && !/beating in/.test(said); i++) said += stepWorld(w).filter((e) => e.type === "LevelReminder").map((e) => e.data!.words).join(" ");
    expect(said).toMatch(/We've been about [a-z ]+ beating in, and it's a pull of about [a-z -]+ for the boats from here\. We're near enough to send the party in.*hoist out the cutter\)$/);
  });
  it("she has her way to gather after a tack, and is not setting down on the land for it", () => {
    const w = SCENARIOS.raid!.create(1), me = ours(w), cove = w.shorePlaces!.find((p) => p.id === "cove")!;
    const setting = () => { delete me.pilotSeen; return pilotageChecks(w).some((f) => f.kind === "setting-down"); };
    me.crew.manoeuvre = null; w.t += 2 * 3600; // on the ebb
    const place = [-1, -0.5, 0, 0.5, 1].flatMap((e) => [0.4, 0.6, 0.8, 1, 1.4].map((n) => [e, n] as const)).find(([e, n]) => { Object.assign(me.ship, { x: cove.x + e * 1852, y: cove.y + n * 1852, u: 0.3, v: 0.05, heading: 200 }); beginReckoning(w); delete me.slow; return setting(); });
    expect(place).toBeDefined(); delete me.slow;
    me.crew.manoeuvre = { kind: "tack", done: true } as never;
    expect(setting()).toBe(false);
    me.ship.u += 0.05; w.t += 30;
    expect(setting()).toBe(false); // gathering it
    w.t += 30;
    expect(setting()).toBe(true); // and not
  });
});

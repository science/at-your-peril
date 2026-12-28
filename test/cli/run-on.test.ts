/**
 * "Next" on a long passage (questions 36 and 37 of docs/review/overnight-2026-12-27.md; the user, 2026-12-28: "Run on to events, and have
 * the first LT or master notice that "next" is a reasonable choice while the ship is sailed towards its destination").
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { adviseNext, runsOn, runsPast } from "../../src/orders/run-on.ts";
import { ours, type World } from "../../src/orders/world.ts";

const SAYS = /First lieutenant: The master has her, sir, and makes it .* yet to the cove[^.]*, if the tide lets us\. We might run on: I'll call you for anything that turns up\. \(next\)/g;
const ASKS = /Run on until something turns up/;

/** The night raid begun, darkened, her cables' question out of the way. */
function raid(w: World = raidLevel(1, { night: true }), scenario = "raid-night") {
  w.officers.silenced.push("cables-unbent");
  const s = createSession(w, { scenario, seed: 1, autoPause: "normal" }), log: string[] = [];
  const say = (line: string) => { const out = execute(s, line).join("\n"); log.push(`> ${line}`, out); return out; };
  if (scenario === "raid-night") say("darken ship");
  return { w, s, say, said: () => log.join("\n") };
}
const milesOff = (w: World): number => { const at = reckonedOf(w), c = w.shorePlaces!.find((p) => p.id === "cove")!; return Math.hypot(c.x - at.x, c.y - at.y) / NAUTICAL_MILE; };

describe("the first lieutenant says that she may be let run on", () => {
  it("once, with the master making for the place and nothing in hand, and not again on the way", () => {
    const p = raid();
    p.say("make for the cove");
    p.say("wait 1");
    expect(p.said()).not.toMatch(SAYS);
    for (let i = 0; i < 4; i++) p.say("wait 5");
    expect(p.said().match(SAYS), p.said().slice(-1500)).toHaveLength(1);
    expect(p.w.officers.inquiry).toBeNull();
  });

  it("in the landing too, where the master makes for the cove", () => {
    const p = raid(landingLevel(2, 28), "landing");
    p.say("wait 1");
    expect(p.say("yes")).toMatch(/aye aye/);
    for (let i = 0; i < 8; i++) { if (p.w.officers.inquiry) p.say("no"); p.say("wait 3"); }
    expect(p.said().match(SAYS), p.said().slice(-1500)).toHaveLength(1);
  });

  it("not while a question of an officer's is open", () => {
    const p = raid();
    p.say("make for the cove");
    p.w.officers.inquiry = { kind: "cables-unbent", role: "master", nature: "objective", facts: {}, proposal: { kind: "anchor", deck: { kind: "anchor", what: "bend" } }, at: p.w.t, matter: "cables-unbent|" };
    p.say("wait 6");
    expect(p.said()).not.toMatch(SAYS);
  });

  it("not with a short way to go, nor to a captain who conns her himself", () => {
    const p = raid(), c = p.w.shorePlaces!.find((x) => x.id === "cove")!;
    p.say("steer south");
    p.say("wait 6");
    expect(p.said()).not.toMatch(SAYS);
    Object.assign(ours(p.w).ship, { x: c.x - 1000, y: c.y + 1.2 * NAUTICAL_MILE });
    Object.assign(p.w.reckoned!, { x: ours(p.w).ship.x, y: ours(p.w).ship.y });
    p.say("make for the cove");
    p.say("wait 4");
    expect(p.said()).not.toMatch(SAYS);
  });

  it("not while she weighs to do it: no order for the helm is in force yet", () => {
    const p = raid(), me = ours(p.w);
    me.order = null;
    me.afterWeigh = [{ kind: "make-for", target: "cove", name: "the cove" }];
    expect(runsOn(p.w)).toBe(false);
    p.w.t += 29.5; // the look comes round
    expect(() => { for (let i = 0; i < 61; i++) { p.w.t = Math.round((p.w.t + 0.5) * 2) / 2; expect(adviseNext(p.w)).toEqual([]); } }).not.toThrow();
  });

  it("and it is not printed over a \"next\" already given", () => {
    const p = raid();
    p.say("make for the cove");
    p.say("next");
    expect(p.w.t).toBeGreaterThan(36000 + 1200);
    expect(p.said()).not.toMatch(SAYS);
  });
});

describe("next in the raid runs on to what matters", () => {
  it("steering in by a course of his own: unasked, past the course steadied on, to where the boat may be sent from", () => {
    const p = raid(), t = p.w.t;
    p.say("steer south");
    let said = p.say("next"), stops = 1;
    // The master's questions on the way are his to ask, and stop it (she gripes as she gathers way).
    for (; p.w.officers.inquiry && stops < 5; stops++) { p.say("yes"); said = p.say("next"); }
    expect(p.said()).not.toMatch(ASKS);
    expect(p.w.t - t, p.said()).toBeGreaterThan(600);
    expect(milesOff(p.w)).toBeLessThan(3.05);
    expect(said).toMatch(/First lieutenant: The cove under the cape bears .*near enough to send the party in: we might heave to, and hoist out the cutter\. \(heave to; then hoist out the cutter\)/);
  });

  it("hove to with nothing in hand, it still asks", () => {
    const p = raid();
    expect(p.say("next")).toMatch(ASKS);
    expect(runsOn(p.w)).toBe(false);
  });

  it("and told to run on so, it passes a shift of the wind all the same", () => {
    const p = raid();
    p.say("next");
    p.w.watch.windDir = p.w.watch.windDir - 45; // what the watch last told of it: the next look finds it shifted
    const t = p.w.t, said = p.say("yes");
    expect(said).toMatch(/The wind's/);
    expect(p.w.t - t).toBeGreaterThan(300);
  });

  it("the cutter ordered out, it runs on until she is in the water", () => {
    const p = raid();
    p.say("hoist out the cutter");
    const said = p.say("next");
    expect(said).not.toMatch(ASKS);
    expect(said).toMatch(/The cutter's in the water, sir/);
  });

  it("passes the wind's small shifts, the land made out and a sail set, and stops for a question, danger or a rising wind", () => {
    const e = (type: string, data = {}, significance: 0 | 1 | 2 | 3 = 2) => ({ t: 0, type, significance, data });
    for (const x of [e("WindShift"), e("WindFalling"), e("LandSighted"), e("OrderCompleted", { kind: "steer" }), e("OrderCompleted", { kind: "make-sail" })]) expect(runsPast(x), x.type).toBe(true);
    for (const x of [e("Inquiry"), e("WindRising"), e("RaidAssault"), e("BroughtUp"), e("OrderCompleted", { kind: "make-for" }), e("OrderCompleted", { kind: "steer", distanceNm: 2 })]) expect(runsPast(x), x.type).toBe(false);
  });
});

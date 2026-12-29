/**
 * The raid's written orders and its aims (T93): the commodore's orders at the level's start, with the places the god
 * view frames, and the step the captain is at, with the first lieutenant's reminder of what comes next.
 */
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { raidStep } from "../../src/orders/raid-aims.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { carryOn, openCouncil } from "../../src/orders/raid-council.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrders } from "../../src/orders/orders.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { stepLevelOrders } from "../../src/orders/level-orders.ts";

describe("the raid's written orders (T93)", () => {
  it("are the commodore's: the aim, the cape's bearing and distance, the batteries, the landing places, the rocket, the end", () => {
    const o = raidLevel(1).levelOrders!;
    expect(o.id).toBe("raid");
    expect(o.from).toMatch(/Sir Sidney Smith, in the Diamond/);
    const text = o.lines.join(" ");
    expect(text).toMatch(/under the batteries on the Cap d'Erquy, which bears south(?: by \w+)?, about four miles/);
    expect(text).toMatch(/spike its guns, or destroy them/);
    expect(text).toMatch(/two 24-pounders behind an earth bank, and a furnace/);
    expect(text).toMatch(/The cove under the cape is a twelve-minute climb to the battery, out of its arc, but the gun above the town bears on it/);
    expect(text).toMatch(/The strand below the town lies out of every gun's arc, but it is a longer climb/);
    expect(text).toMatch(/troops is quartered/);
    expect(text).toMatch(/fire a rocket when the battery is carried/);
    expect(text).toMatch(/The level ends when the party is back aboard, or lost/);
    expect(o.places!.map((p) => p.id)).toEqual(["erquy", "erquy-town", "erquy-point", "cove", "strand"]);
  });

  it("by night say to go in after dark", () => {
    const o = raidLevel(1, { night: true }).levelOrders!;
    expect(o.id).toBe("raid-night");
    expect(o.lines.join(" ")).toMatch(/Go in after dark, and when the moon is down/);
  });
});

describe("the raid's aims and the first lieutenant's reminder (T93)", () => {
  it("at the start: close the cape and hoist out the cutter, with the cove's bearing", () => {
    const s = raidStep(raidLevel(1))!;
    expect(s.aim).toBe("Close the cape, outside their guns, and hoist out the cutter.");
    // The orders that take her there, and not to heave to where she lies hove to already, four miles off (T242, P7: a captain who did as he was told lay there all day).
    expect(s.remind).toMatch(/^The cove under the cape bears south(?: by \w+)?, about (?:four|three|five)(?: and a half)? miles, sir\. .*\(hoist french colours; then make for the cove\)$/);
  });

  it("the French colours flying, or by night, he has only to make for the cove; and on the way in nothing is wanted of him", () => {
    const w = raidLevel(1), me = ours(w);
    showColours(me, "french");
    expect(raidStep(w)!.remind).toMatch(/\. .*\(make for the cove\)$/); expect(raidStep(w)!.remind).not.toMatch(/colours/);
    issueOrders(w, [{ kind: "make-for", target: "cove", name: "the cove" }], me);
    expect(raidStep(w)!.remind).not.toMatch(/\(/);
    const n = raidLevel(1, { night: true }); ours(n).lights = "darkened";
    expect(raidStep(n)!.remind).toMatch(/\(make for the cove\)$/); expect(raidStep(n)!.remind).not.toMatch(/colours/);
  });

  it("within three miles and still under way: heave to, and then the cutter", () => {
    const w = raidLevel(1), cove = w.shorePlaces!.find((p) => p.id === "cove")!, me = ours(w);
    Object.assign(me.ship, { x: cove.x - 1.6 * 1852, y: cove.y + 1.6 * 1852, u: 2 }); w.reckoned = { ...w.reckoned!, x: me.ship.x, y: me.ship.y }; // clear water under her lee
    expect(raidStep(w)!.remind).toMatch(/\(heave to; then hoist out the cutter\)$/);
  });

  it("is the raid's step in the level's orders: the aim kept for the status line, by day and by night", () => {
    for (const night of [false, true]) {
      const w = raidLevel(1, { night });
      stepLevelOrders(w);
      expect(w.levelOrders!.aim).toBe(raidStep(w)!.aim);
    }
  });

  it("hove to within three miles of the cove: hoist out the cutter", () => {
    const w = raidLevel(1);
    const cove = w.shorePlaces!.find((p) => p.id === "cove")!;
    ours(w).ship.x = cove.x - 1500;
    ours(w).ship.y = cove.y + 3000;
    // Where the master reckons her: the first lieutenant reads his reckoning (J6's UAT, finding 8).
    w.reckoned = { ...w.reckoned!, x: cove.x - 1500, y: cove.y + 3000 };
    expect(raidStep(w)).toMatchObject({ aim: "Hoist out the cutter.", remind: expect.stringMatching(/^The cove bears south-southeast, about eighteen cables, sir: near enough to send the party in\. \(hoist out the cutter\)$/) });
  });

  it("by night, darken ship first", () => {
    const w = raidLevel(1, { night: true });
    expect(raidStep(w)!.aim).toBe("Darken ship, then close the cape.");
    ours(w).lights = "darkened";
    expect(raidStep(w)!.aim).toBe("Close the cape, outside their guns, and hoist out the cutter.");
  });

  it("with the cutter alongside: land the party; at the council: settle the plan; sent: bring them off", () => {
    const w = raidLevel(1);
    expect(hoistOut(w).ok).toBe(true);
    expect(raidStep(w)).toEqual({ aim: "Hoist out the cutter: she's going into the water." });
    for (let i = 0; i < 1200 && ours(w).boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
    expect(raidStep(w)).toMatchObject({ aim: "Send the party: \"land the party\".", remind: expect.stringMatching(/The boat's alongside, sir/) });
    openCouncil(w);
    expect(raidStep(w)).toMatchObject({ aim: "Settle the plan with the first lieutenant.", remind: expect.stringMatching(/"carry on" to send them/) });
    carryOn(w);
    expect(raidStep(w)!.aim).toMatch(/The party is away|The party waits/);
    expect(raidStep(w)!.remind).toBeUndefined();
  });

  it("the cutter swayed out and the ship under way again: heave to, that she may go into the water; or first stand in (T242, P7: filled to clear a shoal, she sailed out of the bay with the cutter at the yards)", () => {
    const w = raidLevel(1), cove = w.shorePlaces!.find((p) => p.id === "cove")!, me = ours(w);
    hoistOut(w);
    expect(raidStep(w)).toEqual({ aim: "Hoist out the cutter: she's going into the water." });
    me.ship.u = 2.5; me.crew.manoeuvre = null;
    w.reckoned = { ...w.reckoned!, x: cove.x - 1.6 * 1852, y: cove.y + 1.6 * 1852 };
    expect(raidStep(w)!.remind).toBe("The cutter can't be lowered while we have this way on, sir. (heave to)");
    w.reckoned = { ...w.reckoned!, x: cove.x, y: cove.y + 5 * 1852 };
    expect(raidStep(w)!.remind).toMatch(/^The cutter's swayed out, sir, and we're standing away: the cove under the cape bears south.*\. We might stand in again\. \(make for the cove\)$/);
    issueOrders(w, [{ kind: "make-for", target: "cove", name: "the cove" }], me);
    expect(raidStep(w)!.remind).toBeUndefined();
  });

  it("the party away and the ship leaving them behind: he would have her stand in again; and near enough again, heave to (T242, P7: she had stood off a shoal, and ran fifteen miles to sea with her boat after her)", () => {
    const w = raidLevel(1), cove = w.shorePlaces!.find((p) => p.id === "cove")!, me = ours(w);
    hoistOut(w);
    for (let i = 0; i < 1200 && me.boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
    openCouncil(w); carryOn(w); w.raid!.plan.place = "cove";
    me.ship.u = 2; me.crew.manoeuvre = null;
    w.reckoned = { ...w.reckoned!, x: cove.x, y: cove.y + 5 * 1852 };
    expect(raidStep(w)).toEqual({ aim: "The party is away: bring them off when they come down.", remind: expect.stringMatching(/^We're leaving the boat a long pull after us, sir: the cove under the cape bears south.*\. We might stand in again\. \(make for the cove\)$/) });
    issueOrders(w, [{ kind: "make-for", target: "cove", name: "the cove" }], me);
    expect(raidStep(w)!.remind).toBeUndefined();
    w.reckoned = { ...w.reckoned!, x: cove.x - 1.6 * 1852, y: cove.y + 1.6 * 1852 };
    expect(raidStep(w)!.remind).toBe("We're near enough for the boat to come back to us, sir: we might heave to and wait for her. (heave to)");
    me.ship.u = 0;
    expect(raidStep(w)!.remind).toBeUndefined();
  });

  it("the party landed upon the strand: it is the strand that he would stand in for, and the order he gives for it is understood", () => {
    const w = raidLevel(1), strand = w.shorePlaces!.find((p) => p.id === "strand")!, me = ours(w);
    hoistOut(w);
    for (let i = 0; i < 1200 && me.boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
    openCouncil(w); carryOn(w); w.raid!.plan.place = "strand";
    me.ship.u = 2; me.crew.manoeuvre = null; w.reckoned = { ...w.reckoned!, x: strand.x, y: strand.y + 5 * 1852 };
    expect(raidStep(w)!.remind).toMatch(/the strand below the town bears south.*\(make for the strand\)$/);
    const s = createSession(w, { scenario: "raid", seed: 1, autoPause: "off" }); expect(execute(s, "make for the strand").join(" ")).toMatch(/[Mm]ake for the strand.*aye aye/);
  });

  it("the raid ended (the letter written): no aim is shown, though a party is still out (the agent's UAT, 2026-12-19)", () => {
    const w = raidLevel(1);
    expect(hoistOut(w).ok).toBe(true);
    for (let i = 0; i < 1200 && ours(w).boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
    openCouncil(w);
    carryOn(w);
    expect(raidStep(w)).not.toBeNull();
    w.raidLevel!.ended = "left";
    expect(raidStep(w)).toBeNull();
  });
});

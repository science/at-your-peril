/**
 * The first lieutenant offers the launch for the soldiers (docs/design/all-her-boats.md; the user, 2026-12-30: "Basically as soon as the cutter casts off to land, he can suggest that he could put the launch
 * in the water to move soldiers faster. It takes a while to put in the water especially if it wasn't readied in advance").
 */
import { describe, expect, it } from "vitest";
import type { Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, bothOut, copy, inPool, lightAnswered, say, until } from "../support/pool.ts";
import { keptWorld } from "../support/kept.ts";

const asks = (w: World) => w.officers.inquiry?.kind === "launch-offered";
const stage = (w: World) => boatOfficerOf(boatVessel(w, "first-cutter"))?.landing?.stage;
/** The cutter manned alongside, the jolly boat in tow, their light answered; and the first lieutenant free to speak of the launch. */
const ready = keptWorld(() => { const { w } = bothOut(at(16, 40)); lightAnswered(w); w.officers.silenced = w.officers.silenced.filter((k) => k !== "launch-offered"); return w; });
const game = (): { s: Session; w: World } => copy(ready());
const landed = (g: { s: Session; w: World }): string => { say(g.s, "land the passengers"); let said = ""; for (let i = 0; i < 50 && !asks(g.w); i++) said += `\n${say(g.s, "wait 0.5")}`; return said; };

describe("the launch offered for the soldiers", () => {
  it("when the cutter casts off with the four, and not before: how many she carries, that she is on the booms, and how long she takes", () => {
    const g = game(), said = landed(g);
    expect(asks(g.w)).toBe(true); expect(["clearing", "pulling"]).toContain(stage(g.w));
    expect(said).toMatch(/Ashby.*The launch could be bringing off the soldiers too, sir, nineteen at a time\. But she's on the booms yet, and it's (?:eight|nine) minutes before she'd be away\. Shall I have her hoisted out\?/);
    expect(said).not.toMatch(/tow|outside|sooner/i);
  }, 120_000);

  it("yes: she is hoisted out for them, and it is not asked again", () => {
    const g = game(); landed(g);
    expect(say(g.s, "yes")).toMatch(/The launch for the soldiers, aye aye, sir\. She comes off the booms, and she'll be away in (?:eight|nine) minutes\. They're in the wood yet/);
    expect(ours(g.w).boats.work).toMatchObject({ kind: "hoist-out", boat: "launch" });
    until(g.s, () => (soldiersOf(g.w)!.ferried!.launch?.load ?? 0) === 19, 30); expect(asks(g.w)).toBe(false);
  }, 120_000);

  it("no: she stays where she is, and is not spoken of again, nor put into his own orders for the boats", () => {
    const g = game(); landed(g);
    expect(say(g.s, "no")).toMatch(/Aye aye, sir\. She'll stay as she is/);
    let again = 0; for (let i = 0; i < 24; i++) { say(g.s, "wait 0.5"); if (asks(g.w)) again++; }
    expect(again).toBe(0); expect(ours(g.w).boats.work).toBeNull();
  }, 120_000);

  it("cleared away beforehand she takes less, and lying in tow the least", () => {
    const cleared = game(); say(cleared.s, "clear away the launch"); say(cleared.s, "wait 4");
    expect(landed(cleared)).toMatch(/She's cleared away, and she'd be out and manned in (?:four|five) minutes\. Shall I have her hoisted out\?/);
    const towed = game(); say(towed.s, "tow the launch"); until(towed.s, () => boatOfficerOf(boatVessel(towed.w, "launch"))?.duty === "in-tow" && !ours(towed.w).boats.work, 14);
    expect(landed(towed)).toMatch(/She's lying astern, and she'd be manned and away in two minutes\. Shall I send her in\?/);
  }, 180_000);

  it("not when the captain has given her that work himself, or has had her hoisted in", () => {
    const sent = game(); say(sent.s, "send the launch for the soldiers"); landed(sent); expect(asks(sent.w)).toBe(false);
    const kept = game(); say(kept.s, "hoist in the launch"); landed(kept); expect(asks(kept.w)).toBe(false);
  }, 180_000);

  it("the captain's own order for her answers it", () => {
    const g = game(); landed(g);
    say(g.s, "send the launch for the soldiers");
    expect(asks(g.w)).toBe(false); expect(soldiersOf(g.w)!.ferried!.launch).toBeTruthy();
  }, 120_000);

  it("he does not send for them himself with a boat that lies on the booms: he names the other two, till she is in the water", () => {
    const { s, w } = inPool(at(17, 20)); Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say(s, "wait 1");
    expect(say(s, "what about the men on the beach?")).toMatch(/\(send the cutter and the jolly boat for the soldiers\)/);
  });

  it("with the launch at the work, and the cutter back from landing the four, he asks for the other two", () => {
    const g = game(); landed(g); say(g.s, "yes");
    let asked = ""; for (let i = 0; i < 60 && !/lie idle/.test(asked); i++) { say(g.s, "wait 1"); asked = say(g.s, "what do I do now?"); }
    expect(asked).toMatch(/The launch is bringing off the royalists, sir, a hundred and [a-z-]+ to come yet, and the cutter and the jolly boat lie idle\. Shall we send them in with her\? \(send the cutter and the jolly boat for the soldiers\)/);
    expect(say(g.s, "yes")).toMatch(/cutter.*jolly boat/s);
    const f = soldiersOf(g.w)!.ferried!; expect([f.boat, !!f.jolly, !!f.launch]).toEqual(["first-cutter", true, true]);
  }, 120_000);
});

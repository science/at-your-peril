/**
 * The men on the beach (docs/design/the-pilots-channel.md, "Why the ship goes in", RB1 to RB4; the user, 2026-12-28): a hundred and twenty royalists brought off
 * the cove to the ship in the pool, a boat going to and fro till all are aboard, or till she is recalled.
 */
import { ferryWords } from "../../src/present/service-answers.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { guideChecks as pilotChecksOf } from "../../src/orders/channel-lead.ts";
import { ferryLeft, holdsOf, onBeach, SOLDIERS, soldiersOf } from "../../src/orders/ferry.ts";
import { FOUND } from "../../src/orders/hurt-first.ts";
import { partyFor } from "../../src/orders/landing.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const until = (s: Session, done: () => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(); i++) said += `\n${say(s, "wait 1")}`; return said; };

/** At anchor in the pool at six, darkened, the four ashore and met, and the soldiers down on the beach. */
function inPool(t = at(17, 25)): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  soldiersOf(w)!.place = "cove";
  const s = session(w);
  say(s, "let go the anchor");
  return s;
}

describe("the soldiers", () => {
  it("are a hundred and twenty, inland till the four have been landed and met, and then on the beach", () => {
    const w = start(), men = soldiersOf(w)!;
    expect(men).toMatchObject({ count: SOLDIERS, where: "ashore", kind: "armed" });
    expect(SOLDIERS).toBe(120);
    expect(men.place).toBeUndefined();
    stepWorld(w); expect(men.place).toBeUndefined();
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
    stepWorld(w); expect(men.place).toBe("cove");
  });
  it("are the people meant by taking them off, though the four are ashore too", () => {
    const w = inPool().clock.world;
    for (const words of [undefined, "them", "soldiers", "royalists", "men"]) expect(partyFor(w, "take-off", words)?.id, String(words)).toBe("soldiers");
  });
  it("go thirteen in the cutter and nine in the jolly boat, beside the men who pull her", () => {
    expect(holdsOf(ALBATROSS, "first-cutter")).toBe(13);
    expect(holdsOf(ALBATROSS, "jolly-boat")).toBe(9);
  });
});

describe("a boat sent for them", () => {
  // She was back in twenty minutes from the first trip, and her officer had named an hour (the newcomer's play, 2026-12-27).
  it("the first trip, with the passengers: her officer names an hour she will keep, and no long way after it", () => {
    const s = inPool(), w = s.clock.world, four = w.shoreParties!.find((p) => p.kind === "passengers")!;
    four.where = "ship"; delete four.place; delete four.met;
    say(s, "land the passengers in the cutter");
    if (w.officers.inquiry) say(s, "send her in"); // with no light seen yet, he asks
    const officer = () => boatOfficerOf(boatVessel(w, "first-cutter"));
    until(s, () => officer()?.due !== undefined, 40);
    const due = officer()!.due!, sent = w.t;
    until(s, () => four.where === "ashore", 60);
    until(s, () => officer()?.duty !== "landing" && officer()?.duty !== "returning", 60);
    expect(w.t).toBeLessThanOrEqual(due + 60);
    expect(due - sent).toBeLessThanOrEqual((w.t - sent) * 2 + 60);
  });

  it("goes to and fro till she has them all, and the first lieutenant counts them up the side", () => {
    const s = inPool(at(17, 10)), w = s.clock.world, from = w.t;
    expect(say(s, "bring off the soldiers")).toMatch(/cutter.*thirteen at a time/s);
    const said = until(s, () => ferryLeft(w) === 167, 40);
    expect(said).toMatch(/Ashby.*Thirteen of the hurt up the side, sir, and a hundred and seven more to come before the sound men\..*The cutter's away again, with M\. de Kergoat in her, /);
    const first = w.t, more = until(s, () => ferryLeft(w) === 141, 60);
    expect(more).toMatch(/twenty-six|thirty-nine aboard, all of them hurt, and/);
    // From the pool a trip is a matter of a quarter of an hour or so, and from the offing it would be two hours.
    expect((w.t - first) / 2 / 60).toBeGreaterThan(10);
    expect((w.t - first) / 2 / 60).toBeLessThan(30);
    expect((first - from) / 60).toBeLessThan(35);
  }, 120_000);

  it("brings off the last of them, and then lies alongside with nothing more to do", () => {
    const s = inPool(), w = s.clock.world;
    soldiersOf(w)!.count = 20; delete soldiersOf(w)!.ferried!.unknown;
    say(s, "bring off the soldiers");
    const said = until(s, () => ferryLeft(w) === 0 && !boatOfficerOf(boatVessel(w, "first-cutter")), 70);
    expect(said).toMatch(/Ashby.*That's the last of them, sir: twenty aboard/);
    expect(soldiersOf(w)).toMatchObject({ where: "ship" });
    expect(ours(w).boatRope?.vessel).toBe("first-cutter");
  }, 120_000);

  it("recalled with men in her, comes back with those, and does not go in again", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "bring off the soldiers");
    until(s, () => (boatOfficerOf(boatVessel(w, "first-cutter"))?.landing?.load ?? 0) > 0, 40);
    say(s, "recall the cutter");
    const said = until(s, () => ferryLeft(w) === 167, 40);
    expect(said).toMatch(/Thirteen.*a hundred and seven more to come/s);
    until(s, () => false, 3);
    expect(boatOfficerOf(boatVessel(w, "first-cutter"))).toBeFalsy();
    expect(ferryLeft(w)).toBe(167);
  }, 120_000);

  it("before the passengers are ashore she has them to land first, and waits there for the soldiers after", () => {
    const s = inPool(), w = s.clock.world;
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ship" }); delete soldiersOf(w)!.place;
    w.lanterns![0]!.answered = w.t; // their friends known to be there: else she goes with her crew alone (before-the-light.test.ts)
    expect(say(s, "bring off the soldiers")).toMatch(/has the four to land first, sir\. When they're out of her she'll wait on the sand/);
    expect(soldiersOf(w)!.ferried!.stays).toBe("first-cutter");
  });

  it("is kept alongside once she could not be back in time for the bar, and goes again at the captain's word", () => {
    const s = inPool(at(18, 10)), w = s.clock.world;
    say(s, "bring off the soldiers");
    const said = until(s, () => ferryLeft(w) === 167, 40);
    expect(said).toMatch(/If the cutter goes in again she'll not be back till .*the bar shuts at .*I've kept her alongside/);
    until(s, () => false, 3);
    expect(boatOfficerOf(boatVessel(w, "first-cutter"))).toBeFalsy();
    // One boat more is one, and he is asked again (scripted evenings, 2026-12-28: at his word she went to and fro till the beach was empty and the bar shut).
    expect(say(s, "bring off the soldiers")).toMatch(/One boat more, aye aye, sir.*thirteen of them.*ask you again/);
    expect(boatOfficerOf(boatVessel(w, "first-cutter"))?.duty).toBe("landing");
    expect(until(s, () => ferryLeft(w) === 154, 40)).toMatch(/If the cutter goes in again she'll not be back till .*I've kept her alongside/);
    until(s, () => false, 3);
    expect(boatOfficerOf(boatVessel(w, "first-cutter"))).toBeFalsy();
  }, 120_000);

  it("called in after one boat more, he does not urge the captain to send again, but to get her out", () => {
    const s = inPool(at(18, 40)), w = s.clock.world, f = soldiersOf(w)!.ferried!;
    say(s, "wait 8"); expect(ours(w).crew.moored).toBeTruthy(); w.officers.inquiry = null; f.held = "told";
    say(s, "bring off the soldiers"); say(s, "hoist in the cutter");
    expect(channelStep(w)!.remind).toMatch(/Shall we get her out\?/);
    expect(channelStep(w)!.remind).not.toMatch(/bring off the soldiers/);
  });

  it("says so plainly when another trip would keep the ship there till morning", () => {
    const late = { load: 16, left: 16, name: "cutter", how: "late", back: at(19, 50), shuts: at(19, 53) };
    expect(ferryWords({ ...late, lost: true })).toMatch(/there'd be no getting the ship out before the morning tide\. I've kept her alongside/);
    expect(ferryWords({ ...late, lost: true })).toMatch(/Kergoat says that he won't ask it of you\. \(bring off the soldiers/);
    expect(ferryWords(late)).toMatch(/we might not get the ship out.*asks you for one boat more/);
  });

  // "Ninety-eight aboard, and nobody left on the beach to go back for", with twenty-two not brought off (a newcomer's play, 2026-12-29).
  it("the last boat up after nine, he says how many are left behind, and nobody only when there is nobody", () => {
    const last = { load: 16, left: 0, aboard: 98, name: "cutter", how: "stopped", over: true };
    expect(ferryWords({ ...last, behind: 22 })).toMatch(/ninety-eight aboard, and twenty-two left behind/);
    expect(ferryWords({ ...last, aboard: 120, behind: 0 })).toMatch(/nobody left on the beach/);
  });

  it("ordered to be hoisted in, is off the work", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "bring off the soldiers"); say(s, "wait 1");
    say(s, "hoist in the cutter");
    expect(soldiersOf(w)!.ferried!.boat).toBeUndefined();
  });
});

describe("the jolly boat put to it as well", () => {
  it("goes to and fro with nine at a time beside the cutter, and neither counts the other's men twice", () => {
    const s = inPool(), w = s.clock.world, f = soldiersOf(w)!.ferried!;
    soldiersOf(w)!.count = 30; delete f.unknown;
    say(s, "bring off the soldiers");
    expect(say(s, "send the jolly boat for the soldiers")).toMatch(/jolly boat.*nine at a time/s);
    const said = until(s, () => ferryLeft(w) === 0, 90);
    expect(said).toMatch(/Nine of them up the side/);
    expect(said).toMatch(/That's the last of them, sir: thirty aboard/);
    expect(f.aboard).toBe(30);
    expect(onBeach(w)).toBe(0);
  }, 120_000);

  it("ordered to the bar with the pilot, brings her load to the ship first, and then goes", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "send the jolly boat for the soldiers");
    until(s, () => (soldiersOf(w)!.ferried!.jolly?.load ?? 0) > 0, 30);
    expect(say(s, "send the jolly boat to the bar with a lantern")).toMatch(/as soon as she has put her soldiers aboard/);
    until(s, () => !!w.channel!.guide, 30);
    expect(ferryLeft(w)).toBe(171);
    expect(w.channel!.guide).toMatchObject({ want: "lie" });
    expect(soldiersOf(w)!.ferried!.jolly).toBeUndefined();
    // She has one errand, the last one ordered: called off the bar for it, she comes back first (boat-errand.ts).
    expect(say(s, "send the jolly boat for the soldiers")).toMatch(/come back to us, and she'll go in for the soldiers/);
  }, 120_000);
});

describe("what the officers say of it", () => {
  // Asked every minute from 18:44 to 18:49, each time after a yes (the evening played on the page, 2026-12-28).
  it("the jolly boat ordered to the bar once her soldiers are out of her, the master does not ask for her again", () => {
    const s = inPool(at(18, 50)), w = s.clock.world;
    say(s, "send the jolly boat for the soldiers"); until(s, () => (soldiersOf(w)!.ferried!.jolly?.load ?? 0) > 0, 30);
    w.t = Math.max(w.t, at(19, 0));
    expect(pilotChecksOf(w).map((f) => f.kind)).toContain("jolly-offered");
    say(s, "send the jolly boat to the bar with a lantern");
    expect(w.channel!.guide).toBeUndefined();
    expect(pilotChecksOf(w).map((f) => f.kind)).not.toContain("jolly-offered");
  }, 120_000);
  const master = (w: World) => pilotChecksOf(w).find((f) => f.kind === "jolly-offered");
  it("the evening's work is the soldiers once the four are ashore, then the way out", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "wait 6");
    expect(channelStep(w)).toMatchObject({ aim: expect.stringMatching(/royalists.*a hundred and twenty.*water on the bar/s), remind: expect.stringMatching(/bring off the soldiers; send the jolly boat for the soldiers/) });
    say(s, "bring off the soldiers");
    expect(channelStep(w)!.aim).toMatch(/a hundred and twenty to come/);
    expect(channelStep(w)!.remind).toBeUndefined();
    soldiersOf(w)!.ferried!.held = "told"; delete soldiersOf(w)!.ferried!.boat;
    expect(channelStep(w)!.aim).toMatch(/Take her out by the channel/);
  });
  it("the master does not ask for the jolly boat for the pilot while there is time for her at the beach, and then he does", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "wait 6");
    expect(master(w)).toBeUndefined();
    w.t = at(19, 2);
    expect(master(w)).toBeDefined();
  });
  it("asked how the passengers are, or how many are to come, he gives the count", () => {
    const s = inPool();
    expect(say(s, "how many soldiers are left?")).toMatch(/a hundred and twenty of the royalists/i);
  });
  it("the written order asks for them, and d'Auvergne says what will never be recorded", () => {
    const o = start().levelOrders!, all = [...o.lines, ...o.notes!.map((n) => n.text)].join("\n");
    expect(all).toMatch(/a hundred and twenty/);
    expect(all).toMatch(/keel/);
    expect(all).toMatch(/ever be reported or recorded/);
    expect(all).not.toMatch(/swamped/);
  });
});

describe("the soldiers aboard as the deck sees them", () => {
  it("are in the captain's frame once they have been counted up the side, and not before", () => {
    const w = pilotsLevel(1);
    expect(captainFrame(w).own.brought).toBeUndefined();
    soldiersOf(w)!.ferried!.aboard = 22;
    expect(captainFrame(w).own.brought).toBe(22);
  });
});

describe("the soldiers in the god view", () => {
  it("are told with the cutter's errand: in her, aboard and on the beach, all of them", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "take off the soldiers");
    const seen = () => snapshot(w).ships.map((x) => x.errand?.ferry).find((f) => f);
    until(s, () => (seen()?.inBoat ?? 0) > 0, 40);
    const f = seen()!;
    expect(f.inBoat).toBe(13);
    expect(f.inBoat + f.aboard + f.beach + (f.jolly?.load ?? 0)).toBe(FOUND.count);
    expect(f.hurt).toEqual({ inBoat: 13, aboard: 0, beach: 107 }); // as it is, though nobody aboard the ship knows it yet
  });
});

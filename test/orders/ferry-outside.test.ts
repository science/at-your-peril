/**
 * The safe way on the landing night (docs/design/mission-2-finished.md, M2; T258; the user, 2026-12-28): the ship anchored outside the sands, and the boats sent
 * in from there. They bring back a load of the royalists, and no more (the user: "only one boatload", about twenty): M. de Kergoat brings down to the open sand as many as
 * two boats hold, and keeps the rest in the wood until there is a ship in the pool. What ends it is the water (T277, ferry-water.test.ts): by half past seven
 * there is too little for a boat to come to that beach, so that from here there is one trip.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { channelStage } from "../../src/orders/channel.ts";
import { ferryLeft, onBeach, soldiersOf, tooLateFor } from "../../src/orders/ferry.ts";
import { lastSeenLantern } from "../../src/orders/lanterns.ts";
import { tripsFor } from "../../src/orders/trips.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { tripsAnswer } from "../../src/present/boat-answers.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** At anchor outside the bar with her lights out; the four landed and met already, or still aboard. */
function outside(t: number, { landed = true, along = -2350, off = 0 } = {}): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  if (landed) { Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove"; }
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  say(s, "let go the anchor");
  return s;
}
const until = (s: Session, done: (w: World) => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(s.clock.world); i++) said += `\n${say(s, "wait 1")}`; return said; };
const aboard = (w: World) => soldiersOf(w)!.ferried!.aboard;

describe("from outside the sands", () => {
  it("both boats bring off a load, and then there is no water to come to the beach by", () => {
    const s = outside(at(18, 20)), w = s.clock.world;
    say(s, "send both boats for the soldiers");
    const said = until(s, (x) => x.t > at(20, 30) && !ferryLeft(x), 180);
    expect(aboard(w)).toBeGreaterThanOrEqual(13); expect(aboard(w)).toBeLessThanOrEqual(38);
    expect(onBeach(w)).toBe(0); expect(ferryLeft(w)).toBe(0);
    // Neither boat is sent to an empty beach.
    expect(said).not.toMatch(/brought nobody/);
    expect(said).toMatch(/too little water now to bring a boat in/);
    expect(channelStep(w)!.remind ?? "").not.toMatch(/bring off the soldiers|send the/);
  }, 120_000);

  it("ordered when she could not be there with the water, the first lieutenant says so", () => {
    expect(say(outside(at(19, 0)), "bring off the soldiers")).toMatch(/not be there in time.*By half past seven in the evening the water will have left that beach/);
    const s = outside(at(19, 40)); say(s, "wait 1");
    expect(say(s, "bring off the soldiers")).toMatch(/must be left.*too little water/);
    expect(soldiersOf(s.clock.world)!.ferried!.boat).toBeUndefined();
  });

  it("the trips there is time for are counted till the water leaves the beach", () => {
    const t = tripsFor(outside(at(18, 20)).clock.world)!;
    expect(t.boats[0]).toMatchObject({ holds: 13, trips: expect.any(Number) as number });
    expect(t.boats.map((b) => b.trips)).toEqual([1, 1]);
    expect(tripsAnswer(outside(at(18, 20)).clock.world)).toMatch(/no water for a boat to come to them after .*half past seven/);
  });

  it("with their light showing, the first lieutenant puts the boats to the captain, and what they can do", () => {
    const s = outside(at(17, 25), { landed: false }), w = s.clock.world; until(s, (x) => !!lastSeenLantern(x) || x.t > at(17, 45), 25);
    const { remind } = channelStep(w)!;
    expect(remind).not.toMatch(/can't come off without the ship/);
    expect(remind).toMatch(/water for this trip, and for no other/); expect(remind).not.toMatch(/tomorrow|\bnine\b/);
  });

  it("the four landed, he asks for the boats to go for the soldiers while there is time, and then to stand out", () => {
    expect(channelStep(outside(at(18, 20)).clock.world)!.remind).toMatch(/soldiers.*Shall we send.*\(send the cutter and the jolly boat for the soldiers/s);
    expect(channelStep(outside(at(20, 50)).clock.world)!.remind).toMatch(/stand out/);
  });
});

describe("on the falling tide", () => {
  // The cutter took the flat sand to load, the ebb left her there, and her crew hauled her half a mile after it: back at eighteen minutes past eleven, or at half past two,
  // and the ship waiting for her (played by a captain who does as he is told, 2026-12-28).
  it.each([[18, 0], [18, 20], [18, 35]])("sent at %i.%i, she is kept afloat as she loads, and is back within the time he gave for it", (h, m) => {
    const s = outside(at(h, m)), w = s.clock.world; say(s, "wait 1"); say(s, "send both boats for the soldiers");
    let dry = false; for (let i = 0; i < 110 && aboard(w) < 22; i++) { say(s, "wait 1"); dry ||= w.ships.slice(1).some((v) => boatOfficerOf(v)?.landing?.dry !== undefined); }
    expect(dry).toBe(false); expect(aboard(w)).toBe(22); expect(w.t).toBeLessThan(at(h, m) + 100 * 60);
  }, 120_000);
  // Both rowed across the banks: the cutter came off along the cove's own line, 200 yards wide of the channel, with sixteen men in her, over sand eight feet clear of the water (2026-12-28).
  it("both boats keep to the channel, with water under them all the way in and all the way out", () => {
    const s = outside(at(18, 20), { off: -350 }), w = s.clock.world; say(s, "wait 1"); say(s, "send both boats for the soldiers");
    const least = { cutter: 9, jolly: 9 }; let wide = 0;
    for (let i = 0; i < 220 && aboard(w) < 22; i++) {
      say(s, "wait 0.5");
      const c = w.ships.find((v) => v.id === "first-cutter"), l = c && boatOfficerOf(c)?.landing, j = soldiersOf(w)!.ferried!.jolly;
      for (const p of [l?.stage === "standing-out" ? c!.ship : null, j && (j.stage === "in" || j.stage === "out") ? j : null]) { const b = p && byTheLine(p); if (b && b.along > -1700 && b.along < -600) wide = Math.max(wide, Math.abs(b.off)); }
      if (c && l?.stage === "standing-out") least.cutter = Math.min(least.cutter, depthAt(w, c.ship));
      if (j && (j.stage === "in" || j.stage === "out")) least.jolly = Math.min(least.jolly, depthAt(w, j));
    }
    expect(aboard(w)).toBe(22); expect(least.cutter).toBeGreaterThan(0.6); expect(least.jolly).toBeGreaterThan(0.45); expect(wide).toBeLessThan(60);
  }, 120_000);
  it("she is not sent in when the water would have left the beach before she was there, and he says so", () => {
    const s = outside(at(19, 0)), w = s.clock.world; say(s, "wait 1");
    expect(say(s, "send the cutter for the soldiers")).toMatch(/water will have left/); expect(soldiersOf(w)!.ferried!.boat).toBeUndefined();
    expect(tripsFor(w)!.boats.every((b) => b.trips === 0)).toBe(true);
    expect(tripsAnswer(w)).toMatch(/no water for a boat.*not be there in time/);
    expect(channelStep(w)!.remind ?? "").not.toMatch(/send (?:both|the)/);
  });
  it("under orders for the soldiers when she comes back too late for the water, the cutter is kept alongside, and he says why", () => {
    const s = outside(at(19, 27)), w = s.clock.world, f = soldiersOf(w)!.ferried!; say(s, "hoist out the cutter"); until(s, (x) => x.ships.some((v) => v.id === "first-cutter") && !ours(x).boats.work, 20);
    f.boat = "first-cutter"; ours(w).boats.landAfter = { boat: "first-cutter", how: "take-off", party: soldiersOf(w)!.id, place: "cove" };
    const said = say(s, "wait 1"); expect(said).toMatch(/Mr Lisle can't go in for them again, sir: there's too little water.*kept the cutter alongside/); expect(f.boat).toBeUndefined();
    expect(boatOfficerOf(w.ships.find((v) => v.id === "first-cutter")!)).toBeFalsy();
  });
  it("with the water gone and a boat still out, he waits for her, and speaks no more of the beach", () => {
    const s = outside(at(19, 10)), w = s.clock.world, f = soldiersOf(w)!.ferried!; f.jolly = { stage: "out", x: 0, y: 1200, load: 6 };
    expect(channelStep(w)!.aim).toMatch(/no water for another after it/);
    f.left = true; expect(channelStep(w)!.aim).toMatch(/last of the royalists.*Wait for/); expect(channelStep(w)!.aim).not.toMatch(/no water for another/);
  });
});

describe("how many come down", () => {
  it("anchored in the mouth of the channel, to seaward of the bar, she is outside for them too, and no bar is to shut on her", () => {
    const s = outside(at(19, 0), { along: -1900 }), w = s.clock.world; say(s, "wait 1"); expect(channelStage(w)).toBe("line"); expect(onBeach(w)).toBe(22);
    expect(tooLateFor(w, soldiersOf(w)!, "first-cutter")).toBe(false); expect(tripsFor(w)!.by).toBeUndefined();
  });
  it("to a ship outside, as many as her two boats hold; with an hour and a half in hand still no more come off, and he says where the rest are", () => {
    const s = outside(at(18, 0)), w = s.clock.world; say(s, "wait 1"); expect(onBeach(w)).toBe(22); expect(ferryLeft(w)).toBe(22);
    expect(say(s, "send both boats for the soldiers")).toMatch(/thirteen of them.*rest.*wood/s);
    const said = until(s, (x) => aboard(x) >= 22 && !soldiersOf(x)!.ferried!.jolly, 170);
    expect(aboard(w)).toBe(22); expect(w.t).toBeLessThan(at(20, 45)); expect(said).toMatch(/other hundred and fifty-eight in the wood, ninety-eight of them hurt/); expect(said).not.toMatch(/last of them, sir|away again/);
    expect(soldiersOf(w)!.where).toBe("ashore"); expect(soldiersOf(w)!.ferried!.boat).toBeUndefined();
    // Nobody sends for more, and nothing more is said of it as the night goes on.
    expect(channelStep(w)!.remind).toMatch(/stand out/); expect(tripsAnswer(w)).toMatch(/^None, sir/); expect(say(s, "bring off the soldiers")).toMatch(/must be left/);
    expect(until(s, (x) => x.t > at(21, 2), 200)).not.toMatch(/soldiers|waist/);
  }, 120_000);
  it("to a ship in the pool, all of them; and they stay down for her when she has gone out over the bar", () => {
    const s = outside(at(17, 30), { along: 0 }), w = s.clock.world; say(s, "wait 1"); expect(onBeach(w)).toBe(120);
    Object.assign(ours(w).ship, onTheLine(-2350, 0)); say(s, "wait 1"); expect(onBeach(w)).toBe(120);
  });
  it("those who came off on the night before are not counted among them", () => {
    const s = outside(at(18, 0)), w = s.clock.world; soldiersOf(w)!.ferried!.aboard = 16; say(s, "wait 1"); expect(onBeach(w)).toBe(22); expect(ferryLeft(w)).toBe(22);
  });
  it("asked before the four are landed, he counts on no more than a load from outside", () => { expect(tripsAnswer(outside(at(17, 35), { landed: false }).clock.world)).toMatch(/twenty-two men, at the most/); });
});

describe("standing out from there", () => {
  /** The service ended by the four's landing, as it is once the cutter is back from it. */
  const done = (t: number) => { const s = outside(t); say(s, "wait 6"); s.clock.world.service!.ended = "landed"; return s; };
  it("with the jolly boat still to come, he asks whether to leave her and the men in her", () => {
    const s = done(at(19, 5)), w = s.clock.world, f = soldiersOf(w)!.ferried!;
    f.jolly = { stage: "out", x: 0, y: 1200, load: 6 };
    expect(say(s, "stand out to sea")).toMatch(/jolly boat.*six of the soldiers.*Shall we leave her\?/s); expect(s.dayEnded).toBeFalsy();
    expect(say(s, "stand out to sea")).toMatch(/The night is over/);
  });
  it("asked for the next thing, he puts the soldiers on the beach before he says that the work is done", () => {
    const said = say(done(at(18, 20)), "next"); expect(said).toMatch(/Shall we send for them/); expect(said).not.toMatch(/nothing here to wait for/);
    expect(say(done(at(20, 50)), "next")).toMatch(/nothing here to wait for/);
  });
  it("he sends for a load, and does not speak of having them all", () => {
    const s = done(at(18, 20)), said = say(s, "send both boats for the soldiers");
    expect(said).not.toMatch(/till we have them all|for the pilot/); expect(said).toMatch(/thirteen of them/);
  });
  it("those left are named without a slip", () => {
    const s = done(at(20, 50)); soldiersOf(s.clock.world)!.ferried!.aboard = 16;
    expect(say(s, "stand out to sea")).toMatch(/the names of the hundred and four who are/);
  });
});

describe("in the pool", () => {
  it("shut in by the tide, no boat is sent after the water has gone from the beach", () => {
    const s = outside(at(19, 45), { along: 0 }), w = s.clock.world;
    say(s, "bring off the soldiers"); until(s, (x) => x.t > at(20, 30), 60);
    expect(aboard(w)).toBe(0); expect(ferryLeft(w)).toBe(0);
  }, 120_000);
});

/** The ship carried abreast of the bar by the tide, a mile to one side of the channel (played on the page, 2026-12-29): the jolly boat came up to her, turned back for the channel's line, and so to and fro from half past eight till eleven with six men in her. */
it.each([[-1700, -1500], [-1300, 1600], [-1850, 1400]])("the jolly boat comes to a ship set up abreast of the bar (%i m along, %i off the line)", (along, off) => {
  const s = outside(at(19, 20)), w = s.clock.world, f = soldiersOf(w)!.ferried!, me = ours(w).ship;
  f.jolly = { stage: "out", ...onTheLine(-1900, off / 2), load: 6, then: "home" };
  const run = (n: number) => { for (let i = 0; i < n && f.jolly; i++) { Object.assign(me, onTheLine(along, off), { u: 0, v: 0 }); say(s, "wait 1"); } };
  run(35);
  expect(f.jolly).toBeUndefined(); expect(f.aboard).toBe(6);
});

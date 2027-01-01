/**
 * The smart way on the landing night (the user, 2026-12-28; docs/design/the-pilots-channel.md, "The smart way"): the last load is fetched while the ship goes out by the
 * channel, and the boats meet her outside the bar. It is the captain's to find: nobody puts it to him, and told of it they carry it out.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { boatOfficerOf, wayRound } from "../../src/orders/boat-officer.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { outsideTheBar } from "../../src/orders/channel.ts";
import { sternLanterns } from "../../src/orders/stern-lanterns.ts";
import { sandChecks } from "../../src/orders/channel-sand.ts";
import { ferryLeft, soldiersOf } from "../../src/orders/ferry.ts";
import type { Directive } from "../../src/orders/directive.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { keptGame, keptWorld } from "../support/kept.ts";
import { untilOr as until } from "../support/pool.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const aboard = (w: World) => soldiersOf(w)!.ferried!.aboard;

/** At anchor in the pool with her head turned out, darkened, the four ashore, and the soldiers down on the beach. */
function inPool(t: number, autoPause: "off" | "normal" = "off"): Session {
  const w = start(), me = ours(w), out = PILOTS_LINE + 180;
  Object.assign(me.ship, onTheLine(0, 0), { heading: out, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: out };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  soldiersOf(w)!.place = "cove";
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause });
  say(s, "let go the anchor"); say(s, "out sweeps"); say(s, "steer north by west");
  return s;
}
/** The first load up the side, and the cutter kept alongside for the tide. */
const held = keptGame(() => inPool(at(18, 2)), (s) => { say(s, "bring off the soldiers"); return until(s, (w) => soldiersOf(w)!.ferried!.held === "told", 60); });

/** Both boats gone in again for a load, the light going. */
const away = keptGame(() => inPool(at(18, 2)), (s) => { say(s, "send both boats for the soldiers"); say(s, "wait 6"); return ""; });

describe("told in plain words", () => {
  const kinds = (line: string) => { const r = interpretOffline(line, contextFor(held().s.clock.world)).reply, out: string[] = []; if (r.kind !== "directive") return r.kind; for (let d: Directive | undefined = r.directive; d; d = d.then) out.push(d.intent.kind === "anchor" ? d.intent.what : d.intent.kind); return out; };
  for (const line of ["have the boats meet us outside", "meet the boats outside the bar", "we'll pick them up outside the sands", "tell the boats to join us in deeper water", "the boats can meet us out past the bar", "tell the cutter to follow us out", "tell the boats to come out to us"]) {
    it(line, () => expect(kinds(line)).toEqual(["meet-outside"]));
  }
  for (const line of ["send both boats back for one more load and meet them outside the bar", "send the boats in for another load, we'll meet them outside", "have the boats fetch one more load and join us outside",
    "send the two boats back for one more load, and meet those boats out in the deeper water"]) {
    it(line, () => expect(kinds(line)).toEqual(["meet-outside", "take-off", "take-off"]));
  }
  it("with the anchor, all in one line", () => {
    expect(kinds("send both boats for the soldiers, then weigh anchor and meet the boats outside")).toEqual(["meet-outside", "take-off", "take-off", "weigh"]);
    // The user's own words, 2026-12-28.
    expect(kinds("weigh anchor and head out of the channel while sending the two boats back for one more load, and meet those boats out in the deeper water")).toEqual(["meet-outside", "take-off", "take-off", "weigh"]);
    expect(kinds("weigh anchor and go out while the boats fetch another load")).toEqual(["meet-outside", "take-off", "take-off", "weigh"]);
  });
  it("is understood before there is anybody to fetch, and answered so", () => {
    const early = createSession(start(), { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    expect(say(early, "have the boats meet us outside")).toContain("The soldiers aren't down on the beach yet, sir: till they are, there's nobody for the boats to bring out to us.");
  });
  // The user's own words with both boats away, 2026-12-29: "We've no signal to the cutter for that, sir."
  for (const line of ["Signal the cutter and jolly boat to meet us in open water", "hail the cutter to meet us in open water", "signal both boats to meet us outside the bar", "signal to the boats to join us at sea",
    "make a signal to the cutter to come out to us over the bar", "ask the boats to find us in open water", "the cutter and the jolly boat are to meet us outside", "tell the jolly boat and the cutter that we'll meet them outside", "let the boats know we'll meet them in open water"]) {
    it(`${line}: with the boats away`, () => { const { s } = away(), r = interpretOffline(line, contextFor(s.clock.world)).reply; expect(r.kind === "directive" && [r.directive.intent.kind, r.directive.then]).toEqual(["meet-outside", undefined]); });
  }
  it("and other lines about the boats and the bar are read as they were", () => {
    expect(kinds("send both boats for the soldiers")).toEqual(["take-off", "take-off"]);
    expect(kinds("recall the cutter")).not.toContain("meet-outside");
    expect(kinds("anchor outside the sands")).not.toContain("meet-outside");
    expect(kinds("weigh anchor and steer north by west")).toEqual(["weigh", "steer"]);
    expect(kinds("have the jolly boat lead us out")).toEqual(["guide"]);
  });
});

/** A night play, 2027-01-01: with the four ashore these were carried out, and the guide gives the first as a question by which nothing is done. */
describe("asked whether they can, with the four ashore", () => {
  it.each(["can the boats meet us outside?", "can the launch meet us outside?", "could the cutter and the launch meet us outside the bar?", "shall the boats meet us outside?", "should the boats meet us outside the sands?", "could we meet the boats outside?",
    "can we pick the boats up outside the bar?", "shall we have the boats meet us outside?", "may the jolly boat join us outside?", "would the boats be able to find us outside?", "can the boats fetch one more load and meet us outside?", "is it possible for the boats to meet us outside?",
    "can they follow us out?", "could we go out and have the boats meet us outside?"])("%s is a question, and nothing is done", (line) => {
    const { s } = away(), w = s.clock.world;
    expect(say(s, line)).toMatch(/They can, sir.*\(have the boats meet us outside\)/s);
    expect(soldiersOf(w)!.ferried!.outside).toBeFalsy(); expect(sternLanterns(w)).toBe(false);
  });
  it.each(["can you have the boats meet us outside?", "will you tell the boats to meet us outside?", "the boats can meet us outside", "have the launch meet us outside"])("%s is the order", (line) => {
    const { s } = away(); say(s, line); expect(soldiersOf(s.clock.world)!.ferried!.outside).toBe(true);
  });
});

describe("the boats told to come out to her", () => {
  it("nobody has put it to him; told, they say what it risks, and the tide is not argued", () => {
    const { s, played } = held();
    expect(played).not.toMatch(/meet (?:us|her|them) outside|over the bar to us/);
    expect(say(s, "what do I do now?")).not.toMatch(/outside/);
    const told = say(s, "send both boats for one more load and meet them outside the bar");
    expect(told).toMatch(/dark/); expect(told).toMatch(/no light/);
    expect(told).toMatch(/thirteen/); expect(told).toMatch(/nine/);
    expect(told).not.toMatch(/ask you again|I don't understand|bar shuts/);
    expect(boatOfficerOf(boatVessel(s.clock.world, "first-cutter"))?.duty).toBe("landing");
    expect(say(s, "weigh anchor")).not.toMatch(/not back yet|belay weighing/);
  });
  it("it is time to weigh with a boat at the beach, if she is to meet them; and else nothing is said of it", () => {
    const { s } = held(), w = s.clock.world;
    say(s, "send the cutter for the soldiers"); say(s, "wait 1"); w.t = at(18, 40);
    const weighs = () => sandChecks(w).some((x) => x.kind === "time-to-weigh");
    expect(weighs()).toBe(false);
    say(s, "have the boats meet us outside");
    expect(weighs()).toBe(true);
    expect(channelStep(w)!.remind).toMatch(/weigh anchor/);
  });
  it("away when it is ordered, they are told by two lanterns over the stern, which are for them to find her by", () => {
    const { s } = away(), w = s.clock.world;
    const told = say(s, "Signal the cutter and jolly boat to meet us in open water");
    expect(told).toMatch(/two lanterns over the stern/); expect(told).toMatch(/hooded to seaward/); expect(told).toMatch(/find us by/);
    expect(told).not.toMatch(/don't know of it|no signal/);
    expect(soldiersOf(w)!.ferried!.outside).toBe(true);
    expect(sternLanterns(w)).toBe(true);
    expect(say(s, "darken ship")).toMatch(/but for the two lanterns/);
  });
  it("alongside, their officers are told, and the lanterns are for when they are away in the dark", () => {
    const { s } = held(), w = s.clock.world, told = say(s, "have the boats meet us outside");
    expect(told).toMatch(/tell/i); expect(told).toMatch(/two lanterns over the stern/);
    expect(sternLanterns(w)).toBe(false);
    say(s, "send the cutter for the soldiers"); say(s, "wait 2");
    expect(sternLanterns(w)).toBe(true);
  });
  it("by daylight they are told as they come alongside, or by the lanterns after dark", () => {
    const s = inPool(at(16, 18)), w = s.clock.world;
    say(s, "send both boats for the soldiers"); say(s, "wait 9");
    const told = say(s, "have the boats meet us outside");
    expect(told).toMatch(/as (?:they come|each comes) alongside/); expect(told).toMatch(/after dark/i);
    expect(sternLanterns(w)).toBe(false);
  });
  it("in the pool yet when they come back, she sends them in again without asking", () => {
    const { s } = held(), w = s.clock.world, n = aboard(w);
    say(s, "send the cutter for one more load and meet her outside");
    const said = until(s, (x) => aboard(x) > n, 40);
    expect(said).toMatch(/The cutter's away again/); expect(said).not.toMatch(/kept her alongside/);
  });
});

/** Going out by the channel under her topsails, the cutter astern with a load. */
function goingOut(along: number): Session {
  const { s } = held(), w = s.clock.world, me = ours(w), out = PILOTS_LINE + 180;
  say(s, "send the cutter for the soldiers");
  until(s, () => boatOfficerOf(boatVessel(w, "first-cutter"))?.duty === "returning", 40);
  me.anchors = []; delete me.crew.moored; w.officers.inquiry = null;
  Object.assign(me.ship, onTheLine(along, 0), { heading: out, u: 2.2, v: 0, r: 0 });
  me.crew.helm.order = { kind: "course", heading: out };
  return s;
}
const asksToHeaveTo = (w: World) => { stepWorld(w); return w.officers.findings.filter((x) => x.proposal?.kind === "heave-to").map((x) => x.kind); };

describe("going out with a boat still in", () => {
  it("nobody asks to heave to for her in the channel, where there is no room for it", () => {
    for (const along of [-300, -900, -1500, -1900]) expect(asksToHeaveTo(goingOut(along).clock.world), String(along)).toEqual([]);
  });
  it("outside it, told to meet her there, they have her two lanterns to steer by", () => {
    const s = goingOut(-2520), w = s.clock.world, asked = () => { stepWorld(w); return sandChecks(w).find((x) => x.kind === "boats-to-come")!; };
    expect(asked().facts).not.toHaveProperty("lanterns");
    soldiersOf(w)!.ferried!.outside = true;
    const f = asked().facts!;
    expect(f.lanterns).toBe("yes");
    const words = (facts: Record<string, string>) => inquiryWords({ kind: "boats-to-come", facts, proposal: null }, w);
    expect(words({ ...f, unseen: "yes" })).toMatch(/two lanterns to steer by/);
    expect(words({ ...f, unseen: "yes" })).not.toMatch(/miss us/);
  });
  it("and outside it the first lieutenant does", () => {
    const s = goingOut(-2520), w = s.clock.world;
    expect(asksToHeaveTo(w).length).toBeGreaterThan(0);
    expect(channelStep(w)!.remind).toMatch(/heave to/);
  });
});

/** In the pool with the first load aboard, the jolly boat gone down to the bar with her light, and the clock stopping for whatever is to be answered. */
const lit = keptGame(() => inPool(at(18, 2), "normal"), (s) => { say(s, "send the jolly boat to the bar with a lantern"); say(s, "bring off the soldiers"); return until(s, (w) => soldiersOf(w)!.ferried!.held === "told", 60); });
/** Running out under her topsails with the jolly boat left behind her at the bar, one of the mates in her. */
function pastTheBar(along: number): Session {
  const { s } = lit(), w = s.clock.world, me = ours(w), out = PILOTS_LINE + 180;
  until(s, () => w.channel!.guide?.stage === "lying", 45);
  say(s, "recall the cutter"); me.anchors = []; delete me.crew.moored; w.officers.inquiry = null;
  Object.assign(me.ship, onTheLine(along, 0), { heading: out, u: 2.5, v: 0, r: 0 });
  me.crew.helm.order = { kind: "course", heading: out }; say(s, "set the topsails"); w.officers.inquiry = null;
  return s;
}
// Seed 2, both boats from the first (2026-12-28): the ship swung to her anchor outside, the way straight to her looked clear for a moment, and the cutter left the channel and went
// round and round in the pool with thirteen men in her till the ebb left her dry.
describe("a boat coming out to a ship that lies outside the sands", () => {
  it("keeps to the pilot's channel till she is over the bar, however the ship swings", () => {
    const s = goingOut(-2280), w = s.clock.world, cutter = boatVessel(w, "first-cutter")!, o = boatOfficerOf(cutter)!, wrong: string[] = [];
    // Where she was, hour by hour of that ebb, and where the ship lay as she swung.
    for (const t of [at(19, 47), at(19, 53), at(20, 3), at(20, 23)]) for (const [along, off] of [[150, -34], [51, 68], [34, 95], [-300, 0], [-1400, 10]] as const) for (const ship of [onTheLine(-2280, -142), onTheLine(-2397, -107), onTheLine(-2345, -110)]) {
      w.t = t; delete o.round; Object.assign(cutter.ship, onTheLine(along, off));
      const to = wayRound(w, cutter, o, ship), next = to && byTheLine(to);
      if (!next || Math.abs(next.off) > 5 || next.along >= along || next.along < along - 200) wrong.push(`${along} ${off} at ${t}: ${JSON.stringify(next)}`);
    }
    expect(wrong).toEqual([]);
  });
});

// She ran on ten minutes past the bar at seed 3, for it was said only to a captain who asked; the cutter missed her in the dark, and the night was worth half as many men (2026-12-28).
describe("clear of the sands with a boat of ours still to come", () => {
  it("the first lieutenant says so of himself, the clock stopping for it, and a yes has her lie to", () => {
    const s = pastTheBar(-2060), w = s.clock.world; say(s, "in sweeps"); let said = ""; for (let i = 0; i < 6 && w.officers.inquiry?.kind !== "boats-to-come"; i++) said += say(s, "next 20");
    expect(said).toMatch(/well clear of the sands by now, sir, and the jolly boat.*Shall we heave to for her\?/s);
    expect(byTheLine(ours(w).ship).along).toBeLessThan(-2470); expect(byTheLine(ours(w).ship).along).toBeGreaterThan(-2700);
    say(s, "yes"); expect(ours(w).crew.manoeuvre?.kind).toBe("heave-to");
  });
  it("he says it once, and not among the sands, nor with every boat in", () => {
    const asks = (w: World) => sandChecks(w).filter((f) => f.kind === "boats-to-come").length;
    const s = pastTheBar(-1900), w = s.clock.world; expect(asks(w)).toBe(0);
    Object.assign(ours(w).ship, onTheLine(-2200, 0)); expect(asks(w)).toBe(0); // out, and nobody can be sure of it from the deck
    Object.assign(ours(w).ship, onTheLine(-2480, 0)); expect(asks(w)).toBe(1);
    const said = say(s, "wait 1") + say(s, "no") + say(s, "wait 8"); expect(said.match(/clear of the sands by now, sir, and/g)).toHaveLength(1);
    w.channel!.guide!.stage = "alongside"; delete soldiersOf(w)!.ferried!.jolly; for (const v of w.ships.slice(1)) if (v.officer?.kind === "boat") delete v.officer;
    expect(asks(w)).toBe(0);
  });
});

/** What follows by a captain who does what his officers say, till `done`. */
function played(first: string[], done: (w: World) => boolean): { w: World; said: string } {
  const { s } = lit(), w = s.clock.world, all: string[] = []; let told = "";
  const does = (l: string) => { const t = say(s, l); all.push(t); return t; };
  for (const l of first) does(l);
  for (let i = 0; i < 200 && !s.dayEnded && !done(w); i++) {
    if (w.officers.inquiry) { does("yes"); continue; }
    const order = [...does("what do I do now?").matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split("; ")[0];
    if (order && order !== told && order !== "next") { told = order; does(order); } else { told = ""; does("next 5"); }
  }
  return { w, said: all.join("\n") };
}
describe("played from the pool", () => {
  // Whole nights, four of them each way: scripts/channel-smart-way.ts, and the figures in the-pilots-channel.md. It is won here: a load up the side outside, and the boat away again.
  it("the ship out over the bar, she has a load more than by weighing first, and there is no water by then to go in for another", () => {
    const smart = played(["send the cutter for one more load and meet her outside the bar", "weigh anchor"], (w) => aboard(w) >= 26), t = smart.w.t;
    expect(aboard(smart.w)).toBe(26); expect(outsideTheBar(smart.w)).toBe(true); expect(ours(smart.w).ship.aground).toBeFalsy();
    expect(boatOfficerOf(boatVessel(smart.w, "first-cutter"))?.duty).not.toBe("landing"); expect(smart.said.match(/waist/g)).toHaveLength(1);
    expect(smart.said).not.toMatch(/taken the ground|got no nearer|run down to her/);
    const told = played(["weigh anchor"], (w) => w.t >= t);
    expect(aboard(told.w)).toBe(13);
  });
});

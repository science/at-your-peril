/**
 * Three questions of a captain who talks in whole sentences, on mission 2's landing night (docs/review/mission-2-rehearsal.md, "Left"): what is to be done if she is at the bar
 * before the water, whether the men on the beach can be got off yet, and where the pilot would put his pool. Each is answered from what is known on deck, and is true of the hour.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { layOffEntry, layOffPool, markPool, POOL_ANGLE } from "../../src/orders/channel-entry.ts";
import { barWater } from "../../src/orders/channel.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { numberWords } from "../../src/core/words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
/** So far along the line (m): under way standing in, or at her anchor; the four and the soldiers aboard or ashore. */
function put(along: number, t: number, { moored = false, landed = false, heading = PILOTS_LINE, off = 0 } = {}): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading: moored ? PILOTS_LINE + 90 : heading, u: moored ? 0 : 2, v: 0, r: 0 });
  w.t = t; delete w.reckoned; delete w.channel!.planning; layOffEntry(w);
  if (moored) { for (const sail of Object.values(me.ship.sails)) sail.stage = "furled"; me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 }; me.lights = "darkened"; }
  if (landed) { Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove"; }
  const s = session(w);
  if (moored) { say(s, "let go the anchor"); say(s, "wait 2"); }
  return s;
}
const read = (line: string) => { const r = interpretOffline(line, contextFor(start())).reply; return r.kind === "directive" ? r.directive.intent : r.kind; };

const WATER = "What's the plan if I get there before there's enough water?", MEN = "Is there truly no way to get those poor devils off?", WHERE = "Where would you put this pool? Mark it for me.";

describe("read", () => {
  it.each([WATER, "What do we do if we get there too early?", "what if we're too early for the bar?", "What happens if we arrive before the tide?", "And if there isn't enough water when we get there?", "what if there's no water on the bar when we get there?",
    "How long would we have to wait outside?", "What if the bar's still shut when we get there, pilot?", "Renouf, what do you suggest if the tide's not in when we arrive?", "what happens if the bar is dry when we reach it?"])("%s", (l) => expect(read(l)).toEqual({ kind: "ask", about: "tide", of: "early" }));
  it.each([MEN, "Is there no way to save them?", "Can't we do anything for those men?", "can we still get the soldiers off?", "is there any way to get the rest of them off?", "Is there nothing we can do for the soldiers?", "Do we have to leave them there?", "what about the men on the beach?",
    "can nothing be done for them?", "Isn't there some way to bring those men off?", "How can we get the rest of them off?", "Is there no other way of getting them off?", "Must we leave those poor fellows behind?"])("%s", (l) => expect(read(l)).toEqual({ kind: "ask", about: "party", of: "way-off" }));
  it.each([WHERE, "Where would you put this pool?", "where would you put the pool on the chart?", "Where on the chart is this pool of yours?", "where should I mark the pool?", "how will I know the pool?", "Renouf, where exactly is this pool?", "Show me where the pool is, on the chart",
    "Pilot, where would you put the pool? Can you mark it on my chart for me?", "How shall we know when we're in the pool?"])("%s", (l) => expect(read(l)).toEqual({ kind: "measure", what: "pool-marks" }));
  it("what was read before is read so still", () => {
    expect(read("where is the pool?")).toEqual({ kind: "measure", what: "pool" });
    expect(read("mark the pool for me")).toMatchObject({ kind: "lay-off", what: "master", part: "pool" });
    expect(read("how do I find the pool?")).toMatchObject({ kind: "lay-off", what: "how", part: "pool" });
    expect(read("is there time to get them all off?")).toEqual({ kind: "ask", about: "party", of: "trips" });
    expect(read("how long can we wait?")).not.toMatchObject({ of: "early" });
    expect(read("is there any way to get them ashore?")).not.toMatchObject({ of: "way-off" });
  });
});

describe("before there is water on the bar", () => {
  it("off the entry: the pilot has her stand off and on, says how long, and till when there is light", () => {
    const said = say(put(-4500, at(15, 5)), WATER);
    expect(said).toMatch(/^Pilot: Then we wait for it outside, Captain\. There's not the water for her on the bar till a quarter to four in the afternoon\. If we stood straight in from here, we'd have about [a-z-]+ minutes to wait\./);
    expect(said).toMatch(/stand off and on: out on the (?:starboard|larboard) tack, full and by, and back again/); expect(said).toMatch(/marks can be made out till a quarter to five/);
  });
  it("the wait is shorter the later it is, and then there is none", () => {
    const wait = (m: number) => /we'd have about ([a-z-]+) minutes/.exec(say(put(-4500, at(14, m)), WATER))?.[1];
    expect(wait(50)).toBeTruthy(); expect(wait(50)).not.toBe(wait(65));
    expect(say(put(-4500, at(15, 32)), WATER)).toMatch(/We'd hardly be before it, Captain\. There's water for her from a quarter to four/);
  });
  it("before the entry is laid off, no time is given for getting to it", () => { const said = say(session(start()), WATER); expect(said).toMatch(/Then we wait for it outside/); expect(said).not.toMatch(/stood straight in/); });
  it("with water there, that she cannot be too early", () => expect(say(put(-3000, at(15, 55)), WATER)).toMatch(/We can't be too early for it now, Captain: there's water for her on the bar, and there will be for about/));
  it("too far off for the light, that it is the light", () => expect(say(put(-9000, at(16, 30)), WATER)).toMatch(/isn't the water that I'm afraid of now, Captain, but the light.*\(anchor outside the sands\)/));
  it("the marks gone, the boats", () => expect(say(put(-3500, at(17, 30)), WATER)).toMatch(/isn't the water now, Captain, but the light\. The marks are gone/));
  it("at anchor outside, she waits there", () => expect(say(put(-3500, at(15, 5), { moored: true }), WATER)).toMatch(/She may lie at her anchor as she does now/));
  it("on the way out, the bar that shuts; and once it has", () => {
    expect(say(put(0, at(18), { moored: true, landed: true }), WATER)).toMatch(/There's water for her on the bar for .* yet, Captain, till .*\. If she came down to it after that she'd not get over/);
    expect(say(put(0, at(19, 15), { moored: true, landed: true }), WATER)).toMatch(/There's no water for her on the bar now, Captain, nor will be till .* in the morning/);
    // The ebb has left her on the floor of the pool by then.
    expect(say(put(0, at(20, 30), { moored: true, landed: true }), WATER)).toMatch(/She's on the ground now, sir, and must float here first\. There's none for her on the bar till .* in the morning/);
  });
  it("standing off as he had her, she is doing right", () => {
    const s = put(-2700, at(15, 0), { heading: PILOTS_LINE + 180 }), first = say(s, WATER), tack = /full and by on the (\w+) tack/.exec(first)?.[1] ?? /out on the (\w+) tack/.exec(first)![1];
    say(s, `full and by on the ${tack} tack`); say(s, "wait 4"); expect(say(s, WATER)).toMatch(/She's doing right as she goes/);
  });
});

describe("the men on the beach", () => {
  const HIS_OWN = /meet|deeper water|outside the bar|come out (?:to|after) us|while (?:the|both) boats/i;
  it("in the pool with the tide to spare: that there is time, and the order for it", () => {
    const s = put(0, at(17, 20), { moored: true, landed: true }), said = say(s, MEN);
    expect(said).toMatch(/Lieut\.\): There's time for some of them yet, sir, but not for all: [a-z-]+, at the most, of the hundred and twenty on the beach/); expect(said).toMatch(/\(send the cutter and the jolly boat for the soldiers\)/); expect(said).not.toMatch(HIS_OWN);
  });
  it("too late for another trip by his reckoning: what it would cost, and no word that there is nothing else, nor of the captain's own plan", () => {
    const said = say(put(0, at(18, 40), { moored: true, landed: true }), MEN);
    expect(said).toMatch(/If the cutter went in now she'd be alongside again about .*, and the bar shuts at .*\. It's for you to say whether she goes\. \(send the cutter for the soldiers\)/);
    expect(said).not.toMatch(HIS_OWN); expect(said).not.toMatch(/no other way|nothing (?:else )?(?:to|can) be done|impossible/i);
  });
  it("the bar shut on her, and soon after it no water at the beach", () => {
    expect(say(put(0, at(19, 22), { moored: true, landed: true }), MEN)).toMatch(/on the beach yet, sir\. But by half past seven .*too little water for a boat to come to them/);
    expect(say(put(0, at(19, 40), { moored: true, landed: true }), MEN)).toMatch(/too little water/);
  });
  it("from outside: a load while there is time, and then why not", () => {
    expect(say(put(-2350, at(18, 20), { moored: true, landed: true }), MEN)).toMatch(/time for .*\(send (?:the cutter and the jolly boat|the \w+) for the soldiers\)/);
    expect(say(put(-2350, at(19, 5), { moored: true, landed: true }), MEN)).toMatch(/by half past seven .*too little water for a boat to come to them/);
  });
  it("before the four are landed: not lost yet, by day; and after dark from outside, what the boats could do", () => {
    expect(say(put(-4000, at(15, 10)), MEN)).toMatch(/not lost yet, sir.*all of them will come for a ship in the pool/);
    expect(say(put(-2350, at(17, 40), { moored: true }), MEN)).toMatch(/Twenty-two of them will be waiting with the friends who meet the four, and can come back in the boats that land them/);
    expect(say(put(-2350, at(18, 40), { moored: true }), MEN)).toMatch(/Not from out here, sir.*no water for a boat to bring any of them off/);
  });
  it("the rest in the wood; the water gone; at it now; and all aboard", () => {
    const s = put(-2350, at(19, 10), { moored: true, landed: true }), f = soldiersOf(s.clock.world)!.ferried!; f.most = 22; f.aboard = 22;
    expect(say(s, MEN)).toMatch(/All who came down to the beach are aboard, twenty-two of them\. The other ninety-eight are in the wood/);
    expect(say(put(-2350, at(20, 5), { moored: true, landed: true }), MEN)).toMatch(/too little water/);
    const busy = put(0, at(17, 20), { moored: true, landed: true }); say(busy, "send both boats for the soldiers"); expect(say(busy, MEN)).toMatch(/We're at it now, sir/);
    const all = put(0, at(18), { moored: true, landed: true }); soldiersOf(all.clock.world)!.where = "ship"; expect(say(all, MEN)).toMatch(/They're off, sir: all a hundred and twenty/);
  });
});

describe("the pilot's pool", () => {
  it("by his marks and their angle, and nothing put on the chart for him", () => {
    const s = put(-4000, at(15, 10)), said = say(s, WHERE);
    expect(said).toMatch(/^Pilot: On the line in, Captain, south by east, with the white rock and the mill in one/); expect(said).toContain(`${numberWords(POOL_ANGLE)} degrees from the mill`);
    expect(s.clock.world.levelOrders!.places?.some((p) => p.id === "pool") ?? false).toBe(false); expect(said).not.toMatch(/lay off the pool|cables? up/);
  });
  it("marked already, rightly or not, he says which; in the dark, that they cannot be seen; and lying in it, so", () => {
    const right = put(-4000, at(15, 10)); layOffPool(right.clock.world); expect(say(right, WHERE)).toMatch(/You have it so upon your chart now/);
    const wrong = put(-4000, at(15, 10)); markPool(wrong.clock.world, onTheLine(-900, 200)); expect(say(wrong, WHERE)).toMatch(/isn't where you have it on your chart/);
    expect(say(put(-2350, at(18), { moored: true }), WHERE)).toMatch(/no light to see any of them by now/); expect(say(put(0, at(16, 30), { moored: true }), WHERE)).toMatch(/She's lying in it, Captain/);
  });
  it("asked over the chart, the clock stands", () => { const s = session(start()), t = s.clock.world.t; say(s, WHERE); expect(s.clock.world.t).toBe(t); expect(s.clock.world.channel!.planning).toBeTruthy(); });
});

it("on the page's own path, where a line may go on to Jev, each is answered the same", async () => {
  for (const [line, s] of [[WATER, put(-4500, at(15, 5))], [MEN, put(0, at(18, 40), { moored: true, landed: true })], [WHERE, put(-4000, at(15, 10))]] as const) {
    const said = (await submit(s, line)).join("\n"); expect(said).not.toMatch(/don't understand/); expect(said).toMatch(/Then we wait|I've no way to offer|On the line in/);
  }
  expect(barWater(start())).toBeTruthy();
});

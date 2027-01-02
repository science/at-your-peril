/**
 * The jolly boat called for in the captain's own words, after he has said no to the master's offer of her or without it, at anchor and under way
 * (src/command/guide-words.ts; the user, 2026-12-29: "Is that something the captain can call for later, if he declines the initial offer? If so, how flexible is the wording").
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { guideValues } from "../../src/command/taught-values.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptGame, keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
/** In the dark with the four landed: under the sweeps in the channel, and the soldiers aboard or on the beach yet. */
function going(o: { u?: number; soldiers?: boolean; along?: number } = {}): Session {
  const w = start(), me = ours(w), out = PILOTS_LINE + 180;
  Object.assign(me.ship, onTheLine(o.along ?? -500), { heading: out, u: o.u ?? 0.8, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: out };
  w.t = (18.4 - 8) * 3600; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  const p = soldiersOf(w)!; p.place = "cove"; if (!o.soldiers) { p.where = "ship"; p.ferried!.aboard = p.count; }
  return createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
}
const plain = keptGame(() => going(), () => ""), left = keptGame(() => going({ soldiers: true }), () => "");
const read = (w: World, line: string) => { const r = interpretOffline(line, contextFor(w)).reply; return r.kind === "directive" ? r.directive.intent : r.kind; };

const AHEAD = [
  "send the jolly boat ahead", "send the jolly boat out front", "send the jolly boat out ahead of us to take soundings", "send the jolly boat ahead to sound the channel", "have the jolly boat sound ahead of us",
  "put the jolly boat out in front with a lead line", "use the jolly boat to guide us", "I'd like the jolly boat to show us the way out", "send the boat ahead with a lantern", "send the boat ahead to sound", "send a boat out in front of us",
  "man the jolly boat and lead us out", "can the jolly boat go ahead of us?", "send someone ahead to take soundings", "send one of your mates ahead in the jolly boat", "jolly boat ahead", "lower the jolly boat and have her feel the way for us",
  "let's have the jolly boat go on ahead with a light", "Mr Penhallow, get the jolly boat out ahead of us, sounding as she goes", "I want a boat sounding ahead", "send the jolly boat ahead to find the deep water", "take soundings ahead with the jolly boat",
  "have the jolly boat lead us out", "send the jolly boat to light the way",
];
const AT_THE_BAR = ["get the jolly boat down to the bar with a light", "send the master's mate down to the bar with his lantern", "I want the jolly boat lying at the bar with her lantern", "have a boat mark the bar for us", "mark the bar with a light", "send the jolly boat to the bar with a lantern"];

describe("the jolly boat to go ahead of us", () => {
  for (const line of AHEAD) it(line, () => { for (const w of [plain().s.clock.world, left().s.clock.world]) expect(read(w, line)).toEqual({ kind: "guide", want: "lead" }); });
  for (const line of AT_THE_BAR) it(line, () => { for (const w of [plain().s.clock.world, left().s.clock.world]) expect(read(w, line)).toEqual({ kind: "guide", want: "lie" }); });
  it("and by a clause that Jev has taken for it", () => {
    const ctx = contextFor(plain().s.clock.world);
    for (const line of ["have her go before us, sounding", "she can sound ahead", "in front with a lead"]) expect(guideValues(line, ctx)).toEqual({ kind: "guide", want: "lead" });
    expect(guideValues("her light at the bar", ctx)).toEqual({ kind: "guide", want: "lie" });
  });
  for (const line of ["send the jolly boat for the soldiers", "where is the jolly boat?", "recall the jolly boat", "hoist in the jolly boat", "tow the jolly boat", "sound ahead", "take soundings", "is the jolly boat ahead of us?", "don't send the jolly boat ahead",
    "send the cutter ahead to the beach for the soldiers", "what's ahead?", "have the jolly boat meet us outside the bar", "signal the jolly boat to go ahead with the soldiers"])
    it(`not ${line}`, () => { for (const w of [plain().s.clock.world, left().s.clock.world]) expect(read(w, line)).not.toMatchObject({ kind: "guide" }); });
});

describe("after he has said no", () => {
  /** At anchor, every man aboard, the master's offer made and refused. */
  const refused = keptGame(() => { const s = going({ u: 0, along: 0 }); say(s, "let go the anchor"); say(s, "out sweeps"); return s; }, (s) => {
    let said = ""; for (let i = 0; i < 30 && s.clock.world.officers.inquiry?.kind !== "jolly-offered"; i++) said = say(s, "wait 1");
    expect(s.clock.world.officers.inquiry?.kind).toBe("jolly-offered");
    return said + say(s, "no");
  });
  for (const line of ["send the jolly boat after all", "on second thoughts, send the jolly boat", "I've changed my mind about the jolly boat", "yes, send the jolly boat", "send her down to the bar after all", "send the jolly boat", "send the jolly boat out"]) it(line, () => {
    const { s } = refused(); say(s, "wait 5"); expect(s.clock.world.channel!.guide).toBeUndefined();
    expect(say(s, line)).toMatch(/jolly boat, aye aye, sir/); expect(s.clock.world.channel!.guide).toMatchObject({ want: "lie" });
  });
  it("send the jolly boat ahead", () => { const { s } = refused(); say(s, "send the jolly boat ahead"); expect(s.clock.world.channel!.guide).toMatchObject({ want: "lead" }); });
});

it("with too much way on her for a boat to be lowered, he says what she must come down to", () =>
  expect(say(going({ u: 2 }), "send the jolly boat ahead to sound")).toMatch(/too much way on to lower her, sir.*two knots.*\(make two knots\)/));
it("the cutter asked for, it is the jolly boat that goes, and he says so", () => {
  const s = going(); expect(say(s, "send the cutter ahead to sound the channel")).toMatch(/jolly boat will do it better.*jolly boat, aye aye/s); expect(s.clock.world.channel!.guide).toMatchObject({ want: "lead" });
});

describe("a boat sent to the bar, and no more said", () => {
  it.each<[string, object]>([
    ["send the cutter to the bar", { boat: "cutter" }], ["send the cutter down to the bar", { boat: "cutter" }], ["get the cutter out to the bar", { boat: "cutter" }],
    ["send the launch to the bar", { boat: "launch" }], ["send the launch to the bar with a light", { boat: "launch" }],
    ["send a boat to the bar", {}], ["launch a boat and send it to the bar", {}], ["send the jolly boat to the bar", {}], ["send the jolly boat ahead to the bar", {}],
  ])("%s", (line, more) => { for (const w of [plain().s.clock.world, left().s.clock.world]) expect(read(w, line)).toEqual({ kind: "guide", want: "lie", ...more }); });
  it("the launch to sound ahead", () => expect(read(plain().s.clock.world, "send the launch ahead to sound")).toEqual({ kind: "guide", want: "lead", boat: "launch" }));
  it.each(["take her to the bar", "how far is the boat to the bar?", "send the cutter to the bar and then to the beach", "don't send the cutter to the bar", "the cutter has been to the bar", "send the launch for the soldiers"])(
    "not %s", (line) => { for (const w of [plain().s.clock.world, left().s.clock.world]) expect(read(w, line)).not.toMatchObject({ kind: "guide" }); });
  it("the launch asked for, the jolly boat goes, and why", () => {
    const s = going(); expect(say(s, "send the launch to the bar")).toMatch(/jolly boat will do it better.*jolly boat, aye aye/s); expect(s.clock.world.channel!.guide).toMatchObject({ want: "lie" });
  });
});

/**
 * The call to stand in for the entry agrees with the hour he has been told (the user, 2026-12-29, seed 48143): hove to north of the entry at 15:26, told of water "at a quarter to four" and of
 * thirteen minutes to come to it, he was asked to go at once. The pilot reckoned by the minute of the water, 15:39, and named the quarter after it.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { barWater, channelChecks, namedFrom, toTheBar } from "../../src/orders/channel.ts";
import { orderedPlace } from "../../src/orders/level-orders.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(48143), s = createSession(w, { scenario: "pilots-channel", seed: 48143, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
/** Where he lay, hove to on the starboard tack; or with her way on her. */
const lying = (t: number, hove = true): World => {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(-3783, -71), { heading: 190, u: hove ? 0 : 4.5 * KNOT, v: 0, r: 0 }); w.t = t; w.landWatch = { lastSeen: t, bearing: 185 }; delete w.reckoned; delete w.pilot!.seen;
  me.crew.manoeuvre = (hove ? { kind: "heave-to", done: true } : null) as never; me.crew.helm.order = { kind: "wind", twa: 71 } as never;
  return w;
};
const call = (w: World) => channelChecks(w).find((f) => f.kind === "bar-water" && f.facts.open);

describe("the hour that the pilot names, and the hour that he calls her in by", () => {
  it("is the quarter he gives out, where that is after the water, and never before the water itself", () => {
    expect(barWater(lying(at(15, 26)))!.from).toBeLessThan(at(15, 41)); expect(namedFrom({ from: at(15, 39) })).toBe(at(15, 45)); expect(namedFrom({ from: at(15, 50) })).toBe(at(15, 50));
  });
  it("at 15:26, where he lay, neither of them asks him to stand in: she would be there before a quarter to four", () => {
    for (const hove of [true, false]) { const w = lying(at(15, 26), hove); expect(call(w)).toBeUndefined(); expect(channelStep(w)?.remind ?? "").not.toMatch(/Shall we stand in/); }
    expect(channelStep(lying(at(15, 26)))!.aim).toMatch(/at a quarter to four in the afternoon\. She would be there before it now: the pilot will say when/);
  });
  it("the pilot calls her in when the way there takes as long as there is to the hour he named", () => {
    const w = lying(at(15, 26)), takes = toTheBar(w, orderedPlace(w, "entry")!), when = at(15, 45) - takes;
    expect(call(lying(when - 30))).toBeUndefined(); expect(call(lying(when + 5))).toBeDefined();
  });
  it("lying to, he says that the time is hers under sail", () => {
    const words = (w: World) => { const f = call(w)!; return inquiryWords({ kind: f.kind, facts: f.facts, proposal: f.proposal }, w); };
    expect(words(lying(at(15, 34)))).toMatch(/at a quarter to four in the afternoon, Captain, and once she has filled, and has her way on her, it will take about \w+ minutes to work her back to it by the entry\. If we fill now/);
    expect(words(lying(at(15, 34), false))).toMatch(/and it will take about \w+ minutes to work her back to it by the entry\. If we go now/);
  });
});

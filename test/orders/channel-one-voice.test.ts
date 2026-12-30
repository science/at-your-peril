/**
 * The pilot's channel as a third newcomer played it through the whole of mission 2 (docs/review/mission-2-newcomer-2.md, T284, 2026-12-30): two people at odds, or a thing said that
 * was not so. Each test is one of them.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelChecks } from "../../src/orders/channel.ts";
import { marksStand } from "../../src/orders/marks.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { runTo } from "../../src/time/controller.ts";
import { keptWorld } from "../support/kept.ts";

const laid = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** Standing in under plain sail from there, steering so. */
function standsIn(along: number, off: number, heading: number, kn = 3): { s: Session; w: World; said: string[]; run: (seconds: number, stop?: RegExp) => boolean } {
  const w = laid(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading, u: kn * KNOT, v: 0, r: 0 });
  w.t = at(16, 15); delete w.reckoned; w.landWatch = { lastSeen: w.t, bearing: 185 };
  me.crew.helm.order = { kind: "course", heading };
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), said: string[] = [];
  const run = (seconds: number, stop?: RegExp) => {
    for (const end = w.t + seconds; w.t < end && !me.ship.aground;) { runTo(s.clock, w.t + 1); const got = tick(s, 0); said.push(...got); if (stop && got.some((l) => stop.test(l))) return true; }
    return false;
  };
  return { s, w, said, run };
}
const CALLED = /Pilot\)?: .*[Ss]teer ([a-z -]+?) (?:till|now)/;

describe("do as the pilot says", () => {
  it("steers the course he has just called, and none of the master's, and the first lieutenant says the same", () => {
    const g = standsIn(-1700, -45, 180);
    expect(g.run(120, CALLED)).toBe(true);
    const his = CALLED.exec(g.said.find((l) => CALLED.test(l))!)![1]!;
    expect(say(g.s, "what do I do now?")).toContain(`(steer ${his})`);
    const answer = say(g.s, "do as the pilot says");
    expect(answer).not.toMatch(/the way in is by/i);
    const h = ours(g.w).crew.helm.order;
    expect(h.kind).toBe("course");
    expect(his).toMatch(/south-?southeast|southeast by south/);
    expect(Math.abs(norm180((h as { heading: number }).heading - 157.5))).toBeLessThan(12);
  }, 60_000);

  it("is steered so already, or told that the call is past, or that he has called for nothing: and no course of the master's own is put in its place", () => {
    const g = standsIn(-1700, -45, 180), order = () => JSON.stringify(ours(g.w).crew.helm.order);
    expect(say(g.s, "do as the pilot says")).toMatch(/He has called for no course yet, sir/);
    g.run(120, CALLED);
    say(g.s, "do as the pilot says"); const was = order();
    expect(say(g.s, "do what the pilot says")).toMatch(/She's steered so already, sir, as he called for: south/);
    expect(order()).toBe(was);
    g.w.pilot!.called = { t: g.w.t - 900, kind: "off-the-line", go: "left", heading: 146 }; delete g.w.pilot!.seen; ours(g.w).crew.helm.order = { kind: "course", heading: 169 };
    Object.assign(ours(g.w).ship, onTheLine(-1200, 0)); const now = order();
    const said = say(g.s, "do as the pilot says");
    expect(said).toMatch(/The last he called for was southeast by south, sir, at .*I'd not put her on it now/); expect(said).not.toMatch(/way in is by/);
    expect(order()).toBe(now);
  }, 60_000);

  it("the master, asked for his advice or how the marks stand, has the pilot's course and no other", () => {
    const g = standsIn(-1700, -45, 180);
    g.run(120, CALLED); const his = CALLED.exec(g.said.find((l) => CALLED.test(l))!)![1]!;
    expect(say(g.s, "what do you advise?")).toContain(`(steer ${his})`);
    say(g.s, "do as the pilot says"); g.run(5);
    expect(say(g.s, "how do the marks stand?")).not.toMatch(/that's the side to be on/);
  }, 60_000);

  it("put about, when that is what he says", () => {
    const g = standsIn(-1900, 190, 180);
    expect(g.run(60, /Put her about and stand out/)).toBe(true);
    expect(say(g.s, "do as the pilot says")).toMatch(/larboard tack/);
    expect(ours(g.w).crew.manoeuvre ?? ours(g.w).crew.helm.order.kind === "wind").toBeTruthy();
  }, 60_000);
});

describe("the pilot's course, and what she will lie", () => {
  it("is full and by when he wants her nearer the wind than she goes, and the master has nothing to say against it", () => {
    const g = standsIn(-2300, 75, 169);
    // The wind so far ahead that south by west is inside it.
    g.w.wind.meanDir = 246;
    expect(g.run(90, /rock's out to the right/)).toBe(true);
    const call = g.said.find((l) => /rock's out to the right/.test(l))!;
    expect(call).toMatch(/keep her full and by on the starboard tack till they're in one/i);
    expect(call).not.toMatch(/steer/i);
    expect(say(g.s, "do as the pilot says")).not.toMatch(/not lie/);
    expect(ours(g.w).crew.helm.order.kind).toBe("wind");
  }, 60_000);

  it("the marks open to the pilot off the entry are not in one to the master", () => {
    const g = standsIn(-2500, 22, 180);
    for (let off = 5; off < 60; off += 5) {
      Object.assign(ours(g.w).ship, onTheLine(-2500, off));
      if (channelChecks(g.w).some((f) => f.kind === "off-the-line")) { expect(marksStand(g.w), `${off} m`).not.toMatch(/are in one/); return; }
    }
    throw new Error("he never spoke");
  }, 60_000);
});

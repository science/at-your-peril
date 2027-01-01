/**
 * The landing night by what it is worth (docs/design/the-royalists.md, R1; the user, 2026-12-28): the friends come down as she anchors in the pool, more men
 * wait on the beach than the tide allows, and the way out is told by courses.
 */
import { minute } from "../support/pool.ts";
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { countWords } from "../../src/core/words.ts";
import { barWater } from "../../src/orders/channel.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { guideChecks } from "../../src/orders/channel-lead.ts";
import { GETTING_OUT, soldiersOf, SOLDIERS } from "../../src/orders/ferry.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1)), at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
/** Along the line and off it, at an hour, under bare poles with no way on. */
function lying(t: number, along: number, off = 0, moored = true): World {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = t; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  if (moored) say(createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }), "let go the anchor");
  return w;
}
const say = (s: Session, line: string) => execute(s, line).join("\n");
const run = (w: World, seconds: number) => { for (let i = 0; i < seconds * 2; i++) stepWorld(w); };

describe("the friends' light", () => {
  it("shows as soon as she lies at anchor in the pool, after sunset, and not at an hour", () => {
    const w = lying(at(16, 34), 0);
    run(w, 120);
    expect(w.lanterns![0]!.from).toBeLessThanOrEqual(w.t);
  });
  it("is not shown for a ship that is outside the sands yet: for her they keep to half past five", () => {
    const w = lying(at(16, 34), -4000, 0, false);
    run(w, 120);
    expect(w.lanterns![0]!.from).toBe(at(17, 30));
  });
  it("is not shown by daylight", () => {
    const w = lying(at(15, 40), 0);
    run(w, 120);
    expect(w.lanterns![0]!.from).toBeGreaterThan(w.t);
  });
});

describe("the men on the beach", () => {
  it("are counted in words past a hundred", () => {
    expect([7, 44, 100, 104, 120].map(countWords)).toEqual(["seven", "forty-four", "a hundred", "a hundred and four", "a hundred and twenty"]);
    const w = lying(at(17, 0), 0); run(w, 240);
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    expect(channelStep(w)!.aim).toMatch(/a hundred and twenty of them/);
  });
  it("their officer comes off with the first of them, and asks for one boat more when the tide would keep her", () => {
    const w = lying(at(16, 50), 0), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove";
    say(s, "bring off the soldiers");
    let said = ""; for (let i = 0; i < 40 && soldiersOf(w)!.ferried!.aboard === 0; i++) said += minute(s);
    expect(said).toMatch(/M\. de Kergoat comes up the side.*Thirteen of the hurt up the side, sir, and a hundred and seven more to come before the sound men/s);
    w.t = barWater(w)!.until - GETTING_OUT - 1700; said = "";
    for (let i = 0; i < 40 && !soldiersOf(w)!.ferried!.held; i++) said += minute(s);
    expect(said).toMatch(/we might not get the ship out.*M\. de Kergoat/s);
  }, 120_000);
});

describe("the way out by the two lights", () => {
  const lit = (off: number, heading = PILOTS_LINE + 180) => {
    const w = lying(at(18, 45), -600, off, false), me = ours(w);
    Object.assign(w.channel!, { guide: { stage: "lying", want: "lie", ...onTheLine(-2020) } });
    me.crew.helm.order = { kind: "course", heading };
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.where = "ship";
    return w;
  };
  it("the master names the course with the side: he was heard to say that she wanted to go east, and she went on to the west bank", () => {
    const w = lit(-40);
    expect(guideChecks(w).find((f) => f.kind === "lights-open")).toMatchObject({ facts: { toward: "east", steer: expect.stringMatching(/north/) } });
    expect(channelStep(w)!.remind).toContain(`steer ${guideChecks(w)[0]!.facts.steer}`);
  });
  it("and calls her back to the line's course when they come opposite, if she is still steering across it", () => {
    const w = lit(2, PILOTS_LINE + 180 + 17);
    expect(guideChecks(w).find((f) => f.kind === "lights-open")).toMatchObject({ matter: "opposite", facts: { steer: "north by west" } });
    expect(guideChecks(lit(2))).toEqual([]);
  });
});

describe("a course to be given", () => {
  it("stops the clock: he was told that she was on the line again, and ran on across it to the other bank", () => {
    const w = start(), me = ours(w), line = PILOTS_LINE + 180;
    Object.assign(me.ship, onTheLine(-600, -34), { heading: line + 17, u: 0.8, v: 0, r: 0 });
    for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
    w.t = at(18, 25); me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning; delete w.lanterns;
    me.crew.helm.order = { kind: "course", heading: line + 17 };
    Object.assign(w.channel!, { guide: { stage: "lying", want: "lie", ...onTheLine(-2020) } });
    Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.where = "ship";
    const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
    say(s, "out sweeps"); say(s, "steer north by east");
    let last = ""; for (let i = 0; i < 12 && !/light bears as it should/.test(last); i++) last = say(s, "next 10");
    expect(last).toMatch(/light bears as it should, sir.*steer north by west/s);
    expect(last.split("\n").filter((l) => /^\[/.test(l)).at(-1)).toMatch(/light bears as it should/);
  }, 60_000);
});

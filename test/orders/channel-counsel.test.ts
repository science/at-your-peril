/**
 * What the officers tell the captain in the pilot's channel, and what he may ask (docs/design/the-pilots-channel.md, PC9): from the game a
 * newcomer played on 2026-12-26, who was given times gone by, marks he could not see, and advice no order would carry out.
 */
import { soldiersOf } from "../../src/orders/ferry.ts";
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { channelChecks, sailsSet } from "../../src/orders/channel.ts";
import { norm180 } from "../../src/core/angles.ts";
import { onSand } from "../../src/orders/channel-sand.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });

function put(along: number, off: number, t: number, way: "in" | "out", u = 1.5): World {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading: PILOTS_LINE + (way === "out" ? 180 : 0), u, v: 0 });
  w.t = t;
  if (way === "out") { me.lights = "darkened"; w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; w.service!.ended = "landed"; }
  return w;
}

describe("on the sand", () => {
  it("no hour is given for her lifting while she still runs up it, and none is gone by", () => {
    const w = put(-1560, -92, at(16, 19), "in", 2.5), me = ours(w);
    for (let i = 0; i < 400 && !me.ship.aground; i++) stepWorld(w);
    expect(onSand(w)).toMatchObject({ lifts: true });
    expect(onSand(w)!.at).toBeUndefined();
    expect(channelStep(w)!.aim).toMatch(/^She is on the sand, with the tide making/);
    for (let i = 0; i < 60; i++) stepWorld(w);
    expect(onSand(w)!.at! - w.t).toBeGreaterThan(300);
    expect(channelStep(w)!.aim).toMatch(/should lift in about/);
    expect(say(session(w), "what do I do now?")).not.toMatch(/We're to she/);
  });
});

describe("going in", () => {
  it("the marks gone with the light, he is told to go on by the compass and the lead, and not to keep them in one", () => {
    const step = channelStep(put(-1400, 0, at(17, 0), "in"))!;
    expect(step.aim).toMatch(/compass.*lead/);
    expect(step.aim).not.toMatch(/in one/);
    expect(step.remind).toMatch(/steer south/);
    expect(channelStep(put(-1400, 0, at(16, 25), "in"))!.aim).toMatch(/in one/);
  });

  it("wide of the line at the mouth, the pilot says which way to go, and does not ask to heave her to for the shoal", () => {
    const w = put(-1900, -190, at(16, 20), "in", 2.4);
    expect(pilotageChecks(w).map((f) => f.kind)).not.toContain("shoal-water");
    expect(channelChecks(w).find((f) => f.kind === "off-the-line")).toMatchObject({ facts: { toward: "east" } });
  });
});

describe("going out", () => {
  it("next, with the passengers landed and the ship in the pool, is not that there is nothing to wait for", () => {
    const s = session(put(-40, 0, at(18, 5), "out", 0));
    say(s, "take in all sail"); say(s, "let go the anchor"); say(s, "wait 12");
    const said = say(s, "next");
    expect(said).not.toMatch(/nothing here to wait for/);
    expect(said).toMatch(/royalists are to be brought off, sir, a hundred and twenty of them.*Shall we send the boats/);
    // With the men aboard, it is the ship.
    Object.assign(soldiersOf(s.clock.world)!, { where: "ship" }); soldiersOf(s.clock.world)!.ferried!.aboard = 120;
    expect(channelStep(s.clock.world)!.remind).toMatch(/get her out/);
  });

  it("the wind too far ahead to come up to windward under sail, the aim and the advice are to go under the sweeps", () => {
    const w = put(-600, 40, at(18, 15), "out"); w.wind.meanDir = 281.25;
    expect(channelStep(w)!.aim).toMatch(/under the sweeps/);
    w.channel!.guide = { stage: "lying", want: "lie", ...onTheLine(-2000) };
    expect(say(session(w), "what would you advise?")).toMatch(/go to the west.*out sweeps/s);
  });

  it("the jolly boat not yet at the bar, he is told so when he asks after the lights, or after her", () => {
    const w = put(-40, 0, at(18, 5), "out", 0);
    w.channel!.guide = { stage: "going", want: "lie", ...onTheLine(-900) };
    expect(say(session(w), "how do the lights stand?")).toMatch(/jolly boat.*(not|yet)/i);
    expect(say(session(w), "where is the jolly boat?")).toMatch(/pulling down/i);
  });
});

describe("what he may ask", () => {
  const w = () => put(-2600, -100, at(15, 23), "in");
  it("is there water on the bar?", () => {
    expect(say(session(w()), "is there water on the bar?")).toMatch(/Pilot: Not yet, Captain.*quarter to four/);
    expect(say(session(put(-2100, 0, at(16, 5), "in")), "is there water on the bar?")).toMatch(/Pilot: There's water on the bar for her now, Captain.*for/);
  });
  it("where the pool is, and how to come to it", () => {
    for (const line of ["how far is the pool?", "make for the pool", "take us into the pool"]) expect(say(session(put(-1200, 0, at(16, 25), "in")), line), line).toMatch(/pool.*cables.*south by east/i);
  });
});

describe("at her anchor in the pool", () => {
  it("\"take in all sail\" is kept: the master sets no staysails of his own to steer by, and the sweeps can hold her head at anchor (2026-12-26: she sheered from south to north by them all the evening)", () => {
    const w = put(-700, 0, at(16, 25), "in", 1.8), s = session(w), me = ours(w);
    say(s, "take in all sail"); say(s, "wait 1"); say(s, "steer 169"); let said = say(s, "wait 4"); said += say(s, "steer 175") + say(s, "wait 4");
    expect(said).not.toMatch(/Making sail/);
    expect(sailsSet(me)).toBe(false);
    // Taken on from there to the pool, where there is room for her to swing.
    Object.assign(me.ship, onTheLine(-60, 0), { u: 0.3 });
    say(s, "let go the anchor"); say(s, "wait 6"); say(s, "out sweeps"); say(s, "wait 4"); say(s, "steer north by west"); say(s, "wait 25");
    expect(sailsSet(me)).toBe(false);
    expect(Math.abs(norm180(me.ship.heading - 348.75))).toBeLessThan(45);
  });

  it("with any sail still on her, a course by the sweeps takes it in first", () => {
    const w = put(-80, 0, at(16, 40), "in", 0.3), s = session(w), me = ours(w);
    say(s, "take in all sail"); say(s, "let go the anchor"); say(s, "wait 4"); say(s, "set the staysails"); say(s, "wait 3");
    expect(sailsSet(me)).toBe(true);
    say(s, "out sweeps"); say(s, "wait 4"); say(s, "steer north by west"); say(s, "wait 3");
    expect(sailsSet(me)).toBe(false);
  });
});

describe("going about with the lead shoaling", () => {
  /** Standing in on the starboard tack with the lead falling at every cast, as in the user's game of 2026-12-26. */
  const shoaling = (tacking: boolean) => {
    const w = put(-2700, 300, at(15, 25), "in", 3), me = ours(w), s = session(w);
    me.ship.heading = 141;
    if (tacking) { say(s, "tack"); for (let i = 0; i < 80 && me.crew.manoeuvre?.phase !== "helm's a-lee"; i++) stepWorld(w); }
    const p = me.ship, from = (k: number) => ({ x: p.x - 60 * k * Math.sin(141 * Math.PI / 180), y: p.y - 60 * k * Math.cos(141 * Math.PI / 180) });
    me.casts = [10.25, 9.75, 8.75, 6.75].map((fathoms, i) => ({ t: w.t - (3 - i) * 50, fathoms, ...from(3 - i) })) as typeof me.casts;
    delete me.pilotSeen; // kept some seconds: looked at afresh
    return pilotageChecks(w).map((f) => f.kind as string);
  };
  it("he asks to put her about when she stands on, and not when she is in stays by the captain's order already (the user's UAT, 2026-12-26)", () => {
    expect(shoaling(false)).toContain("shoaling-fast");
    expect(shoaling(true)).not.toContain("shoaling-fast");
  });
});

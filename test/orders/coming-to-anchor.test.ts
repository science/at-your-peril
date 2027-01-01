/**
 * Coming to an anchor in the pilot's pool (T273, the user's own moment of 2026-12-28): going in at a knot and three quarters under the fore topmast staysail, a
 * cable short of the pool, the wind W by S and the bank three hundred metres ahead. He wanted to round her up with the way she had, let go, and turn her head out.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { norm180 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { sailsSet } from "../../src/orders/channel.ts";
import { sweepsOut } from "../../src/orders/sweeps.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { frigateAtSea } from "./support.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
const ship = (s: Session) => ours(s.clock.world);
const down = (s: Session) => tackleOf(ship(s)).some((a) => a.where === "down");
/** So many minutes run, a minute at a time, never touching: all that was said. */
function minutes(s: Session, n: number): string {
  let said = "";
  for (let i = 0; i < n; i++) { said += `${say(s, "wait 1")}\n`; expect(ship(s).ship.aground ?? null).toBeNull(); }
  return said;
}

function goingIn(off = -34, o: { along?: number; kn?: number; heading?: number; bare?: true } = {}): Session {
  const w: World = start(), me = ours(w), heading = o.heading ?? 174;
  Object.assign(me.ship, onTheLine(o.along ?? -210, off), { heading, u: (o.kn ?? 1.7) * KNOT, v: 0, r: 0 });
  for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  if (!o.bare) me.ship.sails["fore-topmast-staysail"]!.stage = "set";
  me.crew.sails.plan = null;
  me.crew.helm.order = { kind: "course", heading, ordered: heading };
  for (const a of tackleOf(me)) if (a.id.endsWith("bower")) a.bent = true;
  w.t = 31086;
  delete w.reckoned;
  delete w.channel!.planning;
  return createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
}
const toWind = (s: Session) => Math.abs(norm180(ship(s).ship.heading - s.clock.world.wind.meanDir - s.clock.world.wind.veer));
const toWayOut = (s: Session) => Math.abs(norm180(ship(s).ship.heading - s.clock.world.channel!.line - 180));

describe("rounded up into the wind", () => {
  it("stands on till there is room, comes up with the way she has, says when it is off her, and asks to let go", () => {
    const s = goingIn();
    say(s, "darken ship");
    expect(say(s, "round her up into the wind")).toMatch(/Round her up, aye aye, sir\. But the sand's close to starboard here: I'll stand on .* yards, and put the helm down as soon as there's room/);
    const said = minutes(s, 8);
    expect(said).toMatch(/: down with the helm/);
    expect(said).toMatch(/Her way's off, sir, and she's head to wind, .*nothing ordered she'll fall off, or gather sternway\./);
    expect(said).toMatch(/There's \w+ fathoms here, sir, and the anchor would hold her\. Shall I let go the anchor here(?:, sir)?\?/);
    expect(toWind(s)).toBeLessThan(25);
    expect(sailsSet(ship(s))).toBe(false);
    expect(say(s, "yes")).toMatch(/Let go, sir\. The .*bower is down/);
  }, 60_000);

  it("left with nothing ordered, he says that she is creeping ahead, or falling off, before she touches", () => {
    const s = goingIn();
    say(s, "round to");
    let said = minutes(s, 7);
    if (/Shall I let go/.test(said)) say(s, "no");
    for (let i = 0; i < 12 && !/no way on her to steer by/.test(said); i++) said += minutes(s, 1);
    expect(said).toMatch(/She's (?:falling off to|going astern|creeping ahead).* no way on her to steer by/);
  }, 60_000);

  it("with no way on her, says that the helm will not bring her up", () => {
    expect(say(goingIn(-34, { kn: 0.2, bare: true }), "bring her head to wind")).toMatch(/She hasn't way enough on her to come up into the wind, sir: the helm won't turn her\. The sweeps would\./);
  });

  it("a point too near the wind under sail at sea is only a course, and nothing is said of rounding her up", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 });
    const s = createSession(w, { autoPause: "off" });
    expect(say(s, "steer north by east")).toMatch(/She'll not lie N by E, sir: .*as near as she'll go\. Shall I keep her so, sir\?/);
  });

  it("a course into the wind is refused still, and he names the other thing meant", () => {
    expect(say(goingIn(), "steer west by south")).toMatch(/the wind's dead ahead.*\(round her up into the wind\).*Shall I keep her so, sir\?/);
  });
});

// The user, 2026-12-31, coming to the pool: "I called for bare poles and then course west, and he simply wouldn't take the course west despite repeated ordering for it ... he should have done it when I asked the second time at worst."
describe("her head put where the captain will have it", () => {
  it("bare poles ordered with the way still on her, a course inside the wind is steered when it is first given, and her head comes up to it", () => {
    const s = goingIn(); say(s, "bare poles");
    expect(say(s, "west")).toMatch(/Aye aye, sir: her head up to W\. She'll lose her way as she comes to the wind, and she'll not lie so for long\./);
    expect(ship(s).crew.helm.order).toMatchObject({ kind: "course", heading: 270 });
    let near = 180; for (let i = 0; i < 12; i++) { say(s, "wait 0.5"); near = Math.min(near, Math.abs(((ship(s).ship.heading - 270 + 540) % 360) - 180)); }
    expect(near).toBeLessThan(25);
    expect(say(s, "let go the anchor")).toMatch(/Let go, sir/);
  }, 60_000);
  it("so it is in whatever words he puts it", () => {
    for (const line of ["put the helm down and put her to head west", "put her to head west", "head up to the west", "bring her up to west", "put her head to the west", "bring her head to the west", "turn her head to west"]) {
      const s = goingIn(); say(s, "bare poles"); expect(say(s, line), line).toMatch(/Aye aye, sir: her head up to W\./); expect(ship(s).crew.helm.order, line).toMatchObject({ kind: "course", heading: 270 });
    }
  }, 60_000);
  it("under sail he says once that she will not lie it, and does it when it is ordered again", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 }), s = createSession(w, { autoPause: "off" });
    expect(say(s, "steer north by east")).toMatch(/She'll not lie N by E/);
    expect(say(s, "steer north by east")).toMatch(/Aye aye, sir: her head up to N by E/);
    expect(ours(w).crew.helm.order).toMatchObject({ kind: "course", heading: 11.25 });
  });
  it("another course inside the wind is another matter, and he says it of that", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 60, windKn: 13, speedKn: 4 }), s = createSession(w, { autoPause: "off" });
    say(s, "steer north by east"); expect(say(s, "steer north")).toMatch(/She'll not lie N,/);
  });
});

/** The user, 2026-12-31: "He should suggest the sweeps when the anchor is weighed." */
const TURN = /Shall I get the sweeps out, and turn her head to north by west/;
describe("moored with her head out", () => {
  for (const off of [-40, -34, -10, 10, 40]) it(`all of it by one order, ${off} m off the line, and she never touches`, () => {
    const s = goingIn(off);
    expect(say(s, "moor her with her head out")).toMatch(/Aye aye, sir\. I'll .*round her up, let go as the way comes off her, get the sail in, and turn her head to north by west with the sweeps\./);
    const said = minutes(s, 16);
    expect(down(s)).toBe(true);
    expect(sweepsOut(ship(s))).toBe(true);
    expect(sailsSet(ship(s))).toBe(false);
    expect(said).toMatch(/She's at her anchor with the sail in, sir, and her head's /);
    expect(said).not.toMatch(/Shall I (?:get the sweeps out|take|let go)/);
    expect(toWayOut(s)).toBeLessThan(45);
  }, 90_000);

  it("the sweeps ordered in stop it there, and he says so", () => {
    const s = goingIn();
    say(s, "moor her with her head to seaward");
    minutes(s, 7);
    say(s, "in sweeps");
    expect(minutes(s, 4)).toMatch(/The sweeps are in, sir, so I leave off turning her/);
  }, 60_000);

  it("let go with sail set on her, he asks to take it in; yes does it, and the turn is offered when she is to weigh", () => {
    const s = goingIn(-34, { along: -60, kn: 0.4 });
    say(s, "darken ship");
    say(s, "let go the anchor");
    const said = minutes(s, 3);
    if (sailsSet(ship(s))) { expect(said).toMatch(/She has sail on her yet, sir, and will sheer about her anchor with it\. Shall we take in all sail, sir\?/); say(s, "yes"); }
    const after = minutes(s, 9);
    expect(sailsSet(ship(s))).toBe(false);
    expect(after).not.toMatch(TURN);
    expect(say(s, "weigh anchor")).toMatch(TURN);
  }, 60_000);

  it("let go by the separate orders, he offers to turn her head out when she is to weigh, and not while she lies there", () => {
    const s = goingIn();
    say(s, "round her up");
    minutes(s, 5);
    say(s, "let go the anchor");
    say(s, "darken ship");
    expect(minutes(s, 9)).not.toMatch(TURN);
    expect(say(s, "weigh anchor")).toMatch(TURN);
  }, 60_000);
});

describe("hove to with the bank ahead", () => {
  it("obeys, and says once how far she will carry and that the anchor would hold her", () => {
    const s = goingIn(), said = say(s, "heave to");
    expect(said).toMatch(/Heave to, aye aye, sir\. She'll carry her way .* yet, and there's the sand .* ahead\. The anchor would hold her\. \(let go the anchor\)/);
    expect(ship(s).crew.manoeuvre?.kind).toBe("heave-to");
    expect(say(s, "wait 1")).not.toContain("carry her way");
  });
});

describe("a move ordered with no sail on her", () => {
  it("the sweeps made ready are got out for it, and he says so", () => {
    const s = goingIn(0, { along: -20, kn: 0, bare: true });
    say(s, "ready the sweeps");
    say(s, "wait 6");
    expect(say(s, "proceed 100 yards north")).toMatch(/I'll get the sweeps out for it, sir\. A hundred yards north under the sweeps/);
    minutes(s, 3);
    expect(sweepsOut(ship(s))).toBe(true);
    expect(sailsSet(ship(s))).toBe(false);
  }, 60_000);

  it("in and not ready, near the ground: he asks, and yes rows her there with no sail set", () => {
    const s = goingIn(0, { along: -20, kn: 0, bare: true });
    expect(say(s, "proceed 100 yards north")).toMatch(/She's no sail on her, sir, and no way, and the ground's close all about us\..*Shall I get them out for it, sir\?/);
    expect(sweepsOut(ship(s))).toBe(false);
    expect(say(s, "yes")).toMatch(/A hundred yards north under the sweeps, aye aye, sir, as soon as they're out/);
    minutes(s, 10);
    expect(sailsSet(ship(s))).toBe(false);
  }, 60_000);

  it("no leaves her as she is, and no sail is made", () => {
    const s = goingIn(0, { along: -20, kn: 0, bare: true });
    say(s, "steer north");
    expect(say(s, "no")).not.toMatch(/sweeps shall/);
    minutes(s, 3);
    expect(sailsSet(ship(s))).toBe(false);
    expect(sweepsOut(ship(s))).toBe(false);
  }, 60_000);
});

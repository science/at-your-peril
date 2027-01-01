/**
 * Two boats at the side (a newcomer's evening in the pilot's channel, 2026-12-27, `docs/review/pilots-channel-newcomer.md`, fault 1): the
 * launch came in from laying out the kedge, was given the line, and the cutter lying there was let go, unmanned and unremarked, and was lost with the evening. At anchor there are places on both sides now (berths.ts).
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { inPlace, ropeOf } from "../../src/orders/berths.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";
import { outside } from "../support/three-in-tow.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
const until = (s: Session, done: () => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes * 2 && !done(); i++) said += `\n${say(s, "wait 0.5")}`; return said; };

/** At anchor in the pool at six, darkened, the passengers still aboard. */
function inPool(): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: PILOTS_LINE + 90, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 90 };
  w.t = 10 * 3600; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  say(s, "let go the anchor"); say(s, "wait 6");
  return s;
}

describe("a boat coming in while another lies alongside", () => {
  it("comes to the other side, and the one lying there keeps her place", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "lay out the kedge astern");
    until(s, () => !!officerOf(w, "launch"), 20);
    expect(say(s, "hoist out the cutter")).toMatch(/aye aye/);
    const said = until(s, () => inPlace(ours(w), "launch") && !officerOf(w, "launch"), 20);
    expect(boatVessel(w, "first-cutter")).toBeTruthy();
    expect(said).not.toMatch(/veered astern/);
    say(s, "wait 5");
    expect(Math.sign(ropeOf(ours(w), "first-cutter")!.y)).not.toBe(Math.sign(ropeOf(ours(w), "launch")!.y));
  }, 120_000);

  it.each(["going", "back"])("the cutter ordered in with the passengers goes with them, the launch %s with the kedge", (when) => {
    const s = inPool(), w = s.clock.world;
    say(s, "lay out the kedge astern");
    until(s, () => (when === "back" ? officerOf(w, "launch")?.duty === "returning" : !!officerOf(w, "launch") && !ropeOf(ours(w), "launch")), 20);
    expect(say(s, "land the passengers")).toMatch(/hoist out the cutter/);
    const said = until(s, () => officerOf(w, "first-cutter")?.duty === "landing", 12);
    expect(officerOf(w, "first-cutter")?.duty, said).toBe("landing");
  }, 120_000);

  // Not at anchor there is one place, under the lee (berths.ts).
  it("hove to, the one lying there with nothing in hand is veered astern on her painter for the other, and he is told", () => {
    const w = outside(1, false), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
    say(s, "haul up the cutter"); until(s, () => inPlace(ours(w), "first-cutter") && !ours(w).boats.work, 10);
    expect(inPlace(ours(w), "first-cutter")).toBe(true);
    say(s, "haul up the jolly boat");
    const said = until(s, () => inPlace(ours(w), "jolly-boat"), 10);
    expect(inPlace(ours(w), "jolly-boat"), said).toBe(true); expect(ropeOf(ours(w), "first-cutter")).toBeUndefined();
    expect(officerOf(w, "first-cutter")).toMatchObject({ duty: "in-tow" }); expect(said).toMatch(/cutter's veered astern/);
  }, 120_000);
});

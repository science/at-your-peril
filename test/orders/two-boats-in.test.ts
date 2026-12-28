/**
 * One place on the boat rope, and two boats (a newcomer's evening in the pilot's channel, 2026-12-27, `docs/review/pilots-channel-newcomer.md`, fault 1): the
 * launch came in from laying out the kedge, was given the line, and the cutter lying there was let go, unmanned and unremarked, and was lost with the evening.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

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
const off = (s: Session, id: string) => { const b = boatVessel(s.clock.world, id)!.ship, me = ours(s.clock.world).ship; return Math.hypot(b.x - me.x, b.y - me.y); };

describe("a boat coming in while another lies on the boat rope", () => {
  it("has the one lying there veered astern on her painter, and he is told", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "lay out the kedge astern");
    until(s, () => !!officerOf(w, "launch"), 20);
    expect(say(s, "hoist out the cutter")).toMatch(/aye aye/);
    const said = until(s, () => ours(w).boatRope?.vessel === "launch" && !ours(w).boatRope!.to, 20);
    expect(boatVessel(w, "first-cutter")).toBeTruthy();
    expect(said).toMatch(/cutter's veered astern, sir/);
    say(s, "wait 5");
    expect(off(s, "first-cutter")).toBeLessThan(60);
    expect(officerOf(w, "first-cutter")).toMatchObject({ duty: "in-tow" });
  }, 120_000);

  it.each(["going", "back"])("the cutter ordered in with the passengers goes with them, the launch %s with the kedge", (when) => {
    const s = inPool(), w = s.clock.world;
    say(s, "lay out the kedge astern");
    until(s, () => (when === "back" ? officerOf(w, "launch")?.duty === "returning" : !!officerOf(w, "launch") && !ours(w).boatRope), 20);
    expect(say(s, "land the passengers")).toMatch(/hoist out the cutter/);
    const said = until(s, () => officerOf(w, "first-cutter")?.duty === "landing", 12);
    expect(officerOf(w, "first-cutter")?.duty, said).toBe("landing");
  }, 120_000);
});

/**
 * The anchorage's stranger (anchoring.md, Decided here 19; T91 Q75): the chasse-marée is a coaster running for
 * shelter, whose master stands in to anchor beside a brig he takes for French, or looks into the cove and bears
 * away from one under English colours; anchored, he weighs as the gale falls away, and cuts and runs if English
 * colours go up.
 */
import { describe, expect, it } from "vitest";
import { anchorageLevel, STRANGER } from "../../src/cli/anchorage-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { bearingTo } from "../../src/core/relative.ts";
import { norm180 } from "../../src/core/angles.ts";
import { CABLE } from "../../src/core/units.ts";
import { stepWorld, type Vessel } from "../../src/orders/world.ts";
import type { GameEvent } from "../../src/orders/types.ts";

const HOUR = 3600;
const her = (s: Session): Vessel => s.clock.world.ships.find((v) => v.id === "stranger")!;
const me = (s: Session): Vessel => s.clock.world.ships[0]!;
const apart = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);
const down = (v: Vessel) => tackleOf(v).filter((a) => a.where === "down").map((a) => a.id);

/** The Pelican brought up in nine fathoms in the cove, as the demo does it, with the colours named hoisted. */
function anchored(colours?: string): { s: Session; log: string[] } {
  const s = createSession(anchorageLevel(1), { scenario: "anchorage", seed: 1, autoPause: "off" });
  const log: string[] = [];
  for (let i = 0; i < 5 && !log.some((l) => /Shall I have them bent\?/.test(l)); i++) log.push(...execute(s, "wait 1"));
  log.push(...execute(s, "yes"), ...execute(s, "anchor in nine fathoms"), ...execute(s, "wait 30"));
  // Riding out the gale as the demo does: veered to the long service, and the small bower let go.
  log.push(...execute(s, "veer to the long service"), ...execute(s, "wait 10"), ...execute(s, "let go the small bower"), ...execute(s, "wait 10"));
  if (down(me(s)).length !== 2) throw new Error(`not anchored:\n${log.slice(-20).join("\n")}`);
  if (colours) log.push(...execute(s, colours));
  return { s, log };
}

/** Run the game on to the clock time (s since 08:00), a quarter hour at a time, or until `done`. */
function until(s: Session, log: string[], t: number, done: () => boolean = () => false): void {
  while (s.clock.world.t < t && !done()) log.push(...execute(s, "wait 15"));
}

describe("the anchorage's stranger (Decided here 19)", () => {
  it("taking the brig for French, she stands in and comes to an anchor near her berth in the cove", { timeout: 600_000 }, () => {
    const { s, log } = anchored();
    until(s, log, 7 * HOUR, () => down(her(s)).length > 0 && Math.hypot(her(s).ship.u, her(s).ship.v) < 0.5);
    expect(down(her(s)), log.slice(-20).join("\n")).toEqual(["best-bower"]);
    const at = tackleOf(her(s)).find((a) => a.id === "best-bower")!.at!;
    expect(Math.hypot(at.x - STRANGER.berth.x, at.y - STRANGER.berth.y)).toBeLessThan(2 * CABLE);
    // About three cables off, on the brig's bow: her broadside does not bear without a spring.
    until(s, log, s.clock.world.t + 0.5 * HOUR);
    expect(apart(me(s), her(s))).toBeGreaterThan(2 * CABLE);
    expect(apart(me(s), her(s))).toBeLessThan(5 * CABLE);
    expect(Math.abs(norm180(bearingTo(me(s).ship, her(s).ship) - me(s).ship.heading))).toBeLessThan(50);
  });

  it("her anchoring is hers: our captain is not told of it as of our own anchors", { timeout: 600_000 }, () => {
    const { s } = anchored();
    const w = s.clock.world, events: GameEvent[] = [];
    while (w.t < 7 * HOUR && !(down(her(s)).length > 0 && Math.hypot(her(s).ship.u, her(s).ship.v) < 0.5)) events.push(...stepWorld(w));
    expect(down(her(s))).toEqual(["best-bower"]);
    expect(events.filter((e) => e.type === "BroughtUp" || e.type === "CableVeered").map((e) => e.type)).toEqual([]);
  });

  it("under our own colours she looks into the cove and bears away, and never anchors", { timeout: 600_000 }, () => {
    const { s, log } = anchored("hoist our colours");
    let nearest = Infinity;
    until(s, log, 7 * HOUR, () => { nearest = Math.min(nearest, apart(me(s), her(s))); return false; });
    expect(down(her(s))).toEqual([]);
    expect(nearest).toBeGreaterThan(1000);
    expect(apart(me(s), her(s))).toBeGreaterThan(nearest + 1852);
  });

  it("anchored, she weighs when the wind and the sea are down, in the evening, and stands out to sea", { timeout: 600_000 }, () => {
    const { s, log } = anchored();
    until(s, log, 7 * HOUR, () => down(her(s)).length > 0);
    until(s, log, 16 * HOUR, () => down(her(s)).length === 0 && !tackleOf(her(s)).some((a) => a.work));
    expect(down(her(s))).toEqual([]);
    const weighed = s.clock.world.t;
    // Not before the sea is down, in the evening; neither anchor left behind.
    expect(weighed).toBeGreaterThan(11 * HOUR);
    expect(tackleOf(her(s)).filter((a) => a.where === "slipped" || a.where === "lost")).toEqual([]);
    until(s, log, weighed + HOUR);
    expect(her(s).ship.y).toBeGreaterThan(STRANGER.berth.y + 1852);
  });

  it("anchored, she cuts and runs once she has read our own colours", { timeout: 600_000 }, () => {
    const { s, log } = anchored();
    until(s, log, 7 * HOUR, () => down(her(s)).length > 0 && Math.hypot(her(s).ship.u, her(s).ship.v) < 0.5);
    const at = apart(me(s), her(s));
    log.push(...execute(s, "hoist our colours"));
    until(s, log, s.clock.world.t + 0.5 * HOUR, () => down(her(s)).length === 0);
    expect(down(her(s))).toEqual([]);
    expect(tackleOf(her(s)).some((a) => a.where === "slipped" || a.where === "lost")).toBe(true);
    until(s, log, s.clock.world.t + 0.5 * HOUR);
    expect(apart(me(s), her(s))).toBeGreaterThan(at + 1000);
  });
});

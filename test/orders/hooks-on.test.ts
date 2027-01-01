/**
 * A boat brought alongside, emptied and sent in again with way on the ship (the user's play, 2026-12-29: "if I could slow to 2.5 knots while staying on course, is it possible to
 * bring the cutter alongside, unload her, and send her back for more?"). In a slight sea she hooks on to a ship going easily, up to three knots, and less as the sea gets up.
 */
import { describe, expect, it } from "vitest";
import { boatOfficerOf, hooksOnAt } from "../../src/orders/boat-officer.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { byTheLine, onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { KNOT, toKnots } from "../../src/core/units.ts";
import type { Session } from "../../src/cli/session.ts";
import { keptWorld } from "../support/kept.ts";
import { at, bothOut, cutter, four, lightAnswered, say, sessionOf, soldiers, until, leave } from "../support/pool.ts";

/** The cutter at the beach with thirteen of the soldiers in her, and the ship weighed. */
const kept = keptWorld(() => {
  const { w } = bothOut(at(17, 0)), s = sessionOf(w);
  lightAnswered(w);
  Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiers(w).place = "cove";
  say(s, "send the cutter for the soldiers");
  until(s, () => (boatOfficerOf(cutter(w))?.landing?.load ?? 0) > 0, 25);
  // Sound men, all of them: it is of the hooking on, and not of the time that the hurt take to be got out of her (hurt-first.ts).
  delete soldiers(w).ferried!.unknown; delete boatOfficerOf(cutter(w))!.landing!.hurt;
  // She lies head to wind, and the master asks to turn her first, though the cutter is away: as she lies, then.
  expect(say(s, "weigh anchor")).toMatch(/The cutter's not back yet.*or belay/s); say(s, "no"); until(s, () => !ours(w).crew.moored, 15);
  return w;
});

/** Standing out along the pilot's line at so many knots, and kept at it. */
function standingOut(kn: number): { s: Session; w: World } {
  const w = kept(), me = ours(w);
  Object.assign(me.ship, onTheLine(-150), { heading: PILOTS_LINE + 180, u: kn * KNOT, v: 0, r: 0 });
  const s = sessionOf(w);
  say(s, "steer north by west"); say(s, "set the topsails"); say(s, `make ${kn} knots`);
  return { s, w };
}
/** Run on, her speed and her place on the line held, till it is done. */
function on(g: { s: Session; w: World }, kn: number, done: () => boolean, minutes: number): string {
  const me = ours(g.w).ship; let said = "";
  for (let i = 0; i < minutes * 6 && !done(); i++) {
    Object.assign(me, onTheLine(byTheLine(me).along), { heading: PILOTS_LINE + 180, u: kn * KNOT, v: 0, r: 0 });
    said += `\n${say(g.s, "wait 0.1667")}${leave(g.s)}`;
    expect(g.w.contacts?.touching ?? {}).toEqual({});
  }
  if (!done()) throw new Error(`not reached in ${minutes} minutes:${said.split("\n").filter((l) => /^\[/.test(l)).join("\n")}`);
  return said;
}

describe("the most way a boat hooks on at", () => {
  it("is three knots in a slight sea, and two when the sea is up", () => {
    const w = kept();
    w.sea.waveHeight = 0.4; expect(hooksOnAt(w)).toBe(3);
    w.sea.waveHeight = 0.9; expect(hooksOnAt(w)).toBe(2.5);
    w.sea.waveHeight = 1.5; expect(hooksOnAt(w)).toBe(2);
  });
});

describe("the cutter coming off full to a ship standing out", () => {
  it.each([1.5, 2, 2.5, 3])("at %s knots hooks on, is emptied and goes in again, and nobody asks to stop for her", (kn) => {
    const g = standingOut(kn), men = soldiers(g.w).ferried!;
    const said = on(g, kn, () => men.aboard >= 13, 25);
    expect(said).not.toMatch(/heave to|no room to lie|can't hook on/i);
    const more = say(g.s, "send her back for more");
    expect(more).toMatch(/at it, sir|aye aye/);
    expect(more).not.toMatch(/can't|must/);
    const after = on(g, kn, () => boatOfficerOf(cutter(g.w))?.landing?.stage === "pulling", 5);
    expect(after).not.toMatch(/heave to/i);
    expect(Math.abs(toKnots(ours(g.w).ship.u))).toBeGreaterThan(kn - 0.6);
  });

  it("at four, says once at what speed she can be taken; and slowed to it, she is", () => {
    const g = standingOut(4);
    const heard = on(g, 4, () => boatOfficerOf(cutter(g.w))?.standingOff === true, 10);
    expect(heard).toMatch(/cutter's coming off, sir.*can't hook on to us with this way on\. At three knots she could, as we go.*\(make three knots\)/);
    expect(heard).not.toMatch(/[Ss]hall we heave to/);
    on(g, 2.5, () => soldiers(g.w).ferried!.aboard >= 13, 25);
  });
});

describe("the bar and the tide", () => {
  it("do not keep the boat alongside when the ship is standing out: she comes after us", () => {
    const g = standingOut(2.5), men = soldiers(g.w).ferried!;
    g.w.t = at(18, 5);
    const said = on(g, 2.5, () => men.aboard >= 13, 35);
    expect(said).not.toMatch(/bar shuts|kept her alongside/);
  });

  it("with a speed ordered that she can be taken at, he says only that she waits for the way to come off", () => {
    const g = standingOut(3);
    const said = on(g, 4, () => boatOfficerOf(cutter(g.w))?.standingOff === true, 10);
    expect(said).toMatch(/cutter's coming off, sir, and will hook on to us as soon as we're down to three knots\./);
    expect(said).not.toMatch(/\(make/);
  });
});

describe("the jolly boat coming off full after a ship standing out", () => {
  /** The cutter still at the beach, the jolly boat pulling out with six in her. */
  const comingOff = (kn: number) => {
    const g = standingOut(kn), f = soldiers(g.w).ferried!, me = ours(g.w).ship;
    f.jolly = { stage: "out", x: 0, y: 0, load: 6 };
    Object.assign(f.jolly, onTheLine(byTheLine(me).along + 150));
    return { g, f };
  };

  it("cannot come up with her at three knots, and he says once at what speed she could", () => {
    const { g, f } = comingOff(3);
    const said = on(g, 3, () => f.aboard >= 6 || f.slowSaid === true, 10);
    expect(said).toMatch(/jolly boat's pulling after us.*can't come up with us at this\. At a knot and a half she could.*\(make one and a half knots\)/);
    const more = say(g.s, "wait 2");
    expect(more).not.toMatch(/can't come up with us/);
  });

  it("at a knot and a half comes up, is emptied as they go, and goes in again from there; he says when she would be back", () => {
    const { g, f } = comingOff(1.5);
    const said = on(g, 1.5, () => f.jolly?.stage === "in", 25);
    expect(f.aboard).toBeGreaterThanOrEqual(6);
    expect(said).toMatch(/jolly boat's away again, and must follow us out: she'd be up with us at about/);
    expect(said).not.toMatch(/can't come up with us/);
    const b = f.jolly!, me = ours(g.w).ship;
    expect(Math.hypot(b.x - me.x, b.y - me.y)).toBeLessThan(40);
  });
});

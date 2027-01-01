/**
 * All her boats in the pilot's pool (docs/design/all-her-boats.md, "2. The pool"; the user, 2026-12-30: "If there's a smaller launch, we should use it in the pool and it makes the mission easier").
 * The launch goes to and fro for the soldiers besides the cutter and the jolly boat, each with a place of her own at the ship's side and at the beach.
 */
import { FOUND } from "../../src/orders/hurt-first.ts";
import { describe, expect, it } from "vitest";
import type { Session } from "../../src/cli/session.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { holdsOf, onBeach, soldiersOf } from "../../src/orders/ferry.ts";
import { inHer } from "../../src/orders/in-the-boat.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { worldToBody } from "../../src/ship/outline.ts";
import { at, four, inPool, say, leave } from "../support/pool.ts";

const LAUNCH = "launch", CUTTER = "first-cutter", JOLLY = "jolly-boat";
const ferried = (w: World) => soldiersOf(w)!.ferried!;
const launch = (w: World) => boatVessel(w, LAUNCH);
/** The four landed and met, and the soldiers on the beach. */
const menDown = (w: World): void => { Object.assign(four(w), { where: "ashore", place: "cove", met: true }); soldiersOf(w)!.place = "cove"; };
/** Runs on, looking every few seconds, until `done`; the minutes it took. */
function watch(s: Session, w: World, minutes: number, done: () => boolean, look: () => void = () => undefined): number {
  const t = w.t;
  for (let i = 0; i < minutes * 12 && !done(); i++) { say(s, "wait 0.0834"); leave(s); look(); }
  if (!done()) throw new Error(`not reached in ${minutes} minutes: ${JSON.stringify(ferried(w))}`);
  return (w.t - t) / 60;
}
const pool = (t = at(17, 25)) => { const p = inPool(t); menDown(p.w); return p; };

describe("what each of her boats brings off at a time", () => {
  it("is what she holds with her crew in their places: nineteen, thirteen and nine", () => {
    expect([LAUNCH, CUTTER, JOLLY].map((id) => holdsOf(ALBATROSS, id))).toEqual([19, 13, 9]);
  });
});

describe("the launch sent for the soldiers", () => {
  it("comes off the booms by the tackles, is manned at the side, and goes to and fro with nineteen at a time", () => {
    const { s, w } = pool();
    expect(say(s, "send the launch for the soldiers")).toMatch(/launch/i);
    expect(ours(w).boats.work).toMatchObject({ kind: "hoist-out", boat: LAUNCH });
    const out = watch(s, w, 12, () => ferried(w).launch?.stage === "in");
    expect(out).toBeGreaterThan(6); expect(out).toBeLessThan(11);
    expect(boatOfficerOf(launch(w))?.duty).toBe("at-work");
    let least = 9;
    watch(s, w, 30, () => ferried(w).aboard > 0, () => { const b = ferried(w).launch!; if (b.stage === "in" || b.stage === "out") least = Math.min(least, depthAt(w, launch(w)!.ship)); if (b.stage === "out" && b.load) expect(inHer(w, launch(w)!).count).toBe(19); });
    expect(ferried(w).aboard).toBe(19); expect(least).toBeGreaterThan(0.5);
    expect(ferried(w).launch?.stage).toBe("in");
  }, 120_000);

  it("is away much sooner from in tow, and leaves the boat rope to the cutter", () => {
    const { s, w } = inPool(at(17, 0));
    say(s, "hoist out the cutter"); say(s, "tow the launch");
    watch(s, w, 25, () => boatOfficerOf(launch(w))?.duty === "in-tow" && ours(w).boatRope?.vessel === CUTTER && !ours(w).boats.work);
    menDown(w);
    say(s, "send the launch for the soldiers");
    expect(watch(s, w, 6, () => ferried(w).launch?.stage === "in")).toBeLessThan(4);
    expect(ours(w).boatRope?.vessel).toBe(CUTTER);
  }, 120_000);

  it("is left in tow astern when her work is done, for nobody has ordered her in", () => {
    const { s, w } = pool();
    say(s, "send the launch for the soldiers"); watch(s, w, 40, () => ferried(w).launch?.stage === "out");
    say(s, "recall the launch"); watch(s, w, 25, () => !ferried(w).launch); say(s, "wait 1");
    expect(launch(w)).toBeTruthy(); expect(ferried(w).aboard).toBe(19);
  }, 120_000);
});

describe("all three of them", () => {
  it("go to and fro together at one order, none lies in another or in the ship, and every man is counted once", () => {
    const { s, w } = pool(), me = ours(w);
    say(s, "send all the boats for the soldiers");
    expect([!!ferried(w).boat, !!ferried(w).jolly, !!ferried(w).launch]).toEqual([true, true, true]);
    const seen = new Set<string>();
    watch(s, w, 75, () => ferried(w).aboard >= 82, () => {
      const out = [LAUNCH, CUTTER, JOLLY].flatMap((id) => boatVessel(w, id) ?? []);
      for (const a of out) {
        if (boatOfficerOf(a)?.work && boatOfficerOf(a)!.work!.home === undefined && !boatOfficerOf(a)!.work!.side) seen.add(a.id);
        const b = worldToBody(me.ship, a.ship);
        if (Math.abs(b.x) < ALBATROSS.hull.lwl / 2 - 3) expect(Math.abs(b.y), `${a.id} clear of the ship's side`).toBeGreaterThan(ALBATROSS.hull.beam / 2 - 0.5);
        for (const c of out) if (c !== a) expect(Math.hypot(a.ship.x - c.ship.x, a.ship.y - c.ship.y), `${a.id} and ${c.id} at ${w.t}: ${JSON.stringify(ferried(w))}`).toBeGreaterThan(3);
      }
      const n = out.reduce((x, v) => x + inHer(w, v).count, 0);
      expect(ferried(w).aboard + onBeach(w)).toBeLessThanOrEqual(FOUND.count); expect(n).toBeLessThanOrEqual(41);
    });
    expect(seen).toContain(LAUNCH); expect(seen).toContain(JOLLY);
  }, 240_000);

  it("are named by both boats as two, the cutter and the jolly boat", () => {
    const { s, w } = pool();
    say(s, "send both boats for the soldiers");
    expect([!!ferried(w).boat, !!ferried(w).jolly, !!ferried(w).launch]).toEqual([true, true, false]);
  });

  it("the launch is wanted first for an anchor: she is not sent while one is to be laid out in her", () => {
    const { s, w } = pool();
    say(s, "lay out the kedge to the north");
    expect(ours(w).anchors!.some((a) => a.work?.kind === "lay-out")).toBe(true);
    expect(say(s, "send the launch for the soldiers")).toMatch(/launch.*(?:kedge|anchor)/i);
    expect(ferried(w).launch).toBeUndefined();
  });
});

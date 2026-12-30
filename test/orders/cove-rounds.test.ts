/**
 * The pickup on a coast that has been stirred up (docs/design/the-rounds-at-the-cove.md; T278, the user, 2026-12-29: "a little harder"): rounds of the
 * coast militia along the beach, so that the four may be kept waiting, the boat be seen, or a second try be needed. Nobody is taken and nobody is killed.
 */
import { describe, expect, it } from "vitest";
import { pickupLevel, type CoveDay } from "../../src/cli/landing-level.ts";
import { pickupBayLevel } from "../../src/cli/pickup-bay-level.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { partyOf, sendToLand } from "../../src/orders/landing.ts";
import { lanternLit, shoreAwaitsAnswer, showLight } from "../../src/orders/lanterns.ts";
import { pickupStep } from "../../src/orders/pickup-aims.ts";
import { whyNotAnotherNight } from "../../src/orders/surf-counsel.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const EIGHT = 12 * 3600;
const RAIDED: CoveDay = { wind: { from: 200, kn: 7 }, rounds: { why: "raid" } }, MANY: CoveDay = { wind: { from: 200, kn: 7 }, rounds: { why: "raid", many: true } };

/** A mile off the cove at eight, darkened, the cutter alongside; the rounds as the test sets them. */
function off(day: CoveDay, by?: { from: number; until: number }): World {
  const w = pickupLevel(1, 6, day), me = ours(w), at = { x: 0, y: 1250 };
  w.sea.waveHeight = 0.3; w.officers.enabled = false; me.lights = "darkened";
  hoistOut(w, "first-cutter");
  for (let i = 0; i < 3600 && me.boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
  Object.assign(me.ship, at, { u: 0, v: 0 });
  w.t = EIGHT - 60; w.sky = undefined;
  if (w.coveRounds && by) w.coveRounds.by = by;
  return w;
}
/** Run on, the ship kept where she is, until `done` or so many hours. */
function run(w: World, hours: number, done: (w: World) => boolean = () => false): GameEvent[] {
  const out: GameEvent[] = [], keep = { ...ours(w).ship };
  for (let i = 0; i < hours * 7200 && !done(w); i++) { out.push(...stepWorld(w)); Object.assign(ours(w).ship, { x: keep.x, y: keep.y, u: 0, v: 0 }); w.sea.waveHeight = Math.min(w.sea.waveHeight, 0.3); }
  return out;
}
const lit = (w: World) => shoreAwaitsAnswer(w);
const errand = (w: World) => boatOfficerOf(w.ships.find((v) => v.id === "first-cutter"))?.landing;
const send = (w: World) => { showLight(w, 1); expect(sendToLand(w, "take-off", "first-cutter", "passengers", "cove").ok).toBe(true); };
/** Their dice, each roll the same. */
const always = (w: World, p: number) => { w.umpires = { ...w.umpires, "cove-rounds": { chance: (x: number) => p < x, next: () => p, clone() { return this; } } as never }; };

describe("the rounds at the cove", () => {
  it("are kept on a coast that has been stirred up, and on no other", () => {
    expect(pickupLevel(1, 6, {}).coveRounds).toBeUndefined();
    expect(pickupLevel(1, 6, RAIDED).coveRounds).toBeDefined();
    expect(pickupBayLevel(1, 6, RAIDED).coveRounds).toBeDefined();
  });

  it("keep the four waiting: no light is shown while a round is by, and it shows when they have gone, a whole signal", () => {
    const w = off(RAIDED, { from: EIGHT - 300, until: EIGHT + 900 }), l = w.lanterns![0]!;
    const seen: number[] = [];
    run(w, 0.8, (x) => { if (lanternLit(l, x.t)) seen.push(x.t); return lit(x); });
    expect(seen[0]!).toBeGreaterThanOrEqual(EIGHT + 900);
    expect(seen[0]!).toBeLessThan(EIGHT + 900 + 1200);
    expect(l.watch!.reported).toBe(3);
  });

  it("the first lieutenant looks for the light to be late, and does not doubt their place for it", () => {
    const w = off(RAIDED, { from: EIGHT - 300, until: EIGHT + 1500 });
    run(w, 27 / 60);
    const said = pickupStep(w)!;
    expect(said.remind).toMatch(/there may be men on the beach/);
    expect(said.remind).not.toMatch(/if we lay where we think|closer/);
  });

  it("the boat's officer makes them out before he is near, lies off till they are gone, and brings off the four", () => {
    const w = off(RAIDED, { from: EIGHT + 1e6, until: EIGHT + 1e6 + 1 });
    always(w, 0);
    run(w, 1, lit); send(w);
    w.coveRounds!.by = { from: w.t + 600, until: w.t + 2700 };
    const until = w.coveRounds!.by.until;
    run(w, 1, () => errand(w)?.stage === "lying-off");
    expect(errand(w)?.stage).toBe("lying-off");
    const events = run(w, 2, () => w.service!.ended !== undefined), report = events.find((e) => e.type === "LandingReported")!;
    expect(report.t).toBeGreaterThan(until);
    expect(w.service!.ended).toBe("taken-off");
    expect(describeEvent(report, w)).toMatch(/men on the beach.*lay off/);
    expect(events.some((e) => e.type === "ShotsAtCove")).toBe(false);
  });

  it("not made out, they see the boat and fire: she comes off without the four, who are not taken, and show their light again; and the second try brings them off", () => {
    const w = off(RAIDED, { from: EIGHT + 1e6, until: EIGHT + 1e6 + 1 });
    always(w, 0.999);
    run(w, 1, lit); send(w);
    w.coveRounds!.by = { from: w.t + 600, until: w.t + 2700 };
    const events = [...run(w, 2, () => !!w.service!.drivenOff), ...run(w, 1, () => !w.landingsDue?.length && !errand(w))], shots = events.find((e) => e.type === "ShotsAtCove")!, report = events.find((e) => e.type === "LandingReported")!;
    expect(describeEvent(shots, w)).toMatch(/[Mm]usket/);
    expect(report.data!.done).toBe(false);
    expect(describeEvent(report, w)).toMatch(/without them/);
    expect(describeEvent(report, w)).not.toMatch(/surf/);
    expect(partyOf(w, "passengers")).toMatchObject({ where: "ashore", place: "cove", count: 4 });
    // Nothing for it but to wait, or to leave it for tomorrow; and nobody pretends to know when they will show it.
    expect(lit(w)).toBe(false);
    expect(pickupStep(w)!.aim).toMatch(/light again/);
    expect(whyNotAnotherNight(w)).toBeNull();
    always(w, 0);
    run(w, 3, lit);
    expect(lit(w)).toBe(true);
    w.coveRounds!.by = { from: w.t + 1e6, until: w.t + 1e6 + 1 };
    send(w);
    run(w, 2, () => w.service!.ended !== undefined);
    expect(w.service!.ended).toBe("taken-off");
  });

  it("coming upon her as they get in, they fire, and the last of the four are pulled in over the side", () => {
    const w = off(MANY, { from: EIGHT + 1e6, until: EIGHT + 1e6 + 1 });
    run(w, 1, lit); send(w);
    run(w, 1, () => errand(w)?.stage === "beached" && errand(w)!.until !== undefined && errand(w)!.until! - w.t < 240);
    always(w, 0);
    w.coveRounds!.by = { from: w.t, until: w.t + 900 };
    const events = run(w, 2, () => w.service!.ended !== undefined);
    expect(events.some((e) => e.type === "ShotsAtCove")).toBe(true);
    expect(w.service!.ended).toBe("taken-off");
    expect(partyOf(w, "passengers")!.count).toBe(4);
    expect(describeEvent(events.find((e) => e.type === "LandingReported")!, w)).toMatch(/fired/);
  });

  it("the first lieutenant tells of them as the night begins, with what they mean for the boat, and once", () => {
    for (const day of [RAIDED, MANY, { ...RAIDED, rounds: { why: "seen" as const } }]) {
      const w = pickupLevel(1, 6, day), said = run(w, 3.4).filter((e) => e.type === "RoundsExpected");
      expect(said).toHaveLength(1);
      const words = describeEvent(said[0]!, w)!;
      expect(words).toMatch(/light.*late/);
      expect(words).toMatch(/cutter in the water/);
      expect(/battery/.test(words)).toBe(day.rounds!.why === "raid");
      const next = pickupLevel(1, 7, day); next.t = next.lanterns![0]!.from - 60; next.sky = undefined;
      const again = describeEvent(run(next, 0.02).find((e) => e.type === "RoundsExpected")!, next)!;
      expect(again).toMatch(/round of the militia.*by night yet.*cutter in the water/); expect(again.length).toBeLessThan(words.length * 0.6);
    }
  });
});

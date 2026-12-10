/**
 * The fall of shot (docs/design/fall-of-shot.md): each gun captain's estimate of the range lasts from
 * round to round (F2), and is corrected from where his shot falls (F3).
 */
import { describe, expect, it } from "vitest";
import { fireAsTheyBear, fireBroadside, setGunTarget, type Shot } from "../../src/orders/firing.ts";
import { issuePowder, runOut } from "../../src/orders/guns.ts";
import { addVessel, isRoutine, ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { perceive } from "../../src/present/view.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { engaged, F5_WEATHERLINESS, hold } from "./support.ts";

const shotsIn = (events: GameEvent[]): Shot[] => events.filter((e) => e.type === "ShotsFired").flatMap((e) => e.data!.shots as Shot[]);
/** Each upper-deck gun's error in the range it laid for, as a fraction of the true range. */
const errors = (shots: Shot[]) => new Map(shots.filter((s) => s.gun.startsWith("upper")).map((s) => [s.gun, s.judged / s.range - 1]));
/** Fire a broadside, and the round after it once the guns are ready again. */
function broadside(w: World): Shot[] {
  fireBroadside(w);
  return shotsIn(hold(w, 140));
}
const spread = (m: Map<string, number>, a: string, b: string) => m.get(a)! - m.get(b)!;

describe("the gun captain's estimate of the range (F2)", () => {
  it("lasts from round to round: each gun captain keeps his own misjudgement, whatever the deck's officer corrects", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    hold(w, 300);
    const first = errors(broadside(w)), second = errors(broadside(w));
    expect(first.size).toBeGreaterThan(10);
    expect(spread(second, "upper-starboard-3", "upper-starboard-9")).toBeCloseTo(spread(first, "upper-starboard-3", "upper-starboard-9"), 9);
    expect(spread(second, "upper-starboard-1", "upper-starboard-12")).toBeCloseTo(spread(first, "upper-starboard-1", "upper-starboard-12"), 9);
  });

  it("keeps his error as a share of the range as she closes", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    hold(w, 300);
    const first = errors(broadside(w));
    const target = w.ships.find((v) => v.id === "target")!.ship;
    target.y += 300; // she is 600 m off now
    const second = errors(broadside(w));
    expect(spread(second, "upper-starboard-3", "upper-starboard-9")).toBeCloseTo(spread(first, "upper-starboard-3", "upper-starboard-9"), 9);
  });

  it("judges afresh a new target, and the same target after five minutes without firing at her", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    hold(w, 300);
    const first = errors(broadside(w));
    const me = ours(w).ship;
    addVessel(w, { id: "other", cls: APOLLO, name: "Other", preset: "bare poles", heading: 90, speedKn: 0, x: me.x + 100, y: me.y - 900, weatherliness: F5_WEATHERLINESS });
    setGunTarget(w, "other");
    const other = errors(broadside(w));
    expect(spread(other, "upper-starboard-3", "upper-starboard-9")).not.toBeCloseTo(spread(first, "upper-starboard-3", "upper-starboard-9"), 6);
    setGunTarget(w, "target");
    hold(w, 300);
    const later = errors(broadside(w));
    expect(spread(later, "upper-starboard-3", "upper-starboard-9")).not.toBeCloseTo(spread(first, "upper-starboard-3", "upper-starboard-9"), 6);
  });
});

/** Each upper-deck gun's estimate now: its error in range (a share), and its line (deg). */
const estimates = (w: World) => Object.entries(ours(w).guns!.state).filter(([id, s]) => id.startsWith("upper-starboard") && s.estimate).map(([, s]) => s.estimate!);
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!;
const fellIn = (events: GameEvent[]) => events.filter((e) => e.type === "ShotFell").map((e) => e.data!);

describe("watching the fall (F3)", () => {
  it("records where each shot first fell against the point aimed at: short is minus, over is plus", () => {
    const near = engaged({ south: 1900 }); // the low side, heeled toward her: short
    runOut(near, "starboard");
    hold(near, 300, { heel: 10 });
    fireBroadside(near);
    const short = fellIn(hold(near, 10, { heel: 10 }));
    expect(short.length).toBeGreaterThan(15);
    expect(short.filter((f) => f.gun!.toString().startsWith("upper")).every((f) => (f.along as number) < -500 && f.kind === "splash")).toBe(true);
    const far = engaged({ south: -120 }); // the high side, heeled away, close aboard: over
    runOut(far, "larboard");
    hold(far, 300, { heel: 10 });
    fireBroadside(far);
    const over = fellIn(hold(far, 10, { heel: 10 })).filter((f) => f.gun!.toString().startsWith("upper"));
    expect(over.every((f) => (f.along as number) > 0)).toBe(true);
  });

  it("closes a crack crew's estimates on a moored target round by round, firing as they bear, and a raw crew's more slowly", () => {
    // Over three seeds: one seed's first estimates may be close already by chance.
    const closing = (gunnery: number) => [1, 2, 3].reduce((sum, seed) => {
      const w = engaged({ south: 900, gunnery, seed });
      runOut(w, "starboard");
      hold(w, 300);
      fireAsTheyBear(w);
      hold(w, 1); // the first round fired, its fall not yet seen
      const first = median(estimates(w).map((e) => Math.abs(e.error)));
      hold(w, 450); // six rounds for a crack crew, three for a raw one
      const last = median(estimates(w).map((e) => Math.abs(e.error)));
      return { first: sum.first + first / 3, last: sum.last + last / 3 };
    }, { first: 0, last: 0 });
    const crack = closing(1), raw = closing(0);
    expect(crack.last).toBeLessThan(0.05);
    expect(crack.last).toBeLessThan(crack.first);
    expect(raw.last).toBeLessThan(raw.first);
    expect(raw.last).toBeGreaterThan(crack.last);
  });

  it("corrects a broadside as a whole: every gun of the deck by one amount, against the deck's fall", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    hold(w, 0.5); // fired, the shot still in the air
    const before = new Map(Object.entries(ours(w).guns!.state).map(([id, s]) => [id, s.estimate?.error]));
    const falls = fellIn(hold(w, 30)).filter((f) => f.gun!.toString().startsWith("upper"));
    const upper = Object.entries(ours(w).guns!.state).filter(([id]) => id.startsWith("upper-starboard"));
    const moved = upper.map(([id, s]) => s.estimate!.error - before.get(id)!);
    expect(moved.every((d) => Math.abs(d - moved[0]!) < 1e-12)).toBe(true);
    expect(moved[0]).not.toBe(0);
    expect(Math.sign(moved[0]!)).toBe(-Math.sign(median(falls.map((f) => f.along as number))));
  });

  it("brings the line ahead of a target crossing at 6 knots, by seeing the shot pass astern of her", () => {
    const w = engaged({ south: 900, gunnery: 1 });
    runOut(w, "starboard");
    const target = w.ships.find((v) => v.id === "target")!;
    hold(w, 300);
    target.ship.x = ours(w).ship.x - 420;
    fireAsTheyBear(w);
    for (let t = 0; t < 270; t += 0.5) {
      target.ship.u = 6 * 0.5144; // under way to the east, across our starboard beam: to our left as we look at her
      hold(w, 0.5);
    }
    expect(median(estimates(w).map((e) => e.line))).toBeLessThan(-0.1); // laid left of her: ahead
  });

  it("corrects blank powder as ball: the umpires call where the notional shot fell", () => {
    const w = engaged({ south: 900 });
    issuePowder(w, 5, true);
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    hold(w, 0.5);
    const before = estimates(w).map((e) => e.error);
    expect(before.length).toBeGreaterThan(10);
    hold(w, 30);
    const after = estimates(w).map((e) => e.error);
    expect(after[0]).not.toBe(before[0]);
  });

  it("takes nothing from a shot fired at the carriage's limit: the low side heeled short knows its guns could reach no farther", () => {
    const w = engaged({ south: 1900 });
    runOut(w, "starboard");
    hold(w, 300, { heel: 10 });
    fireBroadside(w);
    hold(w, 0.5, { heel: 10 });
    const before = estimates(w).map((e) => e.error);
    expect(before.length).toBeGreaterThan(10);
    hold(w, 30, { heel: 10 });
    expect(estimates(w).map((e) => e.error)).toEqual(before);
  });
});

describe("the broadside's fall reported (F4)", () => {
  it("is reported by the officer of the quarters once the shot have fallen, routinely, and named in status", () => {
    const w = engaged({ south: 900 });
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    const events = hold(w, 30);
    const fell = events.filter((e) => e.type === "BroadsideFell");
    expect(fell).toHaveLength(1);
    expect(isRoutine(fell[0]!)).toBe(true);
    expect(describeEvent(fell[0]!, w)).toMatch(/^Lieutenant of the main deck: (Short|Over|Fair|The main deck)/);
    expect(perceive(w).quarters).toMatch(/the last broadside fell (short|over|fair on her)/);
  });
});

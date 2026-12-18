/**
 * Firing the great guns (docs/design/gunnery.md, model 3; D4): each gun fires when it is loaded, run
 * out and pointed, its arc holds the target and the roll is in its window; "fire as they bear" and "fire
 * a broadside"; the heel cuts the low side's reach and lifts the high side's over a close target.
 */
import { describe, expect, it } from "vitest";
import { POINT_S, LOAD_S, PORTS_S, RUN_OUT_S } from "../../src/crew/gun-drill.ts";
import { aimAt, ceaseFiring, fireAsTheyBear, fireBroadside, type Shot } from "../../src/orders/firing.ts";
import { gunsOf, issuePowder, runOut } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { envOf, ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { rollAt, rollPeriod } from "../../src/sailing/roll.ts";
import { engaged, frigateAtSea, hold, sail } from "./support.ts";

const shotsIn = (events: GameEvent[]): Shot[] => events.filter((e) => e.type === "ShotsFired").flatMap((e) => e.data!.shots as Shot[]);
/** How far a gun's side of the deck is raised by her roll at a moment (deg). */
const sideRoll = (w: World, side: string, t: number) => (side === "starboard" ? -1 : 1) * rollAt(t, ours(w).cls, ours(w).ship, envOf(w), ours(w).id).angle;

describe("firing the great guns", () => {
  it("will not fire without a target, nor before she is cleared for action", () => {
    const w = frigateAtSea();
    expect(fireAsTheyBear(w)).toEqual({ ok: false, why: "not at quarters" });
    beatToQuarters(w);
    sail(w, CLEAR_FOR_ACTION + 1);
    expect(fireAsTheyBear(w)).toEqual({ ok: false, why: "no target" });
  });

  it("fires each gun as it bears, in a smooth sea as soon as it is pointed, and again a round later", () => {
    const w = engaged();
    gunsOf(ours(w)).steady = true; // the drill's mean times (ragged fire: ragged-fire.test.ts)
    const t0 = w.t;
    runOut(w, "starboard");
    expect(fireAsTheyBear(w)).toMatchObject({ ok: true });
    const shots = shotsIn(hold(w, 420)).filter((s) => s.gun === "upper-starboard-7");
    expect(shots.length).toBeGreaterThanOrEqual(2);
    expect(shots[0]!.t - t0).toBeCloseTo(RUN_OUT_S + PORTS_S + POINT_S, -1); // loaded and cast loose at quarters: run out, the port triced up, point
    expect(Math.abs(shots[1]!.t - shots[0]!.t - (LOAD_S + RUN_OUT_S + POINT_S))).toBeLessThanOrEqual(1); // a round: two minutes, to the step
    expect(shots[0]!.laid).toBeNull();
    expect(Math.abs(shots[0]!.reach - shots[0]!.judged)).toBeLessThan(0.02 * shots[0]!.judged); // laid for the range he judges
    expect(Math.abs(shots[0]!.judged / shots[0]!.range - 1)).toBeLessThan(0.45); // within three of his spreads at 900 m
  });

  it("fires no gun whose arc does not hold her", () => {
    const w = engaged({ south: 300, east: 900 }); // broad on the bow, 70 degrees forward of the beam
    runOut(w);
    fireAsTheyBear(w);
    expect(shotsIn(hold(w, 400))).toHaveLength(0);
  });

  it("fires as they bear only the guns whose shot can reach her (P9 matches: a broadside wasted at twelve cables)", () => {
    const far = engaged({ south: 2200 }); // beyond any gun's first graze at full elevation
    runOut(far, "starboard");
    fireAsTheyBear(far);
    expect(shotsIn(hold(far, 400))).toHaveLength(0);
    const near = engaged({ south: 1300 }); // the long guns reach, laid high; the carronades do not
    runOut(near, "starboard");
    fireAsTheyBear(near);
    const shots = shotsIn(hold(near, 400));
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.some((s) => s.gun.startsWith("upper"))).toBe(true);
    const kind = (id: string) => ours(near).cls.armament!.find((g) => g.id === id)!.kind;
    expect(shots.some((s) => kind(s.gun).startsWith("carronade"))).toBe(false); // the carronades' reach is short
  });

  it("fires a broadside: every gun of the side that is ready, at one moment, then reloads", () => {
    const w = engaged();
    runOut(w, "starboard");
    hold(w, 300);
    expect(fireBroadside(w)).toMatchObject({ ok: true, side: "starboard", ready: 22 });
    const events = hold(w, 5);
    const shots = shotsIn(events);
    expect(shots).toHaveLength(22);
    expect(new Set(shots.map((s) => s.t)).size).toBe(1);
    expect(events.find((e) => e.type === "ShotsFired")!.data).toMatchObject({ side: "starboard", broadside: true, guns: 22 });
    expect(fireBroadside(w)).toEqual({ ok: false, why: "none run out", side: "starboard" }); // all recoiled and loading
    expect(shotsIn(hold(w, 300))).toHaveLength(0); // a broadside is fired once
  });

  it("ceases firing when told", () => {
    const w = engaged();
    runOut(w, "starboard");
    fireAsTheyBear(w);
    hold(w, 200);
    expect(ceaseFiring(w)).toEqual({ ok: true });
    expect(shotsIn(hold(w, 300))).toHaveLength(0);
    expect(ceaseFiring(w)).toEqual({ ok: false, why: "not firing" });
  });

  it("fires blank when the powder issued is blank", () => {
    const w = engaged();
    issuePowder(w, 3, true);
    runOut(w, "starboard");
    fireAsTheyBear(w);
    const shots = shotsIn(hold(w, 200));
    expect(shots.length).toBeGreaterThan(0);
    expect(shots.every((s) => s.blank)).toBe(true);
  });

  describe("the heel (the user, 2026-12-06)", () => {
    it("cuts the low side's reach: heeled toward a far target, the shot falls short where the high side's reaches", () => {
      const low = engaged({ south: 1900 }); // starboard: the low side, heeled to starboard
      const high = engaged({ south: -1900 }); // larboard: the high side
      for (const [w, side] of [[low, "starboard"], [high, "larboard"]] as const) { runOut(w, side); hold(w, 300, { heel: 10 }); fireBroadside(w); }
      const short = shotsIn(hold(low, 5, { heel: 10 })), reaching = shotsIn(hold(high, 5, { heel: 10 }));
      const upper = (s: Shot[]) => s.filter((x) => x.gun.startsWith("upper"));
      // Each gun's captain lays for the range he judges: the high side's guns reach it, the low side's cannot.
      expect(upper(short).every((s) => s.laid === "short" && s.reach < 0.5 * s.judged)).toBe(true);
      // A captain on the high side who judges her much nearer than she is cannot depress enough: over, past his range.
      expect(upper(reaching).every((s) => (s.laid === null && Math.abs(s.reach - s.judged) < 0.02 * s.judged) || (s.laid === "over" && s.reach > s.judged))).toBe(true);
      expect(upper(reaching).filter((s) => s.laid === null).length).toBeGreaterThan(upper(reaching).length / 2);
    });

    it("fires over a close target from the high side, and the low side bears on her hull", () => {
      const high = engaged({ south: -120 }), low = engaged({ south: 120 });
      for (const [w, side] of [[high, "larboard"], [low, "starboard"]] as const) { runOut(w, side); hold(w, 300, { heel: 10 }); fireBroadside(w); }
      const over = shotsIn(hold(high, 5, { heel: 10 })).filter((s) => s.gun.startsWith("upper"));
      const onHull = shotsIn(hold(low, 5, { heel: 10 })).filter((s) => s.gun.startsWith("upper"));
      expect(over.every((s) => s.laid === "over" && s.reach > 2 * s.range)).toBe(true);
      expect(onHull.every((s) => s.laid === null)).toBe(true);
    });
  });

  describe("the roll (the user, 2026-12-06)", () => {
    it("waits for her to come upright to fire at the hull: each gun in its own window", () => {
      const w = engaged();
      runOut(w, "starboard");
      fireAsTheyBear(w);
      const shots = shotsIn(hold(w, 400, { sea: 2 }));
      expect(shots.length).toBeGreaterThan(20);
      for (const s of shots) {
        expect(Math.abs(sideRoll(w, "starboard", s.window))).toBeLessThan(0.05);
        expect(s.window - s.readyAt).toBeGreaterThanOrEqual(-0.5);
        expect(s.window - s.readyAt).toBeLessThanOrEqual(rollPeriod(ours(w).cls) / 2 + 0.5); // within half a roll, never more
      }
      expect(new Set(shots.map((s) => s.window)).size).toBeGreaterThan(1);
    });

    it("waits for the engaged side to rise to fire at her rigging, and lays higher", () => {
      const w = engaged();
      runOut(w, "starboard");
      aimAt(w, "rigging");
      fireAsTheyBear(w);
      const shots = shotsIn(hold(w, 400, { sea: 2 }));
      expect(shots.length).toBeGreaterThan(10);
      for (const s of shots) {
        expect(sideRoll(w, "starboard", s.window + 0.2)).toBeGreaterThan(sideRoll(w, "starboard", s.window - 0.2)); // rising
        expect(s.aim).toBe("rigging");
      }
    });

    it("puts a broadside in one window, with one moment's error for every gun", () => {
      const w = engaged();
      runOut(w, "starboard");
      hold(w, 300, { sea: 2 });
      fireBroadside(w);
      const shots = shotsIn(hold(w, 10, { sea: 2 }));
      expect(shots).toHaveLength(22);
      expect(new Set(shots.map((s) => s.window)).size).toBe(1);
      expect(new Set(shots.map((s) => s.rollError.toFixed(9))).size).toBe(1);
    });

    it("errs less in the roll with a crack crew than a new one", () => {
      const rms = (gunnery: number) => {
        const w = engaged({ gunnery });
        runOut(w, "starboard");
        fireAsTheyBear(w);
        const shots = shotsIn(hold(w, 900, { sea: 2 }));
        return Math.sqrt(shots.reduce((n, s) => n + s.rollError ** 2, 0) / shots.length);
      };
      expect(rms(1)).toBeLessThan(0.8 * rms(0));
    });

    it("does not wait in a smooth sea", () => {
      const w = engaged();
      runOut(w, "starboard");
      fireAsTheyBear(w);
      for (const s of shotsIn(hold(w, 300))) {
        expect(s.window - s.readyAt).toBeLessThanOrEqual(0.5);
        expect(Math.abs(s.rollError)).toBeLessThan(0.01); // the sea never quite flat between steps
      }
    });
  });

  it("keeps a record of the shot for the god view, the last few seconds of it", () => {
    const w = engaged();
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    hold(w, 2);
    expect(gunsOf(ours(w)).shots!.length).toBe(22);
    hold(w, 60);
    expect(gunsOf(ours(w)).shots!.length).toBe(0);
  });
});

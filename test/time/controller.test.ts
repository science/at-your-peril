import { describe, expect, it } from "vitest";
import { knots } from "../../src/core/units.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { advance, createClock, interrupts, pause, resume, runTo, runUntil } from "../../src/time/controller.ts";
import { frigateAtSea } from "../orders/support.ts";

describe("time controller", () => {
  it("runs at the chosen rate: ten seconds at ×20 is two hundred seconds of game time", () => {
    const clock = createClock(frigateAtSea(), { rate: 20, autoPause: false });
    advance(clock, 10);
    expect(clock.world.t).toBe(200);
  });

  it("does nothing while paused, and carries fractions of a step between calls", () => {
    const clock = createClock(frigateAtSea(), { rate: 1, autoPause: false });
    pause(clock);
    advance(clock, 30);
    expect(clock.world.t).toBe(0);
    resume(clock);
    for (let i = 0; i < 10; i++) advance(clock, 0.1);
    expect(clock.world.t).toBeCloseTo(1, 9);
  });

  it("next: runs until the order in force is done, stopping on that very step", () => {
    const clock = createClock(frigateAtSea({ heading: 90 }), { rate: 1, autoPause: true });
    issueOrder(clock.world, { kind: "steer", heading: 140 });
    const r = runUntil(clock, { maxSeconds: 1800 });
    expect(r.reason).toBe("completed");
    expect(r.events.at(-1)?.type).toBe("OrderCompleted");
    expect(r.events.at(-1)?.t).toBe(clock.world.t);
  });

  it("an interrupt stops it early and pauses the game, with auto-pause on", () => {
    const clock = createClock(frigateAtSea({ heading: 360 - 61.875, speedKn: 6 }), { rate: 1, autoPause: true });
    issueOrder(clock.world, { kind: "beat-to", bearing: 0, distanceNm: 3 });
    scheduleWindChange(clock.world.wind, { at: 600, over: 120, toSpeed: knots(27) });
    const r = runUntil(clock, { maxSeconds: 4 * 3600 });
    expect(r.reason).toBe("interrupt");
    expect(r.event?.type).toBe("WindRising");
    expect(clock.paused).toBe(true);
    expect(clock.interrupt).toBe(r.event);
    expect(clock.world.t).toBeLessThan(800);
  });

  it("with auto-pause off the clock runs on through events, which are still reported", () => {
    const clock = createClock(frigateAtSea({ heading: 360 - 61.875, speedKn: 6 }), { rate: 1, autoPause: false });
    issueOrder(clock.world, { kind: "beat-to", bearing: 0, distanceNm: 3 });
    issueOrder(clock.world, { kind: "make-sail", preset: "reefed topsails and topgallants" });
    scheduleWindChange(clock.world.wind, { at: 1200, over: 120, toSpeed: knots(26) });
    const r = runUntil(clock, { maxSeconds: 5 * 3600, stopOnCompletion: false, until: () => clock.world.order === null });
    expect(r.reason).toBe("completed");
    expect(r.events.some((e) => e.type === "WindRising")).toBe(true);
  });

  it("small matters interrupt real-time play but not a long passage at ×100", () => {
    const shift = { t: 0, type: "WindShift", significance: 1 as const };
    expect(interrupts(shift, 1, true)).toBe(true);
    expect(interrupts(shift, 100, true)).toBe(false);
    const dismasted = { t: 0, type: "SparCarriedAway", significance: 3 as const };
    expect(interrupts(dismasted, 100, true)).toBe(true);
    expect(interrupts(dismasted, 1, false)).toBe(false);
  });

  it("time compression does not change what happens: same seed, same history at any rate", () => {
    const history = (play: (clock: ReturnType<typeof createClock>) => void) => {
      const clock = createClock(frigateAtSea({ seed: 4 }), { rate: 1, autoPause: false });
      issueOrder(clock.world, { kind: "steer", heading: 150 });
      issueOrder(clock.world, { kind: "make-sail", preset: "reefed topsails" });
      const events: unknown[] = [];
      clock.onEvent = (e) => events.push(e);
      play(clock);
      return JSON.stringify({ t: clock.world.t, ship: clock.world.ship, events });
    };
    const realTime = history((c) => { for (const wall of [0.7, 13, 2.25, 100, 84.05, 400]) advance(c, wall); });
    const at100 = history((c) => { c.rate = 100; advance(c, 6); });
    const next = history((c) => { runUntil(c, { maxSeconds: 600, stopOnCompletion: false }); });
    expect(at100).toBe(realTime);
    expect(next).toBe(realTime);
  });
});

describe("hooks", () => {
  it("calls onStep after every step", () => {
    const clock = createClock(frigateAtSea(), { rate: 1, autoPause: false });
    let n = 0;
    clock.onStep = () => n++;
    advance(clock, 5);
    expect(n).toBe(10);
  });
});

describe("runTo (replay)", () => {
  it("steps to an exact game time through every interrupt, calling the hooks", () => {
    const w = frigateAtSea({ heading: 300, speedKn: 6 });
    const clock = createClock(w, { rate: 1, autoPause: true });
    issueOrder(w, { kind: "tack" }); // raises events that would pause a real-time game
    let n = 0;
    clock.onStep = () => n++;
    runTo(clock, 120);
    expect(w.t).toBe(120);
    expect(n).toBe(240);
    runTo(clock, 100); // never backwards
    expect(w.t).toBe(120);
  });
});

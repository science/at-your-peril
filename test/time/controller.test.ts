import { describe, expect, it } from "vitest";
import { knots } from "../../src/core/units.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { advance, createClock, interrupts, pause, resume, runTo, runUntil } from "../../src/time/controller.ts";
import { frigateAtSea } from "../orders/support.ts";
import { ours } from "../../src/orders/world.ts";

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
    clock.autoPause = "aggressive"; // normal is told of a rising wind, and runs on (T115)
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
    // Topsails, and the wind rising only to the bottom of force 6: sail she can carry. (Under more, or in
    // more wind, her jib splits, and with her jib gone she will not keep a close-hauled course: she flies up
    // into the wind and is boxed off, again and again. Her old, fast sternway hid that; the handoff log has it.)
    issueOrder(clock.world, { kind: "make-sail", preset: "topsails" });
    scheduleWindChange(clock.world.wind, { at: 1200, over: 120, toSpeed: knots(22) });
    const r = runUntil(clock, { maxSeconds: 5 * 3600, stopOnCompletion: false, until: () => ours(clock.world).order === null });
    expect(r.reason).toBe("completed");
    expect(r.events.some((e) => e.type === "WindRising")).toBe(true);
  });

  it("small matters interrupt real-time play but not a long passage at ×100", () => {
    const shift = { t: 0, type: "WindShift", significance: 1 as const };
    expect(interrupts(shift, 1, "aggressive")).toBe(true);
    expect(interrupts(shift, 100, "aggressive")).toBe(false);
    const dismasted = { t: 0, type: "SparCarriedAway", significance: 3 as const };
    expect(interrupts(dismasted, 100, true)).toBe(true);
    expect(interrupts(dismasted, 1, false)).toBe(false);
  });

  describe("auto-pause: normal and aggressive", () => {
  const ev = (type: string, significance: 0 | 1 | 2 | 3, data?: Record<string, unknown>) => ({ t: 0, type, significance, data });

  it("normal lets routine successes pass at every rate: sail set, a tack or wear done, a mark rounded", () => {
    for (const rate of [1, 5, 20, 100]) {
      expect(interrupts(ev("SailPlanSet", 1), rate, "normal")).toBe(false);
      expect(interrupts(ev("ManoeuvreCompleted", 1), rate, "normal")).toBe(false);
      expect(interrupts(ev("MarkRounded", 2), rate, "normal")).toBe(false);
      for (const kind of ["make-sail", "tack", "wear", "heave-to", "full-and-by", "steer"]) {
        expect(interrupts(ev("OrderCompleted", 2, { kind }), rate, "normal"), kind).toBe(false);
      }
    }
  });

  it("normal still stops for what needs the captain: trouble, a question that cannot wait, an objective reached (T115: stops.ts)", () => {
    expect(interrupts(ev("Inquiry", 2, { kind: "false-colours" }), 100, "normal")).toBe(true);
    expect(interrupts(ev("SparCarriedAway", 3), 100, "normal")).toBe(true);
    expect(interrupts(ev("Finished", 3), 100, "normal")).toBe(true);
    for (const kind of ["round", "make-for", "bring-to", "beat-to", "sail-course"]) {
      expect(interrupts(ev("OrderCompleted", 2, { kind }), 20, "normal"), kind).toBe(true);
    }
    expect(interrupts(ev("OrderCompleted", 2, { kind: "steer", distanceNm: 3 }), 20, "normal")).toBe(true);
  });

  it("a boat's signal stops normal play once, at its execution with the captain conning; the lookout's cry and the reading are told (T115)", () => {
    for (const rate of [1, 5]) {
      expect(interrupts(ev("SignalSeen", 1, { role: "lookout" }), rate, "normal")).toBe(false);
      expect(interrupts(ev("SignalRead", 2, { role: "signal-midshipman" }), rate, "normal")).toBe(false);
      expect(interrupts(ev("RecallAnswered", 1, { role: "signal-midshipman" }), rate, "normal")).toBe(false);
      // The preparative down, the master keeping station on her: he turns where she turned, and nothing is asked of the captain.
      expect(interrupts(ev("SignalExecuted", 1, { kept: true }), rate, "normal")).toBe(false);
      // The captain conning: it is the moment he acts on.
      expect(interrupts(ev("SignalExecuted", 1, {}), rate, "normal")).toBe(true);
      // Aggressive stops for them all.
      for (const type of ["SignalSeen", "RecallAnswered", "SignalExecuted"]) expect(interrupts(ev(type, 1, { kept: true }), rate, "aggressive"), type).toBe(true);
    }
  });

  it("aggressive stops after everything worth a line, as auto-pause always did", () => {
    expect(interrupts(ev("SailPlanSet", 1), 1, "aggressive")).toBe(true);
    expect(interrupts(ev("OrderCompleted", 2, { kind: "tack" }), 100, "aggressive")).toBe(true);
    expect(interrupts(ev("SailPlanSet", 1), 100, "aggressive")).toBe(false); // small matters still pass a long passage at ×100
    expect(interrupts(ev("SparCarriedAway", 3), 100, "off")).toBe(false);
  });

  it("in real-time play, a tack that goes well does not stop the clock under normal auto-pause", () => {
    const play = (mode: "normal" | "aggressive") => {
      const clock = createClock(frigateAtSea({ heading: 360 - 61.875, speedKn: 6 }), { rate: 5, autoPause: mode });
      issueOrder(clock.world, { kind: "tack" });
      for (let i = 0; i < 60 && !clock.paused; i++) advance(clock, 1);
      return clock;
    };
    expect(play("aggressive").interrupt?.type).toMatch(/ManoeuvreCompleted|OrderCompleted/);
    const normal = play("normal");
    expect(normal.paused).toBe(false);
    expect(ours(normal.world).order).toBe(null); // the tack is done
  });

  it("true and false still mean normal and off", () => {
    expect(createClock(frigateAtSea(), { autoPause: true }).autoPause).toBe("normal");
    expect(createClock(frigateAtSea(), { autoPause: false }).autoPause).toBe("off");
    expect(createClock(frigateAtSea()).autoPause).toBe("normal");
  });
});

  it("time compression does not change what happens: same seed, same history at any rate", () => {
    const history = (play: (clock: ReturnType<typeof createClock>) => void) => {
      const clock = createClock(frigateAtSea({ seed: 4 }), { rate: 1, autoPause: false });
      issueOrder(clock.world, { kind: "steer", heading: 150 });
      issueOrder(clock.world, { kind: "make-sail", preset: "reefed topsails" });
      const events: unknown[] = [];
      clock.onEvent = (e) => events.push(e);
      play(clock);
      return JSON.stringify({ t: clock.world.t, ship: ours(clock.world).ship, events });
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

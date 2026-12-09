/**
 * What stops the game while the cutter leads, under normal auto-pause at x1 (the user's UAT,
 * 2026-12-08: "it interrupts 3 times on every flag but only the midshipman's info needs to pause").
 * With the master keeping station astern of her, a signal stops the game once, at the reading: the
 * lookout's cry and the preparative coming down are said and the game runs on.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { advance, interrupts, resume } from "../../src/time/controller.ts";
import type { GameEvent } from "../../src/orders/world.ts";
import { frigateAtSea } from "./support.ts";

const waitFor = (s: Session, done: () => boolean, minutes: number) => {
  for (let i = 0; i < minutes && !done(); i++) execute(s, "wait 1");
};

describe("a boat's signals under normal auto-pause", () => {
  it("stop the game once each, at the midshipman's reading, while the master keeps station on her", () => {
    const s = createSession(frigateAtSea({ preset: "topsails", speedKn: 3, windKn: 12, heading: 60, seed: 1 }));
    const w = s.clock.world;
    execute(s, "heave to");
    waitFor(s, () => w.ships[0]!.crew.manoeuvre === null && w.t > 120, 10);
    execute(s, "hoist out the cutter");
    waitFor(s, () => /lies alongside under our lee, manned/.test(execute(s, "status").join("\n")), 20);
    let away = execute(s, "away the cutter").join("\n");
    for (let i = 0; i < 10 && !/The cutter's away, sir/.test(away); i++) away = execute(s, "wait 1").join("\n");
    execute(s, "keep station two cables astern of the cutter");
    expect(w.ships[0]!.crew.station).toMatchObject({ vessel: "first-cutter", mode: "station" });

    const stops: GameEvent[] = [], said: GameEvent[] = [];
    s.clock.rate = 1;
    s.clock.autoPause = "normal";
    s.clock.onEvent = (e) => { if (/^Signal|^Recall/.test(e.type)) said.push(e); };
    resume(s.clock);
    const end = w.t + 40 * 60;
    while (w.t < end && !said.some((e) => e.type === "SignalRead" && /completed/.test(String(e.data?.words)))) {
      advance(s.clock, 10);
      if (s.clock.paused) { if (s.clock.interrupt) stops.push(s.clock.interrupt); resume(s.clock); }
    }
    const reads = said.filter((e) => e.type === "SignalRead");
    expect(reads.length).toBeGreaterThanOrEqual(2);
    expect(said.some((e) => e.type === "SignalSeen")).toBe(true);
    expect(said.some((e) => e.type === "SignalExecuted" && e.data?.kept === true)).toBe(true);
    const signalStops = stops.filter((e) => /^Signal|^Recall/.test(e.type));
    expect(signalStops.map((e) => e.type)).toEqual(reads.map(() => "SignalRead"));
    expect(said.filter((e) => interrupts(e, 1, "normal")).every((e) => e.type === "SignalRead")).toBe(true);
  });
});

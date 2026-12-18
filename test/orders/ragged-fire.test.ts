/**
 * Ragged fire (the user's UAT, 2026-12-18): "The reload clock for each gun may be too synchronized. With fire as they
 * bear set as the order, the guns should be loading and firing pretty distinctly." Each load and each run-out takes
 * its own time, about 17% either way (gunnery.md, Decided here), and each gun captain is a little quicker or slower
 * than the next, for the whole action; the mean round by the crew's skill is unchanged. Drawn from the ship's own
 * dice, so the world's draws are not moved.
 */
import { describe, expect, it } from "vitest";
import { LOAD_S, POINT_S, RUN_OUT_S } from "../../src/crew/gun-drill.ts";
import { fireAsTheyBear, type Shot } from "../../src/orders/firing.ts";
import { runOut } from "../../src/orders/guns.ts";
import { type GameEvent, type World } from "../../src/orders/world.ts";
import { engaged, hold } from "./support.ts";

const shotsIn = (events: GameEvent[]): Shot[] => events.filter((e) => e.type === "ShotsFired").flatMap((e) => e.data!.shots as Shot[]);
const sd = (xs: number[]) => { const m = xs.reduce((a, b) => a + b, 0) / xs.length; return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / xs.length); };

/** Each starboard gun's shots, in order, over `seconds` of "fire as they bear" from the start. */
function firing(w: World, seconds: number, sea = 0): Map<string, number[]> {
  runOut(w, "starboard");
  fireAsTheyBear(w);
  const by = new Map<string, number[]>();
  for (const s of shotsIn(hold(w, seconds, { sea }))) by.set(s.gun, [...(by.get(s.gun) ?? []), s.t]);
  return by;
}
/** The time of each gun's n-th shot (from 0), for the guns that fired it. */
const round = (by: Map<string, number[]>, n: number) => [...by.values()].filter((ts) => ts.length > n).map((ts) => ts[n]!);

describe("ragged fire: each gun loads in its own time", () => {
  it("keeps the mean round by the crew's skill, with a spread of about a sixth either way", () => {
    const rounds: number[] = [];
    for (const seed of [1, 2, 3]) {
      for (const ts of firing(engaged({ seed }), 900).values()) for (let i = 1; i < ts.length; i++) rounds.push(ts[i]! - ts[i - 1]!);
    }
    const mean = rounds.reduce((a, b) => a + b, 0) / rounds.length, cycle = LOAD_S + RUN_OUT_S + POINT_S;
    expect(rounds.length).toBeGreaterThan(100);
    expect(Math.abs(mean / cycle - 1)).toBeLessThan(0.04);
    expect(sd(rounds) / mean).toBeGreaterThan(0.12);
    expect(sd(rounds) / mean).toBeLessThan(0.3);
  });

  it("starts as a broadside and grows ragged after a few rounds of fire as they bear", () => {
    const by = firing(engaged({ seed: 1 }), 900);
    const first = sd(round(by, 0)), fourth = sd(round(by, 3));
    expect(round(by, 3).length).toBeGreaterThan(8);
    expect(fourth).toBeGreaterThan(20);
    expect(fourth).toBeGreaterThan(3 * first);
    // Few of the fourth round's shots go together: no more than a third of the guns in any ten seconds.
    const ts = round(by, 3).sort((a, b) => a - b);
    const most = Math.max(...ts.map((t) => ts.filter((u) => u >= t && u < t + 10).length));
    expect(most).toBeLessThanOrEqual(Math.ceil(ts.length / 3));
  });

  it("stays ragged in a sea, where each gun waits for the roll", () => {
    const by = firing(engaged({ seed: 1 }), 900, 2);
    expect(sd(round(by, 3))).toBeGreaterThan(20);
  });

  it("is the same at the same seed, and draws nothing from the world's dice", () => {
    const a = engaged({ seed: 4 }), b = engaged({ seed: 4 });
    expect([...firing(a, 600).entries()]).toEqual([...firing(b, 600).entries()]);
    expect(a.umpires?.["guns:apollo"]).toBeDefined();
  });
});

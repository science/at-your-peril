/** The white rock glimpsed by night (src/orders/rock-glimpse.ts; the user, 2026-12-29): seldom, for some tens of seconds, by the starlight between the clouds. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { marksAsSeen, marksSeen } from "../../src/orders/channel-sight.ts";
import { markOf, marksStand, measureAngle, takeBearing, waitForBearing } from "../../src/orders/marks.ts";
import { rockGlimpse, rockSeen } from "../../src/orders/rock-glimpse.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { shoreSeenAnswer } from "../../src/present/shore-seen.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const NIGHT = (18.5 - 8) * 3600, HOURS = 4;
/** Lying at a place on the line, so many metres in from the pool, at such a time. */
function lying(along: number, t = NIGHT): World {
  const w = start(), me = ours(w).ship;
  Object.assign(me, onTheLine(along), { heading: PILOTS_LINE + 180, u: 0, v: 0 });
  w.t = t;
  return w;
}
/** Each time it is made out through the glass from there, in four hours of the dark: how long (s). */
function spells(along: number, seen = rockSeen): number[] {
  const w = lying(along), out: number[] = [];
  let run = 0;
  for (let s = 0; s < HOURS * 3600; s++) { w.t = NIGHT + s; if (seen(w)) run++; else if (run) { out.push(run); run = 0; } }
  return out;
}
/** The first moment of the dark at which it is well seen from the pool. */
function glimpsed(along = 0): World {
  const w = lying(along);
  while ((rockGlimpse(w)?.glass ?? 0) < 0.4) w.t++;
  return w;
}

describe("the white rock in the dark", () => {
  it("from the pool is made out every few minutes, for some tens of seconds", () => {
    const s = spells(0);
    expect(s.length / HOURS).toBeGreaterThan(8); expect(s.length / HOURS).toBeLessThan(16);
    expect(Math.max(...s)).toBeLessThanOrEqual(70);
    expect(s.reduce((a, b) => a + b, 0) / s.length).toBeGreaterThan(20);
  });
  it("is made out less often from half-way down the channel, and hardly ever from the bar", () => {
    const pool = spells(0).length, half = spells(-750).length, bar = spells(-1500).length;
    expect(half).toBeLessThan(0.8 * pool); expect(half).toBeGreaterThan(0.25 * pool);
    expect(bar).toBeLessThan(0.15 * pool);
  });
  it("with the naked eye is barely there at its best from the pool", () => {
    const w = lying(0);
    let most = 0;
    for (let s = 0; s < HOURS * 3600; s++) { w.t = NIGHT + s; most = Math.max(most, rockGlimpse(w)?.eye ?? 0); }
    expect(most).toBeLessThan(0.15);
  });
  it("comes and goes by degrees, over some seconds", () => {
    const w = lying(0);
    let was = 0, most = 0;
    for (let s = 0; s < 3600; s++) { w.t = NIGHT + s; const g = rockGlimpse(w)?.glass ?? 0; most = Math.max(most, Math.abs(g - was)); was = g; }
    expect(most).toBeLessThan(0.35);
  });
  it("is no matter of the dice: the same hour tells the same, and nothing is drawn", () => {
    const w = glimpsed(), dice = JSON.stringify(w.rng.getState());
    expect(rockGlimpse(w)).toEqual(rockGlimpse(w));
    captainFrame(w); takeBearing(w, markOf(w, "rock")!);
    expect(JSON.stringify(w.rng.getState())).toBe(dice);
  });
  it("another game has other clouds", () => {
    const w = lying(0), o = pilotsLevel(2);
    expect(o.channel!.clouds).not.toBe(w.channel!.clouds);
  });
  it("is none of the twilight's: till the night is down there are no glimpses", () => {
    const w = lying(0, (16.9 - 8) * 3600);
    for (let s = 0; s < 600; s++) { w.t++; expect(rockGlimpse(w)).toBeNull(); }
  });
});

describe("its bearing by night", () => {
  it("is had while it shows, ruled on the chart, and is the way in", () => {
    const w = glimpsed();
    expect(takeBearing(w, markOf(w, "rock")!)).toMatch(/^The white rock bears south by east, 169 degrees, sir\. I've ruled it on the chart\.$/);
  });
  it("is not had when it does not show, nor the mill's ever", () => {
    const w = glimpsed();
    expect(takeBearing(w, markOf(w, "mill")!)).toBe("I can't make out the mill in this light, sir.");
    expect(measureAngle(w, markOf(w, "rock")!, markOf(w, "mill")!)).toBe("I can't make out the mill in this light, sir.");
    expect(waitForBearing(w, markOf(w, "rock")!, 180)).toMatch(/glimpse/);
    while (rockSeen(w)) w.t++;
    expect(takeBearing(w, markOf(w, "rock")!)).toBe("I can't make out the white rock in this light, sir.");
    expect(waitForBearing(w, markOf(w, "rock")!, 180)).toBe("I can't make out the white rock in this light, sir.");
  });
  it("does not make the marks seen: nothing is steered by them", () => {
    const w = glimpsed();
    expect([marksSeen(w), marksAsSeen(w)]).toEqual([false, null]);
    expect(marksStand(w)).toBe("I can't make out the marks in this light, sir.");
  });
});

describe("the captain's frame by night", () => {
  const rock = (w: World) => captainFrame(w).landShapes!.find((m) => m.id === "rock")!;
  it("has the rock to be drawn as faintly as it shows, and to be held in the glass; the other marks as before", () => {
    const w = glimpsed(), f = captainFrame(w);
    expect(rock(w).glimpse!.glass).toBeGreaterThan(0.39); expect(rock(w).glimpse!.eye).toBeLessThan(0.15);
    expect(f.landmarks!.map((m) => m.id)).toEqual(["rock"]);
    for (const m of f.landShapes!) if (m.id !== "rock") expect(m).not.toHaveProperty("glimpse");
  });
  it("when it does not show has nothing more than it had", () => {
    const w = glimpsed();
    while (rockGlimpse(w)) w.t++;
    expect(rock(w)).not.toHaveProperty("glimpse"); expect(captainFrame(w).landmarks).toEqual([]);
  });
  it("names it only when he has held it in this glimpse: not for a bearing taken by day, nor in the last", () => {
    const w = glimpsed(), taken = () => captainFrame(w).landmarks!.find((m) => m.id === "rock")?.taken;
    w.channel!.sights = { bearings: { rock: { t: w.t - 4 * 3600, bearing: 169, at: { x: 0, y: 0 } } }, angles: {} };
    expect(taken()).toBeUndefined();
    takeBearing(w, markOf(w, "rock")!);
    expect(taken()).toEqual({ bearing: 169, t: w.t });
    while (rockGlimpse(w)) w.t++;
    while ((rockGlimpse(w)?.glass ?? 0) < 0.4) w.t++;
    expect(taken()).toBeUndefined();
  });
});

describe("asked what there is on the land", () => {
  it("the officer says what he can see of it, and at other times that it is too dark", () => {
    const w = glimpsed();
    w.sky = { ...w.sky!, dark: true };
    expect(shoreSeenAnswer(w)).toMatch(/pale/);
    while (rockGlimpse(w)) w.t++;
    expect(shoreSeenAnswer(w)).toMatch(/too dark to make out anything/);
  });
});

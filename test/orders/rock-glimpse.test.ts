/**
 * The white rock by night (src/orders/rock-glimpse.ts; the user, 2026-12-29): a faint light on its top every two to four minutes, all the way out to the bar, for the
 * captain's own eye. No bearing of it or of any other landmark is to be had after dark, by any road, and no officer speaks of it.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { marksAsSeen, marksSeen } from "../../src/orders/channel-sight.ts";
import { takeDeparture } from "../../src/orders/departure.ts";
import { markOf, marksStand, measureAngle, takeBearing, waitForAngle, waitForBearing } from "../../src/orders/marks.ts";
import { rockGlimpse } from "../../src/orders/rock-glimpse.ts";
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
/** When each light on it begins to be seen in the glass from there, in four hours of the dark, how long it lasts (s), and how plain it is at its best. */
function shows(along: number): { at: number; lasts: number; best: number }[] {
  const w = lying(along), out: { at: number; lasts: number; best: number }[] = [];
  let now: (typeof out)[number] | null = null;
  for (let s = 0; s < HOURS * 3600; s++) {
    w.t = NIGHT + s;
    const g = rockGlimpse(w)?.glass ?? 0;
    if (g > 0.1) { if (!now) out.push(now = { at: s, lasts: 0, best: 0 }); now.lasts++; now.best = Math.max(now.best, g); } else now = null;
  }
  return out;
}
/** The first moment of the dark at which its top is well lit, from the pool. */
function lit(along = 0): World {
  const w = lying(along);
  while ((rockGlimpse(w)?.glass ?? 0) < (along ? 0.2 : 0.4)) w.t++;
  return w;
}

describe("the light on the white rock in the dark", () => {
  it("comes every two to four minutes from the pool, from half-way and from the bar, for some tens of seconds", () => {
    for (const along of [0, -750, -1500]) {
      const s = shows(along), between = s.slice(1).map((x, k) => x.at - s[k]!.at);
      expect(Math.min(...between), `${along}`).toBeGreaterThanOrEqual(110); expect(Math.max(...between), `${along}`).toBeLessThanOrEqual(250);
      expect(Math.max(...s.map((x) => x.lasts)), `${along}`).toBeLessThanOrEqual(60);
      expect(Math.min(...s.slice(1, -1).map((x) => x.lasts)), `${along}`).toBeGreaterThanOrEqual(12);
    }
  });
  it("is fainter the farther off, and never so faint at the bar that it is wasted", () => {
    const best = (along: number) => Math.min(...shows(along).slice(1, -1).map((x) => x.best));
    expect(best(-1500)).toBeLessThan(best(-750)); expect(best(-750)).toBeLessThan(best(0));
    expect(best(-1500)).toBeGreaterThan(0.25);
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
    const w = lit(), dice = JSON.stringify(w.rng.getState());
    expect(rockGlimpse(w)).toEqual(rockGlimpse(w));
    captainFrame(w);
    expect(JSON.stringify(w.rng.getState())).toBe(dice);
  });
  it("another game has other clouds", () => expect(pilotsLevel(2).channel!.clouds).not.toBe(lying(0).channel!.clouds));
  it("is none of the twilight's: till the night is down there is none", () => {
    const w = lying(0, (16.9 - 8) * 3600);
    for (let s = 0; s < 600; s++) { w.t++; expect(rockGlimpse(w)).toBeNull(); }
  });
});

describe("no bearing after dark, by any road, though the light is on the rock", () => {
  it("nor of any other landmark: he is told that it is too dark for it, and nothing is entered or ruled", () => {
    const w = lit(), before = JSON.stringify([w.channel!.sights, w.chart, w.reckoned]);
    for (const m of w.channel!.marks) {
      expect(takeBearing(w, m)).toBe(`It's too dark to take a bearing of ${m.name}, sir.`);
      expect(waitForBearing(w, m, 180)).toBe(`It's too dark to take a bearing of ${m.name}, sir.`);
    }
    expect(JSON.stringify([w.channel!.sights, w.chart, w.reckoned])).toBe(before);
  });
  it("nor an angle by the sextant", () => {
    const w = lit(), a = markOf(w, "rock")!, b = markOf(w, "mill")!;
    expect(measureAngle(w, a, b)).toBe("It's too dark to measure between the marks, sir.");
    expect(waitForAngle(w, a, b, 2)).toBe("It's too dark to measure between the marks, sir.");
  });
  it("nor a fix by one that he says he has: the master takes no departure from it", () => {
    const w = lit(), was = JSON.stringify(w.reckoned);
    expect(takeDeparture(w, { kind: "bearing", place: "rock", bearing: 169, nm: 0.3 })).toBe("It's too dark to take a bearing of the white rock, sir.");
    expect(takeDeparture(w, { kind: "cross", a: { place: "spire", bearing: 120 }, b: { place: "mill", bearing: 169 } })).toBe("It's too dark to take a bearing of the ruined spire, sir.");
    expect(JSON.stringify(w.reckoned)).toBe(was);
    const day = lying(0, 2 * 3600);
    expect(takeDeparture(day, { kind: "bearing", place: "rock", bearing: 169, nm: 0.3 })).toMatch(/^Very good, sir: I take my departure from the white rock/);
  });
  it("nor does anyone say how the two stand", () => {
    const w = lit();
    expect([marksSeen(w), marksAsSeen(w)]).toEqual([false, null]);
    expect(marksStand(w)).toBe("I can't make out the marks in this light, sir.");
  });
  it("asked what there is on the land, the officer says it is too dark, and nothing of the rock", () => {
    const w = lit();
    w.sky = { ...w.sky!, dark: true };
    expect(shoreSeenAnswer(w)).toMatch(/^It's too dark to make out anything upon the land, sir\./);
  });
});

describe("the captain's frame by night", () => {
  it("has the light on the rock to be drawn, and nothing that can be named, held or measured", () => {
    const w = lit(), f = captainFrame(w), rock = f.landShapes!.find((m) => m.id === "rock")!;
    expect(rock.glimpse!.glass).toBeGreaterThan(0.39); expect(rock.glimpse!.eye).toBeLessThan(0.15);
    expect(f.landmarks).toEqual([]);
    for (const m of f.landShapes!) { expect(m).not.toHaveProperty("taken"); if (m.id !== "rock") expect(m).not.toHaveProperty("glimpse"); }
  });
  it("has the rock and the mill both to draw at all times, all the way out", () => {
    for (const along of [0, -750, -1500]) {
      const w = lit(along);
      while (rockGlimpse(w)) w.t++;
      const ids = captainFrame(w).landShapes!.map((m) => m.id);
      expect(ids).toEqual(expect.arrayContaining(["rock", "mill"]));
      expect(captainFrame(w).landShapes!.find((m) => m.id === "rock")).not.toHaveProperty("glimpse");
    }
  });
});

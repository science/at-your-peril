import { describe, expect, it } from "vitest";
import { blend, createFeed } from "../../tools/deck/src/feed.ts";
import { captainFrame, type PovFrame } from "../../src/present/captain-frame.ts";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { stepWorld } from "../../src/orders/world.ts";

function twoFrames(): [PovFrame, PovFrame] {
  const w = thickWeather(1);
  for (let i = 0; i < 2400; i++) stepWorld(w); // twenty minutes: No. 1 in sight, under way
  const a = captainFrame(w);
  for (let i = 0; i < 4; i++) stepWorld(w);
  return [a, captainFrame(w)];
}

describe("the deck page's feed: drawing between frames (the-captains-view.md, CV7)", () => {
  const [a, b] = twoFrames();

  it("blends her heading, heel and the offsets of things between two frames", () => {
    const mid = blend(a, b, 0.5);
    expect(mid.t).toBeCloseTo((a.t + b.t) / 2, 9);
    expect(mid.own.heel).toBeCloseTo((a.own.heel + b.own.heel) / 2, 9);
    const ta = a.things[0]!, tb = b.things.find((x) => x.id === ta.id)!, tm = mid.things.find((x) => x.id === ta.id)!;
    expect(tm.dx).toBeCloseTo((ta.dx + tb.dx) / 2, 9);
  });

  it("blends a light known by name with the ship that carries it, so that she is not named twice", () => {
    const light = (dx: number, id?: string) => ({ kind: "ship" as const, dx, dy: 0, height: 9, clarity: 1, name: "the Candle", ...(id ? { id } : {}) });
    const mid = blend({ ...a, lights: [light(0, "candle"), light(50)] }, { ...b, lights: [light(400, "candle"), light(90)] }, 0.5);
    expect(mid.lights!.map((l) => l.dx)).toEqual([200, 90]);
  });

  it("blends the land's place between two frames on a coast (the-coast.md, CS11)", () => {
    const land = (dx: number, dy: number, tide: number) => ({ ...a, land: { dx, dy, tide } });
    const mid = blend(land(-1000, 200, 2), { ...land(-1010, 180, 2.1), t: a.t + 2 }, 0.5);
    expect(mid.land).toEqual({ dx: -1005, dy: 190, tide: 2.05 });
    expect(blend(a, { ...land(-1010, 180, 2.1), t: a.t + 2 }, 0.5).land).toEqual({ dx: -1010, dy: 180, tide: 2.1 });
  });

  it("shows the older frame at first, then runs on at the clock's rate to the newest, and no further", () => {
    const feed = createFeed();
    feed.push(a, 1, false);
    feed.push(b, 1, false);
    expect(feed.at(0)!.t).toBe(a.t);
    expect(feed.at(1)!.t).toBeCloseTo(a.t + 1, 9);
    expect(feed.at(10)!.t).toBe(b.t);
  });

  it("holds still when the game is paused", () => {
    const feed = createFeed();
    feed.push(a, 1, true);
    feed.push(b, 1, true);
    expect(feed.at(5)!.t).toBe(b.t);
  });

  it("starts from the newest frame when a frame comes from further back (a new day or level)", () => {
    const feed = createFeed();
    feed.push(b, 1, false);
    feed.push(a, 1, false);
    expect(feed.at(0)!.t).toBe(a.t);
  });
});

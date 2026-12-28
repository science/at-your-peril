import { describe, expect, it } from "vitest";
import type { FlashSeen, NightSeen } from "../../src/present/night-seen.ts";
import { believedAt, createShow, marksTogether, didWords, inLineOf, lampPlaces, rocketAt, slateOf, SHOWN_FOR } from "../../tools/deck/src/night-signals.ts";

const flash = (what: FlashSeen["what"], t: number, o: Partial<FlashSeen> = {}): FlashSeen => ({ what, t, dx: 1000, dy: 0, of: "admiral", ...o });

describe("the false lights on the pages: each flash shown", () => {
  it("shows a flash from when it comes, for its own time by the captain's clock and not the game's", () => {
    const s = createShow();
    s.note([flash("rocket", 100)], 5);
    expect(s.at(5.5).map((x) => [x.what, x.age])).toEqual([["rocket", 0.5]]);
    s.note([flash("rocket", 100)], 6); // the same one, in the next frame
    expect(s.at(6)).toHaveLength(1);
    expect(s.at(5 + SHOWN_FOR.rocket + 0.1)).toEqual([]);
  });

  it("shows a signal made while the clock was run on, one after another and none lost", () => {
    const s = createShow();
    s.note([flash("rocket", 100), flash("gun", 110), flash("gun", 118)], 20);
    const began = (what: string) => s.all().filter((x) => x.what === what).map((x) => x.at);
    expect(began("rocket")).toEqual([20]);
    const [a, b] = began("gun");
    expect(a! - 20).toBeGreaterThan(1.5);
    expect(a! - 20).toBeLessThan(4);
    expect(b! - a!).toBeGreaterThan(0.7);
  });

  it("keeps two ships' signals apart, and forgets them in a new game", () => {
    const s = createShow();
    s.note([flash("gun", 100), flash("gun", 100, { of: "ours", dx: 0 })], 1);
    expect(s.all()).toHaveLength(2);
    s.note([], 2, true);
    expect(s.all()).toEqual([]);
  });

  it("lets go of a signal long past by the game's clock, when the game was run on to the next thing, and not of one that came while it ran", () => {
    const s = createShow();
    s.note([flash("light", 100, { said: "One flash from the beach" })], 5, false, 100);
    s.note([flash("light", 100, { said: "One flash from the beach" })], 6, false, 160);
    expect(s.named(6).map((x) => x.words)).toEqual(["One flash from the beach"]);
    s.note([flash("light", 3000)], 7, false, 3001);
    expect(s.named(7).map((x) => x.words)).toEqual(["A light"]);
  });

  it("names a signal once, by its call and the guns so far, and two ships' apart", () => {
    const s = createShow();
    s.note([flash("rocket", 100)], 5);
    expect(s.named(6).map((x) => x.words)).toEqual(["Rocket"]);
    s.note([flash("rocket", 100), flash("gun", 110)], 15);
    s.note([flash("gun", 110), flash("gun", 118), flash("gun", 119, { of: "ours", dx: 0 })], 23);
    expect(s.named(24).map((x) => [x.words, x.of])).toEqual([["Rocket, 2 guns", "admiral"], ["Gun (ours)", "ours"]]);
    expect(new Set(s.named(24).map((x) => x.key)).size).toBe(2);
    expect(s.named(23 + 13)).toEqual([]);
  });

  it("does not run a ship's asking gun into another's, nor one signal into the next", () => {
    const s = createShow();
    s.note([flash("gun", 100, { of: undefined, dx: 900 }), flash("gun", 101, { of: undefined, dx: -900 })], 5);
    expect(s.named(6)).toHaveLength(2);
    const two = createShow();
    two.note([flash("rocket", 100)], 5);
    two.note([flash("rocket", 108)], 9);
    expect(two.named(10)).toHaveLength(2);
  });

  it("sends a rocket up, bursts it, and lets its stars fall and go out", () => {
    expect(rocketAt(0.5).height).toBeLessThan(rocketAt(2).height);
    expect(rocketAt(1).stars).toEqual([]);
    const s = rocketAt(4).stars, later = rocketAt(6).stars;
    expect(s.length).toBeGreaterThan(5);
    expect(later[0]!.up).toBeLessThan(s[0]!.up);
    expect(rocketAt(SHOWN_FOR.rocket).light).toBe(0);
  });

  it("lays the lamps out so that they can be counted: three, two one over the other, and a second light", () => {
    expect(lampPlaces("three", false)).toHaveLength(3);
    const two = lampPlaces("two", false);
    expect(two[0]![0]).toBe(two[1]![0]);
    expect(two[0]![1]).not.toBe(two[1]![1]);
    // Far enough apart, in points of the picture, that lamps nine across do not run into one.
    for (const l of [lampPlaces("three", true), lampPlaces("two", true), lampPlaces(undefined, true)]) for (const a of l) for (const b of l) if (a !== b) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThanOrEqual(11);
    expect(lampPlaces(undefined, false)).toHaveLength(1);
    expect(lampPlaces(undefined, true)).toHaveLength(2);
  });
});

const night = (o: Partial<NightSeen> = {}): NightSeen => ({
  flashes: [], lamps: {}, did: {}, inLine: [], casks: [],
  slate: { numbers: [{ guns: 2, means: "larboard" }, { guns: 3, means: null }], signals: [], rockets: 7, casks: 2, minutes: 83 }, ...o,
});
const signal = { t: 36_000, by: "admiral" as const, call: "rocket" as const, guns: 2, added: 0, starboard: 0, larboard: 9, hove: 0, lights: 0, asked: 1, on: 0, done: true };

describe("the false lights on the pages: the slate", () => {
  it("is short: what the numbers mean, his last and our last, what is left", () => {
    const s = slateOf({ ...night().slate!, signals: [{ ...signal, t: 35_000 }, signal, { ...signal, t: 36_300, by: "ours", larboard: 3, asked: 2 }] }, 36_360, false);
    expect(s).toEqual([
      "2 guns: turn to larboard", "3 guns: not known yet",
      "His, 18:00: rocket, 2 guns. 9 to larboard, 1 asks",
      "Ours, 18:05: rocket, 2 guns. 3 to larboard, 2 ask",
      "7 rockets, 2 casks; moon in 83 minutes",
    ]);
  });

  it("gives every signal when it is opened, the newest first", () => {
    const s = slateOf({ ...night().slate!, signals: [{ ...signal, t: 35_000 }, signal] }, 36_360, true);
    expect(s.filter((l) => l.startsWith("His"))).toEqual(["His, 18:00: rocket, 2 guns. 9 to larboard, 1 asks", "His, 17:43: rocket, 2 guns. 9 to larboard, 1 asks"]);
  });

  it("says when nothing is known, when a signal is still being watched, and when one of the guns was ours", () => {
    const none = slateOf({ numbers: [], signals: [], rockets: 1, casks: 0, minutes: null }, 36_000, false);
    expect(none).toEqual(["Nothing yet: watch what they do after a signal", "1 rocket, no casks"]);
    const s = slateOf({ ...night().slate!, signals: [{ ...signal, guns: 3, added: 1, larboard: 0, asked: 0, done: false }] }, 36_020, false);
    expect(s).toContain("His, 18:00: rocket, 3 guns (one ours). Watching");
    const held = slateOf({ ...night().slate!, signals: [{ ...signal, larboard: 0, asked: 0, on: 10 }] }, 36_400, false);
    expect(held).toContain("His, 18:00: rocket, 2 guns. 10 held on");
  });

  it("has a word for what each ship did", () => {
    expect(didWords("larboard")).toBe("altered to larboard");
    expect(didWords("asks")).toBe("asks");
    expect(didWords("light")).toBe("answered");
  });
});

describe("the false lights on the pages: who could be taken in, from the chart's pencil", () => {
  const night = { admiral: "admiral", ships: ["a", "b"], allows: 18, near: 830, tells: 1, reach: 3 };
  // Miles east and north, the admiral at the origin.
  const at = { admiral: { x: 0, y: 0 }, a: { x: 0, y: 2 }, b: { x: 0.5, y: 0.5 } };

  it("takes a place on the line between a ship and her admiral, and none off it, too near her, or with his lanterns plain to her", () => {
    expect(inLineOf(night, at, { x: 0, y: 1 })).toEqual(["a"]);
    expect(inLineOf(night, at, { x: 1, y: 1 })).toEqual([]);
    expect(inLineOf(night, at, { x: 0, y: 1.8 })).toEqual([]);
    expect(inLineOf(night, { ...at, a: { x: 0, y: 0.9 } }, { x: 0, y: 0.4 })).toEqual([]);
  });

  it("shades from each such ship a wedge about the line to him, from clear of her, past him, as far as a light carries: beyond him it is on his bearing as well as between", () => {
    const w = believedAt(night, at);
    expect(w.map((x) => x.id)).toEqual(["a"]);
    expect(w[0]!.bearing).toBeCloseTo(180, 6);
    expect(w[0]!.half).toBe(18);
    expect(w[0]!.from).toBeCloseTo(830 / 1852, 6);
    expect(w[0]!.to).toBe(night.reach);
  });
});

describe("the chart's shading and old pencil", () => {
  it("takes the last mark of each ship, and only those pencilled at about the time of her admiral's: a line to where he is from where she was is a line to nowhere", () => {
    const m = (of: string, t: number) => ({ kind: "vessel" as const, of, t });
    const marks = [m("adm", 100), m("near", 100), m("lost", 100), m("adm", 1600), m("near", 1500), { kind: "position" as const, of: "own", t: 1600 }];
    expect(marksTogether(marks, "adm").map((x) => [x.of, x.t])).toEqual([["adm", 1600], ["near", 1500]]);
    expect(marksTogether([m("near", 5)], "adm")).toEqual([]);
  });
});

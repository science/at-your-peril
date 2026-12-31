import { describe, expect, it } from "vitest";
import { errandText, lanternLook, signalMarks, skyText, tideText } from "../../tools/viz/src/night.ts";

describe("the night's words in the god view", () => {
  it("puts each ship's signal of the last minute in one mark, with its call and its guns, fading (the-false-lights.md)", () => {
    const f = (by: string, what: string, age: number, x = 0) => ({ by, what, age, x, y: 0 });
    const m = signalMarks([f("Admiral", "rocket", 30), f("Admiral", "gun", 20), f("Admiral", "gun", 12, 9), f("Twins", "blue light", 5)]);
    expect(m.map((x) => x.words)).toEqual(["Admiral: rocket, 2 guns", "Twins: blue light"]);
    expect(m[0]!.x).toBe(9);
    expect(m[0]!.alpha).toBeLessThan(m[1]!.alpha);
  });

  it("says the sky in one line", () => {
    expect(skyText({ lux: 0.001, band: "dark", sun: { bearing: 300, altitude: -40.4 }, moon: { bearing: 90, altitude: -10, lit: 0.01 } }))
      .toBe("dark · sun 40° below · moon down, 1% lit");
    expect(skyText({ lux: 0.1, band: "moonlit", sun: { bearing: 300, altitude: -30 }, moon: { bearing: 150, altitude: 32.6, lit: 0.52 } }))
      .toBe("moonlit · sun 30° below · moon 33° up, 52% lit");
  });

  it("says the tide's height and its way", () => {
    expect(tideText({ tide: { height: 8.66, rising: false } })).toBe("tide 8.7 m above datum, falling");
  });

  it("says a boat's errand and its stage", () => {
    expect(errandText({ how: "land", place: "the cove", party: "the passengers", stage: "waiting-flood" }))
      .toBe("landing the passengers at the cove: waiting for the flood");
    expect(errandText({ how: "take-off", place: "the cove", party: "the soldiers", stage: "pulling", ferry: { inBoat: 13, aboard: 22, beach: 16, launch: { stage: "in", load: 0 } } })).toMatch(/16 on the beach; the launch pulling in, 0 in her$/);
    expect(errandText({ how: "take-off", place: "the cove", party: "the soldiers", stage: "pulling", ferry: { inBoat: 16, aboard: 22, beach: 16, jolly: { stage: "out", load: 6 } } }))
      .toBe("taking off the soldiers from the cove: pulling; 16 in her, 22 aboard us, 16 on the beach; the jolly boat coming off, 6 in her");
    expect(errandText({ how: "take-off", place: "the cove", party: "the soldiers", stage: "pulling", ferry: { inBoat: 13, aboard: 125, beach: 42, hurt: { inBoat: 2, aboard: 118, beach: 0 } } })).toMatch(/; 13 in her \(2 hurt\), 125 aboard us \(118 hurt\), 42 on the beach \(0 hurt\)$/);
    expect(errandText({ how: "take-off", place: "the cove", party: "the party", stage: "pulling" }))
      .toBe("taking off the party from the cove: pulling");
  });

  it("draws a lantern filled while it shows, and green once answered", () => {
    expect(lanternLook({ lit: true, answered: false })).toEqual({ fill: true, color: 0xffd36a });
    expect(lanternLook({ lit: false, answered: true })).toEqual({ fill: false, color: 0x9ec5a8 });
  });
});

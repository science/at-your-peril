/**
 * The signal book and the hoists (docs/design/the-boat-ahead.md, G2; docs/references/signals.md,
 * section 7): numbered signals made with numeral flags and a substitute, the preparative above
 * them, and flags that take time to bend on and send up.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import {
  FLAGS, flagAngle, flagsFor, GLASS, haulDown, hoistsFlying, legible, makeHoist, noticeRange, numberFor, numberOf, readRange, signalFor, signalWords,
  type Signal,
} from "../../src/orders/signals.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

/** A frigate lying to under bare poles heading east in a northerly, her cutter manned alongside. */
const withCutter = (): World => {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90 });
  hoistOut(w);
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  return w;
};

describe("the signal book", () => {
  it("numbers every signal the cutter makes, and reads each number back", () => {
    const book: [number, Signal, string][] = [
      [21, { kind: "alter-course", hand: "starboard", points: 1 }, "alter course in succession, one point to starboard"],
      [22, { kind: "alter-course", hand: "starboard", points: 2 }, "alter course in succession, two points to starboard"],
      [24, { kind: "alter-course", hand: "starboard", points: 4 }, "alter course in succession, four points to starboard"],
      [28, { kind: "alter-course", hand: "starboard", points: 8 }, "alter course in succession, eight points to starboard"],
      [31, { kind: "alter-course", hand: "larboard", points: 1 }, "alter course in succession, one point to larboard"],
      [36, { kind: "alter-course", hand: "larboard", points: 6 }, "alter course in succession, six points to larboard"],
      [40, { kind: "stand-on" }, "stand on: the way is clear, follow in my wake"],
      [45, { kind: "danger" }, "danger ahead of me: keep off, and heave to"],
      [50, { kind: "shorten-sail" }, "shorten sail: you are closing me"],
      [51, { kind: "make-more-sail" }, "make more sail: you are dropping astern"],
      [60, { kind: "heaving-to" }, "I am heaving to: heave to"],
      [70, { kind: "course-completed" }, "my course is completed: prepare to hoist me in"],
      [90, { kind: "come-alongside" }, "come alongside under my lee, to be hoisted in"],
    ];
    for (const [n, signal, words] of book) {
      expect(numberFor(signal), words).toBe(n);
      expect(signalFor(n), words).toEqual(signal);
      expect(signalWords(signal)).toBe(words);
    }
  });

  it("has no meaning for a number not in it", () => {
    for (const n of [0, 7, 20, 29, 30, 39, 41, 52, 99, 123]) expect(signalFor(n), String(n)).toBeNull();
    expect(() => numberFor({ kind: "alter-course", hand: "starboard", points: 9 })).toThrow();
  });

  it("makes a number with numeral flags, top first, the substitute repeating the flag above it", () => {
    expect(flagsFor(21)).toEqual(["n2", "n1"]);
    expect(flagsFor(22)).toEqual(["n2", "substitute"]);
    expect(flagsFor(40)).toEqual(["n4", "n0"]);
    expect(flagsFor(7)).toEqual(["n7"]);
    for (const n of [21, 22, 33, 40, 45, 70, 90, 7]) expect(numberOf(flagsFor(n)), String(n)).toBe(n);
  });

  it("reads no number from flags that are not one: an answering pendant, a substitute with nothing above it", () => {
    expect(numberOf(["answering"])).toBeNull();
    expect(numberOf(["substitute", "n2"])).toBeNull();
    expect(numberOf([])).toBeNull();
    expect(numberOf(["cutter-pendant", "weft"])).toBeNull();
  });

  it("describes every flag for the god view: the ten 1799 numerals, the substitute, and the rest", () => {
    expect(Object.keys(FLAGS).sort()).toEqual(["annul", "answering", "cutter-pendant", "interrogative", "n0", "n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9", "preparative", "substitute", "weft",
      // For the prizes (signalling-prizes.md).
      "compass-e", "compass-n", "compass-s", "compass-w", "jack", "number-pendant", "pendant-1", "pendant-2", "pendant-3", "pendant-4", "pendant-5", "pendant-6", "rendezvous",
      // A boat's signal of distress (T44).
      "ensign-union-down"].sort());
    expect(FLAGS.n1).toMatchObject({ name: "numeral 1", colors: ["red"] });
    expect(FLAGS.substitute).toMatchObject({ name: "the substitute", colors: ["white"] });
    expect(FLAGS.answering.pendant).toBe(true);
    for (const f of Object.values(FLAGS)) expect(f.colors.length).toBeGreaterThan(0);
  });
});

describe("how far off a flag is noticed", () => {
  it("when its hoist fills two minutes of arc: a ship's six-foot flag at about 1.7 miles, a boat's two-foot flag at about 5.5 cables", () => {
    expect(noticeRange(1.8) / NAUTICAL_MILE).toBeCloseTo(1.67, 1);
    expect(noticeRange(0.6) / CABLE).toBeCloseTo(5.6, 0);
  });
});

describe("hoists", () => {
  /** A frigate lying to with her cutter in the water alongside. */

  it("a signal takes the hands 20 to 40 s to bend on and send up in the frigate, 30 to 60 s in the boat; then it flies", () => {
    for (const seed of [1, 2, 3]) {
      const w = frigateAtSea({ seed });
      const h = makeHoist(w, ours(w), { kind: "signal", number: 90 });
      expect(h).toMatchObject({ kind: "signal", number: 90, flags: ["n9", "n0"], place: "main-topgallant", preparative: false, ordered: w.t });
      expect(h.up - w.t).toBeGreaterThanOrEqual(20);
      expect(h.up - w.t).toBeLessThanOrEqual(40);
      expect(hoistsFlying(ours(w), w.t)).toEqual([]);
      expect(hoistsFlying(ours(w), h.up)).toEqual([h]);
    }
    const w = withCutter(), boat = w.ships[1]!;
    const h = makeHoist(w, boat, { kind: "signal", number: 22, preparative: true });
    expect(h).toMatchObject({ flags: ["n2", "substitute"], place: "masthead", preparative: true });
    expect(h.up - w.t).toBeGreaterThanOrEqual(30);
    expect(h.up - w.t).toBeLessThanOrEqual(60);
  });

  it("an answering pendant goes up in 10 to 20 s, at the mizzen topgallant masthead in the frigate", () => {
    const w = frigateAtSea();
    const h = makeHoist(w, ours(w), { kind: "answer" });
    expect(h).toMatchObject({ kind: "answer", flags: ["answering"], place: "mizzen-topgallant" });
    expect(h.up - w.t).toBeGreaterThanOrEqual(10);
    expect(h.up - w.t).toBeLessThanOrEqual(20);
  });

  it("the recall is the cutter's pendant over the weft, at the main topgallant masthead", () => {
    const w = frigateAtSea();
    expect(makeHoist(w, ours(w), { kind: "recall" })).toMatchObject({ kind: "recall", flags: ["cutter-pendant", "weft"], place: "main-topgallant" });
  });

  it("hauled down, it flies no more; each hoist of a vessel has its own serial", () => {
    const w = frigateAtSea();
    const a = makeHoist(w, ours(w), { kind: "signal", number: 90 });
    const b = makeHoist(w, ours(w), { kind: "answer" });
    expect(b.serial).toBe(a.serial + 1);
    sail(w, 60);
    expect(hoistsFlying(ours(w), w.t)).toEqual([a, b]);
    haulDown(w, a);
    expect(a.down).toBe(w.t);
    expect(hoistsFlying(ours(w), w.t)).toEqual([b]);
  });

  it("the boat's chance is her own: her hoists do not move the world's dice", () => {
    const w = withCutter(), before = w.rng.getState();
    makeHoist(w, w.ships[1]!, { kind: "signal", number: 22 });
    expect(w.rng.getState()).toEqual(before);
  });
});

describe("reading a flag (signals.md, section 5; the-boat-ahead.md, G3)", () => {
  /** A cutter lying stopped in a north wind (her flags stream due south), and our ship put where the test wants her. */
  function stopped(): { w: World; at: (bearing: number, metres: number) => void } {
    const w = withCutter();
    const boat = w.ships[1]!;
    boat.ship.u = 0; boat.ship.v = 0;
    w.wind.meanDir = 0; w.wind.veer = 0; w.wind.gust = 0;
    const at = (bearing: number, metres: number) => {
      ours(w).ship.x = boat.ship.x + metres * Math.sin((bearing * Math.PI) / 180);
      ours(w).ship.y = boat.ship.y + metres * Math.cos((bearing * Math.PI) / 180);
    };
    return { w, at };
  }

  it("is read when its hoist fills 8 minutes of arc: a boat's at 1.4 cables by eye and 1.1 miles with the glass, a ship's at 4 cables and 3.3 miles", () => {
    expect(readRange(0.6) / CABLE).toBeCloseTo(1.39, 1);
    expect(readRange(0.6, GLASS) / NAUTICAL_MILE).toBeCloseTo(1.11, 1);
    expect(readRange(1.8) / CABLE).toBeCloseTo(4.18, 1);
    expect(readRange(1.8, GLASS) / NAUTICAL_MILE).toBeCloseTo(3.34, 1);
  });

  it("streams along her apparent wind: the angle to the eye is 0 from dead to windward or leeward of her, 90 from abeam of the wind", () => {
    const { w, at } = stopped();
    const boat = w.ships[1]!;
    at(180, 300); expect(flagAngle(w, boat, ours(w))).toBeCloseTo(0, 1);
    at(0, 300); expect(flagAngle(w, boat, ours(w))).toBeCloseTo(0, 1);
    at(90, 300); expect(flagAngle(w, boat, ours(w))).toBeCloseTo(90, 1);
    at(270, 300); expect(flagAngle(w, boat, ours(w))).toBeCloseTo(90, 1);
    at(135, 300); expect(flagAngle(w, boat, ours(w))).toBeCloseTo(45, 1);
    at(200, 300); expect(flagAngle(w, boat, ours(w))).toBeCloseTo(20, 1);
  });

  it("her own way bends the flag: reaching east at 5 knots in an 8.5 knot northerly, it streams well abaft her beam", () => {
    const { w, at } = stopped();
    const boat = w.ships[1]!;
    w.wind.meanSpeed = 8.5 * 0.5144;
    boat.ship.heading = 90; boat.ship.u = 5 * 0.5144;
    // The air goes south at 8.5 and, relative to her, west at 5: the flag streams toward S 30 W (210).
    at(210, 300); expect(flagAngle(w, boat, ours(w))).toBeLessThan(2);
    at(270, 300); expect(flagAngle(w, boat, ours(w))).toBeCloseTo(59.5, 0); // from dead astern of her: easy to read
  });

  it("cannot be read within 20 degrees of edge-on at any distance, and says so", () => {
    const { w, at } = stopped();
    const boat = w.ships[1]!;
    at(180, 0.5 * CABLE);
    expect(legible(w, boat, ours(w), GLASS)).toMatchObject({ ok: false, why: "edge-on" });
    at(199, 2 * CABLE);
    expect(legible(w, boat, ours(w), GLASS)).toMatchObject({ ok: false, why: "edge-on" });
    at(201, 2 * CABLE);
    expect(legible(w, boat, ours(w), GLASS)).toMatchObject({ ok: true });
  });

  it("beyond that its reading range is the full range times the sine of the angle; further off it is too far", () => {
    const { w, at } = stopped();
    const boat = w.ships[1]!;
    const full = readRange(0.6, GLASS);
    at(90, full - 5);
    expect(legible(w, boat, ours(w), GLASS)).toMatchObject({ ok: true });
    at(90, full + 5);
    expect(legible(w, boat, ours(w), GLASS)).toMatchObject({ ok: false, why: "too-far" });
    at(150, full / 2 - 5); // 30 degrees off the line of the flag: half the range
    const near = legible(w, boat, ours(w), GLASS);
    expect(near.ok).toBe(true);
    expect(near.angle).toBeCloseTo(30, 1);
    expect(near.limit).toBeCloseTo(full / 2, 0);
    expect(near.range).toBeCloseTo(full / 2 - 5, 1);
    at(150, full / 2 + 5);
    expect(legible(w, boat, ours(w), GLASS)).toMatchObject({ ok: false, why: "too-far" });
    // By eye a boat's flag is read only close to.
    at(90, 2 * CABLE);
    expect(legible(w, boat, ours(w))).toMatchObject({ ok: false, why: "too-far" });
  });
});

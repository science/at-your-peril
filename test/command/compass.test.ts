import { describe, expect, it } from "vitest";
import { findCourse, parseCourse } from "../../src/command/compass.ts";

describe("parseCourse (the whole text is a course)", () => {
  it.each([
    ["330", 330],
    ["330 degrees", 330],
    ["045", 45],
    ["360", 0],
    ["nnw", 337.5],
    ["north north west", 337.5],
    ["n", 0],
    ["due south", 180],
    ["s", 180],
    ["southwest by west", 236.25],
    ["south west by west", 236.25],
    ["sw by w", 236.25],
    ["north east", 45],
    ["nw by n ¼ n", 329.0625],
    ["north west by north a quarter north", 329.0625],
    ["north west by north quarter north", 329.0625],
    ["e by s ½ s", 106.875],
    ["east by south half south", 106.875],
    ["east by south a half south", 106.875],
    ["west south west", 247.5],
    ["n ¾ e", 8.4375],
    // As the master says it, with the number, and toward a point as the slate writes it (a newcomer's play, 2026-12-27).
    ["south 1 half west", 185.625],
    ["south 1 half s by w", 185.625],
    ["south 1 quarter east", 177.1875],
    ["south 3 quarters west", 188.4375],
    ["south by west half southwest", 196.875],
  ])("%s → %s°", (text, deg) => {
    expect(parseCourse(text)).toBeCloseTo(deg, 6);
  });

  it.each(["", "400", "north and south", "nw by ne", "steer 330", "nnnn", "2 points"])("rejects %j", (text) => {
    expect(parseCourse(text)).toBeNull();
  });
});

describe("findCourse (a course somewhere in the text)", () => {
  it.each([
    ["put her on 330", 330],
    ["i want her heading 330", 330],
    ["bring her head round to north north west", 337.5],
    ["take her due south", 180],
    ["lay her on north west by north and a quarter north", 329.0625],
  ])("%s → %s°", (text, deg) => {
    expect(findCourse(text)).toBeCloseTo(deg, 6);
  });

  it.each(["make for no 1", "beat 5 miles to windward", "2 points to starboard", "steer 330 or 045", "round number 3"])(
    "finds none in %j", (text) => {
      expect(findCourse(text)).toBeNull();
    },
  );
});

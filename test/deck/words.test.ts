import { describe, expect, it } from "vitest";
import { clockLine, compassPoint, slateLines } from "../../tools/deck/src/words.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { thickWeather } from "../../src/cli/thick-weather.ts";

describe("the deck page's words (the-captains-view.md, CV9)", () => {
  it("names the compass points, by the point", () => {
    expect(compassPoint(0)).toBe("N");
    expect(compassPoint(11.25)).toBe("NbE");
    expect(compassPoint(356)).toBe("N");
    expect(compassPoint(-90)).toBe("W");
  });

  it("writes the slate from what the captain is told: her head, the log, the wind, the sail, the orders", () => {
    const told = captainFrame(thickWeather(1)).told;
    const text = slateLines(told).join("\n");
    expect(text).toMatch(/Head W/);
    expect(text).toMatch(/Log \d+(\.\d)? kn/);
    expect(text).toMatch(/Wind N/);
    expect(text).toMatch(/Sail: /);
  });

  it("gives the clock as the hour of the day's run, its rate, and whether it is stopped", () => {
    expect(clockLine(3725, 20, false)).toBe("1:02:05  ×20");
    expect(clockLine(65, 1, true)).toBe("0:01:05  stopped");
  });
});

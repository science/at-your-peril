import { describe, expect, it } from "vitest";
import { clockLine, compassPoint, ladderOrder, shownIn, slateLines, WORDS_FILTERS } from "../../tools/deck/src/words.ts";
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

  it("gives the clock as the ship's time of day, its rate, and whether it is stopped (T29)", () => {
    // The game opens at eight in the morning (START_HOUR): an hour and two minutes in is 09:02.
    expect(clockLine(3725, 20, false)).toBe("09:02:05  ×20");
    expect(clockLine(65, 1, true)).toBe("08:01:05  stopped");
    expect(clockLine(6013, 1, true)).toBe("09:40:13  stopped");
    expect(clockLine(16 * 3600 + 5, 1, false)).toBe("00:00:05  ×1");
  });
});

describe("the filters on the officers' words", () => {
  const kinds = ["captain", "officer", "officer-reply", "ship", "ship-reply"] as const;
  const shown = (f: (typeof WORDS_FILTERS)[number]["id"]) => kinds.filter((k) => shownIn(f, k));

  it("shows everything, the orders and their answers, the captain's own, the officers and crew, or the ship", () => {
    expect(WORDS_FILTERS.map((f) => f.id)).toEqual(["all", "orders", "captain", "officers", "ship"]);
    expect(shown("all")).toEqual([...kinds]);
    expect(shown("orders")).toEqual(["captain", "officer-reply", "ship-reply"]);
    expect(shown("captain")).toEqual(["captain"]);
    expect(shown("officers")).toEqual(["officer", "officer-reply"]);
    expect(shown("ship")).toEqual(["ship", "ship-reply"]);
  });

  it("shows a line of no known kind only under all", () => {
    expect(shownIn("all", undefined)).toBe(true);
    expect(shownIn("ship", undefined)).toBe(false);
  });
});

describe("the guns run out, as the quarters line says", () => {
  it("reads each side's guns from the line", async () => {
    const { gunsOut } = await import("../../tools/deck/src/words.ts");
    expect(gunsOut(null)).toEqual({ larboard: false, starboard: false });
    expect(gunsOut("At quarters, clearing for action: six minutes more")).toEqual({ larboard: false, starboard: false });
    expect(gunsOut("At quarters, cleared for action; guns run out, loaded with round")).toEqual({ larboard: true, starboard: true });
    expect(gunsOut("At quarters, cleared for action; starboard guns run out, larboard cast loose")).toEqual({ larboard: false, starboard: true });
    expect(gunsOut("At quarters, cleared for action; starboard guns cast loose, larboard run out")).toEqual({ larboard: true, starboard: false });
    expect(gunsOut("At quarters, cleared for action; guns partly run out")).toEqual({ larboard: true, starboard: true });
  });
});

describe("F6, the ladder (the user, 2026-12-17)", () => {
  it("sends him below from the deck, on deck from below, and back the way he came while on the ladder", () => {
    expect(ladderOrder({ at: "deck", to: null })).toBe("go below");
    expect(ladderOrder({ at: "below", to: null })).toBe("go on deck");
    expect(ladderOrder({ at: "deck", to: "below" })).toBe("go on deck");
    expect(ladderOrder({ at: "below", to: "deck" })).toBe("go below");
    expect(ladderOrder(undefined)).toBe("go below");
  });
});

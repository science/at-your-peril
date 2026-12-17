/**
 * The watch on the sky (docs/design/night-and-boats.md, model 3): the light going, day breaking, the moon rising
 * and setting, reported by the officer of the watch; nothing by day.
 */
import { describe, expect, it } from "vitest";
import { frigateAtSea, sail } from "./support.ts";
import { describeEvent } from "../../src/present/text.ts";
import type { World } from "../../src/orders/world.ts";

const ERQUY = { lat: 48.636, lon: -2.47 };
const HOUR = 3600;

/** Our frigate hove to off Erquy, the ship's clock at `hour` (local) on the day named. */
function offErquy(month: number, day: number, hour: number): World {
  const w = frigateAtSea({ speedKn: 0, preset: "bare poles", windKn: 8 });
  w.origin = { ...ERQUY };
  w.epoch = Date.UTC(1796, month, day, 8, 10);
  w.t = (hour - 8) * HOUR;
  return w;
}

const said = (w: World, seconds: number, types: string[]) =>
  sail(w, seconds).filter((e) => types.includes(e.type)).map((e) => ({ at: (e.t / HOUR + 8).toFixed(2), text: describeEvent(e, w), bearing: Number(e.data?.bearing) }));
const OOW = "Officer of the watch: ";

describe("the watch on the sky", () => {
  it("reports the light going about forty minutes after sunset, once", () => {
    const w = offErquy(10, 29, 16);
    const heard = said(w, 1.5 * HOUR, ["LightFailing", "DayBreaking", "MoonRose", "MoonSet"]);
    expect(heard).toHaveLength(1);
    expect(heard[0]!.text).toBe(`${OOW}The light's going, sir.`);
    expect(Number(heard[0]!.at)).toBeGreaterThan(16.6);
    expect(Number(heard[0]!.at)).toBeLessThan(17.2);
  });

  it("reports day breaking at the end of the night", () => {
    const w = offErquy(10, 30, 6);
    const heard = said(w, 1.5 * HOUR, ["LightFailing", "DayBreaking"]);
    expect(heard.map((h) => h.text)).toEqual([`${OOW}Day's breaking, sir.`]);
  });

  it("reports the moon rising in the dark, with her bearing", () => {
    // 20 December 1796, three days before the last quarter: she rises late in the evening, about east.
    const w = offErquy(11, 20, 19);
    const heard = said(w, 5 * HOUR, ["MoonRose"]);
    expect(heard).toHaveLength(1);
    expect(heard[0]!.text).toMatch(/^Officer of the watch: Moon's rising, sir, bearing [a-z -]+\.$/);
    expect(heard[0]!.bearing).toBeGreaterThan(50);
    expect(heard[0]!.bearing).toBeLessThan(120);
  });

  it("says nothing at all by day", () => {
    const w = frigateAtSea();
    expect(said(w, 2 * HOUR, ["LightFailing", "DayBreaking", "MoonRose", "MoonSet"])).toEqual([]);
  });

  it("says nothing when a level begins in the dark", () => {
    const w = offErquy(10, 29, 22);
    expect(said(w, 60, ["LightFailing", "DayBreaking", "MoonRose", "MoonSet"])).toEqual([]);
  });
});

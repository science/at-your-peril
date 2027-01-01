/** Passages laid off on the chart (docs/design/the-chart-book.md, 4): against the hours worked out for mission 3 (docs/design/mission-3-plan.md), and their words. */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { craftOf, type Craft } from "../../src/present/sailing-frame.ts";
import { hoursWords, layOff, legWords, speedAt, landWords, linesFor, nameFor, type Passage } from "../../tools/deck/src/passage.ts";

const FIGHT = { lat: 48.45, lon: -6 }, PLYMOUTH = { lat: 50.33, lon: -4.15 }, FALMOUTH = { lat: 50.12, lon: -5.03 }, HELIER = { lat: 49.16, lon: -2.14 }, PORTSMOUTH = { lat: 50.68, lon: -1.1 };
const world = createFirstCommand(1), pelican = craftOf(world, { kn: 16 })[0]!;
world.toldOf = [{ id: "lugger", name: "the lugger", kind: "lugger", by: "him" }];
const lugger = craftOf(world, { kn: 16 }).find((c) => c.id === "lugger")!;
const hours = (c: Craft, from: number, ...points: { lat: number; lon: number }[]) => layOff({ points, other: [] }, c, { from }).hours;

describe("the hours of mission 3's passages, in sixteen knots", () => {
  it.each([
    ["the fight to Plymouth, wind north", 0, FIGHT, PLYMOUTH, 54], ["to Falmouth", 0, FIGHT, FALMOUTH, 49], ["to St. Helier", 0, FIGHT, HELIER, 25], ["St. Helier to Plymouth", 0, HELIER, PLYMOUTH, 34], ["to Portsmouth", 0, HELIER, PORTSMOUTH, 44],
    ["the fight to Falmouth, wind east", 90, FIGHT, FALMOUTH, 19], ["to Jersey, wind east", 90, FIGHT, HELIER, 75],
  ] as const)("the sloop, %s", (_, from, a, b, plan) => { const h = hours(pelican, from, a, b); expect(h).toBeGreaterThan(plan * 0.85); expect(h).toBeLessThan(plan * 1.1); });
  it("the lugger from St. Helier, by what he is told of her", () => {
    expect(Math.abs(hours(lugger, 0, HELIER, PLYMOUTH) - 26)).toBeLessThan(3.5);
    expect(Math.abs(hours(lugger, 0, HELIER, PORTSMOUTH) - 33)).toBeLessThan(4);
  });
});

describe("a leg she cannot lie", () => {
  const c: Craft = { id: "ship", name: "X", lies: 67.5, made: 70, speeds: [[67.5, 6], [90, 8], [180, 7]] };
  const a = { lat: 49, lon: -4 }, b = { lat: 49.15, lon: -4 }, east = { lat: 49.15, lon: -3.94 };
  it("is two boards, the longer first, that meet; and the other way round when he asks", () => {
    const one = layOff({ points: [a, east], other: [false] }, c, { from: 0 }).legs[0]!, two = layOff({ points: [a, east], other: [true] }, c, { from: 0 }).legs[0]!;
    expect(one.boards.map((x) => x.tack)).toEqual(["larboard", "starboard"]);
    expect(one.boards[0]!.miles).toBeGreaterThan(one.boards[1]!.miles);
    expect(one.boards[0]!.to).toEqual(one.boards[1]!.from);
    expect(two.boards.map((x) => x.tack)).toEqual(["starboard", "larboard"]);
    expect(two.hours).toBeCloseTo(one.hours, 6);
  });
  it("is longer by the boards than on the chart, and counts a tack", () => {
    const l = layOff({ points: [a, b], other: [] }, c, { from: 0 });
    expect(l.miles).toBeCloseTo(9, 1);
    expect(l.sailed).toBeCloseTo(9 / Math.cos((70 * Math.PI) / 180), 1);
    expect(l.about).toBe(1);
  });
  it("a long one is beaten up in many boards, none over thirty miles, so that she keeps by the line; the hours are the same", () => {
    const far = layOff({ points: [a, { lat: 50.5, lon: -4 }], other: [] }, c, { from: 0 }, () => []).legs[0]!;
    expect(far.boards.length).toBe(10);
    for (const x of far.boards) expect(x.miles).toBeLessThan(30);
    far.boards.slice(1).forEach((x, i) => { expect(x.from).toEqual(far.boards[i]!.to); expect(x.tack).not.toBe(far.boards[i]!.tack); });
    expect(far.boards.at(-1)!.to).toEqual({ lat: 50.5, lon: -4 });
    expect(far.hours).toBeCloseTo(90 / Math.cos((70 * Math.PI) / 180) / 6, 1);
    expect(legWords(far)).toEqual(["N, 90 miles, which she cannot lie, in 10 boards:", "starboard tack, WNW, 132 miles, 22 hours", "larboard tack, ENE, 132 miles, 22 hours"]);
  });
  it("a place clicked twice over is no leg", () => { expect(layOff({ points: [a, b, b], other: [] }, c, { from: 180 }).legs).toHaveLength(1); });
  it("one she can lie is sailed straight, at her speed on that point", () => {
    const l = layOff({ points: [a, b], other: [] }, c, { from: 180 });
    expect(l.hours).toBeCloseTo(9 / 7, 1);
    expect(l.about).toBe(0);
    expect(legWords(l.legs[0]!)).toEqual(["N, 9 miles, 1½ hours"]);
  });
  it("her speed between two figures is between them", () => { expect(speedAt(c, 78.75)).toBeCloseTo(7, 6); });
});

it("hours are said as he would read them", () => {
  expect([0.5, 1, 6.4, 23, 24, 33.2, 49].map(hoursWords)).toEqual(["30 minutes", "1 hour", "6½ hours", "23 hours", "1 day", "1 day 9 hours", "2 days 1 hour"]);
  expect(hoursWords(Infinity)).toBe("no wind to sail by");
});

it("a second passage to the same place has a name of its own", () => {
  const named = (...names: string[]) => names.map((name, i): Passage => ({ id: String(i + 1), name, craft: "ship", of: "Pelican", points: [], other: [] }));
  expect(nameFor("To Gorey", named())).toBe("To Gorey");
  expect(nameFor("To Gorey", named("To Gorey"))).toBe("To Gorey (2)");
  expect(nameFor("To Gorey", named("To Gorey", "To Gorey (2)"))).toBe("To Gorey (3)");
});

describe("each passage has a line of its own, on the sheet and in the list", () => {
  const p = (id: string): Passage => ({ id, name: `Passage ${id}`, craft: "ship", of: "Pelican", points: [], other: [] });
  const lines = (ids: string[]) => { const m = linesFor(ids.map(p)); return ids.map((id) => m.get(id)!); };
  it("no two alike among six, and two laid off one after the other differ in the stroke and in the pencil", () => {
    const six = lines(["1", "2", "3", "4", "5", "6"]);
    expect(new Set(six.map((l) => JSON.stringify(l))).size).toBe(6);
    expect(six[0]!.dash).not.toEqual(six[1]!.dash);
    expect(six[0]!.ink).not.toBe(six[1]!.ink);
  });
  it("one rubbed out, the others keep theirs; and one laid off after takes a line that is free", () => {
    const [one, two, three] = lines(["1", "2", "3"]);
    expect(lines(["1", "3"])).toEqual([one, three]);
    expect(lines(["2", "3"])).toEqual([two, three]);
    const [first, seventh] = lines(["1", "7"]);
    expect(first).toEqual(one); expect(seventh).not.toEqual(one);
  });
});

describe("a passage that crosses the land", () => {
  const south = { from: 180 }, c: Craft = { id: "ship", name: "Pelican", lies: 65, made: 70, speeds: [[65, 6], [90, 8], [180, 7]] }, at = (lat: number, lon: number) => ({ lat, lon }), HELIER = at(49.18, -2.115), PLYMOUTH = at(50.365, -4.14);
  const laid = (wind: { from: number }, ...points: { lat: number; lon: number }[]) => layOff({ points, other: [] }, c, wind);
  it("a straight leg over an island says so, by the nearest name; one that goes by it does not", () => {
    expect(landWords(laid(south, at(49.3, -3), at(49.58, -2.2)))).toBe("crosses the land by Guernsey");
    expect(landWords(laid(south, at(49.6, -3), at(49.8, -2.3)))).toBeNull();
  });
  it("to a port and from it is no crossing, though the port is on the land", () => {
    expect(landWords(laid(south, at(49, -2.4), HELIER))).toBeNull();
    expect(landWords(laid(south, at(49.9, -4.2), PLYMOUTH))).toBeNull();
    expect(landWords(laid(south, at(50.1, -3.3), at(50.345, -3.57)))).toBeNull();
  });
  it("each place once, in the order she comes to them; far from any name, its latitude", () => {
    expect(landWords(laid(south, at(49.3, -3), at(49.58, -2.2), at(49.3, -3)))).toBe("crosses the land by Guernsey");
    expect(landWords(laid(south, at(48.4, -5.6), at(48.5, -2.4)))).toMatch(/^crosses the land (by|in) /);
    expect(landWords(laid(south, at(50.9, -5.2), at(50.9, -3.8)))).toMatch(/50° 54' N/);
  });
  it("where a full board would strike the land, the boards are cut shorter there, and none of them strikes it", () => {
    const wind = { from: 292.5 }, from = at(49.45, -2.95), SOUND = at(50.27, -4.16), whole = layOff({ points: [from, SOUND], other: [] }, c, wind, () => []), cut = laid(wind, from, SOUND);
    expect(whole.about).toBeGreaterThan(0);
    expect(cut.about).toBeGreaterThan(whole.about);
    expect(landWords(cut)).toBeNull();
    expect(cut.hours).toBeCloseTo(whole.hours, 1); expect(cut.sailed).toBeCloseTo(whole.sailed, 0);
    expect(cut.legs[0]!.boards.at(-1)!.to).toEqual(SOUND);
    cut.legs[0]!.boards.slice(1).forEach((b, i) => expect(b.from).toEqual(cut.legs[0]!.boards[i]!.to));
    // Where there is room they are as long as before.
    expect(Math.max(...cut.legs[0]!.boards.map((b) => b.miles))).toBeGreaterThan(10);
  });
  it("straight for Plymouth itself the line goes over the land beside the Sound, and no more of it than that is left", () => {
    expect(landWords(laid({ from: 292.5 }, at(49.45, -2.95), PLYMOUTH))).toBe("crosses the land by Plymouth");
  });
  it("where the line itself lies over the land no cutting clears it, and it says so", () => {
    expect(landWords(laid({ from: 90 }, at(49.4, -2), at(49.45, -1)))).toMatch(/^crosses the land /);
  });
});

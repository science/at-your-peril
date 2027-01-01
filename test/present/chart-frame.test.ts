/**
 * The chart frame (docs/design/the-chart-table.md, model 6, CT6): what the chart page is sent. It is
 * paper: built from the printed marks, the pencil, the orders and the captain's station, and nothing
 * the ship has not been told.
 */
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { place } from "../../src/coast/places.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { goTo } from "../../src/orders/cabin.ts";
import { addVessel, ours, stepWorld, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { estimateWeatherliness } from "../../src/orders/orders.ts";
import { NAUTICAL_MILE, toKnots } from "../../src/core/units.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { beaufortForce } from "../../src/weather/beaufort.ts";
import { clockTime } from "../../src/present/text.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { eraseAll } from "../../src/orders/chart.ts";
import { POINT } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";

const json = (w: World) => JSON.stringify(chartFrame(w));
const run = (w: World, seconds: number) => { for (const end = w.t + seconds; w.t < end - 1e-9;) stepWorld(w); return w; };
const below = (w: World) => { goTo(w, "below"); return run(w, 20); };

describe("the chart is paper", () => {
  it("is unchanged by a vessel nobody has seen, and by where the ship truly is", () => {
    const w = below(run(thickWeather(1), 1000));
    const before = json(w);
    const me = ours(w).ship;
    const far = addVessel(w, { id: "far", cls: ALBATROSS, name: "Far", preset: "plain sail", heading: 0, speedKn: 5, x: me.x + 30 * NAUTICAL_MILE, y: me.y, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 13) });
    far.ship.x += 5000;
    expect(json(w)).toBe(before);
    me.x += 2000; me.y -= 1500;
    expect(json(w)).toBe(before);
    // Her head is read from the tell-tale compass in the cabin (T153): that alone follows her.
    me.heading = (me.heading + 90) % 360;
    const headless = (s: string) => JSON.stringify({ ...JSON.parse(s), heading: undefined });
    expect(headless(json(w))).toBe(headless(before));
  });

  it("does not change from step to step while nothing is reported or plotted", () => {
    const w = below(run(thickWeather(1), 1000));
    const before = json(w);
    run(w, 30);
    expect(json(w)).toBe(before);
  });

  it("holds no world coordinates and no origin: every point is in latitude and longitude", () => {
    const w = below(run(thickWeather(1), 1000));
    expect(json(w)).not.toMatch(/"x"|"y"|"origin"|"pose"/);
  });
});

describe("what is on it", () => {
  it("the printed buoys, the pencil and a sheet that holds them all", () => {
    const w = below(run(thickWeather(1), 1000));
    const f = chartFrame(w);
    expect(f.printed.map((p) => p.id)).toEqual(["no1", "no2"]);
    expect(f.pencil.map((p) => p.kind)).toEqual(expect.arrayContaining(["position", "bearing"]));
    const s = f.sheet!;
    for (const p of [...f.printed, ...f.pencil.filter((m) => m.kind !== "bearing")] as { lat: number; lon: number }[]) {
      expect(p.lat).toBeGreaterThan(s.south); expect(p.lat).toBeLessThan(s.north);
      expect(p.lon).toBeGreaterThan(s.west); expect(p.lon).toBeLessThan(s.east);
    }
    // Whole minutes of arc, so the sheet does not creep as marks are added.
    for (const edge of [s.south, s.north, s.west, s.east]) expect(Math.abs(edge * 60 - Math.round(edge * 60))).toBeLessThan(1e-9);
  });

  it("the sheet is printed paper: rubbing out the pencil leaves it as it was (the user's UAT of the first command)", () => {
    // The first command prints nothing on the chart, so the sheet was cut to the pencil alone: blank at the start, and
    // blank again after "erase all", with no grid, rose or scale.
    const w = SCENARIOS["first-command"]!.create(1);
    const start = chartFrame(w).sheet;
    expect(start, "a sheet before anything is pencilled: round her departure").not.toBeNull();
    below(w);
    run(w, 1200);
    const f = chartFrame(w);
    expect(f.pencil.length).toBeGreaterThan(0);
    const sheet = f.sheet!;
    expect(eraseAll(w)).toBeGreaterThan(0);
    expect(chartFrame(w).sheet).toEqual(sheet);
    // It grows to take in what is pencilled, and never shrinks.
    for (const edge of ["south", "west"] as const) expect(sheet[edge]).toBeLessThanOrEqual(start![edge]);
    for (const edge of ["north", "east"] as const) expect(sheet[edge]).toBeGreaterThanOrEqual(start![edge]);
  });

  it("a trial's course, each mark with its side and whether it is reported passed; the orders as they stand", () => {
    const w = createTrial("out-and-back", 1, { par: false });
    stepWorld(w);
    const f = chartFrame(w);
    expect(f.course!.legs).toEqual([expect.objectContaining({ kind: "mark", passed: false })]);
    expect(f.course!.start).toHaveLength(2);
    expect(f.orders[0]!.parts.map((p) => p.id).slice(0, 3)).toEqual(["start", "leg0", "finish"]);
    expect(f.orders[0]!.parts[0]!.state).toBe("in hand");
  });

  it("where the captain is", () => {
    const w = thickWeather(1);
    expect(chartFrame(w).captain).toEqual({ at: "deck", to: null });
    goTo(w, "below");
    expect(chartFrame(w).captain).toEqual({ at: "deck", to: "below" });
  });
});

describe("it changes nothing in the game", () => {
  it("built every step, the god view's frames and the generator are the same", () => {
    const a = thickWeather(5), b = thickWeather(5);
    goTo(a, "below"); goTo(b, "below");
    for (let i = 0; i < 600; i++) { stepWorld(a); stepWorld(b); chartFrame(b); }
    expect(JSON.stringify(snapshot(b))).toBe(JSON.stringify(snapshot(a)));
    expect(b.rng.getState()).toEqual(a.rng.getState());
  });
});

describe("her head and the log below (T153, the user's UAT)", () => {
  it("her head by the tell-tale compass while he is below, to the point, and following her: none on deck", () => {
    const w = run(thickWeather(1), 600);
    expect(chartFrame(w).heading).toBeUndefined();
    below(w);
    const point = (h: number) => (Math.round(h / POINT) * POINT) % 360;
    expect(chartFrame(w).heading).toBeCloseTo(point(ours(w).ship.heading), 6);
    ours(w).ship.heading = (ours(w).ship.heading + 90) % 360;
    expect(chartFrame(w).heading).toBeCloseTo(point(ours(w).ship.heading), 6);
  });

  it("the log as the master last hove it, with its time, not her speed now", () => {
    const w = below(run(thickWeather(1), 600));
    const hove = w.reckoned!.log;
    expect(chartFrame(w).log).toEqual({ kn: hove.kn, when: clockTime(hove.t) });
    ours(w).ship.u += 3 * KNOT;
    expect(chartFrame(w).log).toEqual({ kn: hove.kn, when: clockTime(hove.t) });
  });
});

describe("the wind below (the user's UAT, 2026-12-17)", () => {
  it("is none before he has been below, and the wind as last had on deck once he goes, with the time", () => {
    const w = run(thickWeather(1), 1000);
    expect(chartFrame(w).wind).toBeUndefined();
    const left = w.t, kn = toKnots(w.wind.meanSpeed);
    below(w);
    const wind = chartFrame(w).wind!;
    expect(wind.force).toBe(beaufortForce(kn));
    expect(wind.kn).toBe(Math.round(kn));
    expect(wind.when).toBe(clockTime(left));
    expect(wind.from).toBeGreaterThanOrEqual(0);
    expect(wind.from).toBeLessThan(360);
  });

  it("does not follow the wind while he is below: the cabin cannot see it", () => {
    const w = below(run(thickWeather(1), 1000));
    const before = chartFrame(w).wind;
    w.wind.meanDir = (w.wind.meanDir + 90) % 360;
    run(w, 60);
    expect(chartFrame(w).wind).toEqual(before);
  });
});

describe("the raid's sheet (J6's UAT, 2026-12-18: it ended at 2°28'W, Erquy and its bay off it)", () => {
  it("prints the coast's own towns and capes near the level's places, and takes them in with two miles to spare", () => {
    const f = chartFrame(raidLevel(1)), s = f.sheet!;
    expect(f.printed.map((p) => p.name)).toContain("Erquy");
    const erquy = place("erquy"), cape = place("cap-erquy");
    // The cape is the battery's: printed once, by the level's name for it.
    expect(f.printed.map((p) => p.name)).not.toContain("the Cap d'Erquy");
    expect(s.east).toBeGreaterThanOrEqual(erquy.lon + 2 / 60 / Math.cos((erquy.lat * Math.PI) / 180) - 1 / 60);
    expect(s.west).toBeLessThanOrEqual(cape.lon - 2 / 60);
    // Nothing far off: Saint-Brieuc and Bréhat are not on the raid's sheet.
    expect(f.printed.map((p) => p.name)).not.toContain("Bréhat");
    expect(f.printed.map((p) => p.name)).not.toContain("Saint-Brieuc");
  });
});

describe("the sailing directions on the chart table (T104)", () => {
  it("the bay's sets go with the chart, each with its title, source and words; the fixture bay has none", async () => {
    const f = chartFrame(raidLevel(1));
    expect(f.directions?.map((d) => d.title)).toEqual(["Cape Frehel and La Fresnaye bay", "Erquy road", "From Cape Frehel to the Isles of Bréhat"]);
    expect(f.directions?.[0]?.source).toBe("Faden, Le Petit Neptune Français, 1793, p. 41");
    expect(f.directions?.[0]?.text.join(" ")).toContain("All the soundings in the following Directions are in French fathoms");
    expect(f.directions?.[1]?.text.join(" ")).toContain("bring the pitch of the Cape to bear S by W");
    const { landingLevel } = await import("../../src/cli/landing-level.ts");
    expect(chartFrame(landingLevel(1)).directions).toBeUndefined();
  });
});

describe("the captain's own soundings on the chart (T103)", () => {
  it("sends each cast written on the chart, in whole fathoms at low water with the bottom's letters, and no bottom marked so", () => {
    const w = raidLevel(1);
    w.chartNotes = [{ t: 36000, x: 1000, y: 2000, depth: 17.5, bottom: "fine sand" }, { t: 36060, x: 1200, y: 2000, depth: 33, deeper: true }];
    const f = chartFrame(w);
    expect(f.notes).toHaveLength(2);
    const [a, b] = f.notes!;
    expect(a).toMatchObject({ fathoms: 9, bottom: "fs", when: "18:00" });
    expect(a!.deeper).toBeUndefined();
    expect(b).toMatchObject({ fathoms: 18, bottom: null, deeper: true, when: "18:01" });
    // In latitude and longitude from the coast's own origin, as the chart's printed coast is.
    expect(Math.abs(a!.lat - b!.lat)).toBeLessThan(1e-6);
    expect(b!.lon).toBeGreaterThan(a!.lon);
  });

  it("sends none where nothing has been written", () => {
    expect(chartFrame(raidLevel(1)).notes).toBeUndefined();
  });

  it("no longer pencils a cast that was written on the chart in ink", () => {
    const w = raidLevel(1), v = ours(w);
    v.casts = [{ t: 36000, x: 0, y: 0, fathoms: 9, bottom: "sand", reckoned: { x: 0, y: 0 }, noted: true }, { t: 36045, x: 50, y: 0, fathoms: 9, bottom: "sand", reckoned: { x: 50, y: 0 } }];
    expect(chartFrame(w).casts).toHaveLength(1);
  });
});

describe("the book of charts about it (the-chart-book.md)", () => {
  it("is there where the level lies at a place on the earth, and not in a trial or on the open water of no place", () => {
    expect(chartFrame(raidLevel(1)).book).toBe(true);
    // The first command is fought off the Breton coast, as its pages say, and not south of Plymouth where the trials are.
    const first = chartFrame(SCENARIOS["first-command"]!.create(1)), off = first.sheet!;
    expect(first.book).toBe(true);
    expect(off.south).toBeGreaterThan(48.7); expect(off.north).toBeLessThan(49.3);
    expect(chartFrame(createTrial("out-and-back", 1, { par: false })).book).toBeUndefined();
    expect(chartFrame(thickWeather(1)).book).toBeUndefined();
  });
});

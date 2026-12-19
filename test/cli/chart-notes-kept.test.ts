/**
 * The captain's own soundings kept through the mission and the career (T103, part 3): a level takes the notes the
 * career has for its coast, its game's header keeps them so that it plays again the same, and its end gives them back.
 */
import { describe, expect, it } from "vitest";
import { newGame, resumeGame } from "../../src/cli/play.ts";
import { newCareer, withChartNotes } from "../../src/exercise/career.ts";
import { BAY_OF_SAINT_BRIEUC } from "../../src/coast/places.ts";
import type { ChartNote } from "../../src/coast/coast.ts";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { careerStore } from "../../src/cli/saves.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { fixtureBay } from "../../src/coast/fixture-bay.ts";

const OPTS = { par: false } as const;
const NOTE: ChartNote = { t: 40000, x: 1234, y: 5678, depth: 12.5, bottom: "fine sand" };

describe("the captain's soundings kept (T103)", () => {
  it("are kept in the career by the coast they were written on, each coast's replaced by its latest", () => {
    const c0 = newCareer("Test");
    const c1 = withChartNotes(c0, { coast: { name: BAY_OF_SAINT_BRIEUC }, chartNotes: [NOTE] });
    expect(c1.charts).toEqual({ [BAY_OF_SAINT_BRIEUC]: [NOTE] });
    const c2 = withChartNotes(c1, { coast: { name: "the cove" }, chartNotes: [{ ...NOTE, x: 1 }] });
    expect(Object.keys(c2.charts!).sort()).toEqual([BAY_OF_SAINT_BRIEUC, "the cove"].sort());
    expect(withChartNotes(c2, { coast: { name: BAY_OF_SAINT_BRIEUC }, chartNotes: [] }).charts![BAY_OF_SAINT_BRIEUC]).toEqual([]);
    // On the open sea, or with nothing written and nothing kept, the career is as it was.
    expect(withChartNotes(c0, { chartNotes: [NOTE] })).toBe(c0);
    expect(withChartNotes(c0, { coast: { name: "the cove" } })).toBe(c0);
  });

  it("are given to a level on that coast, and kept in its game so that it plays again with them", () => {
    const g = newGame("raid", 1, { ...OPTS, charts: { [BAY_OF_SAINT_BRIEUC]: [NOTE], "elsewhere": [{ ...NOTE, x: 9 }] } });
    expect(g.log.header.chartNotes).toEqual([NOTE]);
    const w = resumeGame(g.log, OPTS).session.clock.world;
    expect(w.chartNotes).toEqual([NOTE]);
  });

  it("are none for a level on a coast the career has none for", () => {
    const g = newGame("raid", 1, { ...OPTS, charts: { elsewhere: [NOTE] } });
    expect(g.log.header.chartNotes).toBeUndefined();
    expect(resumeGame(g.log, OPTS).session.clock.world.chartNotes).toBeUndefined();
  });
});

describe("a night of the mission played from the career gives its soundings back (T103)", () => {
  it("the landing begins with the career's soundings on its coast, and its end keeps those it ended with", () => {
    const dir = mkdtempSync(join(tmpdir(), "t103-")), store = careerStore("hale", dir);
    const cove = fixtureBay().name;
    const c = newCareer("Thomas Hale");
    store.save({ ...c, path: ["a-particular-service"], service: { part: "landing" }, charts: { [cove]: [NOTE] } });
    const r = startLevel("landing", { seed: 1, save: "hale", dir, service: true, par: false, autoPause: "off", station: null });
    if ("error" in r) throw new Error(r.error);
    const w = r.session.clock.world;
    expect(w.chartNotes).toEqual([NOTE]);
    w.chartNotes!.push({ ...NOTE, x: 2000 });
    w.service!.ended = "landed";
    execute(r.session, "wait 1");
    expect(store.load()!.charts![cove]).toEqual([NOTE, { ...NOTE, x: 2000 }]);
  });
});

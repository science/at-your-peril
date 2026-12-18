/**
 * Loading the great guns (docs/design/gunnery.md, model 2; D3): each gun is loaded before it is run
 * out, at its crew's pace; one crew loads one gun of its pair at a time; the shot ordered; the day's
 * powder counted and reported.
 */
import { describe, expect, it } from "vitest";
import { LOAD_S, PORTS_S, RUN_OUT_S } from "../../src/crew/gun-drill.ts";
import { quarterBill } from "../../src/crew/quarter-bill.ts";
import { castLoose, ensureGuns, gunsOf, issuePowder, loadWith, MAGAZINE_ROUNDS, runOut, secureGuns, type GunState } from "../../src/orders/guns.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { addVessel, isRoutine, ours, type World } from "../../src/orders/world.ts";
import { F5_WEATHERLINESS, frigateAtSea, sail } from "./support.ts";

function cleared(gunnery?: number): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 10, speedKn: 4 });
  if (gunnery !== undefined) ours(w).ship.crew = { ...ours(w).ship.crew, gunnery };
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  w.sea.waveHeight = 0;
  gunsOf(ours(w)).steady = true; // the drill's mean times, each gun alike (ragged fire: test/orders/ragged-fire.test.ts)
  // Housed empty, so that their loading is seen: a ship keeps her guns loaded at sea, and they come
  // to quarters cast loose and loaded (every-order-understood.md, O2; test/orders/guns-at-sea.test.ts).
  for (const s of guns(w)) s.loaded = null;
  return w;
}
const guns = (w: World, match = ""): GunState[] => Object.entries(gunsOf(ours(w)).state).filter(([id]) => id.includes(match)).map(([, s]) => s);
const seconds = (r: unknown) => (r as { seconds: number }).seconds;

describe("loading the great guns", () => {
  it("loads each gun before running it out, with round shot unless told otherwise", () => {
    const w = cleared();
    const r = runOut(w, "starboard");
    sail(w, seconds(r) + 1);
    expect(guns(w, "starboard").every((s) => s.stage === "run-out" && s.loaded?.shot === "round")).toBe(true);
    expect(guns(w, "larboard").every((s) => s.loaded === null)).toBe(true);
  });

  it("loads and runs out a long 18-pounder in a round less its pointing, with 5 s to trice up the port: about 110 s for an average crew", () => {
    const w = cleared();
    const r = runOut(w, "starboard");
    expect(seconds(r)).toBeCloseTo(LOAD_S + RUN_OUT_S + PORTS_S, -1);
    sail(w, 95);
    expect(guns(w, "upper-starboard").every((s) => s.stage === "run-out")).toBe(false);
    sail(w, seconds(r) - 95 + 1);
    expect(guns(w, "upper-starboard").every((s) => s.stage === "run-out" && s.loaded)).toBe(true);
  });

  it("does it in about a minute with the Dreadnought's crack crews", () => {
    const w = cleared(1);
    const r = runOut(w, "starboard");
    expect(seconds(r)).toBeLessThan(66);
    sail(w, 66);
    expect(guns(w, "upper-starboard").every((s) => s.stage === "run-out" && s.loaded)).toBe(true);
  });

  it("loads only one gun of a pair at a time, its crew serving both: both sides take twice as long", () => {
    const one = cleared(), both = cleared();
    for (const w of [one, both]) { castLoose(w); sail(w, 61); }
    const r1 = loadWith(one, "round", "starboard"), r2 = loadWith(both, "round");
    expect(seconds(r2)).toBeGreaterThan(1.8 * seconds(r1));
    sail(one, seconds(r1) + 1);
    sail(both, seconds(r1) + 1);
    expect(guns(one, "upper-starboard").every((s) => s.loaded)).toBe(true);
    expect(guns(both, "upper").filter((s) => s.loaded)).toHaveLength(13); // one of each pair
    sail(both, seconds(r2) - seconds(r1));
    expect(guns(both).every((s) => s.loaded)).toBe(true);
  });

  it("loads with the shot ordered; guns loaded already keep theirs until they are next loaded", () => {
    const w = cleared();
    sail(w, seconds(runOut(w, "starboard")) + 1);
    const r = loadWith(w, "grape");
    expect(r).toMatchObject({ ok: true, kept: 22 });
    sail(w, seconds(r) + 1);
    expect(guns(w, "larboard").every((s) => s.loaded?.shot === "grape" && s.stage === "cast-loose")).toBe(true);
    expect(guns(w, "starboard").every((s) => s.loaded?.shot === "round" && s.stage === "run-out")).toBe(true);
    expect(guns(w, "starboard").every((s) => s.shot === "grape")).toBe(true);
    expect(loadWith(w, "grape", "larboard")).toEqual({ ok: false, why: "done already" });
  });

  it("will not load before she is cleared for action", () => {
    const w = frigateAtSea();
    expect(loadWith(w, "round")).toEqual({ ok: false, why: "not at quarters" });
  });

  it("keeps the guns loaded when they are secured, as the period did", () => {
    const w = cleared();
    sail(w, seconds(runOut(w, "starboard")) + 1);
    sail(w, seconds(secureGuns(w)) + 1);
    expect(guns(w, "starboard").every((s) => s.stage === "secured" && s.loaded?.shot === "round")).toBe(true);
  });

  it("reports guns loaded when loading was the order: a routine report, as their running out is, and the gunner's are not", () => {
    const w = cleared();
    const events = sail(w, seconds(loadWith(w, "double", "larboard")) + 1);
    const loaded = events.find((e) => e.type === "GunsLoaded")!;
    expect(loaded.data).toMatchObject({ side: "larboard", guns: 22, shot: "double" });
    expect(isRoutine(loaded)).toBe(true);
    expect(isRoutine({ t: 0, type: "PowderLow", significance: 2, data: {} })).toBe(false);
  });

  describe("the magazine: 80 rounds a gun (the user's rule, 2026-12-11)", () => {
    it("every armed ship holds filled powder for 80 rounds of each gun, counted as her guns are loaded", () => {
      const w = cleared();
      expect(MAGAZINE_ROUNDS).toBe(80);
      expect(gunsOf(ours(w)).powder).toMatchObject({ issued: 80 * 44, left: 80 * 44, blank: false, magazine: true });
      sail(w, seconds(runOut(w)) + 1);
      expect(gunsOf(ours(w)).powder!.left).toBe(80 * 44 - 44);
    });

    it("a vessel without guns has no magazine, and nothing is reported of it", () => {
      const w = cleared();
      const hoy = addVessel(w, { id: "hoy", cls: { ...ours(w).cls, armament: [] }, name: "Hoy", preset: "bare poles", heading: 0, speedKn: 0, x: 5000, y: 5000, weatherliness: F5_WEATHERLINESS });
      expect(ensureGuns(hoy).powder).toBeUndefined();
    });

    it("an exercise's allowance takes the magazine's place", () => {
      const w = cleared();
      issuePowder(w, 2, false);
      expect(gunsOf(ours(w)).powder).toEqual({ issued: 88, left: 88, blank: false, told: null });
    });
  });

  describe("the day's powder", () => {
    it("counts a cartridge for every gun loaded, and the gunner reports when a quarter is left", () => {
      const w = cleared();
      issuePowder(w, 1.25, true); // blank, a round and a quarter a gun
      expect(gunsOf(ours(w)).powder).toMatchObject({ issued: 55, left: 55, blank: true });
      const events = sail(w, seconds(runOut(w)) + 1);
      expect(gunsOf(ours(w)).powder!.left).toBe(11);
      expect(guns(w).every((s) => s.loaded?.blank === true)).toBe(true);
      expect(events.filter((e) => e.type === "PowderLow")).toHaveLength(1);
      expect(events.filter((e) => e.type === "PowderOut")).toHaveLength(0);
    });

    it("reports the powder gone, and runs out empty the guns it could not load", () => {
      const w = cleared();
      issuePowder(w, 0.5, false);
      const events = sail(w, seconds(runOut(w)) + 1);
      expect(events.filter((e) => e.type === "PowderOut")).toHaveLength(1);
      expect(events.filter((e) => e.type === "PowderLow")).toHaveLength(0); // straight from half to none
      expect(loadWith(w, "grape")).toEqual({ ok: false, why: "no powder" });
      expect(guns(w).filter((s) => s.loaded)).toHaveLength(22);
      expect(guns(w).every((s) => s.stage === "run-out")).toBe(true);
      expect(guns(w).filter((s) => s.loaded?.blank === false)).toHaveLength(22);
    });
  });

  describe("men missing from a gun", () => {
    it("slows its crew, and with fewer than half of them the pair cannot be worked", () => {
      const w = cleared();
      const bill = quarterBill(ours(w).cls);
      castLoose(w);
      sail(w, 61);
      const full = bill.groups.find((g) => g.id === "upper-1")!.men;
      ours(w).guns!.men = { "upper-1": Math.ceil(full / 2) - 1, "upper-2": Math.ceil(0.8 * full) };
      loadWith(w, "round", "starboard");
      sail(w, LOAD_S + 2);
      expect(gunsOf(ours(w)).state["upper-starboard-1"]!.loaded).toBeNull();
      expect(gunsOf(ours(w)).state["upper-starboard-2"]!.loaded).toBeNull(); // slower
      expect(gunsOf(ours(w)).state["upper-starboard-3"]!.loaded).not.toBeNull();
      sail(w, 30);
      expect(gunsOf(ours(w)).state["upper-starboard-2"]!.loaded).not.toBeNull();
      sail(w, 300);
      expect(gunsOf(ours(w)).state["upper-starboard-1"]!.loaded).toBeNull();
    });
  });
});

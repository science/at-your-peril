/**
 * Working the great guns (docs/design/gunnery.md, model 1; D2): cast loose, run out, secure, gated
 * on being cleared for action; a port that goes under at the bottom of her roll cannot be opened.
 */
import { describe, expect, it } from "vitest";
import { castLoose, gunsOf, loadWith, runOut, secureGuns, CAST_LOOSE_S, LOAD_S, RUN_OUT_S } from "../../src/orders/guns.ts";
import { beatRetreat, beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

/** A frigate at quarters and cleared for action, in a smooth sea. */
function cleared(): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 10, speedKn: 4 });
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  w.sea.waveHeight = 0;
  gunsOf(ours(w)).steady = true; // the drill's mean times, each gun alike (ragged fire: test/orders/ragged-fire.test.ts)
  return w;
}
const states = (w: World, side?: string) => Object.entries(gunsOf(ours(w)).state).filter(([id]) => !side || id.includes(side)).map(([, s]) => s.stage);

describe("working the great guns", () => {
  it("keeps every gun secured until told", () => {
    const w = frigateAtSea();
    expect(states(w).every((s) => s === "secured")).toBe(true);
    expect(states(w)).toHaveLength(44);
  });

  it("will not cast loose before she is at quarters, nor while she is clearing for action", () => {
    const w = frigateAtSea();
    expect(castLoose(w)).toEqual({ ok: false, why: "not at quarters" });
    beatToQuarters(w);
    sail(w, 60);
    expect(castLoose(w)).toMatchObject({ ok: false, why: "clearing" });
  });

  it("casts every gun loose as she clears for action, with no report of its own (every-order-understood.md, O2)", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 10, speedKn: 4 });
    beatToQuarters(w);
    const events = sail(w, CLEAR_FOR_ACTION + 1);
    expect(states(w).every((s) => s === "cast-loose")).toBe(true);
    expect(events.filter((e) => e.type === "GunsCastLoose")).toHaveLength(0);
    expect(castLoose(w)).toEqual({ ok: false, why: "done already" });
  });

  it("casts loose guns secured again at quarters, and reports it when done", () => {
    const w = cleared();
    sail(w, (secureGuns(w) as { seconds: number }).seconds + 1);
    const r = castLoose(w);
    expect(r).toMatchObject({ ok: true });
    const seconds = (r as { seconds: number }).seconds;
    expect(seconds).toBeGreaterThan(0.5 * CAST_LOOSE_S);
    expect(seconds).toBeLessThan(2 * CAST_LOOSE_S);
    expect(states(w).every((s) => s === "secured")).toBe(true); // still at it
    const events = sail(w, seconds + 1);
    expect(states(w).every((s) => s === "cast-loose")).toBe(true);
    expect(events.filter((e) => e.type === "GunsCastLoose")).toHaveLength(1);
    expect(castLoose(w)).toEqual({ ok: false, why: "done already" });
  });

  it("runs out one side only when told which, in seconds: cast loose and loaded already", () => {
    const w = cleared();
    const r = runOut(w, "starboard") as { ok: true; seconds: number };
    expect(r.ok).toBe(true);
    expect(r.seconds).toBeLessThan(CAST_LOOSE_S);
    const events = sail(w, r.seconds + 1);
    expect(states(w, "starboard").every((s) => s === "run-out")).toBe(true);
    expect(states(w, "larboard").every((s) => s === "cast-loose")).toBe(true);
    expect(events.find((e) => e.type === "GunsRunOut")?.data).toMatchObject({ side: "starboard", guns: 22 });
  });

  it("runs out guns already cast loose and loaded in the time to run them out", () => {
    const w = cleared();
    castLoose(w);
    sail(w, 2 * CAST_LOOSE_S);
    loadWith(w, "round");
    sail(w, 4 * LOAD_S);
    const r = runOut(w) as { ok: true; seconds: number };
    expect(r.seconds).toBeLessThan(2 * RUN_OUT_S);
    sail(w, r.seconds + 1);
    expect(states(w).every((s) => s === "run-out")).toBe(true);
  });

  it("secures the guns when told, and of its own accord when the retreat is beaten", () => {
    const w = cleared();
    runOut(w);
    sail(w, 300);
    const r = secureGuns(w, "larboard") as { ok: true; seconds: number };
    sail(w, r.seconds + 1);
    expect(states(w, "larboard").every((s) => s === "secured")).toBe(true);
    expect(states(w, "starboard").every((s) => s === "run-out")).toBe(true);
    beatRetreat(w);
    const events = sail(w, 300);
    expect(states(w).every((s) => s === "secured")).toBe(true);
    expect(events.some((e) => e.type === "GunsSecured")).toBe(true);
  });

  describe("ports awash (gunnery.md, model 3)", () => {
    /** Sail on with her listing `heel` degrees, as a press of sail would hold her. */
    function heeled(w: World, heel: number, seconds: number) {
      const events = [];
      for (let t = 0; t < seconds; t += 0.5) { ours(w).ship.heel = heel; events.push(...sail(w, 0.5)); }
      return events;
    }

    it("cannot open a port that goes under at the bottom of her roll: those guns stay in, and the captain is told", () => {
      const w = cleared();
      w.sea.waveHeight = 3; // the sea on her beam: she rolls
      ours(w).ship.heel = 22; // the larboard guns are hauled out uphill
      const r = runOut(w) as { ok: true; seconds: number };
      const events = heeled(w, 22, r.seconds + 1);
      w.sea.waveHeight = 3;
      expect(states(w, "upper-starboard").every((s) => s === "cast-loose")).toBe(true);
      expect(states(w, "quarterdeck-starboard").every((s) => s === "run-out")).toBe(true); // higher, and clear
      expect(states(w, "larboard").every((s) => s === "run-out")).toBe(true);
      const awash = events.filter((e) => e.type === "PortsAwash");
      expect(awash).toHaveLength(1);
      expect(awash[0]!.data).toMatchObject({ side: "starboard", guns: 13 });
    });

    it("shuts a port that goes under once she heels over, runs the gun in, and says so once", () => {
      const w = cleared();
      const r = runOut(w, "starboard") as { ok: true; seconds: number };
      sail(w, r.seconds + 1);
      expect(states(w, "starboard").every((s) => s === "run-out")).toBe(true);
      const events = heeled(w, 28, 10);
      expect(states(w, "upper-starboard").every((s) => s === "cast-loose")).toBe(true);
      expect(events.filter((e) => e.type === "PortsAwash")).toHaveLength(1);
    });

    it("runs the guns out again of its own accord once she comes upright", () => {
      const w = cleared();
      const r = runOut(w, "starboard") as { ok: true; seconds: number };
      sail(w, r.seconds + 1);
      heeled(w, 28, 5);
      const events = sail(w, 120);
      expect(states(w, "starboard").every((s) => s === "run-out")).toBe(true);
      expect(events.some((e) => e.type === "GunsRunOut")).toBe(true);
    });

    it("in gusts that put them under each minute, says so once, and that they are out once she has steadied", () => {
      const w = cleared();
      sail(w, (runOut(w, "starboard") as { ok: true; seconds: number }).seconds + 1);
      const gusty = [];
      for (let minute = 0; minute < 10; minute++) gusty.push(...heeled(w, 28, 10), ...heeled(w, 8, 50));
      expect(gusty.filter((e) => e.type === "PortsAwash")).toHaveLength(1);
      expect(gusty.filter((e) => e.type === "GunsRunOut")).toHaveLength(0);
      const steady = heeled(w, 8, 180);
      expect(steady.filter((e) => e.type === "GunsRunOut")).toHaveLength(1);
      // Under again after that, it is news again.
      expect(heeled(w, 28, 10).filter((e) => e.type === "PortsAwash")).toHaveLength(1);
    });

    it("ordered out again while they are under, says again why they stay in", () => {
      const w = cleared();
      sail(w, (runOut(w, "starboard") as { ok: true; seconds: number }).seconds + 1);
      heeled(w, 28, 10);
      runOut(w, "starboard");
      expect(heeled(w, 28, 10).filter((e) => e.type === "PortsAwash")).toHaveLength(1);
    });

    it("speaks of one gun as one", () => {
      const said = (guns: number) => describeEvent({ t: 0, type: "PortsAwash", significance: 2, data: { side: "starboard", guns } } as never, cleared());
      expect(said(1)).toMatch(/One gun of the starboard battery is in\./);
      expect(said(3)).toMatch(/Three guns of the starboard battery are in\./);
    });
  });
});

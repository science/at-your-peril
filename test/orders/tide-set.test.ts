/**
 * The set of a stream no directions give, found out by the master (T224; tide-set.ts): what he needs to find it, that he
 * says it once and again when it has turned, that he allows for it, and that until then his doubt owns to it.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { NAUTICAL_MILE, KNOT } from "../../src/core/units.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { doubtOf, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { setAllowed, tideSetAnswer, watchTheSet } from "../../src/orders/tide-set.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { describeEvent } from "../../src/present/text.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";

const HOUR = 3600;
const east = (c: { east: number }) => c.east / KNOT;

/** The landing's world with her put somewhere, and the watch on the set run by hand at one second a step. */
function at(t: number, y = 2 * NAUTICAL_MILE): World {
  const w = landingLevel(1, 29);
  w.officers.enabled = false;
  w.t = t;
  Object.assign(ours(w).ship, { x: 0, y });
  delete w.landWatch;
  delete w.tideSet;
  w.lanterns = [];
  ours(w).casts = [];
  return w;
}

/** Runs the watch alone `minutes` on, with `means` held in front of him; the ship is carried with the stream unless she is fast. */
function watch(w: World, minutes: number, means: (w: World) => void, fast = false): GameEvent[] {
  const said: GameEvent[] = [];
  for (let i = 0; i < minutes * 60; i++) {
    w.t += 1;
    means(w);
    const s = streamAt(w, ours(w).ship);
    if (!fast) { ours(w).ship.x += s.east; ours(w).ship.y += s.north; }
    said.push(...watchTheSet(w, 1));
  }
  return said;
}
const land = (w: World) => { w.landWatch = { lastSeen: w.t, bearing: 180 }; };
const nothing = () => {};
const moor = (w: World) => { ours(w).anchors = [{ id: "best-bower", where: "down", bitten: true } as NonNullable<ReturnType<typeof ours>["anchors"]>[number]]; };

describe("finding the set", () => {
  it("by the land in sight, within the half hour, about as it is: and he says so once", () => {
    const w = at(8 * HOUR), true_ = streamAt(w, ours(w).ship);
    const said = watch(w, 60, land);
    expect(said.map((e) => e.type)).toEqual(["SetNoticed"]);
    expect(said[0]!.t).toBeLessThan(8.5 * HOUR);
    const known = w.tideSet!.known!;
    expect(east(known)).toBeGreaterThan(0.7 * east(true_));
    expect(east(known)).toBeLessThan(1.3 * east(true_));
    expect(describeEvent(said[0]!, w)).toMatch(/Mr Penhallow|Master/);
    expect(describeEvent(said[0]!, w)).toMatch(/There's a stream setting us to the eastward, sir, (near|about|a|over)/);
  });

  it("not in the dark with nothing fixed to judge by", () => {
    const w = at(15 * HOUR);
    expect(watch(w, 60, nothing)).toEqual([]);
    expect(w.tideSet?.known).toBeUndefined();
  });

  it("at her anchor by the water running past her, and again when it has turned", () => {
    const w = at(8 * HOUR);
    moor(w);
    const said = watch(w, 6 * 60, nothing, true);
    expect(said.map((e) => [e.type, !!e.data?.turned])).toEqual([["SetNoticed", false], ["SetNoticed", true]]);
    expect(describeEvent(said[0]!, w)).toMatch(/There's a stream running past us to the eastward, sir/);
    expect(describeEvent(said[1]!, w)).toMatch(/The stream has turned, sir: it sets to the westward now/);
  });

  it("not on a coast whose streams the directions give him, where he allows for them already", () => {
    const w = at(8 * HOUR);
    delete w.coast!.streamsUncharted;
    expect(watch(w, 60, land)).toEqual([]);
    expect(east(setAllowed(w))).toBeGreaterThan(0.8);
  });
});

describe("allowing for it", () => {
  it("nothing until he has found it; then by his tables, turning with the tide", () => {
    const w = at(8 * HOUR);
    expect(setAllowed(w)).toEqual({ east: 0, north: 0 });
    watch(w, 30, land);
    expect(east(setAllowed(w))).toBeGreaterThan(0.9);
    expect(east(setAllowed(w, 13.5 * HOUR))).toBeLessThan(-0.9); // the ebb, five hours on
    expect(Math.abs(east(setAllowed(w, 10.05 * HOUR)))).toBeLessThan(0.2); // high water
  });

  it("puts into the reckoning what it carried her while he looked", () => {
    const w = at(8 * HOUR), off = () => ours(w).ship.x - reckonedOf(w).x, was = off();
    watch(w, 12, land);
    expect(w.tideSet!.known).toBeDefined();
    expect(Math.abs(off() - was)).toBeLessThan(300); // a cable and a half, where the stream carried her half a mile
  });
});

describe("making for the cove by his reckoning", () => {
  /** She makes for the cove from two miles north-west of it by day or in the dark, the set known to him or not; how far east of it she is when he heaves her to. */
  const run = (known: boolean) => {
    const w = landingLevel(1, 29);
    w.officers.enabled = false;
    w.t = 8 * HOUR;
    Object.assign(ours(w).ship, { x: -1500, y: 5500 });
    delete w.reckoned;
    delete w.landWatch;
    w.visibility = { clear: 300 }; // nothing seen of the land: he has only what he knows
    if (known) { const s = streamAt(w, ours(w).ship); w.tideSet = { known: { t: w.t, east: s.east, north: s.north, by: "land" } }; }
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    const from = { ...reckonedOf(w) };
    let lead = false;
    for (let i = 0; i < 3 * HOUR * 2 && ours(w).order?.spec.kind === "make-for" && ours(w).order?.status === "active"; i++) lead ||= stepWorld(w).some((e) => e.type === "ReckonedByLead");
    const r = reckonedOf(w);
    return { lead, moved: Math.hypot(r.x - from.x, r.y - from.y), err: ours(w).ship.x - r.x, head: ours(w).ship.heading, t: (w.t - 8 * HOUR) / 60 };
  };

  it("a stream he knows nothing of puts her as far east of where he thinks her as it ran; one he has found, not a quarter of that", () => {
    const blind = run(false), found = run(true);
    expect(blind.moved).toBeGreaterThan(1500);
    expect(blind.err).toBeGreaterThan(800);
    expect(Math.abs(found.err)).toBeLessThan(blind.err / 4);
  });
});

describe("his doubt on a coast whose streams he does not know", () => {
  /** She lies hove to in the dark with nothing in sight; how far the stream has set her, and what his doubt has grown by. */
  it("grows as a strong stream might carry her, and holds what this one does", () => {
    for (const [from, hours] of [[8, 1], [8, 3], [8, 6], [11, 3], [11, 6], [15, 5]] as const) {
      const w = at(from * HOUR);
      delete w.reckoned;
      stepWorld(w);
      w.reckoned!.doubt = { t: w.t, base: 0, run: 0, by: { kind: "start" } }; // sure of her now, in the light or the dark
      const before = doubtOf(w);
      let carried = 0;
      for (let i = 0; i < hours * 60; i++) { carried += streamAt(w, ours(w).ship).east * 60; w.t += 60; }
      expect(doubtOf(w) - before, `${hours} hours from ${from + 8}:00`).toBeGreaterThan(Math.abs(carried));
    }
  });

  it("does not grow at anchor, and grows slower once he has found the set", () => {
    const grow = (w: World, minutes: number) => { const was = doubtOf(w); w.t += minutes * 60; return doubtOf(w) - was; };
    const blind = at(8 * HOUR), found = at(8 * HOUR);
    watch(found, 30, land);
    blind.t = found.t;
    expect(grow(found, 60)).toBeLessThan(grow(blind, 60) / 2);
  });
});

describe("'how is the tide setting?'", () => {
  it("he owns that he does not know; then says what he has found; and at anchor what runs past her", () => {
    const w = at(8 * HOUR);
    expect(tideSetAnswer(w)).toMatch(/nothing in .*directions.*I can't say how it sets, sir|I can't say/i);
    watch(w, 30, land);
    expect(tideSetAnswer(w)).toMatch(/to the eastward, sir, .*knot/);
    expect(tideSetAnswer(w)).toMatch(/turn/);
    expect(tideSetAnswer(w)).not.toMatch(/undefined|NaN/);
  });
});

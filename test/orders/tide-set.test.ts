/**
 * The set of a stream no directions give, found out by the master (T224; tide-set.ts): what he needs to find it, that he
 * says it once and again when it has turned, that he allows for it, and that until then his doubt owns to it.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { CABLE, NAUTICAL_MILE, KNOT } from "../../src/core/units.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { doubtOf, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { setAllowed, tideSetAnswer, watchTheSet } from "../../src/orders/tide-set.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { describeEvent } from "../../src/present/text.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { partyOf, sendToLand } from "../../src/orders/landing.ts";
import { lateLight } from "../../src/orders/landing-aims.ts";
import { markSearched } from "../../src/orders/light-search.ts";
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
    expect(Math.abs(east(setAllowed(w, 10.8 * HOUR)))).toBeLessThan(0.2); // slack, by his reckoning: three quarters of an hour after high water
  });

  it("puts into the reckoning what it carried her while he looked", () => {
    const w = at(8 * HOUR), off = () => ours(w).ship.x - reckonedOf(w).x, was = off();
    watch(w, 12, land);
    expect(w.tideSet!.known).toBeDefined();
    expect(Math.abs(off() - was)).toBeLessThan(300); // a cable and a half, where the stream carried her half a mile
  });
});

describe("making for the cove by his reckoning", () => {
  it("ordered the moment the level opens, his way is laid once by his reckoning's error, and not carried off by it again at the next step", () => {
    // Found in play (where-the-night-goes.md): the first order given, the point he meant to lie at jumped a mile and a half down the stream.
    const w = landingLevel(1), off = () => { const r = reckonedOf(w), me = ours(w).ship; return { x: me.x - r.x, y: me.y - r.y }; };
    expect(Math.hypot(off().x, off().y), "his reckoning a mile and more out as it opens").toBeGreaterThan(NAUTICAL_MILE);
    const order = issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" }), laid = { ...order.end! };
    for (let i = 0; i < 3; i++) stepWorld(w);
    expect(Math.hypot(order.end!.x - laid.x, order.end!.y - laid.y)).toBeLessThan(0.1 * CABLE);
  });

  /** She makes for the cove from two miles north-west of it by day or in the dark, the set known to him or not; how far east of his reckoning she is when the lead first goes. */
  const run = (known: boolean) => {
    const w = landingLevel(1, 29);
    w.officers.enabled = false;
    w.t = 8 * HOUR;
    Object.assign(ours(w).ship, { x: -1500, y: 5500 });
    delete w.reckoned;
    delete w.landWatch;
    w.visibility = { clear: 300 }; // nothing seen of the land: he has only what he knows
    if (known) { const s = streamAt(w, ours(w).ship); w.tideSet = { known: { t: w.t, east: s.east, north: s.north, by: "land", part: 1 } }; }
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    for (let i = 0; i < HOUR && !stepWorld(w).some((e) => e.type === "Sounding"); i++); // till the lead begins to tell him more
    return ours(w).ship.x - reckonedOf(w).x;
  };

  it("a stream he knows nothing of puts her as far east of where he thinks her as it ran; one he has found, not a quarter of that", () => {
    const blind = run(false), found = run(true);
    expect(blind).toBeGreaterThan(1200);
    expect(Math.abs(found)).toBeLessThan(blind / 4);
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

describe("hove to in a stream he knows of", () => {
  it("he says how far it will carry her in the hour, once; and nothing at anchor", () => {
    const hove = (w: World) => { w.officers.hoveByOrder = true; ours(w).crew.manoeuvre = { kind: "heave-to" } as NonNullable<ReturnType<typeof ours>["crew"]["manoeuvre"]>; };
    const w = at(8 * HOUR);
    watch(w, 30, land);
    hove(w);
    const said = watch(w, 30, nothing);
    expect(said.map((e) => e.type)).toEqual(["SetHoveTo"]);
    expect(describeEvent(said[0]!, w)).toMatch(/She'll not lie here hove to, sir: the stream will carry us a mile( and a half)? to the eastward in the hour/);
    const a = at(8 * HOUR);
    watch(a, 30, land);
    hove(a);
    ours(a).crew.moored = true;
    expect(watch(a, 5, nothing)).toEqual([]);
  });
});

describe("a look taken near slack water", () => {
  it("tells him what runs now, and does not swell the next tide: that he reckons by what he saw when it ran hard", () => {
    const w = at(8 * HOUR); // four o'clock, two hours before high water by his tables: the flood running hard
    const land = (x: World) => { x.landWatch = { ...(x.landWatch ?? {}), lastSeen: x.t } as World["landWatch"]; };
    watch(w, 30, land);
    const hard = Math.abs(east(setAllowed(w)));
    expect(hard).toBeGreaterThan(1);
    // Brought up a little after five: his tables have the tide all but made, and the stream, which lags them, runs a knot yet.
    w.t = 9.1 * HOUR;
    delete w.landWatch;
    ours(w).anchors = [{ id: "best-bower", where: "down", bitten: true }] as never;
    watch(w, 10, () => {}, true);
    expect(w.tideSet!.known!.by).toBe("anchor");
    expect(east(setAllowed(w))).toBeCloseTo(east(streamAt(w, ours(w).ship)), 0);
    // The strength of the ebb, nine to ten, runs a knot and a half. He had made it near three.
    let most = 0;
    for (let t = 11 * HOUR; t < 16 * HOUR; t += 600) most = Math.max(most, -east(setAllowed(w, t)));
    expect(most).toBeGreaterThan(1.1);
    expect(most).toBeLessThan(2);
  });
});

describe("their light late, and no standing closer (light-search.ts)", () => {
  /** Dark, an hour after their light was due, and the master as near the cove as he will lie, by his reckoning at (x, y). */
  function late(x: number, y: number): World {
    const w = landingLevel(1, 29);
    w.t = w.lanterns![0]!.from + HOUR;
    w.sky = { dark: true, moonUp: false } as World["sky"];
    ours(w).order = null;
    Object.assign(ours(w).ship, { x: x + 3000, y }); // two miles along the shore from where he has her
    w.reckoned = { ...w.reckoned!, x, y, doubt: { t: w.t, base: 2.5 * NAUTICAL_MILE, run: 0, by: { kind: "start" } } };
    w.tideSet = { first: 90 };
    markSearched(w);
    return w;
  }
  const where = (w: World) => { w.t += 60; markSearched(w); return lateLight(w, w.lanterns![0]!.from)!; };

  it("he offers to look along the shore, against the stream that carried her; then the other way; then farther", () => {
    const w = late(1200, 1600);
    expect(where(w)).toMatch(/setting us to the eastward.*along the shore to the westward.*\(make for two miles northwest of the cove\)$/);
    w.reckoned!.x = -2600; markSearched(w); w.reckoned!.x = -1200;
    expect(where(w)).toMatch(/to the eastward, and look for it there\? \(make for two miles northeast of the cove\)$/);
    w.reckoned!.x = 2700; markSearched(w); w.reckoned!.x = 1200;
    expect(where(w)).toMatch(/\(make for three and a half miles west-northwest of the cove\)$/);
  });

  it("with room to stand closer, he offers that first", () => {
    const w = late(500, 3400);
    w.reckoned!.doubt!.base = 200;
    expect(where(w)).toMatch(/\(take us closer to the land\)$/);
  });
});

describe("the cutter pulling in across the stream", () => {
  it("her officer keeps the cove on its line, her head laid off up into the stream: never a cable off it, where she used to be set two", () => {
    const w = landingLevel(1, 29);
    w.officers.enabled = false;
    w.t = 14 * HOUR; // ten in the evening, the ebb running a knot and a half to the westward
    Object.assign(ours(w).ship, { x: 0, y: 1700 });
    expect(hoistOut(w).ok).toBe(true);
    for (let i = 0; i < HOUR && !stepWorld(w).some((e) => e.type === "BoatHoistedOut"); i++);
    expect(sendToLand(w, "land", "first-cutter", "passengers", "cove")).toMatchObject({ ok: true });
    const boat = w.ships[1]!.ship, party = partyOf(w, "passengers")!;
    for (let i = 0; i < 2 * HOUR && party.where !== "boat"; i++) stepWorld(w);
    const from = { x: boat.x, y: boat.y }, to = { x: 0, y: -400 }, long = Math.hypot(to.x - from.x, to.y - from.y);
    let off = 0;
    for (let i = 0; i < 2 * HOUR && party.where === "boat"; i++) {
      stepWorld(w);
      off = Math.max(off, Math.abs((boat.x - from.x) * (to.y - from.y) - (boat.y - from.y) * (to.x - from.x)) / long);
    }
    expect(party.where).toBe("ashore");
    expect(off).toBeLessThan(CABLE);
  });
});

describe("beating to the cove against the flood, under her topsails and darkened", () => {
  it("he says once that she gains nothing, that she wants more sail for it, and when it should turn", () => {
    const w = landingLevel(6, 29);
    ours(w).lights = "darkened"; // darkened, he is not to press for more sail (could-carry-more)
    issueOrder(w, { kind: "make-for", target: "cove", name: "the cove" });
    const said: GameEvent[] = [];
    for (let i = 0; i < 2 * 105 * 60; i++) said.push(...stepWorld(w).filter((e) => e.type === "SetStemsUs"));
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/We gain nothing against this stream, sir, under this sail\. She'd do better under more, or it should turn at high water, about .*, or somewhat after\./);
  });
});

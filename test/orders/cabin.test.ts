/**
 * The captain's station: on deck or below at the chart (docs/design/the-chart-table.md, model 1, CT2).
 */
import { describe, expect, it } from "vitest";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { cabinOf, goTo, onDeck, stationOf } from "../../src/orders/cabin.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

describe("the time between the quarterdeck and the cabin", () => {
  it("is a figure on every decked class, and boats have none", () => {
    for (const cls of SHIP_CLASSES) {
      if (cls.boat) expect(cls.cabin, cls.id).toBeUndefined();
      else expect(cls.cabin?.seconds, cls.id).toBeGreaterThan(0);
    }
  });

  it("is shorter in the brig-sloop than in the frigate (the user, 2026-12-10)", () => {
    expect(ALBATROSS.cabin!.seconds).toBeLessThanOrEqual(10);
    expect(APOLLO.cabin!.seconds).toBeGreaterThan(ALBATROSS.cabin!.seconds);
  });

  it("puts every cabin the game has within hail of the deck", () => {
    for (const cls of SHIP_CLASSES) if (!cls.boat) expect(cls.cabin!.withinHail, cls.id).toBe(true);
  });
});

describe("going below and coming on deck", () => {
  it("starts on deck, and leaves the world as it was until he moves", () => {
    const w = frigateAtSea({ seed: 1 });
    expect(stationOf(w)).toEqual({ at: "deck", moving: null });
    expect(onDeck(w)).toBe(true);
    expect(w.cabin).toBeUndefined();
  });

  it("takes the class's cabin time to go below, and he is off the deck from the first step", () => {
    const w = frigateAtSea({ seed: 1 });
    const secs = cabinOf(APOLLO).seconds;
    expect(goTo(w, "below")).toEqual({ ok: true, seconds: secs });
    expect(onDeck(w)).toBe(false);
    sail(w, secs - 1);
    expect(stationOf(w).at).toBe("deck");
    expect(stationOf(w).moving?.to).toBe("below");
    const events = sail(w, 2);
    expect(stationOf(w)).toMatchObject({ at: "below", moving: null });
    expect(events.some((e) => e.type === "CaptainArrived" && e.data?.at === "below")).toBe(true);
  });

  it("comes back on deck in the same time, and is on deck only when he gets there", () => {
    const w = frigateAtSea({ seed: 1 });
    const secs = cabinOf(APOLLO).seconds;
    goTo(w, "below");
    sail(w, secs + 1);
    expect(goTo(w, "deck")).toEqual({ ok: true, seconds: secs });
    sail(w, secs - 1);
    expect(onDeck(w)).toBe(false);
    sail(w, 2);
    expect(onDeck(w)).toBe(true);
  });

  it("says so when he is already where he is told to go", () => {
    const w = frigateAtSea({ seed: 1 });
    expect(goTo(w, "deck")).toEqual({ ok: false, already: true });
    goTo(w, "below");
    expect(goTo(w, "below")).toEqual({ ok: false, already: true });
  });

  it("turns back on the ladder in the time he has spent on it", () => {
    const w = frigateAtSea({ seed: 1 });
    goTo(w, "below");
    sail(w, 4);
    expect(goTo(w, "deck")).toEqual({ ok: true, seconds: 4 });
    sail(w, 4.5);
    expect(onDeck(w)).toBe(true);
  });

  it("an order given below is heard on deck at once (shouted up through the skylight)", () => {
    const w = frigateAtSea({ seed: 1 });
    goTo(w, "below");
    sail(w, cabinOf(APOLLO).seconds + 1);
    issueOrder(w, { kind: "steer", heading: 200 });
    expect(ours(w).order?.spec.kind).toBe("steer");
  });
});

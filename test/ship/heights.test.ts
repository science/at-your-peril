import { describe, expect, it } from "vitest";
import { heightsOf } from "../../src/ship/heights.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { CUTTER } from "../../src/ship/classes/cutter.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";

describe("a class's heights for the rule of sight (the-captains-view.md, model 1)", () => {
  it("puts a frigate's officer of the watch some 5 or 6 m above the water and her lookout near 30 m", () => {
    const h = heightsOf(APOLLO);
    expect(h.eye).toBeGreaterThan(4.5);
    expect(h.eye).toBeLessThan(7);
    expect(h.masthead).toBeGreaterThan(25);
    expect(h.masthead).toBeLessThan(36);
    expect(h.truck).toBeGreaterThan(42);
    expect(h.truck).toBeLessThan(56);
  });

  it("stands a brig-sloop's officer on her flush deck, a metre above the water", () => {
    const h = heightsOf(ALBATROSS);
    expect(h.eye).toBeLessThan(3);
    expect(h.truck).toBeLessThan(heightsOf(APOLLO).truck);
  });

  it("works the heights out for a class not measured", () => {
    const h = heightsOf({ ...APOLLO, id: "unmeasured" });
    expect(h.truck).toBeGreaterThan(42);
    expect(h.masthead).toBeGreaterThan(25);
  });

  it("gives a boat a man sitting in her and a mast of 5 m or more, so she is seen as far as she was", () => {
    const h = heightsOf(CUTTER);
    expect(h.eye).toBeLessThan(2);
    expect(h.masthead).toBe(h.eye);
    expect(h.truck).toBeGreaterThanOrEqual(5);
  });

  it("orders every class's heights: the deck, the masthead, the truck", () => {
    for (const cls of SHIP_CLASSES) {
      const h = heightsOf(cls);
      expect(h.eye, cls.id).toBeGreaterThan(0);
      expect(h.masthead, cls.id).toBeGreaterThanOrEqual(h.eye);
      expect(h.truck, cls.id).toBeGreaterThan(h.masthead);
    }
  });
});

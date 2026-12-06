/** The parser's context comes from the captain's view: the ship's sail plans and the marks in sight. */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { ours } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";

describe("the parse context", () => {
  it("lists the class's sail plans and the marks in sight, with the names the captain may use", () => {
    const w = createTrial("windward-leeward", 1, { par: false });
    const ctx = contextFor(w);
    expect(ctx.presets).toEqual(Object.keys(ours(w).cls.presets));
    expect(ctx.marks.map((m) => m.id).sort()).toEqual(w.objects.map((o) => o.id).sort());
    const no1 = ctx.marks.find((m) => m.id === "1")!;
    expect(no1.name).toBe("No. 1");
    expect(no1.aliases).toEqual(w.objects.find((o) => o.id === "1")!.aliases);
  });
});

describe("vessels in the parse context", () => {
  it("names the hoy as a vessel, and her buoy not; and the vessel he keeps station on", () => {
    const w = createTrial("hoy", 1, { par: false });
    const ctx = contextFor(w);
    expect(ctx.vessels).toEqual(["hoy"]);
    expect(ctx.kept).toBeUndefined();
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    expect(contextFor(w).kept).toBe("hoy");
  });

  it("a buoy trial has no vessels", () => {
    expect(contextFor(createTrial("windward-leeward", 1, { par: false })).vessels).toBeUndefined();
  });
});

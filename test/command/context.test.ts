/** The parser's context comes from the captain's view: the ship's sail plans and the marks in sight. */
import { describe, expect, it } from "vitest";
import { contextFor } from "../../src/command/context.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { ours } from "../../src/orders/world.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { awayBoat } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { frigateAtSea, sail } from "../orders/support.ts";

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

  it("our cutter away is a vessel he may name, as \"the cutter\" or \"cutter\"", () => {
    const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90 });
    hoistOut(w);
    sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
    expect(contextFor(w).vessels).toBeUndefined(); // alongside
    awayBoat(w);
    sail(w, 60, (t) => t.includes("BoatAway"));
    const ctx = contextFor(w);
    expect(ctx.marks).toEqual([{ id: "first-cutter", name: "the cutter", aliases: ["cutter"] }]);
    expect(ctx.vessels).toEqual(["first-cutter"]);
  });

  it("a buoy trial has no vessels", () => {
    expect(contextFor(createTrial("windward-leeward", 1, { par: false })).vessels).toBeUndefined();
  });
});

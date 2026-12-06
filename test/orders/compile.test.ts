/**
 * Compiling a Directive (the order as understood, whatever the words) into the orders the crew
 * carries out. Relative and wind-relative courses are resolved against the ship as she is;
 * marks are named as the captain sees them.
 */
import { describe, expect, it } from "vitest";
import { compileDirective } from "../../src/orders/compile.ts";
import { createObject } from "../../src/objects/objects.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { frigateAtSea } from "./support.ts";
import { ours } from "../../src/orders/world.ts";

describe("compiling a directive to orders", () => {
  it("an absolute course, with or without a distance to run", () => {
    const w = frigateAtSea({ heading: 90 });
    expect(compileDirective(w, { intent: { kind: "steer", course: { kind: "absolute", deg: 112.5 }, distanceNm: 0.93 } }))
      .toEqual({ specs: [{ kind: "steer", heading: 112.5, distanceNm: 0.93 }] });
    expect(compileDirective(w, { intent: { kind: "steer", course: { kind: "absolute", deg: 330 } } })).toEqual({ specs: [{ kind: "steer", heading: 330 }] });
  });

  it("a relative course is off the course the helmsman is steering, or her head if he steers by the wind", () => {
    const w = frigateAtSea({ heading: 90 });
    issueOrder(w, { kind: "steer", heading: 90 });
    ours(w).ship.heading = 93; // yawing a little either side of the course
    expect(compileDirective(w, { intent: { kind: "steer", course: { kind: "relative", deg: -22.5 } } })).toEqual({ specs: [{ kind: "steer", heading: 67.5 }] });
    expect(compileDirective(w, { intent: { kind: "steer", course: { kind: "relative", deg: -112.5 } } })).toEqual({ specs: [{ kind: "steer", heading: 337.5 }] });
    issueOrder(w, { kind: "full-and-by" });
    expect(compileDirective(w, { intent: { kind: "steer", course: { kind: "relative", deg: 22.5 } } })).toEqual({ specs: [{ kind: "steer", heading: 115.5 }] });
  });

  it("luffing turns toward the wind and bearing away from it, on either tack", () => {
    // Wind from the north. Heading east, the wind is on her larboard side: luffing turns her to larboard.
    const east = frigateAtSea({ heading: 90 });
    issueOrder(east, { kind: "steer", heading: 90 });
    expect(compileDirective(east, { intent: { kind: "steer", course: { kind: "wind", deg: 11.25 } } })).toEqual({ specs: [{ kind: "steer", heading: 78.75 }] });
    expect(compileDirective(east, { intent: { kind: "steer", course: { kind: "wind", deg: -22.5 } } })).toEqual({ specs: [{ kind: "steer", heading: 112.5 }] });
    const west = frigateAtSea({ heading: 300 });
    issueOrder(west, { kind: "steer", heading: 300 });
    expect(compileDirective(west, { intent: { kind: "steer", course: { kind: "wind", deg: 11.25 } } })).toEqual({ specs: [{ kind: "steer", heading: 311.25 }] });
  });

  it("names marks as the captain sees them, and says so when one is not there", () => {
    const w = frigateAtSea();
    w.objects.push(createObject("can", { id: "1", name: "No. 1", x: 0, y: 1000 }));
    expect(compileDirective(w, { intent: { kind: "round", mark: "1", side: "larboard" } })).toEqual({ specs: [{ kind: "round", mark: "1", name: "No. 1", side: "larboard" }] });
    expect(compileDirective(w, { intent: { kind: "make-for", target: "1" } })).toEqual({ specs: [{ kind: "make-for", target: "1", name: "No. 1" }] });
    expect(compileDirective(w, { intent: { kind: "bring-to", target: "1" } })).toEqual({ specs: [{ kind: "bring-to", target: "1", name: "No. 1" }] });
    expect(compileDirective(w, { intent: { kind: "make-for", target: "7" } })).toEqual({ error: "I see no 7 hereabouts, sir." });
  });

  it("shortening sail or making more is a step from the plan she carries", () => {
    const w = frigateAtSea({ preset: "plain sail" });
    expect(compileDirective(w, { intent: { kind: "shift-sail", by: "less" } })).toEqual({ specs: [{ kind: "make-sail", preset: "reefed topsails and topgallants" }] });
    expect(compileDirective(w, { intent: { kind: "shift-sail", by: "more" } })).toEqual({ specs: [{ kind: "make-sail", preset: "all plain sail" }] });
    expect(compileDirective(w, { intent: { kind: "shift-sail", by: "reef" } })).toEqual({ specs: [{ kind: "make-sail", preset: "reefed topsails and topgallants" }] });
  });

  it("with a change of sail in hand, the step is from the plan being made", () => {
    const w = frigateAtSea({ preset: "plain sail" });
    issueOrder(w, { kind: "make-sail", preset: "reefed topsails" });
    expect(compileDirective(w, { intent: { kind: "shift-sail", by: "less" } })).toEqual({ specs: [{ kind: "make-sail", preset: "double-reefed topsails" }] });
  });

  it("with sails that match no plan, the step goes by canvas", () => {
    const w = frigateAtSea({ preset: "plain sail" });
    ours(w).ship.sails["fore-course"]!.stage = "gear";
    ours(w).ship.sails["main-course"]!.stage = "gear"; // clewed up, as when hove to
    expect(compileDirective(w, { intent: { kind: "shift-sail", by: "more" } })).toEqual({ specs: [{ kind: "make-sail", preset: "plain sail" }] });
  });

  it("says why when there is no step to take", () => {
    expect(compileDirective(frigateAtSea({ preset: "bare poles" }), { intent: { kind: "shift-sail", by: "less" } }))
      .toEqual({ error: "She has no sail left to shorten, sir." });
    expect(compileDirective(frigateAtSea({ preset: "all sail" }), { intent: { kind: "shift-sail", by: "more" } }))
      .toEqual({ error: "She has every stitch she owns set, sir." });
    expect(compileDirective(frigateAtSea({ preset: "close-reefed topsails" }), { intent: { kind: "shift-sail", by: "reef" } }))
      .toEqual({ error: "The topsails are close-reefed already, sir." });
    expect(compileDirective(frigateAtSea({ preset: "storm staysails" }), { intent: { kind: "shift-sail", by: "reef" } }))
      .toEqual({ error: "She has no topsails set to reef, sir." });
    expect(compileDirective(frigateAtSea({ preset: "plain sail" }), { intent: { kind: "shift-sail", by: "unreef" } }))
      .toEqual({ error: "There's no reef in the topsails to shake out, sir." });
  });

  it("sailing the course needs a course laid out", () => {
    expect(compileDirective(frigateAtSea(), { intent: { kind: "sail-course" } })).toEqual({ error: "There's no course laid out, sir." });
  });

  it("a sequence becomes its orders in turn; belay stands alone", () => {
    const w = frigateAtSea({ heading: 90 });
    expect(compileDirective(w, { intent: { kind: "wear" }, then: { intent: { kind: "steer", course: { kind: "absolute", deg: 180 } }, then: { intent: { kind: "make-sail", preset: "topsails" } } } }))
      .toEqual({ specs: [{ kind: "wear" }, { kind: "steer", heading: 180 }, { kind: "make-sail", preset: "topsails" }] });
    expect(compileDirective(w, { intent: { kind: "belay" } })).toEqual({ belay: true });
    expect(compileDirective(w, { intent: { kind: "tack" }, then: { intent: { kind: "belay" } } })).toEqual({ error: "Belay what, sir? Give me the orders without it." });
  });
});

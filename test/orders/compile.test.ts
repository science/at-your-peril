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
    w.ship.heading = 93; // yawing a little either side of the course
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

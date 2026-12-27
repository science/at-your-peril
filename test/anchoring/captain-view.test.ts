/**
 * The anchors in the captain's view (anchoring.md, A11; the coordinator, 2026-12-17: the user plays from the deck and
 * the chart, and the view gives what the captain would know). The slate's lines: the anchors she rides to, the scope,
 * and "riding hard" or "driving" once the master has said so.
 */
import { describe, expect, it } from "vitest";
import { letGo, swingRoom, tackleOf } from "../../src/orders/anchors.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { orderBookOf } from "../../src/orders/order-book.ts";
import { chartOf, eraseMark } from "../../src/orders/chart.ts";
import { perceive } from "../../src/present/view.ts";
import { statusLine } from "../../src/present/text.ts";
import { conLine } from "../../src/present/con.ts";
import { toLatLon } from "../../src/core/geo.ts";
import { FATHOM } from "../../src/ship/ground-tackle.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";
import { slateLines } from "../../tools/deck/src/words.ts";
import { anchorageLevel } from "../../src/cli/anchorage-level.ts";
import { rideFor, riding } from "./support.ts";

describe("the anchors on the slate (A11)", () => {
  it("none down: nothing said of them", () => {
    expect(captainFrame(anchorageLevel(1)).anchors).toBeUndefined();
  });

  it("riding: which anchor, the cable veered in fathoms, and the scope as so many times the depth", () => {
    const { w } = riding({ scope: 7 });
    expect(captainFrame(w).anchors?.slate).toEqual([expect.stringMatching(/^Riding to the best bower: [a-z-]+ fathoms veered, seven times the depth$/)]);
  });

  it("the master's report of her riding hard, or driving, is added when he has made it", () => {
    const { w, a } = riding({ scope: 7 });
    a.toldDrag = true;
    a.dragging = true;
    expect(captainFrame(w).anchors?.slate![0]).toMatch(/, seven times the depth; dragging$/);
    delete a.toldDrag;
    w.officers.findings.push({ kind: "riding-hard", role: "master", nature: "danger", since: w.t, dueAt: w.t, grace: 0, facts: {}, proposal: null, matter: "best-bower" });
    expect(captainFrame(w).anchors?.slate![0]).toMatch(/; riding hard$/);
  });

  it("an anchor laid out to heave on, and one slipped, are said so", () => {
    const { w, v } = riding({ scope: 7 });
    const stream = tackleOf(v).find((x) => x.id === "stream")!;
    Object.assign(stream, { where: "down", at: { x: v.ship.x, y: v.ship.y + 150 }, lead: "stern", out: 160, bent: true });
    const small = tackleOf(v).find((x) => x.id === "small-bower")!;
    Object.assign(small, { where: "slipped", buoy: { x: v.ship.x, y: v.ship.y } });
    expect(captainFrame(w).anchors?.slate).toEqual([
      expect.stringMatching(/^Riding to the best bower: /),
      "The small bower slipped and buoyed",
      expect.stringMatching(/^The stream anchor laid out astern: [a-z-]+ fathoms out$/),
    ]);
  });

  it("the slate prints them", () => {
    const { w } = riding({ scope: 7 });
    const f = captainFrame(w);
    expect(slateLines(f.told, f.anchors?.slate)).toContainEqual(expect.stringMatching(/^Riding to the best bower: /));
  });
});

describe("the anchors on the chart (A11)", () => {
  it("riding: pencilled where the master reckoned it went down, with the swinging circle and the least water in it at low water", () => {
    const { w, v, a } = riding({ scope: 7 });
    const c = chartFrame(w).anchors!;
    expect(c).toHaveLength(1);
    const g = toLatLon(w.origin, a.pencilled!);
    expect(c[0]).toMatchObject({ name: "the best bower", state: "riding" });
    expect(c[0]!.lat).toBeCloseTo(g.lat, 5);
    expect(c[0]!.lon).toBeCloseTo(g.lon, 5);
    const room = swingRoom(w, v, a, a.pencilled);
    expect(c[0]!.radius).toBeCloseTo(room.radius, 0);
    expect(c[0]!.least).toBeCloseTo(room.least / FATHOM, 1);
    expect(c[0]!.lowWhen).toMatch(/^\d\d:\d\d$/);
  });

  it("by his reckoning, not the truth: reckoned 200 m east of where she is, he pencils the anchor 200 m east of it", () => {
    const { w, v } = riding({ scope: 7 });
    const small = tackleOf(v).find((x) => x.id === "small-bower")!;
    small.bent = true;
    w.reckoned = { x: v.ship.x + 200, y: v.ship.y, log: { t: w.t, kn: 0, leeway: 0 }, fix: null };
    expect(letGo(w, v, "small-bower", 40).ok).toBe(true);
    expect(small.pencilled!.x - small.at!.x).toBeCloseTo(200, 3);
  });

  it("dragging, the pencil stays where he put it", () => {
    const { w, a } = riding({ scope: 7 });
    const before = chartFrame(w).anchors![0]!;
    a.at = { x: a.at!.x + 300, y: a.at!.y };
    const after = chartFrame(w).anchors![0]!;
    expect(after.lat).toBe(before.lat);
    expect(after.lon).toBe(before.lon);
  });

  it("none in use: no anchors on the chart", () => {
    expect(chartFrame(anchorageLevel(1)).anchors).toBeUndefined();
  });
});

describe("found playing the anchorage (the coordinator, 2026-12-18)", () => {
  it("(a) the order book has no convoy section for the lone stranger", () => {
    const w = anchorageLevel(1);
    rideFor(w, 1);
    expect(orderBookOf(w).map((s) => s.key)).not.toContain("convoy");
  });

  it("(b) at anchor the master's glass pencils her once, not at every glass; rubbed out, he pencils her afresh", () => {
    const { w, v } = riding({ scope: 7, windKn: 12 });
    const own = () => chartOf(w).marks.filter((m) => m.of === v.id && m.kind === "position");
    rideFor(w, 100);
    expect(own()).toHaveLength(1);
    eraseMark(w, own()[0]!.id);
    rideFor(w, 31);
    expect(own()).toHaveLength(1);
  });

  it("(d) no leeway in the status line below half a knot", () => {
    const { w } = riding({ scope: 7, windKn: 12 });
    rideFor(w, 10);
    expect(statusLine(perceive(w))).not.toMatch(/leeway/);
  });
});

describe("at anchor she is not 'hove to' (the deck worker's play of the landing, 2026-12-18)", () => {
  it("riding, a heave-to left over from coming to is not said: not on the slate, the status or the con", () => {
    const { w, v } = riding({ scope: 7, windKn: 12 });
    rideFor(w, 1);
    v.crew.manoeuvre = { kind: "heave-to", phase: "hove to" } as typeof v.crew.manoeuvre;
    const view = perceive(w);
    expect(view.activity ?? "").not.toMatch(/hove to|heaving to/);
    expect(conLine(w)).not.toMatch(/hove to/);
  });
});

/**
 * The captain's orders and how they stand (docs/design/the-chart-table.md, model 5, CT5): his orders
 * broken into their parts, and each part's state as he has been told it.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick } from "../../src/cli/session.ts";
import { keepOrderBook, orderBookOf, type OrderPart } from "../../src/orders/order-book.ts";
import { stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { runTo } from "../../src/time/controller.ts";

const level = (name: string): World => { const w = SCENARIOS[name]!.create(1); stepWorld(w); return w; };
const parts = (w: World): OrderPart[] => orderBookOf(w).flatMap((s) => s.parts);
const ids = (w: World) => parts(w).map((p) => p.id);

describe("each kind of level has its parts", () => {
  it("a course: the start, each mark with its side, the finish, the time allowed", () => {
    const w = level("out-and-back");
    expect(ids(w)).toEqual(["start", "leg0", "finish", "time"]);
    expect(parts(w)[1]!.words).toMatch(/^Round .+, keeping it on your (larboard|starboard) hand$/);
    expect(parts(w).map((p) => p.state)).toEqual(["in hand", "not begun", "not begun", "not begun"]);
  });

  it("a station, the hoy, the boat, the guns at the mark and the sham fight", () => {
    expect(ids(level("bring-to"))).toContain("station");
    expect(ids(level("hoy"))).toEqual(expect.arrayContaining(["start", "aboard"]));
    expect(ids(level("boat"))).toEqual(expect.arrayContaining(["away", "follow", "recall"]));
    expect(ids(level("great-guns"))).toContain("fire");
    expect(ids(level("sham-fight"))).toEqual(expect.arrayContaining(["start", "action"]));
  });

  it("working up: each exercise on the board", () => {
    const w = level("working-up");
    const board = orderBookOf(w).find((s) => s.key === "board")!;
    expect(board.parts.length).toBe(w.board!.stations.length);
    expect(board.parts.every((p) => p.state === "not begun")).toBe(true);
  });

  it("the first command: the convoy and its escorts; thick weather: its briefing's aims, not judged", () => {
    expect(ids(level("first-command"))).toEqual(["prizes", "escorts"]);
    const w = level("thick-weather");
    expect(parts(w).map((p) => p.words)).toEqual(["Make for the buoys", "Keep a lookout"]);
    expect(parts(w).every((p) => p.state === "standing")).toBe(true);
  });

  it("a level with no orders has none", () => {
    expect(parts(level("sail-drill"))).toEqual([]);
  });
});

describe("a part changes only when the captain is told", () => {
  it("a mark passed and not reported is not ticked", () => {
    const w = level("out-and-back");
    w.exercise!.progress.started = true;
    if (w.exercise!.kind === "course") w.exercise!.progress.leg = 1;
    keepOrderBook(w, []);
    expect(parts(w).find((p) => p.id === "leg0")!.state).toBe("not begun");
  });

  it("sailing the course, every change carries the line that told it and its time", () => {
    const s = createSession(SCENARIOS["out-and-back"]!.create(1), { scenario: "out-and-back", seed: 1, autoPause: "off" });
    execute(s, "sail the course");
    const w = s.clock.world;
    for (let i = 0; i < 400 && !(w.exercise?.progress.finished); i++) { runTo(s.clock, w.t + 30); tick(s, 0); }
    expect(w.exercise!.progress.finished).toBe(true);
    const ps = parts(w);
    expect(ps.find((p) => p.id === "leg0")!.state).toBe("done");
    expect(ps.find((p) => p.id === "finish")!.state).toBe("done");
    for (const p of ps.filter((x) => x.state === "done" || x.state === "failed")) {
      expect(p.told).not.toBeNull();
      expect(describeEvent(p.told!.event, w)).toBeTruthy();
    }
    const said = execute(s, "orders").join("\n");
    expect(said).toContain("How they stand:");
    expect(said).toMatch(/Finish between .+: done, \d\d:\d\d/);
  });

  it("the first lieutenant's warning about the time shows against the time allowed", () => {
    const w = level("out-and-back");
    keepOrderBook(w, [{ t: w.t, type: "Remark", significance: 1, data: { kind: "time-at-risk", role: "first-lieutenant", nature: "objective", facts: {} } }]);
    expect(parts(w).find((p) => p.id === "time")!.warnings).toHaveLength(1);
  });
});

describe("the orders command", () => {
  it("prints how they stand on deck and below, and a level's aims where it has no written orders", () => {
    const s = createSession(SCENARIOS["thick-weather"]!.create(1), { scenario: "thick-weather", seed: 1, autoPause: "off" });
    runTo(s.clock, 1);
    expect(execute(s, "orders")).toEqual(["How they stand:", "  Make for the buoys.", "  Keep a lookout."]);
  });
});

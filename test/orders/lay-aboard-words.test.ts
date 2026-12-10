/**
 * The master says what he is about, laying her aboard (docs/design/alongside-by-hand.md, A2): a
 * word at each stage, the stage for `status` and the god view, and his work after "Alongside" as a
 * thing that can be belayed.
 */
import { describe, expect, it } from "vitest";
import { alongsideStage } from "../../src/crew/alongside.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { belayables, belayThing } from "../../src/orders/belay.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { isRoutine, ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { perceive } from "../../src/present/view.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

/**
 * The frigate under topsails heading east, the wind from the north; the hoy `east` m ahead of her
 * and `north` m to the north, steering east at 4 knots. Her lee side is her starboard side, to the
 * south: the side these tests name (the stages are the same on either side; which side he takes
 * unless told is in lay-aboard-side.test.ts).
 */
function near(east: number, north: number): World {
  const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 });
  hoyUnderWay(w, { x: east, y: north, course: 90, kn: 4 });
  return w;
}
const lay = (w: World) => issueOrder(w, { kind: "lay-aboard", target: "hoy", name: "the hoy", side: "starboard" });
const stage = (w: World) => {
  const task = ours(w).crew.task;
  if (task?.kind !== "alongside") throw new Error("not laying her aboard");
  return alongsideStage(task, ours(w).ship);
};
const told = (w: World, es: GameEvent[]) => es.filter((e) => e.type === "AlongsidePhase").map((e) => describeEvent(e, w));

describe("the stage he is at, laying her aboard", () => {
  it("astern of her on the side he means to take: ranging up, so far astern of his place", () => {
    const w = near(150, 40);
    lay(w);
    const s = stage(w);
    expect(s.phase).toBe("ranging");
    expect(s.astern).toBeGreaterThan(100);
    expect(s.astern).toBeLessThan(160);
  });

  it("on her other side: crossing under her stern", () => {
    const w = near(150, -40);
    lay(w);
    expect(stage(w).phase).toBe("crossing");
  });

  it("far off: chasing", () => {
    const w = near(900, 40);
    lay(w);
    expect(stage(w).phase).toBe("chasing");
  });

  it("ahead of her: dropping back", () => {
    const w = near(-150, 40);
    lay(w);
    const s = stage(w);
    expect(s.phase).toBe("dropping");
    expect(s.astern).toBeLessThan(-100);
  });

  it("abreast of her: closing, with the gap rail to rail", () => {
    const w = near(0, 40);
    lay(w);
    const s = stage(w);
    expect(s.phase).toBe("closing");
    expect(s.gap).toBeGreaterThan(25);
    expect(s.gap).toBeLessThan(40);
  });
});

describe("a word at each stage", () => {
  it("from astern on the side he takes: the order's answer covered ranging up; abreast of her is said once, then alongside", () => {
    const w = near(150, 40);
    lay(w);
    const es = sail(w, 1500, (types) => types.includes("Alongside"));
    expect(es.some((e) => e.type === "Alongside")).toBe(true);
    expect(told(w, es)).toEqual(["Master: Abreast of her, sir: edging in."]);
    expect(es.filter((e) => e.type === "AlongsidePhase").every(isRoutine)).toBe(true);
    expect(stage(w).phase).toBe("alongside");
  });

  it("from her other side: under her stern, and ranging up; then abreast", () => {
    const w = near(150, -40);
    lay(w);
    const es = sail(w, 1500, (types) => types.includes("Alongside"));
    expect(told(w, es)).toEqual(["Master: Under her stern, sir, and ranging up on her starboard quarter.", "Master: Abreast of her, sir: edging in."]);
  });

  it("from far off: he says when he ranges up", () => {
    const w = near(700, 40);
    lay(w);
    const es = sail(w, 1500, (types) => types.includes("AlongsidePhase"));
    expect(told(w, es)).toEqual(["Master: Ranging up on her starboard quarter, sir."]);
  });

  it("from ahead of her: nothing more until she is abreast", () => {
    const w = near(-80, 40);
    lay(w);
    const es = sail(w, 1500, (types) => types.includes("Alongside"));
    expect(told(w, es)).toEqual(["Master: Abreast of her, sir: edging in."]);
  });
});

describe("the stage for status and the god view", () => {
  it("the captain's view names the stage, where she lies and the sails spilled", () => {
    const w = near(150, 40);
    lay(w);
    expect(perceive(w).alongside).toEqual({ name: "the hoy", words: expect.stringMatching(/^ranging up on her starboard quarter, 1[0-9][05] yards astern; every sail drawing$/) });
    sail(w, 1500, (types) => types.includes("Alongside"));
    expect(perceive(w).alongside!.words).toMatch(/^alongside on her starboard side, \d+ yards? off; /);
  });

  it("there is none when he is not laying her aboard", () => {
    const w = near(150, 40);
    expect(perceive(w).alongside).toBeUndefined();
    expect(snapshot(w).ships[0]!.alongside).toBeUndefined();
  });

  it("the god view's frame has the side, the stage and his spill ladder", () => {
    const w = near(150, 40);
    lay(w);
    sail(w, 30);
    expect(snapshot(w).ships[0]!.alongside).toMatchObject({ vessel: "hoy", name: "the hoy", side: "starboard", phase: "ranging", spill: { of: 7 } });
  });
});

describe("keeping her alongside after the order is done", () => {
  it("is a thing in hand that can be belayed", () => {
    const w = near(150, 40);
    lay(w);
    sail(w, 1500, (types) => types.includes("OrderCompleted"));
    expect(ours(w).order).toBeNull();
    expect(belayables(w)).toEqual([{ key: "course", label: "keeping the hoy alongside", at: expect.any(Number) }]);
    belayThing(w, "course");
    expect(ours(w).crew.task).toBeNull();
    expect(belayables(w)).toEqual([]);
  });
});

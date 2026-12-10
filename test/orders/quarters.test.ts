/**
 * Quarters (docs/design/quarters.md): the drum beats, every man goes to his station, and the ship
 * clears for action, which takes six minutes for now. The captain leaves quarters by beating the
 * retreat. The boarders are armed and mustered as she clears, so boarders away waits for it.
 */
import { describe, expect, it } from "vitest";
import { boardersAway } from "../../src/orders/grapnels.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { atQuarters, beatRetreat, beatToQuarters, CLEAR_FOR_ACTION, clearedForAction, clearingLeft } from "../../src/orders/quarters.ts";
import { isRoutine, ours } from "../../src/orders/world.ts";
import { frigateAtSea, sail } from "./support.ts";

describe("beating to quarters", () => {
  it("sends her to quarters at once, and names how long she will take to clear for action", () => {
    const w = frigateAtSea();
    sail(w, 10);
    expect(atQuarters(w)).toBe(false);
    expect(beatToQuarters(w)).toEqual({ ok: true, seconds: CLEAR_FOR_ACTION });
    expect(CLEAR_FOR_ACTION).toBe(360);
    expect(atQuarters(w)).toBe(true);
    expect(clearedForAction(w)).toBe(false);
    expect(clearingLeft(w)).toBe(360);
  });

  it("is refused when she is at quarters already", () => {
    const w = frigateAtSea();
    beatToQuarters(w);
    expect(beatToQuarters(w)).toEqual({ ok: false, why: "at quarters" });
  });

  it("clears for action in six minutes, and reports it once, as a routine report", () => {
    const w = frigateAtSea();
    beatToQuarters(w);
    const early = sail(w, 350);
    expect(early.some((e) => e.type === "ClearedForAction")).toBe(false);
    expect(clearingLeft(w)).toBeCloseTo(10, 5);
    const seen = sail(w, 120).filter((e) => e.type === "ClearedForAction");
    expect(seen).toHaveLength(1);
    expect(seen[0]!.t).toBeCloseTo(360, 5);
    expect(isRoutine(seen[0]!)).toBe(true);
    expect(clearedForAction(w)).toBe(true);
    expect(clearingLeft(w)).toBe(0);
  });

  it("is reported by the first lieutenant", async () => {
    const { describeEvent } = await import("../../src/present/text.ts");
    expect(describeEvent({ t: 600, type: "ClearedForAction", significance: 1 }, frigateAtSea())).toBe("First lieutenant: Cleared for action, sir.");
  });
});

describe("beating the retreat", () => {
  it("stands her down from quarters", () => {
    const w = frigateAtSea();
    beatToQuarters(w);
    sail(w, 700);
    expect(beatRetreat(w)).toEqual({ ok: true });
    expect(atQuarters(w)).toBe(false);
    expect(clearedForAction(w)).toBe(false);
  });

  it("is refused when she is not at quarters", () => {
    expect(beatRetreat(frigateAtSea())).toEqual({ ok: false, why: "not at quarters" });
  });

  it("is refused while the boarders are across", () => {
    const w = frigateAtSea();
    beatToQuarters(w);
    w.grapple = { target: "hoy", phase: "boarding", thrown: 2, fore: 1, aft: 1, next: w.t + 60, lashed: null };
    expect(beatRetreat(w)).toEqual({ ok: false, why: "boarders across" });
  });
});

describe("the order to beat to quarters", () => {
  it("is carried out at once, and leaves the order in force as it was", () => {
    const w = frigateAtSea();
    const steer = issueOrder(w, { kind: "steer", heading: 90 });
    const o = issueOrder(w, { kind: "quarters", beat: "to" });
    expect(o.status).toBe("completed");
    expect(atQuarters(w)).toBe(true);
    expect(ours(w).order).toBe(steer);
    expect(issueOrder(w, { kind: "quarters", beat: "retreat" }).status).toBe("completed");
    expect(atQuarters(w)).toBe(false);
  });
});

describe("boarders away, at quarters", () => {
  const fastWorld = () => {
    const w = frigateAtSea();
    w.grapple = { target: "hoy", phase: "fast", thrown: 2, fore: 1, aft: 1, next: 0, lashed: { x: 0, y: -12, dh: 0 } };
    return w;
  };

  it("is refused before she is at quarters: the boarders aren't called", () => {
    expect(boardersAway(fastWorld())).toEqual({ ok: false, why: "not at quarters" });
  });

  it("is refused while she is clearing for action", () => {
    const w = fastWorld();
    beatToQuarters(w);
    expect(boardersAway(w)).toEqual({ ok: false, why: "clearing" });
  });

  it("goes once she is cleared for action", () => {
    const w = fastWorld();
    beatToQuarters(w);
    ours(w).quarters!.readyAt = w.t;
    expect(boardersAway(w)).toEqual({ ok: true });
  });
});

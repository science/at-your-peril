/**
 * The anchorage as a day of the week (ce's joined mission 2, the user's item F, "the anchorage when a blow comes"):
 * the blow's direction and force from the week's draw, the stranger left out, and the day's result read back.
 */
import { describe, expect, it } from "vitest";
import { ANCHORAGE, ANCHORAGE_ENDS, GALE, anchorageLevel, anchorageResult, blownOverWords } from "../../src/cli/anchorage-level.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { knots, toKnots } from "../../src/core/units.ts";
import { depthAt } from "../../src/coast/coast.ts";

/** Her best bower down at the anchorage, long service veered. */
function anchored(w: World): void {
  const a = tackleOf(ours(w)).find((x) => x.id === "best-bower")!;
  for (const x of tackleOf(ours(w))) x.bent = true;
  a.where = "down";
  a.at = { x: ANCHORAGE.x, y: ANCHORAGE.y };
  a.out = 7 * depthAt(w, a.at);
}

describe("the anchorage's blow, from the week", () => {
  it("blows from the quarter and at the force given, the opening breeze from the same quarter", () => {
    const w = anchorageLevel(1, { blow: { from: 225, kn: 40 } });
    expect(w.wind.meanDir).toBeCloseTo(225, 5);
    const at = anchorageLevel(1, { blow: { from: 225, kn: 40 } });
    while (at.t < GALE.from + GALE.over + 60) stepWorld(at);
    expect(toKnots(at.wind.meanSpeed)).toBeCloseTo(40, 0);
    expect(at.wind.meanDir).toBeCloseTo(225, 5);
  });

  it("the scenario passes the blow and the stranger on", () => {
    const w = SCENARIOS.anchorage!.create(1, { blow: { from: 200, kn: 34 }, stranger: false });
    expect(w.wind.meanDir).toBeCloseTo(200, 5);
    expect(w.ships.length).toBe(1);
  });
});

describe("the anchorage without the stranger", () => {
  it("has no chasse-marée, and its day still ends at midnight", () => {
    const w = anchorageLevel(1, { stranger: false });
    expect(w.ships.map((v) => v.id)).toEqual([ours(w).id]);
    w.t = ANCHORAGE_ENDS;
    const ended = [stepWorld(w), stepWorld(w), stepWorld(w)].flat().filter((e) => e.type === "ConvoyEnded");
    expect(ended.length).toBe(1);
  });

  it("does not end at the start for want of a stranger", () => {
    const w = anchorageLevel(1, { stranger: false });
    const ended = Array.from({ length: 20 }, () => stepWorld(w)).flat().filter((e) => e.type === "ConvoyEnded");
    expect(ended).toEqual([]);
  });
});

describe("the day closes when the gale has blown itself out (J6; agreed with ce, 2026-12-18)", () => {
  /** The convoy's step alone, at a time and a mean wind set by hand. */
  const at = (w: World, t: number, kn: number) => { w.t = t; w.wind.meanSpeed = knots(kn); return stepConvoy(w, []).filter((e) => e.type === "ConvoyEnded"); };

  it("a gale, then half an hour below force 6: the day is over, as 'blown-over'", () => {
    const w = anchorageLevel(1, { stranger: false });
    expect(at(w, 3 * 3600, 36)).toEqual([]);
    expect(at(w, 7 * 3600, 18)).toEqual([]);
    expect(at(w, 7 * 3600 + 1700, 16)).toEqual([]);
    const ended = at(w, 7 * 3600 + 1810, 14);
    expect(ended).toHaveLength(1);
    expect(ended[0]!.data?.how).toBe("blown-over");
  });

  it("freshening again within the half hour starts the wait afresh", () => {
    const w = anchorageLevel(1, { stranger: false });
    at(w, 3 * 3600, 36);
    at(w, 7 * 3600, 18);
    at(w, 7 * 3600 + 900, 25);
    expect(at(w, 7 * 3600 + 1810, 18)).toEqual([]);
    expect(at(w, 7 * 3600 + 900 + 1810 + 60, 18)).toEqual([]);
    expect(at(w, 7 * 3600 + 900 + 1810 + 1900, 18)).toHaveLength(1);
  });

  it("with the stranger still sheltering in the cove, the gale's end does not close the day: her going does", () => {
    const w = anchorageLevel(1);
    at(w, 3 * 3600, 36);
    at(w, 7 * 3600, 18);
    expect(at(w, 7 * 3600 + 1810, 14)).toEqual([]);
  });

  it("a light morning with no gale yet is not a gale blown out", () => {
    const w = anchorageLevel(1, { stranger: false });
    expect(at(w, 1800, 10)).toEqual([]);
    expect(at(w, 1800 + 3600, 10)).toEqual([]);
  });

  it("the master says so, and the first lieutenant how she came through it", () => {
    const w = anchorageLevel(1, { stranger: false });
    const v = ours(w);
    const a = tackleOf(v).find((x) => x.id === "best-bower")!;
    Object.assign(a, { bent: true, where: "down", at: { x: ANCHORAGE.x, y: ANCHORAGE.y }, out: 100 });
    v.ship.x = ANCHORAGE.x; v.ship.y = ANCHORAGE.y - 80;
    expect(blownOverWords(w)).toEqual(["Master: The gale has blown itself out, sir.", "First lieutenant: She rode it out at her anchors, sir: nothing lost."]);
    a.drags = 1;
    expect(blownOverWords(w)[1]).toBe("First lieutenant: She dragged in the worst of it, sir, but her anchors hold her now.");
  });
});

describe("the anchorage's result, for the week", () => {
  it("rode it out: an anchor down at the anchorage, nothing lost", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    expect(anchorageResult(w)).toEqual({ outcome: "rode-it-out", killed: 0, cablesLost: 0 });
  });

  it("dragged: told she drove, and brought up again", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    tackleOf(ours(w)).find((x) => x.id === "best-bower")!.drags = 1;
    expect(anchorageResult(w).outcome).toBe("dragged");
  });

  it("lost an anchor: one slipped or parted and not recovered, counted", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    tackleOf(ours(w)).find((x) => x.id === "small-bower")!.where = "lost";
    tackleOf(ours(w)).find((x) => x.id === "sheet")!.where = "slipped";
    expect(anchorageResult(w)).toMatchObject({ outcome: "lost-anchor", cablesLost: 2 });
  });

  it("put to sea: no anchor down, and out of the cove", () => {
    const w = anchorageLevel(1, { stranger: false });
    ours(w).ship.y = 20_000;
    expect(anchorageResult(w).outcome).toBe("put-to-sea");
  });

  it("wrecked: on the ground at the end, before all else", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    tackleOf(ours(w)).find((x) => x.id === "small-bower")!.where = "lost";
    ours(w).ship.aground = { since: 0, at: "midships", lacking: 1, borne: 1, bottom: "rock" };
    expect(anchorageResult(w).outcome).toBe("wrecked");
  });
});

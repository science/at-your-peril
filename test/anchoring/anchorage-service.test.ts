/**
 * The anchorage as a day of the week (ce's joined mission 2, the user's item F, "the anchorage when a blow comes"):
 * the blow's direction and force from the week's draw, the stranger left out, and the day's result read back.
 */
import { describe, expect, it } from "vitest";
import { ANCHORAGE, ANCHORAGE_ENDS, GALE, anchorageLevel, anchorageResult } from "../../src/cli/anchorage-level.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { toKnots } from "../../src/core/units.ts";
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

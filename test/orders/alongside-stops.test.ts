/**
 * Fewer stops alongside a vessel meant to be close (docs/design/alongside-by-hand.md, A8; the user's
 * decision 3): touching her is the purpose, so a gentle or firm touch is told once and the game runs
 * on; a hard blow still stops it, as does any touch of a vessel that is not meant.
 */
import { describe, expect, it } from "vitest";
import { issueOrder } from "../../src/orders/orders.ts";
import { isRoutine, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { interrupts } from "../../src/time/controller.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

/** Both steering west at four knots, the hoy abeam to leeward; the frigate edges down on her by `turn` degrees. */
function edgingDown(turn: number, meant: boolean): World {
  const w = frigateAtSea({ preset: "topsails", heading: 270, speedKn: 4, windKn: 12 });
  hoyUnderWay(w, { x: 0, y: -14, course: 270, kn: 4 });
  if (meant) issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
  issueOrder(w, { kind: "steer", heading: 270 - turn });
  return w;
}
const touches = (events: GameEvent[]) => events.filter((e) => e.type === "ContactStarted" || e.type === "Struck");
const stops = (events: GameEvent[], mode: "normal" | "aggressive" = "normal") => events.filter((e) => interrupts(e, 1, mode));

describe("touching a vessel that is not meant to be close", () => {
  it("stops the game at every touch, as before", () => {
    const w = edgingDown(3, false);
    const hits = touches(sail(w, 80));
    expect(hits.length).toBeGreaterThanOrEqual(3);
    expect(stops(hits)).toHaveLength(hits.length);
    expect(describeEvent(hits[0]!, w)).toBe("The hoy has scraped down our larboard side, sir.");
  });
});

describe("touching a vessel meant to be close", () => {
  it("is told, graded by the blow, and does not stop the game in normal auto-pause", () => {
    const w = edgingDown(3, true);
    const hits = touches(sail(w, 40));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.data).toMatchObject({ object: "hoy", meant: true, how: "gentle" });
    expect(describeEvent(hits[0]!, w)).toBe("The hoy is against our larboard side, sir.");
    expect(isRoutine(hits[0]!)).toBe(true);
    expect(stops(hits)).toEqual([]);
    expect(stops(hits, "aggressive")).toHaveLength(1);
  });

  it("is told once while she rubs along the side: again only for a harder knock, or after twenty seconds clear", () => {
    const w = edgingDown(3, true);
    const hits = touches(sail(w, 80));
    // Three contacts in all: a gentle touch amidships, then within seconds of each other a gentle one and a firm one on the quarter.
    expect(hits.map((e) => e.data!.how)).toEqual(["gentle", "gentle", "firm"]);
    const told = hits.filter((e) => describeEvent(e, w));
    expect(told.map((e) => describeEvent(e, w))).toEqual(["The hoy is against our larboard side, sir.",
      "The hoy has come against our larboard quarter, sir: a firm knock, and no harm done."]);
    expect(hits[1]!.significance).toBe(0); // said nothing of, and stops nothing, even in aggressive auto-pause
    expect(stops(hits)).toEqual([]);
    expect(stops(hits, "aggressive")).toHaveLength(2);
  });

  it("a hard blow stops the game all the same", () => {
    // She is right ahead, making a knot on our course, and we run up her stern at six.
    const w = frigateAtSea({ preset: "topsails", heading: 270, speedKn: 6, windKn: 14 });
    hoyUnderWay(w, { x: -120, y: 0, course: 270, kn: 1 });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    const hits = touches(sail(w, 60));
    expect(hits[0]!.data).toMatchObject({ meant: true, how: "hard" });
    expect(stops(hits).length).toBeGreaterThanOrEqual(1);
    expect(describeEvent(hits[0]!, w)).toMatch(/^We've (struck|run down) the hoy/);
  });
});

describe("the master's first figure for a vessel", () => {
  it("is a routine report: normal auto-pause runs on", () => {
    const w = edgingDown(0, true);
    const judged = sail(w, 90).find((e) => e.type === "VesselJudged")!;
    expect(describeEvent(judged, w)).toMatch(/^I make the hoy /);
    expect(interrupts(judged, 1, "normal")).toBe(false);
    expect(interrupts(judged, 1, "aggressive")).toBe(true);
  });
});

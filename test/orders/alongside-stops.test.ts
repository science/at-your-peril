/**
 * Fewer stops alongside a vessel meant to be close (docs/design/alongside-by-hand.md, A8; the user's
 * decision 3): touching her is the purpose, so a gentle or firm touch is told once and the game runs
 * on; a hard blow still stops it, as does the first touch of a vessel that is not meant (told once while
 * she rubs along the side: T23).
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
  it("stops the game at the first touch, and not again while she rubs along the side (T23)", () => {
    const w = edgingDown(3, false);
    const hits = touches(sail(w, 80));
    expect(hits.length).toBeGreaterThanOrEqual(3);
    expect(stops(hits)).toEqual([hits[0]]);
    expect(describeEvent(hits[0]!, w)).toBe("Officer of the watch: The hoy has scraped down our larboard side, sir.");
    for (const h of hits.slice(1)) expect(describeEvent(h, w)).toBeNull();
  });
});

describe("touching a vessel meant to be close", () => {
  it("is told, graded by the blow, and does not stop the game in normal auto-pause", () => {
    // (T50: edging down by 2 degrees. At 3, since the rudder's drag and the helm's dampener, she closes her at 0.52 knots,
    // just past a gentle touch's half knot; on the old helm it was 4 degrees that came in at 0.53.)
    const w = edgingDown(2, true);
    const hits = touches(sail(w, 40));
    expect(hits).toHaveLength(1);
    expect(hits[0]!.data).toMatchObject({ object: "hoy", meant: true, how: "gentle" });
    expect(describeEvent(hits[0]!, w)).toBe("Officer of the watch: The hoy is against our larboard side, sir.");
    expect(isRoutine(hits[0]!)).toBe(true);
    expect(stops(hits)).toEqual([]);
    expect(stops(hits, "aggressive")).toHaveLength(1);
  });

  it("is told once while she rubs along the side: again only for a harder knock, or after twenty seconds clear", () => {
    // How the hulls bounce depends on the master's hand that day, so the rule is checked on whatever touches there are.
    const rank = { gentle: 0, firm: 1, hard: 2 } as const;
    let quiet = 0, said = 0;
    for (const turn of [2, 3, 4, 5]) {
      const w = edgingDown(turn, true);
      let told: keyof typeof rank | null = null, clearAt: number | null = null;
      for (const e of sail(w, 80)) {
        if (e.type === "ContactEnded") clearAt = e.t;
        if (e.type !== "ContactStarted") continue;
        const how = e.data!.how as keyof typeof rank;
        const rubbing = told !== null && (clearAt === null || e.t - clearAt < 20);
        const silent = rubbing && rank[how] <= rank[told!];
        expect(e.data!.quiet === true, `turn ${turn}, t=${e.t}: a ${how} touch after a ${told} one`).toBe(silent);
        expect(describeEvent(e, w) === null).toBe(silent);
        // Said nothing of, it stops nothing, even in aggressive auto-pause; said, it stops only there (short of a hard blow).
        expect(interrupts(e, 1, "aggressive")).toBe(!silent);
        if (how !== "hard") expect(interrupts(e, 1, "normal")).toBe(false);
        if (silent) quiet++; else { said++; told = how; }
        clearAt = null;
      }
    }
    expect(said).toBeGreaterThanOrEqual(4);
    expect(quiet).toBeGreaterThanOrEqual(1);
  });

  it("a hard blow stops the game all the same", () => {
    // She is right ahead, making a knot on our course, and we run up her stern at six.
    const w = frigateAtSea({ preset: "topsails", heading: 270, speedKn: 6, windKn: 14 });
    hoyUnderWay(w, { x: -120, y: 0, course: 270, kn: 1 });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    const hits = touches(sail(w, 60));
    expect(hits[0]!.data).toMatchObject({ meant: true, how: "hard" });
    expect(stops(hits).length).toBeGreaterThanOrEqual(1);
    expect(describeEvent(hits[0]!, w)).toMatch(/^Officer of the watch: We've (struck|run down) the hoy/);
  });
});

describe("the master's first figure for a vessel", () => {
  it("is a routine report: normal auto-pause runs on", () => {
    const w = edgingDown(0, true);
    const judged = sail(w, 90).find((e) => e.type === "VesselJudged")!;
    expect(describeEvent(judged, w)).toMatch(/^Master: I make the hoy /);
    expect(interrupts(judged, 1, "normal")).toBe(false);
    expect(interrupts(judged, 1, "aggressive")).toBe(true);
  });
});

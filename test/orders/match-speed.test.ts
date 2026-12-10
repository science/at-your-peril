/**
 * Match speed chooses the sail the speed needs (docs/design/alongside-by-hand.md, A1), from the
 * two cases in the user's journals: under bare poles at 2.3 knots, and with plain sail being made
 * at 4.4 knots, beside a hoy making four.
 */
import { describe, expect, it } from "vitest";
import { KNOT, toKnots } from "../../src/core/units.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { planSpeeds, stationLimits } from "../../src/orders/judgement.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { isRoutine, ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { measureSteady } from "../../src/trials/sea-trials.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { frigateAtSea, hoyUnderWay, sail } from "./support.ts";

const COURSE = 235; // the wind from the north: on her starboard quarter, as the hoy sails
const H = (COURSE * Math.PI) / 180, FWD = { x: Math.sin(H), y: Math.cos(H) }, STBD = { x: Math.cos(H), y: -Math.sin(H) };

/** The frigate steering SW by W under bare poles at 2.3 knots; `prepare` may give her other orders first. Then the hoy 30 m ahead and 80 m to larboard, on the same course at four knots, and "match her speed". */
function beside(prepare: (w: World) => void = () => {}) {
  const w = frigateAtSea({ preset: "bare poles", windKn: 14, speedKn: 2.3, heading: COURSE });
  issueOrder(w, { kind: "steer", heading: COURSE });
  prepare(w);
  const me = ours(w).ship;
  const hoy = hoyUnderWay(w, { x: me.x + FWD.x * 30 - STBD.x * 80, y: me.y + FWD.y * 30 - STBD.y * 80, course: COURSE, kn: 4 });
  const ahead = () => (hoy.x - ours(w).ship.x) * FWD.x + (hoy.y - ours(w).ship.y) * FWD.y;
  const t0 = w.t, lay = ahead();
  issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
  const events: GameEvent[] = [];
  const reefed: string[] = [];
  /** Sail on to `seconds` after the order, noting any reef taken on the way. */
  const until = (seconds: number) => {
    while (w.t - t0 < seconds) {
      events.push(...sail(w, 5));
      for (const [id, s] of Object.entries(ours(w).ship.sails)) if (s.reef > 0 && !reefed.includes(id)) reefed.push(id);
    }
    return { kn: toKnots(ours(w).ship.u), off: ahead() - lay };
  };
  return { w, t0, events, reefed, until };
}
const sailFor = (r: { events: GameEvent[]; t0: number }) => r.events.filter((e) => e.type === "SailForSpeed").map((e) => ({ preset: e.data!.preset, more: e.data!.more, after: e.t - r.t0 }));

describe("match her speed from bare poles at 2.3 knots", () => {
  it("as soon as he has her figure he makes the sail the speed needs, whole topsails, and says so in a routine report", () => {
    const r = beside();
    r.until(90);
    const judged = r.events.find((e) => e.type === "VesselJudged")!;
    expect(sailFor(r)).toEqual([{ preset: "topsails", more: true, after: judged.t - r.t0 }]);
    const said = r.events.find((e) => e.type === "SailForSpeed")!;
    expect(describeEvent(said, r.w)).toBe("Master: I must make sail to keep pace with the hoy, sir: topsails.");
    expect(isRoutine(said)).toBe(true);
  });

  it("within four minutes she has the hoy's speed, and holds it; the distance she lost getting there is not made up; and no reef was taken", () => {
    const r = beside();
    const four = r.until(240);
    expect(four.kn).toBeGreaterThan(3.5);
    // Her distance from the hoy and her speed, each half minute from the seventh minute to the tenth.
    const settled = [420, 450, 480, 510, 540, 570, 600].map((t) => r.until(t));
    const mean = settled.reduce((sum, at) => sum + at.kn, 0) / settled.length;
    expect(Math.abs(mean - 4)).toBeLessThan(0.3);
    // "Match her speed" is her speed and nothing more (the-con.md, K1): he does not chase the place she lay in.
    // She dropped astern while she gathered way, and from the seventh minute to the tenth she neither gains nor loses much.
    expect(four.off).toBeGreaterThan(60);
    expect(settled.at(-1)!.off).toBeGreaterThan(four.off - 40);
    expect(Math.abs(settled.at(-1)!.off - settled[0]!.off)).toBeLessThan(40);
    expect(r.reefed).toEqual([]);
    expect(sailFor(r).length).toBe(1);
  });
});

describe("match her speed is her speed through the water, whatever we steer (the-con.md, K1)", () => {
  it("steering three points off her course, the frigate takes the hoy's four knots, not the part of them that lies along our heading", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5, heading: COURSE + 33.75 });
    issueOrder(w, { kind: "steer", heading: COURSE + 33.75 });
    const me = ours(w).ship;
    hoyUnderWay(w, { x: me.x + FWD.x * 30 - STBD.x * 80, y: me.y + FWD.y * 30 - STBD.y * 80, course: COURSE, kn: 4 });
    issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
    sail(w, 360);
    const kn: number[] = [];
    for (let i = 0; i < 12; i++) { sail(w, 10); kn.push(toKnots(ours(w).ship.u)); }
    const mean = kn.reduce((a, b) => a + b, 0) / kn.length;
    // Along our heading her four knots are 3.3: the old rule held that.
    expect(mean).toBeGreaterThan(3.7);
    expect(mean).toBeLessThan(4.3);
    expect(ours(w).crew.station!.view.want).toBeCloseTo(4 * KNOT, 1);
  });
});

describe("match her speed with plain sail being made, at 4.4 knots", () => {
  const making = (w: World) => {
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    for (let i = 0; i < 2000 && ours(w).ship.u < 4.4 * KNOT; i++) sail(w, 0.5);
  };

  it("he takes over the sail in hand: topsails, in place of the plain sail the hands were making", () => {
    const r = beside(making);
    expect(ours(r.w).crew.sails.target).toBe("plain sail");
    r.until(90);
    expect(sailFor(r)).toEqual([{ preset: "topsails", more: false, after: expect.any(Number) }]);
    expect(describeEvent(r.events.find((e) => e.type === "SailForSpeed")!, r.w)).toBe("Master: I must shorten sail not to overrun the hoy, sir: topsails.");
    expect(ours(r.w).crew.sails.target).toBe("topsails");
  });

  it("within four minutes she is within three quarters of a knot of the hoy; she has overrun her by no more than a cable, and does not drop back to the place she lay in", () => {
    const r = beside(making);
    const four = r.until(240);
    expect(Math.abs(four.kn - 4)).toBeLessThan(0.75);
    expect(four.off).toBeGreaterThan(-200); // the way she carried while the sail came in
    expect(four.off).toBeLessThan(0); // she has run ahead of where she lay from the hoy
    const later = r.until(840);
    // Her speed, held: over ten minutes more she has not come back to that place (K1).
    expect(later.off).toBeLessThan(four.off + 60);
    expect(Math.abs(later.kn - 4)).toBeLessThan(0.4);
    expect(r.reefed).toEqual([]);
  });
});

describe("his table, read for the present wind and course", () => {
  it("gives each plan he may carry its speed now, within a quarter of a knot of a steady trial", () => {
    const w = frigateAtSea({ preset: "topsails", windKn: 14, heading: COURSE });
    issueOrder(w, { kind: "steer", heading: COURSE });
    const plans = stationLimits(w).plans!;
    for (const preset of ["topsails", "plain sail", "close-reefed topsails"]) {
      const tabled = plans.find((p) => p.preset === preset)!.speedKn;
      const live = measureSteady(APOLLO, { preset, twa: 123.75, windKn: 14, seconds: 300 }).speedKn;
      expect(Math.abs(tabled - live), preset).toBeLessThan(0.25);
    }
  });

  it("leaves out less than the least he will carry, and more than she can carry in this wind", () => {
    const light = planSpeeds(frigateAtSea({ windKn: 14 }), "close-reefed topsails")!.map((p) => p.preset);
    expect(light).toContain("all sail");
    expect(light).not.toContain("storm staysails");
    expect(light).not.toContain("bare poles");
    const gale = planSpeeds(frigateAtSea({ windKn: 36 }), "close-reefed topsails")!.map((p) => p.preset);
    expect(gale).not.toContain("all sail");
    expect(gale).not.toContain("plain sail");
  });

  it("in a trial sailed under topsails, only plans within topsails", () => {
    const w = createTrial("narrows", 1, { par: false });
    const plans = stationLimits(w).plans!.map((p) => p.preset);
    expect(plans).toContain("topsails");
    expect(plans).not.toContain("plain sail");
  });
});

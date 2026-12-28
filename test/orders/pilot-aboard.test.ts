/**
 * What a Jersey pilot is worth at sea (T219; the user, 2026-12-25: "we get better data on our charts and he will notice if we
 * off course or too close to land in useful ways"): the streams known from the start, a mark known farther off, by night a
 * point against the sky, his notes in pencil, and what he says of his own accord, once. Without him nothing is changed.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import type { CoveNight } from "../../src/exercise/career.ts";
import { chartDangers, chartSays, chartSaysAtLeast, chartedDepth } from "../../src/coast/coast.ts";
import { pencilledChart } from "../../src/coast/pilot-notes.ts";
import { FIXTURE_POINTS, LEDGE } from "../../src/coast/fixture-bay.ts";
import { streamAt } from "../../src/coast/streams.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { doubtOf, knownPoint, reckonedOf, takeFix } from "../../src/orders/dead-reckoning.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { pilotSet } from "../../src/orders/pilot-aboard.ts";
import { pilotChecks } from "../../src/orders/pilot-counsel.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { chartCoast } from "../../src/present/chart-coast.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { NO_PILOT, sandOff } from "../../src/present/pilot-words.ts";
import { describeEvent, inquiryWords } from "../../src/present/text.ts";

const WITH = { pilot: true } as const;
const landing = (seed: number, cove: CoveNight = {}): World => landingLevel(seed, 29, "flood", cove);
const run = (w: World, s: number): GameEvent[] => { const out: GameEvent[] = []; for (const end = w.t + s; w.t < end - 1e-9;) out.push(...stepWorld(w)); return out; };
const off = (w: World) => { const s = ours(w).ship, r = reckonedOf(w); return Math.hypot(r.x - s.x, r.y - s.y); };
/** She lies at a place, and he has her there. */
function placed(w: World, x: number, y: number, doubt = CABLE): World {
  Object.assign(ours(w).ship, { x, y }); stepWorld(w); Object.assign(w.reckoned!, { x: ours(w).ship.x, y: ours(w).ship.y }); knownPoint(w, doubt, { kind: "start" }); delete ours(w).casts; look(w);
  return w;
}
/** What the officers saw at their last look is forgotten: they look again. */
function look(w: World): void { delete ours(w).pilotSeen; delete w.pilot?.seen; }
/** She stands on at a place, her head so, at three knots or `kn`: no longer hove to. */
function standing(w: World, x: number, y: number, heading: number, kn = 3): World {
  placed(w, x, y); issueOrder(w, { kind: "steer", heading });
  ours(w).crew.manoeuvre = null; ours(w).crew.underWay = null; Object.assign(ours(w).ship, { heading, u: kn * KNOT, v: 0 }); look(w);
  return w;
}
const said = (w: World, events: GameEvent[], who = "Pilot") => events.map((e) => describeEvent(e, w) ?? "").filter((l) => l.startsWith(`${who}: `));

describe("the reckoning with a pilot aboard", () => {
  it("she makes the coast nearer her reckoning, and the master doubts it less", () => {
    for (const seed of [1, 2, 3]) {
      const w = landing(seed), p = landing(seed, WITH);
      expect(off(p), `seed ${seed}`).toBeCloseTo(off(w) / 2, 0);
      expect(doubtOf(p)).toBeCloseTo(doubtOf(w) / 2, 0);
    }
  });

  it("he knows the streams near enough, and not exactly", () => {
    const w = landing(1, WITH), at = { x: 0, y: 3000 };
    for (const h of [0, 1, 2, 3, 4, 5]) {
      const t = w.t + h * 3600, his = pilotSet(w, at, t), is = streamAt(w, at, t);
      expect(Math.hypot(his.east - is.east, his.north - is.north)).toBeLessThan(0.5 * KNOT);
    }
  });

  it("his doubt grows more slowly out of sight of the land, and it is still a true bound", () => {
    for (const seed of [1, 2, 3, 4]) {
      const grown = [undefined, WITH].map((cove) => {
        const w = landing(seed, cove); placed(w, 0, 3 * NAUTICAL_MILE + 6000, 0);
        run(w, 2 * 3600);
        if (cove) expect(off(w), `seed ${seed}`).toBeLessThan(doubtOf(w) + 60);
        return doubtOf(w);
      });
      expect(grown[1]!).toBeLessThan(grown[0]!);
    }
  });

  it("knows the points of the cove three miles off, where a stranger cannot tell them", () => {
    const at = (cove?: { pilot: true }) => placed(landing(1, cove), 0, 2.4 * NAUTICAL_MILE);
    expect(takeFix(at())).toBeNull();
    expect(takeFix(at(WITH))!.marks.sort()).toEqual(["east-point", "west-point"]);
  });

  it("by night, close in, he knows a point against the sky and judges how far off it is; the master cannot", () => {
    const night = (cove?: { pilot: true }) => {
      const w = landing(1, cove); w.t = 15 * 3600 - 60; w.sky = undefined; // a minute before he looks for a mark
      placed(w, FIXTURE_POINTS.west.x - 350, FIXTURE_POINTS.west.to + 550, NAUTICAL_MILE);
      Object.assign(w.reckoned!, { x: ours(w).ship.x + 900, y: ours(w).ship.y + 400 }); w.reckoned!.lineAt = w.t + 1e6;
      return { w, events: run(w, 2 * 60) };
    };
    const dark = night(), his = night(WITH);
    expect(dark.events.some((e) => e.type === "FixedByLand")).toBe(false);
    const line = said(his.w, his.events).find((l) => l.includes("the west point"));
    expect(line).toMatch(/^Pilot: That's the west point, Captain, against the sky, bearing .*: .* off, or near it\./);
    expect(off(his.w)).toBeLessThan(doubtOf(his.w) + CABLE);
    expect(doubtOf(his.w)).toBeLessThan(0.5 * NAUTICAL_MILE);
  });

  it("makes nothing out of the dark a mile and a half off", () => {
    const w = landing(1, WITH); w.t = 15 * 3600; w.sky = undefined; placed(w, 0, 3000, NAUTICAL_MILE);
    expect(run(w, 16 * 60).filter((e) => e.type === "FixedByLand")).toEqual([]);
  });
});

describe("what he pencils on the chart", () => {
  it("puts in the end of the ledge, which the chart has in deep water, and the master heeds it", () => {
    const w = landing(1), p = landing(1, WITH), end = { x: LEDGE.x, y: LEDGE.from + LEDGE.length - 8 };
    expect(chartSays(w, end)).toBeGreaterThan(chartedDepth(w, end) + 5);
    expect(chartSays(p, end)).toBeCloseTo(LEDGE.least, 1);
    expect(chartDangers(p).length).toBeGreaterThan(chartDangers(w).length);
  });

  it("leaves the print as it was", () => {
    expect(chartCoast(landing(1, WITH))).toEqual(chartCoast(landing(1)));
  });

  it("is on the chart frame as his: the ledge, the rock that covers, the dry sand and the clear water", () => {
    const f = chartFrame(landing(1, WITH));
    expect(f.pilot!.map((n) => [n.kind, n.words])).toEqual([["ledge", "ledge, 2 fathoms, to here"], ["rock", "covers at half tide"], ["dries", "dries to here, springs"], ["channel", "clear, sand"]]);
    expect(chartFrame(landing(1))).not.toHaveProperty("pilot");
  });

  it("he says once that he has done it", () => {
    const w = landing(1, WITH), lines = said(w, run(w, 40 * 60)).filter((l) => l.includes("pencil"));
    expect(lines).toHaveLength(1);
  });
});

describe("what he says of his own accord", () => {
  it("speaks of the ledge as she stands in on it, once, and is silent of it in the clear water", () => {
    const w = standing(landing(1, WITH), LEDGE.x, 2100, 180);
    const near = pilotChecks(w).find((f) => f.kind === "pilots-ground")!;
    expect(near.facts.name).toBe("the ledge off the west point"); expect(near.role).toBe("pilot"); expect(near.proposal).toBeNull();
    const c = standing(landing(1, WITH), 300, 3600, 180);
    expect(pilotChecks(c).filter((f) => f.kind === "pilots-ground")).toEqual([]);
  });

  it("shoal water on the bow is his to say, and the master does not say it too", () => {
    const lines = (cove?: { pilot: true }) => {
      const w = landing(1, cove); standing(w, FIXTURE_POINTS.east.x, 1000, 180); // the east point's reef right ahead
      return pilotageChecks(w).filter((f) => f.kind === "shoal-water").map((f) => f.role);
    };
    expect(lines()).toEqual(["master"]);
    expect(lines(WITH)).toEqual(["pilot"]);
  });

  it("the master heeds the pencil and not the print alone: a rock put in where the print has thirty fathoms", () => {
    const rock = { id: "r", kind: "rock" as const, name: "a rock the chart has not", words: "rock, covers and uncovers", least: -1, at: [{ x: 0, y: 6000 }] };
    const seen = (put: boolean) => {
      const w = landing(1, WITH);
      if (put) { w.pilot!.notes = [rock]; w.coast = { ...w.coast!, pencilled: pencilledChart(w.coast!, [rock])! }; }
      standing(w, 0, 6300, 180);
      const over = { x: 0, y: 6000 }; expect(chartSaysAtLeast(w, over)).toBeLessThanOrEqual(chartSays(w, over)); // the quick look, by the same paper
      return pilotageChecks(w).filter((f) => f.kind === "shoal-water").map((f) => f.role);
    };
    expect(seen(false)).toEqual([]); expect(seen(true)).toEqual(["pilot"]);
  });

  it("the stream setting her off the course steered: which way, and what to steer to make it good", () => {
    const w = landing(1, WITH);
    { const { streams: _none, ...still } = w.coast!; w.coast = still; } w.current = { east: 1 * KNOT, north: 0 };
    standing(w, 0, 9000, 0, 4);
    const f = pilotChecks(w).find((x) => x.kind === "set-off-course");
    expect(f).toBeDefined(); expect(Number(f!.facts.good)).toBeGreaterThan(11); expect(Number(f!.facts.steer)).toBeGreaterThan(330);
  });

  it("the top of the tide near, and the passengers still aboard: how much sand there will be; not hours before, nor when it has gone", () => {
    const w = placed(landing(1, WITH), 0, 3000), told: string[] = [], at: number[] = [];
    for (; w.t < 13 * 3600; w.t += 300) { look(w); const f = pilotChecks(w).find((x) => x.kind === "tide-against"); if (f) { at.push(w.t); told.push(inquiryWords(f, w)); } }
    expect(at.length).toBeGreaterThan(0); expect(at.at(-1)! - at[0]!).toBeLessThanOrEqual(2700);
    expect(told[0]).toMatch(/^It's near the top of the tide, Captain\. By .* there'll be a hundred fathoms of wet sand to carry them over\. I'd put them in before the most of it goes\.$/);
  });

  it("without him nobody says any of it", () => {
    const w = landing(1); expect(pilotChecks(w)).toEqual([]);
    expect(said(w, run(w, 3600))).toEqual([]);
  });
});

describe("the pickup", () => {
  it("has him too, for he is aboard for the whole service", () => {
    expect(pickupLevel(1, 6, {}, WITH).pilot).toBeDefined(); expect(pickupLevel(1).pilot).toBeUndefined();
  });
});

describe("asked what he says", () => {
  const ask = (w: World, line: string) => execute(createSession(w), line).join("\n");
  it("he gives the cove's bearing and how sure he is, how the tide sets and till when, and the ground near her", () => {
    const w = placed(landing(1, WITH), -900, 2600);
    const said = ask(w, "what does the pilot say?");
    expect(said).toMatch(/^Pilot: The cove's .* of us, Captain\. I'd not swear to it within a cable or two\. The tide sets to the eastward, .*, till .* in the evening\. Mind the ledge off the west point: .* of us\.$/);
    expect(ask(w, "how is the tide setting?")).toMatch(/^Master: The tide's making.*\nPilot: The tide sets to the eastward/);
  });
  it("with none aboard, the master says so", () => {
    expect(ask(landing(1), "what does the pilot say?")).toBe(`Master: ${NO_PILOT}`);
  });
  it("his pencil is in the chart's own words", () => {
    const w = landing(1, WITH), s = createSession(w); execute(s, "resume"); execute(s, "go below"); run(w, 60);
    expect(execute(s, "chart").join("\n")).toContain('the rock under the eastern cliffs ("covers at half tide")');
  });
});

it("the wet sand is told by the fathom, and past half a mile by the mile", () => {
  expect([100, 507, 760, 1020, 1400].map(sandOff)).toEqual(["a hundred fathoms", "half a mile", "three quarters of a mile", "a mile", "more than a mile"]);
});

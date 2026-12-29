/**
 * The master's pilotage (the-coast.md, section 5; CS7): what he believes of the depth, from the chart, the
 * tide and the casts of the lead, and his warnings: shoal water on the bow, less water than the chart gives,
 * and the water lost to a falling tide where she lies.
 */
import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { createWorld, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { believedDepth, keepCast } from "../../src/orders/pilotage.ts";
import { FATHOM, depthAnswer, keepLead } from "../../src/orders/lead.ts";
import { tideHeight, type Coast } from "../../src/coast/coast.ts";
import { describeEvent } from "../../src/present/text.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { startUnderWay } from "../../src/crew/under-way.ts";
import { beginReckoning, doubtOf } from "../../src/orders/dead-reckoning.ts";
import { CABLE } from "../../src/core/units.ts";
import { POINT, norm180 } from "../../src/core/angles.ts";
import { F5_WEATHERLINESS, sail } from "../orders/support.ts";
import { BANK, FIXTURE_ORIGIN, PINNACLE, TEST_ORIGIN, fixtureBay, shoreDepth, testCoast } from "./support.ts";
import { periodChart, type RockFate } from "../../src/coast/period-chart.ts";

/** The test bay with the tide standing `h` m above datum everywhere, or rising and falling `range` m about it twice a day. */
function tided(h: number, range = 0): Coast {
  const terms: Record<string, { H: number; g: number }> = range ? { M2: { H: range / 2, g: 0 } } : {};
  return { ...testCoast(), tide: { port: "test", constants: { z0: 0, terms }, minutes: 0, ratio: 1, z0: h } };
}

function sloop(at: { x: number; y: number }, opts: { coast: Coast; heading?: number; speedKn?: number; wind?: { from: number; kn: number }; t?: number; origin?: typeof TEST_ORIGIN }): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Albatross", preset: "plain sail", heading: opts.heading ?? 0, speedKn: opts.speedKn ?? 0,
    wind: opts.wind ?? { from: 90, kn: 10 }, seed: 1, weatherliness: F5_WEATHERLINESS, origin: opts.origin ?? TEST_ORIGIN, coast: opts.coast,
    ...(opts.t !== undefined ? { t: opts.t } : {}),
  });
  Object.assign(w.ships[0]!.ship, at);
  return w;
}

/** Her bowers' cables bent, so the master's first question is not to have them bent. */
function bowersBent(w: World): World {
  for (const a of tackleOf(w.ships[0]!)) if (a.id === "best-bower" || a.id === "small-bower") a.bent = true;
  return w;
}

const said = (w: World, events: GameEvent[], kind: string): string[] =>
  events.filter((e) => (e.type === "Inquiry" || e.type === "Remark") && e.data!.kind === kind).map((e) => describeEvent(e, w) ?? "");

describe("what the master believes of the depth (CS7)", () => {
  it("is the chart and the tide, until a cast within a cable says otherwise, corrected for the tide since", () => {
    const w = sloop({ x: 0, y: 200 }, { coast: tided(2) }), v = w.ships[0]!;
    const pt = { x: 0, y: 200 };
    expect(believedDepth(w, v, pt).depth).toBeCloseTo(shoreDepth(200) + 2, 1);
    expect(believedDepth(w, v, pt).by).toBe("chart");
    keepCast(v, { t: w.t, x: 50, y: 200, fathoms: 3 });
    expect(believedDepth(w, v, pt)).toEqual({ depth: 3 * FATHOM, by: "lead" });
    expect(believedDepth(w, v, { x: 400, y: 200 }).by).toBe("chart"); // more than a cable from it
  });

  it("keeps every cast the leadsman calls", () => {
    const w = sloop({ x: 0, y: 200 }, { coast: tided(2), wind: { from: 90, kn: 3 } }), v = w.ships[0]!;
    keepLead(w, v, { by: "captain" });
    sail(w, 200);
    expect(v.casts!.length).toBeGreaterThanOrEqual(4);
    expect(v.casts!.every((c) => c.fathoms !== null)).toBe(true);
  });
});

describe("the master's warnings (CS7)", () => {
  it("warns of shoal water on the bow, and proposes altering course round it", () => {
    // Standing north for the bank, with a fathom or so less over it than she wants under her.
    const w = sloop({ x: BANK.x, y: 0 }, { coast: tided(4), speedKn: 4 });
    const events = sail(w, 120);
    const warned = events.find((e) => e.type === "Inquiry" && e.data!.kind === "shoal-water");
    expect(warned).toBeDefined();
    expect(warned!.data!.proposal).toMatchObject({ kind: "steer" });
    expect(said(w, events, "shoal-water")[0]).toMatch(/^Master: Shoal water ahead, sir: the (chart|lead) gives no more than [a-zA-Z ]+fathoms?[a-z ]* [a-z -]+ ahead\. Shall we alter course (a point|two points|four points) to (starboard|larboard), sir\?$/);
  });

  it("standing out, does not take the shoal cast just behind her for water ahead (ce's play of the landing, 2026-12-18)", () => {
    // Standing north into deeper water, the lead under her a fathom short of what she wants: the chart deepens ahead.
    const w = sloop({ x: -600, y: 200 }, { coast: tided(0), speedKn: 4 }), v = w.ships[0]!;
    keepCast(v, { t: w.t, x: -600, y: 200, fathoms: 2.5 });
    const events = sail(w, 60);
    expect(said(w, events, "shoal-water")).toEqual([]);
    // Standing south, toward the shore, the same cast is shoal water ahead.
    const inward = sloop({ x: -600, y: 200 }, { coast: tided(0), speedKn: 4, heading: 180 });
    keepCast(inward.ships[0]!, { t: inward.t, x: -600, y: 200, fathoms: 2.5 });
    expect(said(inward, sail(inward, 60), "shoal-water").length).toBeGreaterThan(0);
  });

  it("reads the period chart: he warns of the rock it shows, and not of one it leaves off (CS9)", () => {
    const withChart = (fate: RockFate): Coast => {
      const coast = tided(2);
      return { ...coast, chart: periodChart(coast, { block: 5, sheet: { dx: 0, dy: 0, rot: 0 }, fates: [{ x: PINNACLE.x, y: PINNACLE.y, fate }] }) };
    };
    const warned = (fate: RockFate) => {
      const w = sloop({ x: PINNACLE.x, y: PINNACLE.y - 500 }, { coast: withChart(fate), speedKn: 4, wind: { from: 90, kn: 8 } });
      return sail(w, 150).some((e) => e.type === "Inquiry" && e.data!.kind === "shoal-water");
    };
    expect(warned("kept")).toBe(true);
    expect(warned("left-off")).toBe(false);
  });

  it("told no, does not ask again about that shoal until she is within a cable of it (T91, fault 22)", () => {
    // Standing west for the bank at five knots; told no, the captain steers a point off that still runs onto it.
    const w = bowersBent(sloop({ x: BANK.x + 1100, y: BANK.y }, { coast: tided(4), heading: 270, speedKn: 5, wind: { from: 0, kn: 10 } }));
    const v = w.ships[0]!;
    const asked = (events: GameEvent[]) => events.filter((e) => e.type === "Inquiry" && e.data!.kind === "shoal-water").length;
    expect(asked(sail(w, 300, (types) => types.includes("Inquiry")))).toBe(1);
    answerInquiry(w, "no");
    issueOrder(w, { kind: "steer", heading: 281.25 });
    const edge = () => Math.hypot(v.ship.x - BANK.x, v.ship.y - BANK.y) - BANK.r;
    let outside = 0;
    while (edge() > CABLE + 20) outside += asked(sail(w, 5));
    expect(outside).toBe(0);
    let inside = 0;
    for (let s = 0; s < 60 && !v.ship.aground; s += 5) { const ev = sail(w, 5); inside += asked(ev); if (w.officers.inquiry) break; }
    expect(inside).toBe(1);
  });

  it("proposes the whole alteration that clears the shoal, not a point at a time (T91, fault 22)", () => {
    // Square on to the middle of the bank: a point either way still runs onto it.
    // The wind southerly, so she will lie a course round the bank's deeper, northern side.
    const w = bowersBent(sloop({ x: BANK.x + 700, y: BANK.y }, { coast: tided(4), heading: 270, speedKn: 5, wind: { from: 180, kn: 10 } }));
    const events = sail(w, 120, (types) => types.includes("Inquiry"));
    const q = events.find((e) => e.type === "Inquiry" && e.data!.kind === "shoal-water")!;
    expect(q.data!.proposal).toMatchObject({ kind: "steer" });
    const heading = (q.data!.proposal as { heading: number }).heading;
    expect(Math.abs(norm180(heading - 270))).toBeGreaterThan(POINT * 2.5);
  });

  // J7 4: the master reads the chart along her track from where his reckoning puts her, not where she truly is. His
  // warnings are as good as his reckoning; the lead is what tells him the truth.
  it("reads the chart from where his reckoning puts her: a bank on his reckoned track is warned of, though she is clear of it", () => {
    const w = sloop({ x: BANK.x + 600, y: 0 }, { coast: tided(4), speedKn: 4 });
    stepWorld(w);
    w.reckoned = { ...w.reckoned!, x: BANK.x, y: 0 };
    const events = sail(w, 60);
    const q = events.find((e) => e.type === "Inquiry" && e.data!.kind === "shoal-water");
    expect(q?.data!.facts).toMatchObject({ by: "chart" });
  });

  it("and a bank off his reckoned track is not warned of by the chart, though she stands for it", () => {
    const w = sloop({ x: BANK.x, y: 0 }, { coast: tided(4), speedKn: 4 });
    stepWorld(w);
    w.reckoned = { ...w.reckoned!, x: BANK.x + 600, y: 0 };
    const events = sail(w, 60);
    expect(events.filter((e) => e.type === "Inquiry" && e.data!.kind === "shoal-water" && (e.data!.facts as Record<string, string>).by === "chart")).toEqual([]);
  });

  it("does not ask to heave to while she is heaving to (T87, the agent's UAT)", () => {
    // Asked "Shall we heave to?" and told yes, he asked it again as she came round, a point being a new matter.
    const w = sloop({ x: BANK.x, y: 0 }, { coast: tided(4), speedKn: 4 });
    issueOrder(w, { kind: "heave-to" });
    const events = sail(w, 120);
    expect(said(w, events, "shoal-water")).toEqual([]);
  });

  it("does not warn in water deep enough for her", () => {
    const w = sloop({ x: -600, y: 0 }, { coast: tided(4), speedKn: 4 });
    const events = sail(w, 120);
    expect(events.some((e) => (e.type === "Inquiry" || e.type === "Remark") && e.data!.kind === "shoal-water")).toBe(false);
  });

  it("says so when two casts find a fathom or more less than the chart", () => {
    const w = sloop({ x: 0, y: 900 }, { coast: tided(2), wind: { from: 90, kn: 3 } }), v = w.ships[0]!;
    const charted = (y: number) => (shoreDepth(y) + 2) / FATHOM;
    keepCast(v, { t: w.t, x: 0, y: 900, fathoms: Math.floor(charted(900)) - 1 });
    keepCast(v, { t: w.t, x: 0, y: 910, fathoms: Math.floor(charted(910)) - 1 });
    const events = sail(w, 10);
    expect(said(w, events, "less-than-chart")).toEqual([expect.stringMatching(/^Master: The lead gives less water than the chart, sir: [a-zA-Z -]+, where the chart and the tide together should give [a-z -]+\.$/)]);
  });

  it("compares the casts with the chart where he reckoned them taken (J7 4): short of it where she truly is, not where he reckons her, he says nothing", () => {
    const w = sloop({ x: 0, y: 900 }, { coast: tided(2), wind: { from: 90, kn: 3 } }), v = w.ships[0]!;
    const charted = (y: number) => (shoreDepth(y) + 2) / FATHOM;
    beginReckoning(w);
    // A fathom short of the chart where she is (the test above warns of it); he reckons her six cables inshore, where
    // the chart has less than the lead finds.
    keepCast(v, { t: w.t, x: 0, y: 900, fathoms: Math.floor(charted(900)) - 1, reckoned: { x: 0, y: 300 } });
    keepCast(v, { t: w.t, x: 0, y: 910, fathoms: Math.floor(charted(910)) - 1, reckoned: { x: 0, y: 310 } });
    expect(said(w, sail(w, 10), "less-than-chart")).toEqual([]);
  });

  // The pickup at the chart, seed 3: his reckoning 1.2 miles out, at the cove's drying line; truly in twenty fathoms and
  // more, the lead finding no bottom every cast; and he warned of setting down on shoal water by the chart.
  describe("no bottom with the hand line where the chart gives soundings (the pickup at the chart, 2026-12-18)", () => {
    const deepBay = (): Coast => fixtureBay();
    const atSea = (heading = 0, speedKn = 0) => {
      const w = sloop({ x: 0, y: 4000 }, { coast: deepBay(), origin: FIXTURE_ORIGIN, heading, speedKn, wind: { from: 270, kn: 10 } });
      stepWorld(w);
      return w;
    };
    const noBottom = (w: World, at: { x: number; y: number }) => {
      const v = w.ships[0]!;
      keepCast(v, { t: w.t, x: v.ship.x, y: v.ship.y, fathoms: null, reckoned: at });
      keepCast(v, { t: w.t, x: v.ship.x, y: v.ship.y - 10, fathoms: null, reckoned: { x: at.x, y: at.y - 10 } });
    };

    it("says she is not where he reckons her, once, and his doubt grows to reach water the line would not sound", () => {
      const w = atSea();
      w.reckoned = { ...w.reckoned!, x: 0, y: 900 };
      noBottom(w, { x: 0, y: 900 });
      const remarks = said(w, sail(w, 60), "no-bottom-where-chart");
      expect(remarks).toEqual([expect.stringMatching(/^Master: No bottom with the hand line, sir, where the chart gives [a-z]+ fathoms?, [a-z-]+ with the tide: she's not where I reckon her\. Shall I heave her to for a cast of the deep-sea lead\?$/)]);
      // With the tide, the chart gives more than twenty fathoms about three quarters of a mile north of where he has her.
      expect(doubtOf(w)).toBeGreaterThan(1300);
    });

    it("holds back his warnings by the chart while the lead says so; without the casts, he warns", () => {
      const warned = (casts: boolean) => {
        const w = atSea(180, 4);
        // He has her a quarter mile off the cove's beach, standing for it: due to warn at once.
        w.reckoned = { ...w.reckoned!, x: 0, y: 250 };
        if (casts) noBottom(w, { x: 0, y: 270 });
        return sail(w, 20).some((e) => e.type === "Inquiry" && e.data!.kind === "shoal-water" && (e.data!.facts as Record<string, string>).by === "chart");
      };
      expect(warned(false)).toBe(true);
      expect(warned(true)).toBe(false);
    });

    it("says nothing where the chart too gives more water than the line reaches", () => {
      const w = atSea();
      w.reckoned = { ...w.reckoned!, x: 0, y: 3800 };
      noBottom(w, { x: 0, y: 3800 });
      expect(said(w, sail(w, 30), "no-bottom-where-chart")).toEqual([]);
    });
  });

  it("says the lead is shoaling fast when three casts each find a fathom or more less than the one before, and asks to stand back the way she came", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 180 }), v = w.ships[0]!;
    for (const [i, fm] of [[0, 12], [1, 10.5], [2, 9], [3, 7.5]] as const) keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm });
    const events = sail(w, 10);
    expect(said(w, events, "shoaling-fast")).toEqual(["Master: The lead's shoaling fast, sir: seven fathoms and a half, from twelve in two minutes; she draws under two. Shall we put her about and stand back the way we came, sir?"]);
  });

  // The user's UAT, 2026-12-26: "I thought this ship had a draft of 9 fathoms and we were measuring 2 and a half??"
  it("sets the cast beside what she draws, in feet, once there is less than a fathom under her", () => {
    const w = bowersBent(sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 0 })), v = w.ships[0]!;
    v.lead = { on: false, by: "captain", chains: 1, next: w.t }; // no man in the chains: the casts are the test's own
    keepCast(v, { t: w.t, x: 0, y: 1200, fathoms: 3 });
    expect(said(w, sail(w, 10), "little-under")).toEqual([]);
    keepCast(v, { t: w.t, x: 0, y: 1190, fathoms: 2.5 });
    expect(said(w, sail(w, 10), "little-under")).toEqual(["Master: Two fathoms and a half is fifteen feet, sir, and she draws ten feet ten inches: about four feet under her."]);
    keepCast(v, { t: w.t, x: 0, y: 1180, fathoms: 2.5 });
    expect(said(w, sail(w, 10), "little-under"), "once").toEqual([]);
    keepCast(v, { t: w.t, x: 0, y: 1170, fathoms: 2 });
    expect(said(w, sail(w, 70), "little-under"), "again with hardly any").toEqual(["Master: Two fathoms is twelve feet, sir, and she draws ten feet ten inches: about a foot under her."]);
  });

  // The user's UAT, 2026-12-28: "how much under our keel?" got the bare depth.
  it("gives what she has under her keel with the depth, always, and works it out for him in little water", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 180 }), v = w.ships[0]!;
    v.sounded = { t: w.t, fathoms: 2.5 };
    expect(depthAnswer(w, v)).toMatch(/^Two fathoms and a half at the last cast, sir.*\. That's fifteen feet, and she draws ten feet ten inches: about four feet under her\.$/);
    v.sounded = { t: w.t, fathoms: 9 };
    expect(depthAnswer(w, v)).toMatch(/^Nine fathoms at the last cast, sir.*\. That's about seven fathoms under her keel\.$/);
    v.sounded = { t: w.t, fathoms: 7.5 };
    expect(depthAnswer(w, v)).toMatch(/That's about thirty-four feet under her keel\.$/);
  });

  // J7 4's measure (the landing, seed 2): 9½, 8½, 7¼, 6½ in four casts, not a fathom each time, and nothing said.
  it("calls a steady shoaling fast: three fathoms lost in three casts, none deeper than the last", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 180 }), v = w.ships[0]!;
    for (const [i, fm] of [[0, 9.5], [1, 8.5], [2, 7.25], [3, 6.5]] as const) keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm });
    expect(said(w, sail(w, 10), "shoaling-fast")).toHaveLength(1);
  });

  // J7 4's measure (the landing, seed 2): running south-east before a westerly, the way back north-north-west lay inside
  // the wind; she was taken aback and fell into irons. The course back is the nearest to it she can lie.
  it("asks to stand back on a course she can lie, the nearest to the way she came", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 150, wind: { from: 270, kn: 10 } }), v = w.ships[0]!;
    for (const [i, fm] of [[0, 12], [1, 10.5], [2, 9], [3, 7.5]] as const) keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm });
    const q = sail(w, 10).find((e) => e.type === "Inquiry" && e.data!.kind === "shoaling-fast")!;
    const heading = (q.data!.proposal as { heading: number }).heading;
    expect(Math.abs(norm180(270 - heading))).toBeGreaterThanOrEqual(v.crew.weatherliness.closeHauledTwa);
    expect(Math.abs(norm180(heading - 330))).toBeLessThan(45);
  });

  // J7 4's measure (the pickup, seed 1): asked again halfway through the wear, "the way we came" was worked from her
  // heading then, and sent her back toward the shoal. It is the way the casts came, from the last back to the first.
  it("stands back the way the casts came, whatever her heading now", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 90, wind: { from: 90, kn: 10 } }), v = w.ships[0]!;
    for (const [i, fm] of [[0, 12], [1, 10.5], [2, 9], [3, 7.5]] as const) keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm });
    const q = sail(w, 10).find((e) => e.type === "Inquiry" && e.data!.kind === "shoaling-fast")!;
    expect(Math.abs(norm180((q.data!.proposal as { heading: number }).heading))).toBeLessThan(12);
  });

  it("says nothing of the lead shoaling when she already stands back the way the casts came", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 10, wind: { from: 90, kn: 10 } }), v = w.ships[0]!;
    for (const [i, fm] of [[0, 12], [1, 10.5], [2, 9], [3, 7.5]] as const) keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm });
    expect(said(w, sail(w, 10), "shoaling-fast")).toEqual([]);
  });

  it("says nothing more of it while she comes round on a course that takes her back, nor steady on it unless the lead still falls", () => {
    const run = (heading: number, casts: number[], ordered?: number) => {
      const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading, wind: { from: 90, kn: 10 } }), v = w.ships[0]!;
      if (ordered !== undefined) issueOrder(w, { kind: "steer", heading: ordered });
      casts.forEach((fm, i) => keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm }));
      return said(w, sail(w, 2), "shoaling-fast").length;
    };
    expect(run(270, [12, 9, 6, 5])).toBe(1); // as she heads, with no such order
    expect(run(270, [12, 9, 6, 5], 330)).toBe(0); // turning
    expect(run(330, [12, 9, 6, 5], 330)).toBe(1); // steady, and shoaling still
    expect(run(330, [12, 9, 5, 5], 330)).toBe(0); // steady, and no longer
  });

  // The landing at seed 3, played (2026-12-18): told no at nine and a half fathoms, he asked again two minutes on, in
  // the next half mile. Told no, he asks again only under five fathoms.
  it("told no, does not ask again of the lead shoaling until it finds under five fathoms", () => {
    // Heading west along the shore before the easterly, so that no shoal lies ahead of her to be asked of instead.
    const w = bowersBent(sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4, heading: 270 })), v = w.ships[0]!;
    // A cast every 30 s, 60 m on each time, then one a minute, a fathom less each time.
    let y = 1200, fm = 12;
    // She is held where she is (y 1200), the casts laid as though she ran in: the test is of what is said, not of where she goes.
    const cast = () => { Object.assign(v.ship, { x: 0, y: 1200 }); keepCast(v, { t: w.t, x: 0, y, fathoms: fm }); y -= 60; };
    for (const f of [12.5, 11.5, 10.5, 9.5]) { fm = f; cast(); sail(w, 1); }
    expect(said(w, sail(w, 10), "shoaling-fast")).toHaveLength(1);
    answerInquiry(w, "no");
    let again = 0;
    for (let k = 0; k < 20 && fm > 5.5; k++) { fm -= 1; cast(); again += said(w, sail(w, 60), "shoaling-fast").length; }
    expect(again).toBe(0);
    for (let k = 0; k < 3; k++) { fm -= 1; cast(); again += said(w, sail(w, 60), "shoaling-fast").length; }
    expect(again).toBe(1);
  });

  // The landing at seed 3, played: four times in ten minutes, once for each half mile, all saying his reckoning is out.
  it("says the lead gives less water than the chart once for his reckoning, not for each half mile", () => {
    const w = bowersBent(sloop({ x: 0, y: 900 }, { coast: tided(2), wind: { from: 90, kn: 3 } })), v = w.ships[0]!;
    const charted = (y: number) => (shoreDepth(y) + 2) / FATHOM;
    let remarks = 0;
    for (let k = 0; k < 12; k++) {
      const y = 1100 - k * 60;
      // Every third cast agrees with the chart, as the lead did now and then that night.
      keepCast(v, { t: w.t, x: 0, y, fathoms: Math.floor(charted(y)) + (k % 3 === 2 ? 1 : -2) });
      remarks += said(w, sail(w, 30), "less-than-chart").length;
    }
    expect(remarks).toBe(1);
  });

  // The landing at seed 3, played: hove to after the landing, said again each time the lead disagreed after agreeing
  // a while (23:13, 23:39). Once for his reckoning means once, however long the lead agrees between.
  it("says the lead gives less water than the chart once for his reckoning, though it agreed with it a while between", () => {
    const w = bowersBent(sloop({ x: 0, y: 900 }, { coast: tided(2), wind: { from: 90, kn: 3 } })), v = w.ships[0]!;
    const charted = (y: number) => (shoreDepth(y) + 2) / FATHOM;
    const cast = (short: boolean) => { keepCast(v, { t: w.t, x: 0, y: 900, fathoms: Math.floor(charted(900)) + (short ? -2 : 1) }); return said(w, sail(w, 60), "less-than-chart").length; };
    let remarks = cast(true) + cast(true);
    for (let k = 0; k < 15; k++) remarks += cast(false);
    remarks += cast(true) + cast(true);
    expect(remarks).toBe(1);
  });

  // J7 4 (the raid by day, seed 2): from sixteen fathoms to twelve and a half in two minutes, she was turned back out
  // of the bay, in water no danger to her. The lead's shoaling matters inside ten fathoms.
  it("does not call shoaling in deep water fast: sixteen to twelve and a half fathoms", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4 }), v = w.ships[0]!;
    for (const [i, fm] of [[0, 15.75], [1, 14.5], [2, 13.5], [3, 12.5]] as const) keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm });
    expect(said(w, sail(w, 10), "shoaling-fast")).toEqual([]);
  });

  it("does not call a slow shoaling fast", () => {
    const w = sloop({ x: 0, y: 1200 }, { coast: tided(2), speedKn: 4 }), v = w.ships[0]!;
    for (const [i, fm] of [[0, 12], [1, 11.5], [2, 11], [3, 10.5]] as const) keepCast(v, { t: w.t - 90 + i * 30, x: 0, y: 1200 - i * 60, fathoms: fm });
    expect(said(w, sail(w, 10), "shoaling-fast")).toEqual([]);
  });

  it("warns that the falling tide will leave her short where she lies", () => {
    const coast = tided(3, 4);
    // A time with the tide falling hard: find it, and lie her where she floats now and will not in half an hour.
    const probe = sloop({ x: 0, y: 0 }, { coast });
    let t0 = 0;
    while (!(tideHeight(probe, t0 + 1800, { x: 0, y: 0 }) < tideHeight(probe, t0, { x: 0, y: 0 }) - 0.4) && t0 < 86400) t0 += 600;
    expect(t0).toBeLessThan(86400);
    const draught = ALBATROSS.hull.draught;
    const d = draught + 0.2 - tideHeight(probe, t0, { x: 0, y: 0 }); // the charted depth that leaves 0.2 m under her now
    const y = (d * 1200) / 20 - 200;
    const w = sloop({ x: 0, y }, { coast, t: t0, wind: { from: 90, kn: 1 } });
    const events = sail(w, 30);
    expect(said(w, events, "losing-water")).toEqual([expect.stringMatching(/^Master: We'll lose the water here before long, sir: on this falling tide she'll take the ground in [a-z -]+\.$/)]);
    // T89 (the landing UAT): said once, and again only when it has grown worse, within a quarter of an hour.
    const later = said(w, sail(w, 900), "losing-water");
    expect(later.length).toBeLessThanOrEqual(1);
    if (later.length) expect(later[0]).toMatch(/minutes?\.$/);
  });

  it("gives the tide with the last cast when asked what water she has", () => {
    const coast = tided(3, 4), probe = sloop({ x: 0, y: 0 }, { coast });
    let t0 = 0;
    while (Math.abs(tideHeight(probe, t0 + 600, { x: 0, y: 0 }) - tideHeight(probe, t0, { x: 0, y: 0 })) < 0.1 && t0 < 86400) t0 += 600;
    expect(t0).toBeLessThan(86400);
    const w = sloop({ x: 0, y: 900 }, { coast, t: t0, wind: { from: 90, kn: 1 } }), v = w.ships[0]!;
    v.sounded = { t: w.t, fathoms: 6.5, bottom: "sand" };
    const now = tideHeight(w, w.t, v.ship), soon = tideHeight(w, w.t + 600, v.ship);
    expect(depthAnswer(w, v)).toBe(`Six fathoms and a half at the last cast, sir, and the tide ${soon > now ? "rising" : "falling"}. That's about twenty-eight feet under her keel.`);
  });
});

describe("setting down on the land, hove to or with little way (the coordinator's finding from ce's landing game)", () => {
  /** Hove to in the test bay's deep water, the wind `from`, at 20 knots: she lies to before the test begins. */
  function hoveTo(from: number): World {
    const w = bowersBent(sloop({ x: -600, y: 700 }, { coast: tided(4), heading: (from + 60) % 360, speedKn: 0, wind: { from, kn: 20 } }));
    issueOrder(w, { kind: "heave-to" });
    for (let i = 0; i < 240 && w.ships[0]!.crew.manoeuvre?.phase !== "hove to"; i++) stepWorld(w);
    expect(w.ships[0]!.crew.manoeuvre?.phase).toBe("hove to");
    return w;
  }

  it("warns with time to act when her drift will set her onto the land or a shoal, and proposes to fill and stand off", () => {
    const w = hoveTo(0), v = w.ships[0]!;
    const events = sail(w, 3600, (types) => types.includes("Inquiry"));
    const q = events.find((e) => e.type === "Inquiry" && e.data!.kind === "setting-down");
    expect(q).toBeDefined();
    expect(describeEvent(q!, w)).toMatch(/^Master: She's setting down on (the land|shoal water), sir: she'll be on it in [a-z -]+ as she drifts\. Shall I fill and stand off, sir\?$/);
    expect(q!.data!.proposal).toMatchObject({ kind: "under-way" });
    // She stands off to the north, away from the land, and does not take the ground.
    const heading = (q!.data!.proposal as { heading: number }).heading;
    expect(Math.cos((heading * Math.PI) / 180)).toBeGreaterThan(0);
    expect(v.ship.aground).toBeFalsy();
    // With time to act: more than ten minutes before her drift would carry her into it.
    expect(Number((q!.data!.facts as Record<string, string>).seconds)).toBeGreaterThan(600);
    const y0 = v.ship.y;
    issueOrder(w, answerInquiry(w, "yes")!);
    sail(w, 1200);
    expect(v.ship.aground).toBeFalsy();
    expect(v.ship.y).toBeGreaterThan(y0 + 400);
  });

  // Played on the page, 2026-12-29: warned at twenty-one minutes, and unanswered, the captain heard no more of it till she was in seven feet of water and the ground a minute off.
  it("not answered, he says it again as it comes near", () => {
    const w = hoveTo(0);
    const first = sail(w, 3600, (types) => types.includes("Inquiry")).find((e) => e.type === "Inquiry")!;
    expect(first.data!.kind).toBe("setting-down");
    // His question stands open all the while, as it did there.
    const q = w.officers.inquiry!, told: number[] = [];
    for (let i = 0; i < 6000 && !w.ships[0]!.ship.aground; i++) {
      w.officers.inquiry ??= q;
      for (const e of sail(w, 0.5)) if (e.type === "Inquiry" && e.data!.kind === "setting-down") told.push(Number((e.data!.facts as Record<string, string>).seconds));
    }
    expect(told.length, told.join()).toBeGreaterThanOrEqual(1); expect(told.length, told.join()).toBeLessThanOrEqual(2);
    expect(told[0]).toBeLessThanOrEqual(600);
    if (told[1]) expect(told[1]).toBeLessThanOrEqual(240);
  });

  // Found in the landing's play from the chart (seed 11): close to the shoal, "fill and stand off" was done by wearing
  // her, which bears away to leeward a cable and more before she comes round: toward what she was setting onto.
  it("close to the shoal, fills on the tack she lies on rather than wear her down onto it", () => {
    const w = bowersBent(sloop({ x: -600, y: -30 }, { coast: tided(4), heading: 60, speedKn: 0, wind: { from: 0, kn: 20 } })), v = w.ships[0]!;
    issueOrder(w, { kind: "heave-to" });
    const events = sail(w, 1800, (types) => types.includes("Inquiry"));
    const q = events.find((e) => e.type === "Inquiry" && e.data!.kind === "setting-down")!;
    expect(q).toBeDefined();
    // Her own tack: the wind on her larboard side, as she lies hove to heading north-east.
    const heading = (q.data!.proposal as { heading: number }).heading;
    expect(Math.sin((heading * Math.PI) / 180)).toBeGreaterThan(0);
    const y0 = v.ship.y;
    issueOrder(w, answerInquiry(w, "yes")!);
    let least = Infinity;
    sail(w, 600, () => { least = Math.min(least, v.ship.y); return false; });
    expect(v.ship.aground).toBeFalsy();
    expect(least).toBeGreaterThan(y0 - 80);
  });

  // J6, the agent's UAT of mission 2 (landing-1, 20:26): hove to 230 m west of the east point's reef, covered by two
  // fathoms more than she draws, she was offered "fill and stand off", and the master wore her onto it: neither the wear's
  // sweep nor the course took the reef for a danger, being covered on this tide. Ground that dries at low water is a
  // danger at every tide.
  it("hove to close west of a reef the tide covers, does not wear her down onto it", () => {
    const bay: Coast = { ...fixtureBay(), tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0: 7.9 } };
    const w = bowersBent(sloop({ x: 674, y: 451 }, { coast: bay, heading: 219, speedKn: 0, wind: { from: 270, kn: 8 }, origin: FIXTURE_ORIGIN })), v = w.ships[0]!;
    issueOrder(w, { kind: "heave-to" });
    const events = sail(w, 1800, (types) => types.includes("Inquiry"));
    expect(events.some((e) => e.type === "Inquiry" && e.data!.kind === "setting-down")).toBe(true);
    issueOrder(w, answerInquiry(w, "yes")!);
    let east = -Infinity;
    sail(w, 600, () => { east = Math.max(east, v.ship.x); return false; });
    expect(v.ship.aground).toBeFalsy();
    expect(east).toBeLessThan(900 - 120);
  });

  // J7 4's measure (pickup, seed 1): standing off at his offer, filling on her tack toward the shoal to go about, he
  // asked "Shall we heave to?"; told yes, the stand-off was undone, and he offered it again: back and forth until she
  // touched. Getting her under way himself, he is already dealing with it, and does not ask.
  it("standing off at his own offer, does not ask to heave her to, and a captain who says yes to all he asks keeps her off", () => {
    const bay: Coast = { ...fixtureBay(), tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0: 7.9 } };
    const w = bowersBent(sloop({ x: 674, y: 451 }, { coast: bay, heading: 219, speedKn: 0, wind: { from: 270, kn: 8 }, origin: FIXTURE_ORIGIN })), v = w.ships[0]!;
    issueOrder(w, { kind: "heave-to" });
    sail(w, 1800, (types) => types.includes("Inquiry"));
    issueOrder(w, answerInquiry(w, "yes")!);
    const heard: GameEvent[] = [];
    for (let i = 0; i < 900; i += 5) {
      heard.push(...sail(w, 5));
      if (w.officers.inquiry) { const o = answerInquiry(w, "yes"); if (o) issueOrder(w, o); }
    }
    expect(said(w, heard, "shoal-water")).toEqual([]);
    expect(v.ship.aground).toBeFalsy();
  });

  it("says nothing while her drift takes her into open water", () => {
    const w = hoveTo(180);
    const events = sail(w, 1800);
    expect(said(w, events, "setting-down")).toEqual([]);
  });

});

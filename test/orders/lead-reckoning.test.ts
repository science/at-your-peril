/**
 * The reckoning set right by a line of soundings (J7 4, the measure's finding, 2026-12-18): the landing and the pickup
 * open with the master's reckoning two miles or more astray, by design, and he cannot find the cove by his chart from
 * it. Standing in with the lead going, he matches the last casts, depth and bottom, against the chart around where he
 * reckons her; when they disagree with his reckoning and agree, unmistakably, with one place within his doubt, he moves
 * her there on the chart, and says so.
 */
import { describe, expect, it } from "vitest";
import { landingLevel, pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { beginReckoning, doubtOf, reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { chartBottom, chartSays, depthAt, tideHeight } from "../../src/coast/coast.ts";
import { FATHOM, keepCast, LINE_FATHOMS } from "../../src/orders/lead.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { chartOf } from "../../src/orders/chart.ts";

const error = (w: World) => { const s = ours(w).ship, r = reckonedOf(w); return Math.hypot(s.x - r.x, s.y - r.y); };

/** The points of the cove not to be made out (thick, or dark), so that he has the lead alone: by day they fix her within two miles (T220). */
const pointsHidden = (w: World): World => { const o = w.levelOrders!; o.places = o.places!.filter((p) => !p.id.endsWith("-point")); return w; };

/** Stand in from her opening place toward the cove, the lead going, until the lead finds ten fathoms or less. */
function standIn(w: World): string[] {
  const s = createSession(w, { autoPause: "off" }), said: string[] = [];
  said.push(...execute(s, "steer south"));
  for (let i = 0; i < 60; i++) {
    said.push(...execute(s, "wait 1"));
    const cast = ours(w).casts?.at(-1);
    if (cast?.fathoms != null && cast.fathoms <= 10) break;
  }
  return said;
}

describe("the reckoning set right by the lead", () => {
  it("the pickup at seed 7: two miles out at the start, set within half a mile by the soundings before ten fathoms, and said", () => {
    const w = pointsHidden(pickupLevel(7));
    expect(error(w)).toBeGreaterThan(2000);
    const said = standIn(w);
    expect(error(w)).toBeLessThan(900);
    expect(w.reckoned!.doubt!.by.kind).toBe("lead");
    expect(said.join("\n")).toMatch(/Master: The soundings put her .+ of where I reckoned her, sir/);
  });

  it("the points in plain sight by day, they set it right before the lead can (T220)", () => {
    const w = pickupLevel(7), said = standIn(w);
    expect(said.join("\n")).toMatch(/Master: I've the (west|east) point and the (west|east) point in plain sight, sir/);
    expect(error(w)).toBeLessThan(900);
  });

  it("a reckoning already right is left where it is", () => {
    const w = pointsHidden(pickupLevel(7)), me = ours(w).ship;
    w.reckoned!.x = me.x; w.reckoned!.y = me.y;
    const said = standIn(w);
    expect(error(w)).toBeLessThan(600);
    expect(said.join("\n")).not.toMatch(/The soundings put her/);
    // A line agreeing with it, he is surer of it, and says so.
    expect(said.join("\n")).toMatch(/Master: The soundings agree with my reckoning, sir: I'd put her within .+ now\./);
  });
});

describe("whether the clock stops for it", () => {
  /** Stood in as above with the clock to stop at what matters: what the clock stopped at, and what the master said by the lead. */
  const stops = (w: World) => {
    const s = createSession(w, { autoPause: "normal" }), at: string[] = [], said: string[] = [];
    execute(s, "steer south");
    for (let i = 0; i < 60; i++) {
      said.push(...execute(s, "wait 1"));
      if (s.clock.interrupt) at.push(s.clock.interrupt.type);
      if ((ours(w).casts?.at(-1)?.fathoms ?? 99) <= 10) break;
    }
    return { at, said: said.join("\n") };
  };
  it("the soundings agreeing with him, or moving her a little, are told and nothing is stopped: there is nothing to decide", () => {
    const w = pointsHidden(pickupLevel(7)), me = ours(w).ship;
    w.reckoned!.x = me.x; w.reckoned!.y = me.y;
    const { at, said } = stops(w);
    expect(said).toMatch(/The soundings agree with my reckoning/); expect(at).not.toContain("ReckonedByLead");
  });
  it("found to be half a mile or more from where he had her, the clock stops: the course may be wrong", () => {
    const { at, said } = stops(pointsHidden(pickupLevel(7)));
    expect(said).toMatch(/The soundings put her/); expect(at).toContain("ReckonedByLead");
  });
});

describe("the reckoning set right by the lead: no bottom where he has her ((c), the pickup at seed 3 played by 21)", () => {
  // At 19:47 he had her at the cove's drying line while she was 1.2 miles out in 36 m; every cast since 16:02 had
  // found no bottom at twenty fathoms. A cast of no bottom says "twenty fathoms at least, here".
  it("a run of no-bottom casts where he reckons shoal water moves her to the nearest water the lead allows, his doubt not lessened", () => {
    const w = pickupLevel(3), s = createSession(w, { autoPause: "off" }), me = ours(w).ship;
    const cove = w.shorePlaces!.find((p) => p.id === "cove")!;
    execute(s, "keep the lead going");
    execute(s, "steer east");
    beginReckoning(w);
    w.reckoned!.x = cove.x; w.reckoned!.y = cove.y;
    const doubt = doubtOf(w), said: string[] = [];
    expect(depthAt(w, me)).toBeGreaterThan(LINE_FATHOMS * FATHOM + 5);
    for (let i = 0; i < 15; i++) said.push(...execute(s, "wait 1"));
    const r = reckonedOf(w);
    // Out of the cove, in water the lead allows: not where he had her, at its drying line.
    expect(chartSays(w, r) + tideHeight(w, w.t, r)).toBeGreaterThan(15 * FATHOM);
    expect(doubtOf(w)).toBeGreaterThanOrEqual(doubt);
    expect(said.join("\n")).toMatch(/Master: The lead finds no bottom where I have her, sir: I've moved her .+ on the chart, to the nearest water it allows\./);
  });
});

describe("the reckoning set right by one deep-sea cast, the hand lead finding no bottom after it (21's pickup at seed 3)", () => {
  // 21 played it: hove to, a cast of the deep-sea lead at 16:30 gave twenty-four fathoms and mud, and the hand lead went
  // on finding no bottom. The last three casts soon held only no-bottom, which agrees with any water deep enough, and
  // the deep cast, the one that said something, fell out of them, so he never moved her.
  it("a deep-sea cast that cannot be where he has her moves her to the nearest water it allows, though the hand lead finds no bottom after it", () => {
    const w = pickupLevel(3), s = createSession(w, { autoPause: "off" }), v = ours(w), me = v.ship;
    execute(s, "heave to");
    execute(s, "keep the lead going");
    execute(s, "wait 6");
    beginReckoning(w);
    const tide = tideHeight(w, w.t, me), fathoms = Math.round((depthAt(w, me)) / FATHOM);
    expect(fathoms).toBeGreaterThan(LINE_FATHOMS);
    // He has her in water deep enough that no bottom at twenty fathoms agrees, but far shoaler than the deep-sea lead's.
    let at: { x: number; y: number } | undefined;
    for (let k = 1; k <= 30 && !at; k++) for (let b = 0; b < 16 && !at; b++) {
      const p = { x: me.x + Math.sin((b * Math.PI) / 8) * k * 100, y: me.y + Math.cos((b * Math.PI) / 8) * k * 100 };
      const fm = (chartSays(w, p) + tide) / FATHOM;
      if (fm > LINE_FATHOMS + 1 && fm < fathoms - 6) at = p;
    }
    expect(at).toBeDefined();
    w.reckoned!.x = at!.x; w.reckoned!.y = at!.y;
    keepCast(v, { t: w.t, x: me.x, y: me.y, fathoms, reckoned: { ...at! }, bottom: chartBottom(w, me) });
    const said: string[] = [];
    for (let i = 0; i < 10; i++) said.push(...execute(s, "wait 1"));
    expect((v.casts ?? []).slice(-3).every((c) => c.fathoms === null)).toBe(true);
    // Pencilled where he now has her, her track begun again from where he had her (21: the casts moved, the track did not).
    const mark = chartOf(w).marks.filter((m) => m.of === v.id && m.kind === "position").at(-1);
    expect(mark).toMatchObject({ by: "lead", fixed: false });
    const r0 = reckonedOf(w);
    // (Within 300 m, not 150, since T141: hove to at six points she forereaches about 0.6 knots, some 185 m in the ten
    // minutes after the mark is made.)
    expect(Math.hypot((mark as { x: number }).x - r0.x, (mark as { y: number }).y - r0.y)).toBeLessThan(300);
    expect((mark as { from?: { x: number; y: number } }).from).toBeDefined();
    expect(said.join("\n")).toMatch(/Master: The deep-sea lead gives [a-z -]+ fathoms where I have her in [a-z -]+, sir: I've moved her .+ on the chart, to the nearest water it allows\./);
    const r = reckonedOf(w);
    expect(Math.abs((chartSays(w, r) + tideHeight(w, w.t, r)) / FATHOM - fathoms)).toBeLessThan(4);
  });
});

describe("a line of no-bottom casts is no line (21's pickup at seed 3, played on main 61dbece)", () => {
  // Stood in with no bottom found, a cable apart, and hove to for the deep-sea lead: those five casts made a "line" that
  // agreed with his reckoning, and the deep cast, less than a cable from the last of them, was left out of it.
  it("the deep-sea cast hove to moves her, after a run in that never found bottom", () => {
    const w = pickupLevel(3), s = createSession(w, { autoPause: "off" }), v = ours(w), me = v.ship;
    execute(s, "heave to");
    execute(s, "keep the lead going");
    execute(s, "wait 6");
    beginReckoning(w);
    const tide = tideHeight(w, w.t, me), fathoms = Math.round(depthAt(w, me) / FATHOM);
    let at: { x: number; y: number } | undefined;
    for (let k = 1; k <= 30 && !at; k++) for (let b = 0; b < 16 && !at; b++) {
      const p = { x: me.x + Math.sin((b * Math.PI) / 8) * k * 100, y: me.y + Math.cos((b * Math.PI) / 8) * k * 100 };
      const fm = (chartSays(w, p) + tide) / FATHOM;
      if (fm > LINE_FATHOMS + 1 && fm < fathoms - 6) at = p;
    }
    w.reckoned!.x = at!.x; w.reckoned!.y = at!.y;
    // The run in: five casts of no bottom, a cable and a half apart in his reckoning, over the last twenty minutes.
    v.casts = [];
    for (let k = 5; k >= 1; k--) keepCast(v, { t: w.t - k * 240, x: me.x, y: me.y - k * 280, fathoms: null, reckoned: { x: at!.x, y: at!.y - k * 280 } });
    keepCast(v, { t: w.t, x: me.x, y: me.y, fathoms, reckoned: { ...at! }, bottom: chartBottom(w, me) });
    const said: string[] = [];
    for (let i = 0; i < 10; i++) said.push(...execute(s, "wait 1"));
    expect(said.join("\n")).toMatch(/Master: The deep-sea lead gives [a-z -]+ fathoms where I have her in [a-z -]+, sir: I've moved her .+ on the chart, to the nearest water it allows\./);
  });
});

describe("the soundings looked for as far off as he doubts her place (the landing at seed 6)", () => {
  // He was unsure of her by two miles and three quarters; the deep-sea lead gave thirty-one fathoms where he had her in sixteen.
  // The nearest water with that depth was two miles and a little off, and he looked no farther than two: he said nothing, and stood on.
  it("a deep-sea cast that fits no water within two miles, but some within his doubt, moves her there, and he says so", () => {
    const w = pointsHidden(landingLevel(6)), v = ours(w), s = createSession(w, { autoPause: "off" });
    w.officers.enabled = false;
    execute(s, "heave to"); execute(s, "wait 6");
    beginReckoning(w);
    Object.assign(w.reckoned!, { x: v.ship.x + 0.98 * NAUTICAL_MILE, y: v.ship.y - 2.1 * NAUTICAL_MILE });
    w.reckoned!.doubt = { t: w.t, base: 2.8 * NAUTICAL_MILE, run: 0, by: { kind: "start" } };
    v.casts = [];
    const was = error(w);
    execute(s, "keep the lead going");
    const said = [execute(s, "get a cast of the deep-sea lead"), ...Array.from({ length: 12 }, () => execute(s, "wait 1"))].flat().join("\n");
    expect(said).toMatch(/By the deep-sea lead, \S+ fathoms/);
    expect(said).toMatch(/I've moved her .+ on the chart/);
    expect(error(w)).toBeLessThan(was - 0.5 * NAUTICAL_MILE);
  });
});

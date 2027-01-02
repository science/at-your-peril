/**
 * The master's pilotage (docs/design/the-coast.md, section 5; CS7): what he believes of the depth, and his
 * warnings. He reads the chart (the period chart with its errors where the coast has one, CS9, else the
 * survey's own depths), the tide by his reckoning of it, and every cast of the lead heard this game, each good for a
 * cable around it. He knows nothing of this coast but the chart (question 3, as recommended).
 *
 * His warnings, each a finding of the master's (findings.ts, about "pilotage"):
 * - shoal water on the bow: as she stands, she will be in less water than her draught and a fathom within
 *   a few minutes; he proposes altering a point or two away from it where that clears it, else heaving to;
 * - less water than the chart gives: the last two casts each a fathom or more short of it;
 * - we'll lose the water here: lying slow or at anchor, the falling tide will leave her short within the hour;
 * - setting down on the land: hove to or with little way, not at anchor, her drift over the ground (the wind's and
 *   the stream's) will carry her into shoal water within the hour; he warns twenty minutes before, and proposes to
 *   fill and stand off on the tack that takes her away from it.
 *
 * ESTIMATES: the margin of a fathom under her keel; the look ahead of five minutes (at least three cables);
 * the hour's look at the tide; the hour's look along her drift, and the twenty minutes' warning of it.
 */
import * as Maths from "../core/maths.ts";
import { shutIn } from "./channel-sand.ts";
import { sternOnBank, sternTold } from "./shift-berth.ts";
import { doubtMargin, doubtOf, reckonedOf, UNSURE_DOUBT, widenDoubt } from "./dead-reckoning.ts";
import { feelsIn } from "./feel-in.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { PULL_PLAIN } from "./landing.ts";
import { placeTarget } from "./level-orders.ts";
import { POINT, norm180, norm360 } from "../core/angles.ts";
import { depthAt, chartBottom, chartDangers, chartSays, chartSaysAtLeast, coastPoint, DEFAULT_EPOCH, rocky, tideAtLeast, tideHeight, tideTurns, type Bottom } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { withinWords } from "../core/words.ts";
import { berthChecks } from "./doubtful-berth.ts";
import { FATHOM, keepLead, LEAD_KN, LINE_FATHOMS, keepCast, PILOT_FM, type Cast } from "./lead.ts";

export { keepCast, type Cast };
import { draughtOf } from "./lighten.ts";
import { noticed, PILOTS_MATTERS } from "./findings.ts";
import { aimAbout, ANCHORS } from "./kept.ts";
import { landInSight } from "./land-watch.ts";
import { boundForEntry, channelStage, knownGround, offAndOn, pilotAnswers, standsOutOver, tooEarly, waterSoon } from "./channel.ts";
import { BEND_S, plannedScope, swingFoul, tackleOf, type AnchorState } from "./anchors.ts";
import { canServe } from "./battery.ts";
import type { Seen } from "./officers.ts";
import { findsTheSet, tideSetAnswer } from "./tide-set.ts";
import { ours, type Vessel, type World } from "./world.ts";
import { issueOrder, stopSpeed } from "./orders.ts";
import type { OrderSpec } from "./types.ts";
import { wayOut } from "./way-out.ts";

/** The water he wants under her keel (m, ESTIMATE: a fathom). */
export const UNDER_KEEL = FATHOM;
/** How far ahead he looks: five minutes' run, and never less than three cables (ESTIMATE). */
const AHEAD_S = 300, AHEAD_MIN = 3 * CABLE;
/** The step along her track (m). */
const SAMPLE = 25;
/** Below this speed he does not look ahead along her track (m/s). */
const UNDER_WAY = 1 * KNOT;
/** Short of the chart by this much in each of two casts, he says so (m). */
const SHORT_OF_CHART = FATHOM;
/** Two casts within this time of each other (s). */
const CASTS_WITHIN = 600;
/** The look at the tide, lying slow or at anchor (s), in steps of five minutes. */
const TIDE_AHEAD = 3600, TIDE_STEP = 300;
/** The water lost within these (s), each nearer than the last, is the matter grown worse: he says it again. */
const LOSING_SOONER = [1800, 900];

/** The chart's depth below datum (m) at a point: the period chart's where the coast has one (CS9), else the survey's. */
export function chartDepth(world: World, pt: { x: number; y: number }): number {
  return chartSays(world, pt);
}

/** Where a cast speaks for: where he reckoned it taken, in his reckoned frame, else where it was. */
const castAt = (c: Cast, reckoned: boolean): { x: number; y: number } => (reckoned ? (c.reckoned ?? c) : c);

/** The nearest cast within a cable of a point, if any: in his reckoned frame, by where he reckoned each cast taken. */
function castNear(casts: readonly Cast[] | undefined, pt: { x: number; y: number }, reckoned: boolean): Cast | undefined {
  let best: Cast | undefined, bd = CABLE;
  if (casts) for (const c of casts) {
    const at = castAt(c, reckoned), dx = at.x - pt.x, dy = at.y - pt.y;
    if (Math.abs(dx) > bd || Math.abs(dy) > bd) continue; // further than the best: no need of the distance
    const d = Maths.hypot(dx, dy);
    if (d <= bd) { bd = d; best = c; }
  }
  return best;
}

/**
 * The water the master believes is at a point at time `t` (m): the chart and the tide, or the nearest cast
 * within a cable corrected for the tide since it was taken. A cast that found no bottom says at least the
 * line's length (`noBottom`).
 */
export function believedDepth(world: World, v: Vessel, pt: { x: number; y: number }, t: number = world.t, reckoned = false): { depth: number; by: "chart" | "lead"; noBottom?: true } {
  return belief(world, pt, tideHeight(world, t, pt), castNear(v.casts, pt, reckoned));
}

/** The water at a point with the tide so high (m), by the chart, or by the cast that speaks for it. */
function belief(world: World, pt: { x: number; y: number }, tide: number, cast: Cast | undefined): { depth: number; by: "chart" | "lead"; noBottom?: true } {
  if (!cast) return { depth: chartDepth(world, pt) + tide, by: "chart" };
  const since = tide - tideHeight(world, cast.t, pt);
  if (cast.fathoms === null) return { depth: Math.max(chartDepth(world, pt) + tide, LINE_FATHOMS * FATHOM + since), by: "lead", noBottom: true };
  return { depth: cast.fathoms * FATHOM + since, by: "lead" };
}

/** Water shoaler than hers by less than this is no shoaler (m, ESTIMATE). */
export const NO_SHOALER = 0.3;
/** What the ground she lies over has on it at low water (m; under none, it dries), if it is ground he would call a shoal; null if not. Worked out once, when it is asked. */
function overShoal(world: World, v: Vessel, at: { x: number; y: number }, need: number, mine: boolean): () => number | null {
  let known: number | null | undefined;
  return () => {
    if (known !== undefined) return known;
    const tide = tideHeight(world, world.t, at), depth = belief(world, at, tide, castNear(v.casts, at, mine)).depth;
    return (known = depth < need || depth - tide < 0 ? depth - tide : null);
  };
}

/** The chart a cable ahead deeper than where she is by more than this (m): she is standing out (ESTIMATE). */
const DEEPER_AHEAD = FATHOM / 4;

/**
 * The first point ahead on a heading where he believes the water too little, within his look ahead (or `reach`),
 * along her track or a line `beside` it (m to starboard). `off`: under way over ground
 * he would call a shoal, whether a course takes her off it is what is asked, and water no shoaler than hers is none.
 */
function shoalAhead(world: World, v: Vessel, heading: number, speed: number, look: { reach?: number; beside?: number; from?: { x: number; y: number }; leadOnly?: boolean; off?: true } = {}): { distance: number; depth: number; by: "chart" | "lead" } | null {
  const need = draughtOf(v) + UNDER_KEEL;
  const reach = look.reach ?? Math.max(AHEAD_MIN, speed * AHEAD_S);
  const rad = (heading * Math.PI) / 180, ex = Maths.sin(rad), ny = Maths.cos(rad);
  // Our own ship's master reads the chart from where his reckoning puts her (J7 4): his warnings are as good as it is.
  // A point given (`from`, 75's lee room) is a point on the chart already.
  const mine = !look.from && v === world.ships[0] && !!world.reckoned, from = look.from ?? (mine ? reckonedOf(world) : v.ship);
  const ox = from.x + (look.beside ?? 0) * ny, oy = from.y - (look.beside ?? 0) * ex;
  const start = v.cls.hull.lwl / 2;
  const when = (d: number) => world.t + d / Math.max(speed, UNDER_WAY);
  let found: { distance: number; depth: number; by: "chart" | "lead" } | null = null;
  const casts = castsBeside(v.casts, mine, { x: ox, y: oy }, ex, ny, start, reach);
  const outward = !!v.casts?.length && chartDepth(world, { x: ox + ex * CABLE, y: oy + ny * CABLE }) > chartDepth(world, { x: ox, y: oy }) + DEEPER_AHEAD;
  /**
   * The water he believes at a point ahead of her: as `believedDepth`, but standing out (`outward`, the chart a cable
   * ahead deeper than where she is), a cast taken at her or behind her does not speak for it: that is water she is
   * leaving, not water she will meet (ce's play of the landing, 2026-12-18: "no more than three fathoms and a half ten
   * yards ahead", heading out from three and a half). Standing in, or along the ground, every cast counts as before.
   */
  const ahead = (pt: { x: number; y: number }, tide: number, near: readonly Cast[]) => {
    const cast = castNear(near, pt, mine), at = cast && castAt(cast, mine);
    return belief(world, pt, tide, at && outward && (at.x - ox) * ex + (at.y - oy) * ny < start ? undefined : cast);
  };
  // Too little water, or ground that dries at low water: a reef or a bank the tide covers is a danger at every tide (J6:
  // hove to beside the east point's reef, covered on that tide, the master wore her onto it).
  // With the lead telling him she is not where he reckons her (`leadOnly`), only what the lead gives is a shoal.
  // But over such ground already, water no shoaler than she floats in is not news, and is her way off it: warned of it on a
  // heading out to sea, she was hove to on it and drifted in (way-out.ts). That the tide will leave her there is `losingWater`'s.
  const over = overShoal(world, v, { x: ox, y: oy }, need, mine);
  const shoal = (b: { depth: number; by: "chart" | "lead" }, tide: number) => (!look.leadOnly || b.by === "lead") && (b.depth < need || b.depth - tide < 0)
    && !(look.off && b.depth >= need && over() !== null && b.depth - tide >= over()! - NO_SHOALER);
  // Charted this deep, with no cast to say otherwise, it is no shoal at any tide: most of a line is, and is passed over
  // without the tide's height being reckoned for the moment she would be there (coast.ts, chartSaysAtLeast).
  const plenty = Math.max(1, need - tideAtLeast(world) + 0.01);
  for (let d = start; d <= reach; d += SAMPLE) {
    const pt = { x: ox + ex * d, y: oy + ny * d };
    const spoken = casts.length > 0 && castNear(casts, pt, mine) !== undefined;
    if (!spoken && (look.leadOnly || chartSaysAtLeast(world, pt) >= plenty)) continue;
    const tide = tideHeight(world, when(d), pt), b = ahead(pt, tide, casts);
    if (shoal(b, tide)) { found = { distance: d, ...b }; break; }
  }
  // A charted rock smaller than the step between samples: tested where it lies, if her track passes over it.
  if (look.leadOnly) return found;
  const here = coastPoint(world, { x: ox, y: oy }), half = v.cls.hull.beam / 2;
  for (const r of chartDangers(world)) {
    const rx = r.x - here.x, ry = r.y - here.y, along = rx * ex + ry * ny;
    if (along < start || along > reach || (found && along >= found.distance)) continue;
    if (Math.abs(rx * ny - ry * ex) > r.radius + half) continue;
    const at = { x: ox + rx, y: oy + ry }, tide = tideHeight(world, when(along), at), b = ahead(at, tide, v.casts ?? []);
    if (shoal(b, tide)) found = { distance: along, ...b };
  }
  return found;
}

/** Of his casts, in their order, those that may lie within a cable of some point on a line from (o) between two distances along it. */
function castsBeside(casts: readonly Cast[] | undefined, reckoned: boolean, o: { x: number; y: number }, ex: number, ny: number, from: number, to: number): readonly Cast[] {
  if (!casts?.length) return NO_CASTS;
  const wide = CABLE + 1; // a metre over, so that no rounding leaves one out
  return casts.filter((c) => {
    const at = castAt(c, reckoned), dx = at.x - o.x, dy = at.y - o.y, along = dx * ex + dy * ny;
    return along >= from - wide && along <= to + wide && Math.abs(dx * ny - dy * ex) <= wide;
  });
}
const NO_CASTS: readonly Cast[] = Object.freeze([]);

/** He warns this long before she would reach the shoal, or at once if nearer (s). */
const WARN_AHEAD = 120;

/** The alterations he will propose, in points toward the deeper side first: the least that clears the shoal (T91). */
const ALTERATIONS = [1, 2, 3, 4, 6, 8];
const POINTS_WORDS: Record<number, string> = { 1: "a point", 2: "two points", 3: "three points", 4: "four points", 6: "six points", 8: "eight points" };
/** A shoal found within this (m) of one he has spoken of is the same shoal (ESTIMATE). */
const SAME_SHOAL = 3 * CABLE;
/** The shoals he keeps in mind. */
const SHOALS_KEPT = 20;

/** A point or more off, in words for his question: "a point to starboard". */
function alterWords(points: number): string {
  return `${POINTS_WORDS[Math.abs(points)]} to ${points > 0 ? "starboard" : "larboard"}`;
}

/**
 * A heading clears the shoal when he sees no shoal water along it, nor half a cable either side of it, until she is
 * two cables past where the shoal lay: so the alteration he proposes is the whole of it, not a point at a time (T91).
 */
function clears(world: World, v: Vessel, heading: number, speed: number, past: number, off?: true): boolean {
  const reach = Math.max(AHEAD_MIN, speed * AHEAD_S, past + 2 * CABLE);
  return [0, CABLE / 2, -CABLE / 2].every((beside) => !shoalAhead(world, v, heading, speed, { reach, beside, ...(off ? { off } : {}) }));
}

/** So far she may draw while she is turned by her sweeps, the way coming off her (m; measured, sweeps.md). */
const TURNS_WITHIN = 45;
/** The least water he believes she would have over what she wants (m), turned where she lies by her sweeps to that side (1, starboard): under the arc she draws as her way comes off. */
export function waterTurning(world: World, v: Vessel, side: 1 | -1): number {
  const need = draughtOf(v) + UNDER_KEEL, L = v.cls.hull.lwl / 2;
  let least = Infinity;
  for (const [deg, far] of [[30, TURNS_WITHIN / 2 + L], [60, TURNS_WITHIN + L], [90, TURNS_WITHIN + L], [120, TURNS_WITHIN + L]] as const) {
    const h = ((v.ship.heading + side * deg) * Math.PI) / 180;
    least = Math.min(least, believedDepth(world, v, { x: v.ship.x + far * Maths.sin(h), y: v.ship.y + far * Maths.cos(h) }).depth - need);
  }
  return least;
}

/** Whether a course is clear of shoal water as far as he looks, and for `past` metres at the least: for a turn made for another reason than the ground (dodge.ts), or a course taken up again (course-again.ts). */
export function clearCourse(world: World, v: Vessel, heading: number, speed: number, past = 0): boolean {
  return !world.coast || clears(world, v, heading, speed, past);
}

/** The shoal he has spoken of that this one is, or this one kept as new: its place names the matter. */
function shoalKnown(v: Vessel, at: { x: number; y: number }): { x: number; y: number } {
  const kept = (v.shoals ??= []);
  const known = kept.find((k) => Maths.hypot(k.x - at.x, k.y - at.y) <= SAME_SHOAL);
  if (known) return known;
  const added = { x: Math.round(at.x), y: Math.round(at.y) };
  kept.push(added);
  if (kept.length > SHOALS_KEPT) kept.shift();
  return added;
}

/** Shoal water on the bow, and the way he would take round it. */
function shoalWater(world: World, v: Vessel): Seen | null {
  const speed = Maths.hypot(v.ship.u, v.ship.v);
  if (speed < UNDER_WAY || v.crew.moored) return null; // at anchor in a stream she has a knot through the water, and goes nowhere (yes-man, 2026-12-29: told five times to come to larboard)
  // Her way coming off already, heaving to or coming to an anchor: he does not ask to heave her to (T87).
  if (v.order?.spec.kind === "heave-to" || v.crew.manoeuvre?.kind === "heave-to" || v.comingTo) return null;
  // Getting her under way himself to stand off (under-way.ts), or turning her away by tack or wear: he is already
  // dealing with it, and a yes to "heave to?" would undo it (J7 4's measure: back and forth until she touched).
  if (v.crew.underWay || (v.crew.manoeuvre && !v.crew.manoeuvre.done && (v.crew.manoeuvre.kind === "tack" || v.crew.manoeuvre.kind === "wear"))) return null;
  // Steering his own way among the shoals (shoal-route.ts, CS8), he turns and tacks clear of them as he laid it.
  if (v.crew.route?.legs.some((l) => l.kind === "reach" && l.from)) return null;
  const shoal = shoalAhead(world, v, v.ship.heading, speed, { leadOnly: lostByLead(world, v), off: true });
  if (!shoal || (v === world.ships[0] && standsOutOver(world) && shoal.depth >= draughtOf(v) + UNDER_KEEL)) return null;
  const windDir = world.wind.meanDir + world.wind.veer;
  // The deeper side first, by what he believes two cables off on either bow.
  const mine = v === world.ships[0] && !!world.reckoned, from = mine ? reckonedOf(world) : v.ship;
  const side = (s: number) => believedDepth(world, v, { x: from.x + Maths.sin(((v.ship.heading + s * 45) * Math.PI) / 180) * 2 * CABLE, y: from.y + Maths.cos(((v.ship.heading + s * 45) * Math.PI) / 180) * 2 * CABLE }, world.t, mine).depth;
  const first = side(1) >= side(-1) ? 1 : -1;
  let proposal: OrderSpec = { kind: "heave-to" };
  const facts: Record<string, string> = { metres: String(Math.round(shoal.distance)), fathoms: String(Math.round((shoal.depth / FATHOM) * 4) / 4), by: shoal.by };
  for (const points of ALTERATIONS.flatMap((n) => [n * first, -n * first])) {
    const heading = norm360(v.ship.heading + points * POINT);
    if (Math.abs(norm180(windDir - heading)) < v.crew.weatherliness.closeHauledTwa) continue; // she won't lie it
    if (!clears(world, v, heading, speed, shoal.distance, true)) continue;
    proposal = { kind: "steer", heading };
    facts.alter = alterWords(points);
    break;
  }
  // No course clears it, and hove to she would drift on to another: he asks for the ship, to work her out (way-out.ts).
  if (proposal.kind === "heave-to" && v === world.ships[0]) {
    const out = wayOut(world);
    if (out) { proposal = out; facts.lee = "yes"; }
  }
  const arrive = world.t + shoal.distance / speed;
  // One matter for each shoal, however her head goes: told no, he asks again only once she is within a cable of it.
  const rad = (v.ship.heading * Math.PI) / 180;
  const known = shoalKnown(v, { x: v.ship.x + Maths.sin(rad) * shoal.distance, y: v.ship.y + Maths.cos(rad) * shoal.distance });
  return noticed("shoal-water", { due: Math.max(world.t, arrive - WARN_AHEAD), facts, matter: `${known.x},${known.y}`, level: shoal.distance <= CABLE ? 1 : 0, proposal });
}

/** The last two casts each a fathom or more short of the chart: he says so, once for each half mile or so. */
function lessThanChart(world: World, v: Vessel): Seen | null {
  const sounded = (v.casts ?? []).filter((c) => c.fathoms !== null);
  const [a, b] = sounded.slice(-2);
  if (!a || !b || b.t - a.t > CASTS_WITHIN || world.t - b.t > CASTS_WITHIN) return null;
  // Against the chart where he reckoned each cast taken (J7 4): a reckoning out shows as the lead disagreeing with it.
  const mine = v === world.ships[0] && !!world.reckoned;
  const charted = (c: Cast) => chartDepth(world, mine ? (c.reckoned ?? c) : c) + tideHeight(world, c.t, c);
  if ([a, b].some((c) => charted(c) - c.fathoms! * FATHOM < SHORT_OF_CHART)) return null;
  const chart = Math.round((charted(b) / FATHOM) * 4) / 4;
  const paper = printedFathoms(world, mine ? (b.reckoned ?? b) : b);
  return noticed("less-than-chart", { grace: 0, facts: { fathoms: String(b.fathoms), chart: String(chart), paper: String(paper) }, matter: lessMatter(world, v, b), proposal: null });
}

/**
 * The chart's own figure at a place, in whole fathoms as the sheet prints them (at low water): said beside the water with
 * the tide, so that the captain can find it on his chart (the raid by night: "the chart has eleven" where it printed six).
 */
function printedFathoms(world: World, p: { x: number; y: number }): number {
  return Math.max(0, Math.round(chartDepth(world, p) / FATHOM));
}

/** No bottom with the hand line where the chart gives at least this much less than its reach (m): he is not where he reckons. */
const NO_BOTTOM_SHORT = 2 * FATHOM;

/**
 * The chart's water (m, with the tide) where he reckoned the last cast taken, when the last two casts, close together
 * and recent, found no bottom with the hand line where the chart gives clearly less than it reaches: the lead says his
 * reckoning is out (the pickup at the chart, seed 3: 1.2 miles out, warning of the drying line from twenty fathoms).
 * Read at the casts' own reckoned places, so that once the line of soundings moves her, the two agree again (ce, (c)).
 */
function noBottomWhereChart(world: World, v: Vessel): number | null {
  if (v !== world.ships[0] || !world.reckoned) return null;
  const [a, b] = (v.casts ?? []).slice(-2);
  if (!a || !b || a.fathoms !== null || b.fathoms !== null || b.t - a.t > CASTS_WITHIN || world.t - b.t > CASTS_WITHIN) return null;
  const charted = (c: Cast) => chartDepth(world, c.reckoned ?? c) + tideHeight(world, c.t, c);
  if ([a, b].some((c) => charted(c) > LINE_FATHOMS * FATHOM - NO_BOTTOM_SHORT)) return null;
  return charted(b);
}

/** Whether the lead has told him she is not where he reckons her: his warnings by the chart wait for the lead. */
function lostByLead(world: World, v: Vessel): boolean {
  return noBottomWhereChart(world, v) !== null;
}

/** How far he searches from his reckoned place for water the hand line would not reach (m), and in what steps. */
const DEEP_SEARCH = 2 * NAUTICAL_MILE, DEEP_STEP = CABLE / 2, DEEP_BEARINGS = 32;

/** The distance (m) from his reckoned place to the nearest water the chart gives deeper than the hand line reaches. */
function nearestTooDeep(world: World): number {
  const from = reckonedOf(world), line = LINE_FATHOMS * FATHOM;
  for (let r = DEEP_STEP; r <= DEEP_SEARCH; r += DEEP_STEP) {
    for (let k = 0; k < DEEP_BEARINGS; k++) {
      const a = (2 * Math.PI * k) / DEEP_BEARINGS, pt = { x: from.x + Maths.sin(a) * r, y: from.y + Maths.cos(a) * r };
      if (chartDepth(world, pt) + tideHeight(world, world.t, pt) > line) return r;
    }
  }
  return DEEP_SEARCH;
}

/**
 * No bottom where the chart gives soundings: he says she is not where he reckons her, once for his reckoning, and his
 * doubt grows to reach the nearest water the line would not find bottom in (the coordinator's thought, agreed with ce).
 */
function notWhereReckoned(world: World, v: Vessel): Seen | null {
  const chart = noBottomWhereChart(world, v);
  if (chart === null) return null;
  widenDoubt(world, nearestTooDeep(world));
  // The deep-sea lead being got along, or cast already for this reckoning, he has said it (the pickup, played: said
  // again a minute after the yes, and offered again after the cast, a yes letting a matter be raised again).
  if (v.deepSea || (v.deepSounded !== undefined && v.deepSounded >= (world.reckoned?.doubt?.t ?? 0))) return null;
  // He offers the deep-sea lead, which finds bottom where the hand line cannot.
  return noticed("no-bottom-where-chart", { grace: 0, facts: { ...(v.crew.manoeuvre?.kind === "heave-to" ? { hove: "yes" } : {}), chart: String(Math.round((chart / FATHOM) * 4) / 4), paper: String(printedFathoms(world, v.casts!.at(-1)!.reckoned ?? v.casts!.at(-1)!)) }, matter: lessMatter(world, v, v.casts!.at(-1)!), proposal: { kind: "deep-sea-lead" } });
}

/**
 * What less water than the chart is about: for our ship, his reckoning since its last known point, for that is what
 * the lead disagrees with (said once, and again when he has fixed her or moved her by the lead: the landing at seed 3,
 * played, said it four times in ten minutes); for any other, the half mile she is in.
 */
function lessMatter(world: World, v: Vessel, c: Cast): string {
  const d = world.reckoned?.doubt;
  if (v === world.ships[0] && d) return `reckoning ${d.t}`;
  return `${Math.round(c.x / (5 * CABLE))},${Math.round(c.y / (5 * CABLE))}`;
}

/** Casts this close together (s), the last this recent, make a run he reads as one. */
const SHOALING_GAP = 120;
/** Told no of the lead shoaling, he asks again only when it finds this or less (m). */
const SHOALING_AGAIN = 5 * FATHOM;
/** The last three casts, none deeper than the one before, this much less in all (m): the lead shoaling fast. */
const SHOALING_FALL = 3 * FATHOM;
/** It matters only inside this depth (m): ten fathoms, where the night orders call the captain for soundings. */
const SHOALING_WITHIN = 10 * FATHOM;

/**
 * The way back to the water she came from: the reverse of her heading; or her own heading, where the chart has the
 * deeper water that way (T218: the lead gave seven fathoms as she went about off a lee shore, her head already to
 * seaward, and the reverse of it was back onto the shore).
 */
export function wayBack(world: World, v: Vessel): number {
  const back = v.ship.heading + 180;
  return offing(world, v.ship.heading) > offing(world, back) ? v.ship.heading : back;
}

/** The water along a heading for a mile and a half from where he reckons her, by the chart (m, summed, 40 at most each): a mile's error in his reckoning leaves true which way is seaward. */
export const offing = (world: World, h: number): number => [0.5, 1, 1.5].reduce((sum, nm) => sum + Math.min(40, chartDepth(world, along(reckonedOf(world), h, nm * NAUTICAL_MILE))), 0);

/** How good the water is along a heading from where she is reckoned, by the chart (m): the least of it in the next half mile, and the offing beyond. */
export const waterAlong = (world: World, h: number): number =>
  Math.min(40, ...[0.1, 0.2, 0.3, 0.4, 0.5].map((nm) => chartDepth(world, along(reckonedOf(world), h, nm * NAUTICAL_MILE)))) + offing(world, h) / 3;

/**
 * The course to stand back the way she came (J7 4): the reverse of her heading, or, if that lies inside the wind, the
 * nearest course she can lie to it, close-hauled on the tack that takes her back (found in the measure: running before
 * a westerly, the way back lay in the wind's eye, and she was taken aback and fell into irons).
 */
export function standBackHeading(world: World, v: Vessel, way = v.ship.heading + 180): number {
  const back = norm360(way), wind = world.wind.meanDir + world.wind.veer;
  const close = v.crew.weatherliness.closeHauledTwa, off = norm180(back - wind);
  if (Math.abs(off) >= close) return Math.round(back);
  return Math.round(norm360(wind + (off >= 0 ? close : -close)));
}

/**
 * The lead shoaling fast (J7 4): the last three casts none deeper than the one before and three fathoms less in all,
 * with way on her.
 * Whatever the chart and his reckoning say, the lead is the truth: he asks to put her about, her way still on her, and
 * stand back the way she came, over water the lead has just found (as shoal-stop.ts does making for a place). Hove to
 * instead, found in the measure (the landing, seed 1), she lost the way to go about and set onto the rocks.
 */
function shoalingFast(world: World, v: Vessel): Seen | null {
  if (Maths.hypot(v.ship.u, v.ship.v) < UNDER_WAY || v.crew.moored) return null;
  if (v.order?.spec.kind === "heave-to" || v.crew.manoeuvre?.kind === "heave-to" || v.comingTo || v.crew.underWay) return null;
  // By the pilot's marks, with the water there, the ground rises where he takes her in: it is his to speak of.
  if (v === world.ships[0] && (boundForEntry(world) || (pilotAnswers(world) && !tooEarly(world)))) return null;
  // In stays or wearing, she is being put about already (the user's UAT, 2026-12-26: asked in the middle of the tack he had ordered, his "no" seemed to have stopped it).
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return null;
  const run = (v.casts ?? []).filter((c) => c.fathoms !== null).slice(-4);
  if (run.length < 4 || world.t - run[3]!.t > SHOALING_GAP) return null;
  for (let i = 1; i < 4; i++) {
    if (run[i]!.t - run[i - 1]!.t > SHOALING_GAP || run[i]!.fathoms! > run[i - 1]!.fathoms!) return null;
  }
  if ((run[0]!.fathoms! - run[3]!.fathoms!) * FATHOM < SHOALING_FALL - 1e-9 || run[3]!.fathoms! * FATHOM > SHOALING_WITHIN) return null;
  // Taking her up to the pilot's entry by order, before there is water on the bar, he has her there to work off and on: the rise is no news till it is short (evenings 7 and 8, 2026-12-28).
  if (v === world.ships[0] && run[3]!.fathoms! * FATHOM > SHOALING_AGAIN && boundForEntry(world, true)) return null;
  const last = run[3]!;
  // The way the casts came, from the last back to the first where he reckoned them taken: standing that way already
  // (within two points), she is answering it, and he says nothing.
  const from = last.reckoned ?? last, to = run[0]!.reckoned ?? run[0]!;
  const way = (Maths.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI;
  if (Math.abs(norm180(v.ship.heading - way)) < 2 * POINT) return null;
  // Coming round to a course that takes her back, his own or the captain's, she is answering it too: the casts taken as
  // she turns are of the ground she is leaving (a playtest, 2026-12-26: the same question three times in two minutes).
  // Steady on it, he speaks again only if the lead still falls.
  const ordered = v.order?.spec.kind === "steer" ? v.order.spec.heading : null;
  if (ordered !== null && Math.abs(norm180(ordered - way)) < 8 * POINT && (Math.abs(norm180(ordered - v.ship.heading)) > POINT || last.fathoms! >= run[2]!.fathoms!)) return null;
  return noticed("shoaling-fast", {
    grace: 0, facts: { fathoms: String(last.fathoms), from: String(run[0]!.fathoms), seconds: String(Math.round(last.t - run[0]!.t)), back: "1", under: String(Math.ceil(draughtOf(v) / FATHOM)) },
    // One matter for the run in; told no, he asks again only under five fathoms (the landing at seed 3, played).
    matter: "the lead", level: last.fathoms! * FATHOM <= SHOALING_AGAIN ? 1 : 0, proposal: { kind: "steer", heading: standBackHeading(world, v, way) },
  });
}

/** With this or less under her (m), he says it again. ESTIMATE. */
const HARDLY = 0.6;

/** Under way with less than a fathom under her by the last cast: he sets the cast beside what she draws, in feet, for a captain who has only heard fathoms called. */
function littleUnder(world: World, v: Vessel): Seen | null {
  const last = (v.casts ?? []).at(-1);
  if (!last || last.fathoms === null || world.t - last.t > SHOALING_GAP || Maths.hypot(v.ship.u, v.ship.v) < UNDER_WAY) return null;
  const under = last.fathoms * FATHOM - draughtOf(v);
  if (under >= UNDER_KEEL) return null;
  return noticed("little-under", { grace: 0, facts: { fathoms: String(last.fathoms), draught: draughtOf(v).toFixed(2) }, matter: "the keel", level: under <= HARDLY ? 1 : 0, proposal: null });
}

/** Lying slow or at anchor, the tide will leave her short where she lies within the hour. */
function losingWater(world: World, v: Vessel): Seen | null {
  if (Maths.hypot(v.ship.u, v.ship.v) >= UNDER_WAY) return null;
  // Lifting and touching on the pilot's sand: what the tide will do for her there is told already (channel-sand.ts).
  if (v === ours(world) && world.channel?.sand && world.t - world.channel.sand.last < 600) return null;
  // Shut in at her anchor, the first lieutenant has said that she will sit down there, and what is to be done for it: not told by the pilot in so many minutes besides (2026-12-30).
  if (v === ours(world) && v.crew.moored && shutIn(world)) return null;
  const at = { x: v.ship.x, y: v.ship.y }, draught = draughtOf(v);
  // Her stern goes first, where she rides near the bank: the master has told of it; or the hour given is the stern's ("in about an hour", and she was on it in eleven minutes, 2026-12-31).
  if (v === ours(world) && v.crew.moored && (sternTold(world) || aimAbout(world, ANCHORS))) return null;
  const stern = v === ours(world) ? sternOnBank(world) : null;
  // In his own pool the pilot has the ground as it is, and not as the chart has it: "in about thirty minutes", and she sat down in eleven (T284).
  const stage = v === ours(world) ? channelStage(world) : null, water = (t: number) => (stage && stage !== "offing" ? depthAt(world, at, t) : believedDepth(world, v, at, t).depth);
  if (water(world.t) < draught) return null; // on the ground already, or as good as
  for (let s = TIDE_STEP; s <= TIDE_AHEAD; s += TIDE_STEP) {
    const first = stern !== null && stern <= world.t + s;
    if (first || water(world.t + s) < draught) {
      // One matter where she lies, however she swings about her anchor: said once, and again only when the ground
      // is nearer in time by a step of LOSING_SOONER (T89: said four to six times in a quarter of an hour).
      return noticed("losing-water", { grace: 0, facts: { seconds: String(s), ...(first ? { stern: "yes" } : {}) }, matter: "here", level: LOSING_SOONER.filter((x) => s <= x).length, proposal: null });
    }
  }
  return null;
}

/** Lying with little way, he looks this far along her drift over the ground (s). */
const DRIFT_AHEAD = 3600;
/** He warns this long before her drift would set her into shoal water: time to fill and gain way (s, ESTIMATE). */
const DRIFT_WARN = 1200;
/** Within this he says it again, as the matter grown worse (s). */
const DRIFT_NEAR = 600;
/** And within this, for the last time (s, ESTIMATE): there is just time to fill and gather way. */
const DRIFT_LAST = 240;
/** A drift slower than this sets her nowhere (m/s): a tenth of a knot. */
const DRIFT_LEAST = 0.1 * KNOT;
/** How far to leeward a wear from hove to carries her before she comes round (m): about a cable, and a margin. */
const WEAR_SWEEP = 1.5 * CABLE;
/** The speed he reckons she will make standing off, for how far ahead he looks on her new course (m/s). */
const STAND_OFF = 3 * KNOT;

/** The point so far (m) from another on a true bearing. */
const along = (p: { x: number; y: number }, deg: number, d: number) => ({ x: p.x + Maths.sin((deg * Math.PI) / 180) * d, y: p.y + Maths.cos((deg * Math.PI) / 180) * d });

/** Hove to she forereaches and drifts at these shares of the wind, her head so far off it (deg): measured on the brig-sloop in force 3 to 5 (2026-12-29), and the same within a tenth in each. */
const LIES_AHEAD = 0.068, LIES_ACROSS = 0.038, LIES_OFF = 70;
/** Her head falls off and comes up while she lies: he looks along her drift, and this far (deg) either side of it. ESTIMATE. */
const LIES_FAN = 20;

/**
 * What she would set down on if she were hove to where she is, on the tack she is on, and in how long (s): the stream, and what the wind gives her lying to; or her
 * drift as it is, lying hove to already. Null when she could lie an hour. Asked before the captain is advised to heave to, that one officer's counsel is not the next one's danger.
 */
export function setsDownOn(world: World, v: Vessel = ours(world)): { seconds: number; ground: "land" | "shoal" } | null {
  if (!world.coast || v.crew.moored || v.ship.aground) return null;
  const stream = streamAt(world, v.ship), m = v.crew.manoeuvre, wind = world.wind.meanDir + world.wind.veer;
  let g = groundVelocity(v.ship, stream);
  if (!(m?.kind === "heave-to" && m.done)) {
    const side = norm180(wind - v.ship.heading) >= 0 ? 1 : -1; // the wind on her starboard side
    const w = world.wind.meanSpeed;
    g = groundVelocity({ ...v.ship, heading: norm360(wind - side * LIES_OFF), u: LIES_AHEAD * w, v: -side * LIES_ACROSS * w }, stream);
  }
  const drift = Maths.hypot(g.east, g.north);
  if (drift < DRIFT_LEAST) return null;
  const towards = norm360((Maths.atan2(g.east, g.north) * 180) / Math.PI);
  const met = [-LIES_FAN, 0, LIES_FAN].map((off) => shoalAhead(world, v, norm360(towards + off), drift, { reach: drift * DRIFT_AHEAD, leadOnly: lostByLead(world, v) }))
    .filter((s): s is NonNullable<typeof s> => s !== null).sort((a, b) => a.distance - b.distance)[0];
  return met ? { seconds: met.distance / drift, ground: met.depth <= 0 ? "land" : "shoal" } : null;
}

/** How long (s) she could lie hove to here: `Infinity` for an hour or more. */
export const liesFor = (world: World, v: Vessel = ours(world)): number => setsDownOn(world, v)?.seconds ?? Infinity;

/** Room to lie to for a boat got out, manned and sent (s, ESTIMATE): the cutter's minutes in the hoisting and manning, and the pilot's warning after them. */
export const ROOM_TO_LIE = 600 + DRIFT_WARN;

/** Deeper water than this (m) he does not offer to anchor in: the cable is long to veer and longer to weigh. ESTIMATE. */
const MOST_ANCHOR_WATER = 25 * FATHOM;
/** How far a battery on shore is a danger to a ship lying at anchor (m): ESTIMATE, near two kilometres and a half. */
export const BATTERY_REACH = 2500;

/** Whether she could come to an anchor where she is and lie there: water her cable serves, ground that holds, room to swing, a bower ready and no battery within reach. */
export function anchorageHere(world: World, v: Vessel): { depth: number; ground: Bottom; charted: boolean } | null {
  if (!world.coast || (world.batteries ?? []).some((b) => canServe(b) && Maths.hypot(b.x - v.ship.x, b.y - v.ship.y) <= BATTERY_REACH)) return null;
  const bower = tackleOf(v).find((a) => (a.id === "best-bower" || a.id === "small-bower") && (a.where === "stowed" || a.where === "cock-billed"));
  if (!bower) return null;
  const { depth, by, noBottom } = believedDepth(world, v, v.ship), scope = plannedScope(world);
  const cable = v.cls.groundTackle?.anchors.find((s) => s.id === bower.id)?.cable.length ?? 0;
  if (!(depth > 0) || depth > MOST_ANCHOR_WATER || depth * scope > cable) return null;
  const ground = chartBottom(world, v.ship);
  if (rocky(ground) || swingFoul(world, v, v.ship, scope)) return null;
  return { depth, ground, charted: by === "chart" || !!noBottom };
}

/** A boat of hers going into the water, or away from her: she has to lie for it. */
const boatOut = (v: Vessel): "send" | "wait" | null => {
  const stages = Object.values(v.boats.boats).map((b) => b?.stage);
  return stages.includes("hoisting out") ? "send" : stages.includes("afloat") ? "wait" : null;
};
/** She has her way again so long (s) after a tack in the lightest breeze she will tack in. ESTIMATE. */
const GATHERS_WAY = 240;
/** Less than this before she is on it (s, ESTIMATE), there is not the time to round to and let the anchor bite: he fills. */
const TIME_TO_ANCHOR = 300;

/**
 * Hove to, or lying with little way and not at anchor: her drift over the ground, as he sees her go by the land and
 * the stream, will set her into shoal water within the hour. He proposes to fill and stand off close-hauled on the
 * tack whose course lies most away from her drift, if that course is clear of shoals; else on the other.
 */
function settingDown(world: World, v: Vessel): Seen | null {
  // Lying hove to (her way off, not still heaving to), or with under a knot through the water: her motion is her drift.
  const hoveTo = v.crew.manoeuvre?.kind === "heave-to" && v.crew.manoeuvre.phase === "hove to";
  // Going about, she loses her way for a minute and has it again: that is no drift, and to fill and stand off then would turn her back (a newcomer's play, 2026-12-27).
  const round = v.crew.manoeuvre?.kind === "tack" || v.crew.manoeuvre?.kind === "wear", turning = round && !v.crew.manoeuvre!.done;
  if (turning || hoveTo || Maths.hypot(v.ship.u, v.ship.v) >= UNDER_WAY) delete v.slow;
  if (turning || v.crew.moored || v.comingTo || v.crew.underWay) return null;
  if (!hoveTo && Maths.hypot(v.ship.u, v.ship.v) >= UNDER_WAY) return null;
  // Nor in the minutes after it, while she gathers her way again: beating in to Erquy in a light breeze the pilot would have had her filled and stood off at every third tack (2026-12-30).
  if (round && !hoveTo) {
    const was = v.slow;
    v.slow = { since: was?.since ?? world.t, u: v.ship.u };
    if (world.t - v.slow.since < GATHERS_WAY && (!was || v.ship.u > was.u)) return null;
  }
  const g = groundVelocity(v.ship, streamAt(world, v.ship));
  const drift = Maths.hypot(g.east, g.north);
  if (drift < DRIFT_LEAST) return null;
  const towards = norm360((Maths.atan2(g.east, g.north) * 180) / Math.PI);
  const shoal = shoalAhead(world, v, towards, drift, { reach: drift * DRIFT_AHEAD, leadOnly: lostByLead(world, v) });
  if (!shoal) return null;
  const seconds = shoal.distance / drift;
  if (v === world.ships[0] && waterSoon(world, seconds)) return null;
  const rad = (towards * Math.PI) / 180;
  const known = shoalKnown(v, { x: v.ship.x + Maths.sin(rad) * shoal.distance, y: v.ship.y + Maths.cos(rad) * shoal.distance });
  const due = Math.max(world.t, world.t + seconds - DRIFT_WARN), level = seconds <= DRIFT_LAST ? 2 : seconds <= DRIFT_NEAR ? 1 : 0, ground = shoal.depth <= 0 ? "land" : "shoal";
  // With a boat of hers in hand she has to lie, and to fill is to leave it: an anchor serves for both, where there is ground for one and the time.
  const boat = v === world.ships[0] ? boatOut(v) : null, hold = boat && hoveTo && seconds >= TIME_TO_ANCHOR ? anchorageHere(world, v) : null;
  if (hold) {
    return noticed("setting-down", {
      due, facts: { seconds: String(Math.round(seconds)), ground, how: "anchor", fathoms: String(Math.round(hold.depth / FATHOM)), bottom: hold.ground, boat: boat! },
      matter: `${known.x},${known.y}`, level, proposal: { kind: "anchor", deck: { kind: "anchor", what: "come-to" } },
    });
  }
  const windDir = world.wind.meanDir + world.wind.veer, close = v.crew.weatherliness.closeHauledTwa;
  const away = (h: number) => Maths.cos(((h - towards) * Math.PI) / 180);
  const tacks = [norm360(windDir + close), norm360(windDir - close)].sort((a, b) => away(a) - away(b));
  // Short of the bar in the pilot's channel, the tack that leads in is no standing off, whatever its first cables look like (a newcomer's play, 2026-12-27: put about from the way out, on to the sand).
  const line = world.channel && channelStage(world) === "offing" ? world.channel.line : null;
  const inward = (h: number) => line !== null && Math.abs(norm180(h - line)) < 90, outward = tacks.filter((h) => !inward(h)), fit = outward.length ? outward : tacks;
  // The lead giving less than the chart, she is not where he reckons her, and the chart cannot tell him which tack is
  // clear: he takes the one with the deeper water by it for a mile and a half, which a mile's error leaves true (T218:
  // hove to heading north, off the shore, she was filled and put about to the south-west, onto the rock).
  const doubted = lessThanChart(world, v) !== null;
  let heading = doubted ? [...fit].sort((a, b) => offing(world, b) - offing(world, a))[0]! : fit.find((h) => clears(world, v, h, STAND_OFF, 0)) ?? fit[0]!;
  // A course on her other tack is reached by wearing her, which bears away to leeward a cable and more before she
  // comes round: toward what she is setting onto. If that water is not clear and her own tack's course is, she fills
  // on her own tack (found in the landing's play: close to the shoal, the wear took her down onto it).
  const lies = norm180(windDir - v.ship.heading) >= 0;
  const own = tacks.find((h) => (norm180(windDir - h) >= 0) === lies)!;
  // If her own tack's course is not clear either, she fills on her own tack and goes about once she has way, as a tack
  // does not bear away to leeward (J6: hove to beside the east point's reef, the wear took her onto it).
  // Both sweeps widened by half his doubt of her place (doubtMargin, J7 4; the landing at seed 7 in the measure).
  let about = false;
  const margin = v === world.ships[0] ? doubtMargin(world) : 0;
  if (heading !== own && doubted) about = true;
  else if (heading !== own && shoalAhead(world, v, norm360(windDir + 180), 0, { reach: WEAR_SWEEP + margin })) {
    if (fit.includes(own) && !shoalAhead(world, v, own, STAND_OFF, { reach: Math.max(AHEAD_MIN, STAND_OFF * AHEAD_S) + margin })) heading = own;
    else about = true;
  }
  return noticed("setting-down", {
    due, facts: { seconds: String(Math.round(seconds)), ground, how: "stand-off" },
    matter: `${known.x},${known.y}`, level, proposal: { kind: "under-way", heading, standOff: true, ...(about ? { about } : {}) },
  });
}

/** How far he runs her off the land for an offing (nautical miles, ESTIMATE): out of sight of a boat or a beach. */
export const OFFING_NM = 3;
/** How far he looks about a point of his chart for land (m), and in what steps. */
const LAND_LOOK = 5 * NAUTICAL_MILE, LAND_STEP = 2 * CABLE;

/** The distance (m) from a point to the nearest ground his chart gives as dry, within LAND_LOOK; LAND_LOOK with none. */
function landWithin(world: World, from: { x: number; y: number }): number {
  for (let r = 0; r < LAND_LOOK; r += LAND_STEP) {
    for (let k = 0; k < 16; k++) {
      const a = (Math.PI * k) / 8;
      if (chartDepth(world, { x: from.x + Maths.sin(a) * r, y: from.y + Maths.cos(a) * r }) <= 0) return r;
    }
  }
  return LAND_LOOK;
}

/**
 * "Stand out to sea" (T187, 3): the course clear of the land. Of the courses she can lie, a point apart, those with no
 * shoal by his chart for the whole of OFFING_NM (or, with none, the one that runs furthest), and of them the one that
 * ends furthest from the land; the least turn among equals. Null with no land near by his chart.
 */
export function seawardCourse(world: World, v: Vessel): number | null {
  const from = v === world.ships[0] ? reckonedOf(world) : v.ship;
  if (!world.coast || landWithin(world, from) >= LAND_LOOK) return null;
  const run = OFFING_NM * NAUTICAL_MILE, wind = world.wind.meanDir + world.wind.veer, close = v.crew.weatherliness.closeHauledTwa;
  let best: { heading: number; clear: number; land: number; turn: number } | null = null;
  const courses = [norm360(wind + close), norm360(wind - close), ...Array.from({ length: 32 }, (_, k) => k * POINT).filter((h) => Math.abs(norm180(h - wind)) >= close)];
  for (const heading of courses) {
    const clear = shoalAhead(world, v, heading, STAND_OFF, { reach: run })?.distance ?? run;
    if (best && clear < best.clear) continue;
    const a = (heading * Math.PI) / 180, land = landWithin(world, { x: from.x + Maths.sin(a) * clear, y: from.y + Maths.cos(a) * clear });
    const turn = Math.abs(norm180(heading - v.ship.heading));
    if (!best || clear > best.clear || land > best.land || (land === best.land && turn < best.turn)) best = { heading, clear, land, turn };
  }
  return Math.round(best!.heading);
}

/**
 * The room he wants to leeward of a place he heaves her to at (m, ESTIMATE; agreed with ce, 2026-12-18): a hove-to drift
 * of about a knot for twice DRIFT_WARN, and three cables at least. ce adds his doubt's margin to it (J7 4).
 */
export const LEE_ROOM = Math.max(3 * CABLE, KNOT * 2 * DRIFT_WARN);
/**
 * At a place where she is to come to an anchor he will let go on coming there, and can the moment she sets toward
 * danger: he wants only ten minutes' drift (m, ESTIMATE; the anchorage's play at seed 3, 2026-12-18: lying four to six cables out for want of the full room
 * she took an hour and more to find her depth, came on to the rock in the gale and bilged; on the anchorage itself she
 * brought up in nine fathoms in eleven minutes and rode it out).
 */
export const LEE_ROOM_READY = Math.max(2 * CABLE, KNOT * 600);
/**
 * How far from the place he will look for that room (m), a cable at a time: four miles. Two, with half his doubt of her
 * place wanted as well, found none on the landing's rough night, and he made for the cove itself, a lee shore (T218).
 */
const LEE_SEARCH = 4 * 1852;
/**
 * Hove to she forereaches as she drifts, on whichever tack: her drift lies from dead to leeward to this far either side
 * of it (degrees, ESTIMATE: found in the anchorage's play, where she lay hove to heading S by W and drifted SE onto the
 * cove's head). He looks along the lee and every 15 degrees out to this.
 */
const LEE_FAN = 60;

/** How far she must sail to come to a point (m): straight there, or to and fro across the wind (blowing from `up`) if it lies too near the wind's eye to fetch. */
export function sailedTo(v: Vessel, up: number, to: { x: number; y: number }, from: { x: number; y: number } = v.ship): number {
  const dx = to.x - from.x, dy = to.y - from.y, far = Maths.hypot(dx, dy), good = v.crew.weatherliness.madeGoodTwa;
  const off = Math.abs(norm180((Maths.atan2(dx, dy) * 180) / Math.PI - up)), cos = (deg: number) => Maths.cos((deg * Math.PI) / 180);
  return off < good ? (far * cos(off)) / cos(good) : far;
}

/**
 * Where the master will heave her to for a place in the written orders (J6; the coordinator, 2026-12-18): the place
 * itself if its lee, and her drift either side of it (LEE_FAN), is clear of shoal water for LEE_ROOM by his margin,
 * else the nearest point that is, a cable at a time out to four miles, the bearings nearest to windward first (in a cove
 * closed to windward, toward its mouth); the place if none is.
 */
export function leeRoomPoint(world: World, v: Vessel, place: { x: number; y: number }, anchor = false): { x: number; y: number } {
  const up = world.wind.meanDir, lee = norm360(up + 180);
  // Our own ship's master wants half his doubt of her place more (doubtMargin, J7 4; agreed with 75), unless he feels in by the lead (feel-in.ts).
  const reach = (anchor ? LEE_ROOM_READY : LEE_ROOM) + (v === world.ships[0] && !feelsIn(world) ? doubtMargin(world) : 0);
  // The place is where his reckoning has it, and the chart is read in the reckoning's frame.
  const mine = v === world.ships[0] && !!world.reckoned, r = reckonedOf(world), ox = mine ? v.ship.x - r.x : 0, oy = mine ? v.ship.y - r.y : 0;
  const clear = (p: { x: number; y: number }) => {
    const from = { x: p.x - ox, y: p.y - oy };
    for (let off = -LEE_FAN; off <= LEE_FAN; off += 15) if (shoalAhead(world, v, norm360(lee + off), 0, { reach, from })) return false;
    return true;
  };
  // Nearest first, a cable at a time, and within each ring the bearings nearest to windward first.
  const bearings = Array.from({ length: 16 }, (_, k) => norm360(up + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 22.5));
  for (let d = 0; d <= LEE_SEARCH; d += CABLE) {
    // Not the one soonest reached of those as near: tried and measured (2026-12-26), she lay to at once on a wrong
    // reckoning, with nothing learnt from the lead or the land on the way, and three pickup nights in eight missed the light.
    for (const b of d ? bearings : [up]) {
      const rad = (b * Math.PI) / 180, p = { x: place.x + Maths.sin(rad) * d, y: place.y + Maths.cos(rad) * d };
      if (clear(p)) return p;
    }
  }
  return { x: place.x, y: place.y };
}

// ---------------------------------------------------------------------------------------------------------
// A lee shore (T100, the user's decision of 2026-12-18; the research note, docs/references/anchors.md, "Letting go
// in time"). Working to windward and losing ground on a shore under her lee, the master offers to bring her to an
// anchor while there is room to leeward to veer the cable she needs and for the anchor to bite. Once there is not,
// he says letting go won't hold her and clawing off is the only course. He never lets go of his own accord.
// ---------------------------------------------------------------------------------------------------------

/**
 * How often he notes her sea room to leeward (s), and over how long he judges whether she is losing ground (s): ten
 * minutes, so that one wear (to leeward by design) is weighed against the board after it (the raid's golden play: worn
 * from hove to, five minutes held only the wear).
 */
const LEE_NOTE = 30, LEE_WINDOW = 600;
/** Losing less than this over the window (m) is holding her own: a tenth of a knot. */
const LEE_LOSING = 0.1 * KNOT * LEE_WINDOW;
/** At least so much of the room lost is by going to leeward, or it is only the board that she is on. ESTIMATE. */
const LEE_BY_DRIFT = 0.5;
/** How far under her lee he looks for the shore (m): two miles. */
const LEE_LOOK = 2 * NAUTICAL_MILE;
/** He speaks of it once she would be on the ground within this (s) at the rate she is losing: an hour. */
const LEE_AHEAD = 3600;
/** The ground an anchor drags before it bites (m, ESTIMATE): "a minute or two" of drag at her drift (anchoring.md, M4). */
export const BITE_ROOM = CABLE;
/** Rounding her to, her way off and the anchor let go (s, ESTIMATE): the come-to's heave-to and its letting go. */
export const ROUND_TO_S = 120;
/** Within this of close-hauled (degrees) she is working to windward, as near as she will lie. */
const CLOSE_SLACK = 20;

/** How far to windward (m) land would shelter an anchorage, looked for in the wind's eye and a point either side of it (ESTIMATES). */
const SHELTER_LOOK = 2 * NAUTICAL_MILE;

/** Is she working to windward as near as she will lie: close-hauled, going about, or standing off a danger? Not hove to. */
function clawing(world: World, v: Vessel): boolean {
  const m = v.crew.manoeuvre;
  if (m?.kind === "tack" || m?.kind === "wear") return true;
  if (m?.kind === "heave-to") return false;
  const twa = Math.abs(norm180(world.wind.meanDir + world.wind.veer - v.ship.heading));
  return twa <= v.crew.weatherliness.closeHauledTwa + CLOSE_SLACK;
}

/**
 * Where he judges her for her sea room (the coordinator, 2026-12-18: the officers act on what they would know). With
 * the land in sight of the watch (`landInSight`), by the land: he sees her go by it, stream and all, as setting-down
 * does. Out of sight of it (night, thick weather, too far off), by his reckoning, which knows nothing of the stream that
 * sets her down, and the lead's casts about it. With no reckoning kept, he knows where she is.
 */
function judgedPlace(world: World, v: Vessel): { at: { x: number; y: number }; byLand: boolean } {
  if (v !== world.ships[0] || !world.reckoned || landInSight(world)) return { at: { x: v.ship.x, y: v.ship.y }, byLand: true };
  return { at: leadPlace(world, v, reckonedOf(world)), byLand: false };
}

/** A cast this recent (s) speaks for where she is now. */
const CAST_NOW = 60;

/**
 * Out of sight of the land, his reckoning as the lead corrects it: with a cast in the last minute, the point on the line
 * through his reckoning, up and down the wind, nearest to it where the chart (and the tide) gives the lead's depth,
 * within a fathom; else his reckoning. So the lead shoaling where he reckons her standing off tells him she is being set
 * in, as a master reads it ("by the lead we're nearer in than I made her").
 */
function leadPlace(world: World, v: Vessel, at: { x: number; y: number }): { x: number; y: number } {
  const cast = v.casts?.at(-1);
  if (!cast || cast.fathoms === null || world.t - cast.t > CAST_NOW) return at;
  const want = cast.fathoms * FATHOM, up = (world.wind.meanDir * Math.PI) / 180, ex = Maths.sin(up), ny = Maths.cos(up);
  let best: { x: number; y: number } | null = null, miss = FATHOM;
  for (let d = 0; d <= LEE_LOOK; d += SAMPLE) {
    for (const sgn of d ? [-1, 1] : [1]) {
      const p = { x: at.x + sgn * d * ex, y: at.y + sgn * d * ny };
      const off = Math.abs(chartDepth(world, p) + tideHeight(world, world.t, p) - want);
      if (off < miss - 1e-9) { miss = off; best = p; }
    }
    if (best && miss < FATHOM / 4) break;
  }
  return best ?? at;
}

/**
 * Her sea room under her lee from where he judges her: the nearest shoal water from dead to leeward to LEE_FAN either
 * side of it (m), or null; and whether it is the land.
 */
function seaRoom(world: World, v: Vessel, place: { at: { x: number; y: number }; byLand: boolean }): { room: number; land: boolean } | null {
  const lee = norm360(world.wind.meanDir + 180);
  let least: { room: number; land: boolean } | null = null;
  for (let off = -LEE_FAN; off <= LEE_FAN; off += 15) {
    const s = shoalAhead(world, v, norm360(lee + off), 0, { reach: LEE_LOOK, from: place.at });
    if (s && (least === null || s.distance < least.room)) least = { room: s.distance, land: s.depth <= 0 };
  }
  return least;
}

/**
 * Whether the water she lies in is an open anchorage with the wind on the land (T178 part 3): shoal water or the land
 * under her lee, as the lee-shore rule looks for it, and by the chart no land to windward to break the sea.
 */
export function openToTheSea(world: World, v: Vessel): boolean {
  if (!world.coast || !seaRoom(world, v, { at: v.ship, byLand: true })) return false;
  for (const off of [-POINT, 0, POINT]) {
    const a = ((world.wind.meanDir + off) * Math.PI) / 180;
    for (let d = CABLE; d <= SHELTER_LOOK; d += CABLE) if (chartSays(world, { x: v.ship.x + d * Maths.sin(a), y: v.ship.y + d * Maths.cos(a) }) <= 0) return false;
  }
  return true;
}

/**
 * What letting go here wants (T100): the cable at the scope he would veer for this wind (plannedScope) in the water
 * he believes she has, and the room to leeward for it: the cable's reach along the ground, the anchor's drag before it
 * bites, her drift while the cable is bent (if it is not) and while she is rounded to, and, judging her by his
 * reckoning, half his doubt of her place.
 */
export function anchorRoom(world: World, v: Vessel, losing: number, byLand = true): { anchor: AnchorState; depth: number; cable: number; room: number; unbent: boolean } | null {
  const anchor = tackleOf(v).find((a) => (a.id === "best-bower" || a.id === "small-bower") && (a.where === "stowed" || a.where === "cock-billed"));
  if (!anchor) return null;
  // The water under her: by the land, what he believes there; by his reckoning, the lead's last cast if it is fresh.
  const cast = v.casts?.at(-1), fresh = !!cast && cast.fathoms !== null && world.t - cast.t <= CAST_NOW;
  const depth = Math.max(0, byLand || !fresh ? believedDepth(world, v, byLand ? v.ship : reckonedOf(world), world.t, !byLand).depth : cast!.fathoms! * FATHOM);
  const cable = plannedScope(world) * depth;
  const unbent = !anchor.bent;
  const bending = anchor.work?.kind === "bend" ? Math.max(0, anchor.work.until - world.t) : unbent ? BEND_S[anchor.id] : 0;
  const reach = Math.sqrt(Math.max(0, cable * cable - depth * depth));
  // By the land he sees where she is; by his reckoning he allows half his doubt (doubtMargin, J7 4).
  const room = reach + BITE_ROOM + losing * (bending + ROUND_TO_S) + (!byLand && v === world.ships[0] ? doubtMargin(world) : 0);
  return { anchor, depth, cable, room, unbent: unbent && anchor.work?.kind !== "bend" };
}

/**
 * Losing ground on a lee shore (T100). He notes her sea room every LEE_NOTE; working to windward throughout the last
 * LEE_WINDOW, going to leeward over the ground and losing more than LEE_LOSING of her room, with the ground within LEE_AHEAD at that rate, he speaks: with room
 * to let go and veer, he offers to bring her to (or, the cables not bent, to bend them first); without it, or the cable
 * too short for the depth, he says letting go won't hold her and clawing off is the only course (a level worse, so said
 * after a no). Not hove to (setting-down is that), coming to, at anchor or aground.
 */
/**
 * Making for a place in the orders, how far off it an anchor here leaves her, and the boats' pull to it (the
 * coordinator's default 7, from the agent's UAT, 2026-12-19: anchored three and a half miles off the cove, and the
 * boats pulled it in and out).
 */
function makingFor(world: World, v: Vessel): { place: string; offNm: string; pullS: string } | Record<string, never> {
  const spec = v.order?.spec;
  if (spec?.kind !== "make-for") return {};
  const at = placeTarget(world, spec.target);
  if (!at) return {};
  const off = Maths.hypot(at.x - v.ship.x, at.y - v.ship.y);
  return { place: spec.name, offNm: (off / NAUTICAL_MILE).toFixed(2), pullS: String(Math.round(off / PULL_PLAIN)) };
}

function leeShore(world: World, v: Vessel): Seen | null {
  if (v.crew.moored || v.comingTo || tackleOf(v).some((a) => a.where === "down")) { delete v.leeRoom; return null; }
  if (v === world.ships[0] && offAndOn(world)) return null;
  // Standing down by order to the berth outside the sands that the master himself has chosen: "letting go here won't hold her", and he let go four minutes after (played on the page, 2026-12-29).
  if (world.channel && v.anchorThere && v.order?.id === v.anchorThere.order && v.order.status === "active") { delete v.leeRoom; return null; }
  const notes = (v.leeRoom ??= []);
  if (!notes.length || world.t - notes[notes.length - 1]!.t >= LEE_NOTE - 1e-9) {
    // Not working to windward, the note says so and no more: no window that holds it is judged, so her place by the land and
    // the shore for two miles under her lee, the dearest look he takes, are not looked for (hove to all night, for nothing).
    if (!clawing(world, v)) notes.push({ t: world.t, x: v.ship.x, y: v.ship.y, room: null, working: false });
    else {
      const place = judgedPlace(world, v), sea = seaRoom(world, v, place);
      notes.push({
        t: world.t, x: place.at.x, y: place.at.y, room: sea?.room ?? null, working: true,
        ...(place.byLand ? { byLand: true as const } : {}), ...(sea?.land ? { land: true as const } : {}),
      });
    }
    while (notes.length && world.t - notes[0]!.t > LEE_WINDOW + 1e-9) notes.shift();
  }
  const first = notes[0]!, last = notes[notes.length - 1]!;
  if (last.t - first.t < LEE_WINDOW - LEE_NOTE || first.room === null || last.room === null || !notes.every((n) => n.working)) return null;
  // The whole window judged one way: by the land, or by his reckoning (the two are not the same place).
  if (!notes.every((n) => !!n.byLand === !!last.byLand)) return null;
  // Losing ground: going to leeward over the ground, as the Anson "lost ground every tack" (not only standing in on
  // one tack toward land on her lee bow, which closes it as she makes her board to windward), and her room with it.
  const up = ((world.wind.meanDir) * Math.PI) / 180;
  const windward = (last.x - first.x) * Maths.sin(up) + (last.y - first.y) * Maths.cos(up);
  const lost = first.room - last.room;
  if (windward >= 0 || lost < LEE_LOSING) return null;
  // Her room gone by her own board toward the land, and not by drift: she has gone to leeward by little of it, and goes about when he likes
  // ("clawing off is the only course", said by the master four minutes before he tacked her, standing in to the cove by order: 2026-12-30).
  if (-windward < lost * LEE_BY_DRIFT) return null;
  const losing = lost / (last.t - first.t), seconds = last.room / losing;
  if (seconds > LEE_AHEAD) return null;
  const want = anchorRoom(world, v, losing, !!last.byLand);
  if (!want) return null;
  const length = v.cls.groundTackle?.anchors.find((a) => a.id === want.anchor.id)?.cable.length ?? 0;
  const roomy = want.room <= last.room, fits = roomy && want.cable <= length;
  // Too much water for her cable and room yet: he waits for shoaler water, and says nothing.
  if (!fits && roomy) return null;
  const facts = {
    seconds: String(Math.round(seconds)), fathoms: String(Math.round(want.depth / FATHOM)), cable: String(Math.round(want.cable / FATHOM / 5) * 5),
    ground: last.land ? "land" : "shoal", ...(fits ? {} : { close: "yes" }), ...(fits && want.unbent ? { unbent: "yes" } : {}),
    ...(fits ? makingFor(world, v) : {}),
  };
  const proposal: OrderSpec | null = !fits ? null
    : { kind: "anchor", deck: want.unbent ? { kind: "anchor", what: "bend" } : { kind: "anchor", what: "come-to", anchor: want.anchor.id } };
  return noticed("lee-shore", { grace: 0, facts, matter: "lee shore", level: fits ? 0 : 1, proposal });
}

/** How often he looks (s): what he saw is kept on the ship between, so a game kept and restored sees the same. */
const LOOK_EVERY = 5;

/** Standing in unsure of her place: the bearings he looks along either side of her head (deg), and the speed he sounds at (kn). */
const IN_FAN = [-45, -30, -15, 0, 15, 30, 45], IN_FAN_HELD = [-75, -60, ...IN_FAN, 60, 75], SOUND_KN = 5;
/** The run he allows to have the way off her (m, ESTIMATE): five minutes at eight knots, the same whatever the gusts. */
const WAY_OFF = 8 * KNOT * AHEAD_S;
/** Told no, he asks again when his doubt is this many times what it was (ESTIMATE). */
const LESS_SURE = 1.5;

/**
 * Whether she is standing in for the land unsure of her place (T206): his doubt past UNSURE_DOUBT, and pilot water by the
 * chart as far ahead of where he reckons her as that doubt, and WAY_OFF more.
 */
export function standingInUnsure(world: World): boolean {
  // His question open, a yaw or a gust does not take it back: he looks wider, and further, until she plainly stands off.
  const held = world.officers.inquiry?.kind === "sound-in";
  const v = ours(world), doubt = doubtOf(world), speed = Maths.hypot(v.ship.u, v.ship.v);
  if (!world.coast || !world.reckoned || doubt <= UNSURE_DOUBT || speed < UNDER_WAY || v.crew.moored) return false;
  const at = reckonedOf(world), reach = doubt + (held ? 2 : 1) * WAY_OFF;
  // Ordered to a course, it is that he looks along: turning away from the land, her head points at it yet.
  const spec = v.order?.spec, head = spec?.kind === "steer" ? spec.heading : v.ship.heading;
  // Close in, there is shoal water on either bow with her head to sea: the chart deepening along her course, she is standing out.
  const rad = (head * Math.PI) / 180, ahead = { x: at.x + Maths.sin(rad) * doubt, y: at.y + Maths.cos(rad) * doubt };
  if (!held && chartSays(world, ahead) > chartSays(world, at) + FATHOM) return false;
  return (held ? IN_FAN_HELD : IN_FAN).some((off) => {
    const h = ((head + off) * Math.PI) / 180;
    for (let d = CABLE; d <= reach; d += CABLE) if (chartSays(world, { x: at.x + Maths.sin(h) * d, y: at.y + Maths.cos(h) * d }) < PILOT_FM * FATHOM) return true;
    return false;
  });
}

/**
 * Too fast for the lead there, he says he is not sure of her place and asks whether to shorten sail and sound his way in
 * (T206, the user, 2026-12-22): four of twelve games on the 28th went aground, run in at seven knots on a reckoning up to
 * ten cables out. Told no, it is the captain's risk: again only when his doubt has grown by half.
 */
function soundIn(world: World, v: Vessel): Seen | null {
  const kn = Maths.hypot(v.ship.u, v.ship.v) / KNOT, held = v.sailOrder?.spec;
  // Once he has asked, a lull that takes her under it does not take the question back: he would ask of every gust.
  const o = world.officers, open = o.inquiry?.kind === "sound-in";
  // The Jersey pilot has the marks before him and is calling her courses by them: that he himself would not swear to her within a mile is nothing to stop her for (T284).
  if (v === ours(world) && pilotAnswers(world)) return null;
  if ((kn <= LEAD_KN && !open) || (held?.kind === "keep-speed" && held.kn < LEAD_KN) || !standingInUnsure(world)) return null;
  const doubt = doubtOf(world);
  if (!o.memory[IN_MATTER]) o.unsure = { doubt, level: 0 };
  else if (o.unsure && doubt >= LESS_SURE * o.unsure.doubt) o.unsure = { doubt, level: o.unsure.level + 1 };
  return noticed("sound-in", { grace: 0, facts: { within: withinWords(doubt), kn: String(Math.round(kn * 2) / 2) }, matter: IN_PLACE, level: o.unsure?.level ?? 0, proposal: { kind: "sound-in", kn: SOUND_KN } });
}
const IN_PLACE = "her place", IN_MATTER = `sound-in|${IN_PLACE}`;

/** The captain's yes: sail shortened to `kn`, and a man in each chains. */
export function soundHerIn(world: World, kn: number): void {
  const order = issueOrder(world, { kind: "keep-speed", kn });
  if (world.officers.unsure) world.officers.unsure.sounding = order.id;
  keepLead(world, ours(world), { by: "master", chains: 2 });
}

/** He is standing her off again: the speed he was sounding at is over with the way in, and standing in anew he may ask anew. */
export function soundedIn(world: World): void {
  const v = ours(world), o = world.officers;
  if (o.unsure?.sounding === undefined || v.sailOrder?.id !== o.unsure.sounding) return;
  stopSpeed(v);
  delete o.memory[IN_MATTER];
  delete o.unsure;
}

/** The master's pilotage findings for our ship, some of them the pilot's to say with one aboard (`PILOTS_MATTERS`): only on a coast, and not while she is aground. */
export function pilotageChecks(world: World): Seen[] {
  const v = ours(world);
  if (!world.coast || v.ship.aground) return [];
  const kept = v.pilotSeen;
  if (kept && world.t - kept.at < LOOK_EVERY) return kept.seen;
  const seen = [shoalWater(world, v), shoalingFast(world, v), littleUnder(world, v), lessThanChart(world, v), notWhereReckoned(world, v), ...(v === world.ships[0] ? berthChecks(world) : []), losingWater(world, v), settingDown(world, v), leeShore(world, v), soundIn(world, v)].filter((s): s is Seen => s !== null && !knownGround(world, s.kind))
    .map((s) => (world.pilot && PILOTS_MATTERS.has(s.kind) ? { ...s, role: "pilot" as const } : s));
  v.pilotSeen = { at: world.t, seen };
  return seen;
}

/** The master's reckoning of the tide by the establishment and the moon's age is out by up to this (s, the period's half hour, ESTIMATE). */
const TIDE_ERROR = 1200;

/** A number from 0 to 1 fixed by the words, the same in every game: his error for a given turn of the tide. */
function fixed(words: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 0x01000193) >>> 0;
  return h / 4294967296;
}

/** When the master reckons the next high and low water (game time, s), or null with no tide to speak of. */
export function masterTides(world: World): { high: number; low: number } | null {
  const turns = tideTurns(world, world.t, 14 * 3600);
  const high = turns.find((x) => x.kind === "high"), low = turns.find((x) => x.kind === "low");
  if (!high || !low) return null;
  const port = world.coast?.tide?.port ?? "", day = world.epoch ?? DEFAULT_EPOCH;
  const his = (x: { kind: string; t: number }) => x.t + TIDE_ERROR * (2 * fixed(`${port}|${day}|${x.kind}|${Math.round(x.t / 3600)}`) - 1);
  return { high: his(high), low: his(low) };
}

/** "When is high water?": the tide making or ebbing, and the next high and low water by the clock, in their order. */
export function tideAnswer(world: World): string {
  const his = masterTides(world);
  if (!his) return "There's no tide to speak of here, sir.";
  const making = his.high < his.low;
  const [first, second] = making ? (["high", "low"] as const) : (["low", "high"] as const);
  const turns = `The tide's ${making ? "making" : "ebbing"}, sir: ${first} water about ${aboutTimeWords(his[first])}, and ${second} water about ${aboutTimeWords(his[second])}.`;
  return findsTheSet(world) ? `${turns} ${tideSetAnswer(world)}` : turns; // how it sets, where he has had to find it out (T224)
}

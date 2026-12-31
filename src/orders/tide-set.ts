/**
 * The set of a tide's stream that no sailing directions give, found out by the master himself (T224; the user, 2026-12-25:
 * "It swings you at anchor, pushes the cutter sideways, and puts the master's reckoning out. ... without him you find out").
 *
 * Out of sight of everything fixed a stream cannot be felt: the ship and the water go together, and only the reckoning
 * suffers. He finds it when he has something that stands still to judge her by (`Means`):
 * - the land in sight: he sees her go by it, and the log does not account for all of it;
 * - a light on the shore, borne twice;
 * - the lead on the bottom while she lies with little way: the line trends away as she is set over it;
 * - her own anchor: the stream runs past her, and the log streamed over the taffrail measures it.
 *
 * Having found it he says so once, and again when it has turned (`SetNoticed`); he allows for it in the reckoning and the
 * course, scaled by the tide's rate of rise from his tables, as he does a stream the directions give (`setAllowed`). He
 * does not know how much it lags the tide, for which he allows a middling figure (`LATE`), nor how it slackens inshore: that stays his error.
 *
 * What he finds is the truth over the look, out by what such a judgement is out (`OUT`), in the quarter knots and points he
 * would say it in. Nothing is drawn from the world's own chances. The figures marked ESTIMATE are decided here.
 */
import * as Maths from "../core/maths.ts";
import { compassWords, norm180, norm360, POINT } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { headingToMake, type Pt } from "../core/relative.ts";
import { NAUTICAL_MILE, CABLE, KNOT } from "../core/units.ts";
import { knotsWords } from "../core/words.ts";
import { streamAt, streamByDirections, tideRun } from "../coast/streams.ts";
import type { Current } from "../sea/effects.ts";
import { presetSet } from "../ship/ship.ts";
import { reckonedOf, setLearned, shiftReckoned } from "./dead-reckoning.ts";
import { LOOK_EVERY } from "./land-watch.ts";
import { recommendSail } from "./judgement.ts";
import { orderedPlace } from "./level-orders.ts";
import { pilotSet } from "./pilot-aboard.ts";
import type { GameEvent } from "./types.ts";
import { ours, seedFor, type World } from "./world.ts";

/** What stood still, that he judged the set by. */
export type Means = "anchor" | "land" | "light" | "lead";

/** A stream as the master found it: when, and its set (m/s, as he judged it). */
export interface SetKnown { t: number; east: number; north: number; by: Means; /** The tide ran as hard then, by his tables, as this share of its hardest that tide. */ part: number }

export interface SetWatch {
  /** The look in hand: since when, by what, and what the water has carried her in it, with what he allowed (m). */
  look?: { since: number; by: Means; east: number; north: number; allowedEast: number; allowedNorth: number };
  known?: SetKnown;
  /** The last he found with the tide running hard: what he reckons the next by. */
  strong?: SetKnown;
  /** How far she lay from where he reckoned her at the last step (m): the measure of his error, kept to lay his course by it. */
  off?: Pt;
  /** He has said that she will not lie where she is hove to. */
  hoveTold?: true;
  /** Making for a place against it: the least she has lain from the place by his reckoning (m), when, and at the last step. */
  beat?: { order: number; least: number; at: number; last: number };
  /** He has said that she gains nothing against it. */
  stemTold?: true;
  /** And when (game time): the master offers to anchor for it then, and not all night (anchor-watch.ts). */
  stemAt?: number;
  /** The way it set when he first found it (deg true): that way it had been carrying her, unknown to him. */
  first?: number;
  /** Their light due and not seen: how far along the shore from the place she has been, by his reckoning (m; light-search.ts). */
  searched?: { lo: number; hi: number };
  /** Where the first lieutenant would look for it along the shore, as he last thought it out; null, nowhere, or she can stand closer in. */
  along?: { t: number; say: string | null };
  /** What he last told the captain: when, and the way it set (deg true). */
  told?: { t: number; toward: number };
}

/** A look lasts at least so long (s), and until the water has carried her so far beyond his allowance (m), or `MOST_LOOK`: ESTIMATES. */
const LOOKS: Record<Means, { s: number; m: number }> = {
  anchor: { s: 300, m: 0 }, land: { s: 600, m: 2 * CABLE }, light: { s: 600, m: 2 * CABLE }, lead: { s: 600, m: CABLE },
};
const MOST_LOOK = 1800;
/** How far out his judgement of its rate may be (a share), and of its set (deg), by each means: ESTIMATES. */
const OUT: Record<Means, { rate: number; deg: number }> = {
  anchor: { rate: 0.1, deg: 5 }, land: { rate: 0.2, deg: 10 }, light: { rate: 0.25, deg: 10 }, lead: { rate: 0.25, deg: 15 },
};
/** Less than this is not worth the captain's ear (kn): ESTIMATE. */
export const SET_WORTH_TELLING = 0.5;
/**
 * Found near slack water, a set tells little of the next tide, for the stream lags the rise and he does not know by how much:
 * a knot yet running as his tables have the tide all but made would be three on the ebb. Under this share of that tide's
 * hardest he reckons the next by what he found when it ran hard. ESTIMATE.
 */
const RUNS_HARD = 0.7;
/** Half a tide (s), over which he looks in his tables for its hardest. */
const HALF_TIDE = 6.2 * 3600;
/**
 * How long after the tide the stream runs, as he allows for one he has found (s). It may be anything from nothing to an hour
 * and a half, by the Pilot (dead-reckoning.ts, STREAM_LAGS), and he takes the middle of it. With none allowed, as it was, he had the stream turned an
 * hour before it did, on every such night, and was two miles and more out by eight o'clock; with this, half that (16 landings, 2026-12-28).
 */
const LATE = 2700;
/** Nor holds it as found for longer than this (s). */
const HOLDS = 3600;
/** With little way she lies over her lead (kn). */
const OVER_THE_LEAD = 1;

const rad = (d: number) => (d * Math.PI) / 180;
const toward = (c: Current) => norm360((Maths.atan2(c.east, c.north) * 180) / Math.PI);
const knots = (c: Current) => Maths.hypot(c.east, c.north) / KNOT;

/** Whether the master must find this coast's streams for himself: not with a pilot aboard, who tells him of them. */
export const findsTheSet = (world: World): boolean => !!world.coast?.streamsUncharted && !world.forecast && !world.pilot;

/** The heading (deg true) he gives her to go along `track` over the ground, the set he knows of allowed for at the way she has. */
export const headingFor = (world: World, track: number): number => headingToMake(track, ours(world).ship.u, setAllowed(world));

/** The stream the master allows for where he reckons her: as the pilot has it, if one is aboard; else the directions', or the one he has found, by his tables. */
export function setAllowed(world: World, t: number = world.t): Current {
  if (!world.coast) return { east: 0, north: 0 };
  if (world.pilot) return pilotSet(world, reckonedOf(world), t);
  if (!world.coast.streamsUncharted) return streamByDirections(world, reckonedOf(world), t);
  const k = world.tideSet?.known;
  if (!k) return { east: 0, north: 0 };
  // As he found it, for the hour after; then scaled by the tables, from the last he found with the tide running hard.
  const from = k.part >= RUNS_HARD ? k : world.tideSet?.strong;
  if (from !== k && t - k.t <= HOLDS) return { east: k.east, north: k.north };
  if (!from) return { east: 0, north: 0 };
  const at = reckonedOf(world), share = tideRun(world, at, t - LATE) / tideRun(world, at, from.t - LATE);
  return { east: from.east * share, north: from.north * share };
}

/** How hard the tide runs by his tables at a time, as a share of its hardest within half a tide either way. */
function partOf(world: World, t: number): number {
  const at = reckonedOf(world);
  t -= LATE;
  let most = 0;
  for (let s = -HALF_TIDE; s <= HALF_TIDE; s += 1200) most = Math.max(most, Math.abs(tideRun(world, at, t + s)));
  return most > 0 ? Math.abs(tideRun(world, at, t)) / most : 0;
}

/** What she has by her now that stands still, or null. */
function meansNow(world: World): Means | null {
  const me = ours(world);
  if (me.ship.aground) return null;
  const down = (me.anchors ?? []).find((a) => a.where === "down" && !a.lead);
  if (down) return down.bitten && !down.dragging ? "anchor" : null;
  const seen = world.landWatch?.lastSeen;
  if (seen !== undefined && world.t - seen <= LOOK_EVERY + 1) return "land";
  if ((world.lanterns ?? []).some((l) => l.watch?.at !== undefined && world.t - l.watch.at <= 660)) return "light";
  const cast = [...(me.casts ?? [])].reverse().find((c) => c.fathoms !== null);
  if (cast && world.t - cast.t <= 600 && Maths.hypot(me.ship.u, me.ship.v) < OVER_THE_LEAD * KNOT) return "lead";
  return null;
}

/** What he makes of a set (m/s): out by its means' share, in quarter knots and points. */
function judged(world: World, true_: Current, by: Means): Current {
  const rng = new Rng(seedFor(world.rng, `set:${by}:${Math.round(world.t)}`)), out = () => 2 * rng.next() - 1;
  const kn = Math.round(knots(true_) * (1 + OUT[by].rate * out()) * 4) / 4;
  const deg = Math.round((toward(true_) + OUT[by].deg * out()) / POINT) * POINT;
  return { east: kn * KNOT * Maths.sin(rad(deg)), north: kn * KNOT * Maths.cos(rad(deg)) };
}

/** After each step: he looks for a set by what stands still, allows for what he finds, and tells the captain of it once. */
export function watchTheSet(world: World, dt: number): GameEvent[] {
  // With a pilot aboard there is nothing to find; that she will not lie hove to in it, or gains nothing against it, he says himself.
  if (world.pilot && dt > 0) { const w = (world.tideSet ??= {}); return [...hoveToInIt(world, w), ...gainsNothing(world, w)]; }
  if (!findsTheSet(world) || dt <= 0) return [];
  const w = (world.tideSet ??= {}), by = meansNow(world), said = [...hoveToInIt(world, w), ...gainsNothing(world, w)];
  if (!by) { delete w.look; return said; }
  if (w.look?.by !== by) w.look = { since: world.t, by, east: 0, north: 0, allowedEast: 0, allowedNorth: 0 };
  const l = w.look!, s = streamAt(world, ours(world).ship), a = setAllowed(world);
  l.east += s.east * dt; l.north += s.north * dt;
  l.allowedEast += a.east * dt; l.allowedNorth += a.north * dt;
  const lasted = world.t - l.since;
  if (lasted < LOOKS[by].s || (lasted < MOST_LOOK && Maths.hypot(l.east - l.allowedEast, l.north - l.allowedNorth) < LOOKS[by].m)) return said;
  const found = judged(world, { east: l.east / lasted, north: l.north / lasted }, by);
  // What it carried her while he looked goes into the reckoning now; at anchor it carried her nowhere.
  if (by !== "anchor") shiftReckoned(world, found.east * lasted - l.allowedEast, found.north * lasted - l.allowedNorth);
  setLearned(world, l.since);
  const when = world.t - lasted / 2;
  w.known = { t: when, east: found.east, north: found.north, by, part: partOf(world, when) };
  if (w.known.part >= RUNS_HARD) w.strong = w.known;
  if (knots(found) >= SET_WORTH_TELLING) w.first ??= toward(found);
  delete w.look;
  return [...said, ...told(world, w, found, by)];
}

/** Somebody aboard knows how it sets: the master, having found it, or the pilot. */
export const knowsTheSet = (world: World): boolean => !!world.tideSet?.known || !!world.pilot;

/** Hove to by order in a stream he knows of that would carry her this far in the hour (kn), he says so, once a night. ESTIMATE. */
const CARRIES_HER = 0.75;
/** Whether a stream he knows of would carry her far enough in the hour to speak of it. */
export const carriesHer = (world: World): boolean => knowsTheSet(world) && knots(setAllowed(world)) >= CARRIES_HER;

function hoveToInIt(world: World, w: SetWatch): GameEvent[] {
  const v = ours(world);
  if (w.hoveTold || !(world.officers.hoveByOrder || world.pilot) || v.crew.manoeuvre?.kind !== "heave-to" || v.crew.moored || v.comingTo) return [];
  if (!carriesHer(world)) return [];
  // How it sets is the pilot's to say, where there is one, and what he will do about it the master's, as he does it (keep-off.ts).
  const a = setAllowed(world), kn = knots(a), keeps = world.pilot ? undefined : world.keepOff;
  w.hoveTold = true;
  if (keeps) keeps.told = true;
  return [{ t: world.t, type: "SetHoveTo", significance: 1, data: { kn, toward: toward(a), ...(keeps ? { off: keeps.spec.name } : {}) } }];
}

/** Making for a place against such a stream, no nearer by this much (m) in this long (s), a beat out and back: she gains nothing. ESTIMATES. */
const GAIN = 2 * CABLE, NO_GAIN = 2400;
/** A reckoning mended by a fix moves this far at once (m): her least is moved with it. */
const MENDED = 100;
/** She beats to and fro and comes no nearer: he says so, once a night, and what would serve (the demo's night, seed 6: two hours of it, and not a word). */
function gainsNothing(world: World, w: SetWatch): GameEvent[] {
  const v = ours(world), o = v.order, spec = o?.status === "active" ? o.spec : null, place = spec?.kind === "make-for" ? orderedPlace(world, spec.target) : null;
  if (w.stemTold || !knowsTheSet(world) || !place || v.crew.moored) { delete w.beat; return []; }
  const r = reckonedOf(world), a = setAllowed(world), to = { x: place.x - r.x, y: place.y - r.y }, far = Maths.hypot(to.x, to.y);
  const against = -(a.east * to.x + a.north * to.y) / Math.max(1, far) / KNOT > 0 && knots(a) >= CARRIES_HER;
  if (!against || w.beat?.order !== o!.id) { w.beat = { order: o!.id, least: far, at: world.t, last: far }; return []; }
  const b = w.beat;
  if (Math.abs(far - b.last) > MENDED) b.least += far - b.last;
  b.last = far;
  if (far < b.least - GAIN) { b.least = far; b.at = world.t; }
  if (world.t - b.at < NO_GAIN) return [];
  return stemsUs(world);
}

/** A stream this much against her on the way (kn), and this far still to go (m), more sail is worth asking for. ESTIMATES. */
const AGAINST = 0.5, FAR_TO_GO = NAUTICAL_MILE;
/** She stems it if she makes this much (kn) more toward the place than it sets her from it. ESTIMATE. */
const HOLDS_MARGIN = 0.25;
/** Making for a place, or being worked back to it, with a stream he knows of setting her from where she would be. */
export function streamAgainst(world: World): { stems: (kn: number) => boolean } | null {
  const v = ours(world), o = v.order, end = v.crew.route?.legs.at(-1);
  if (!((o?.status === "active" && o.spec.kind === "make-for") || world.keepOff?.board) || !end || !("point" in end) || !carriesHer(world)) return null;
  const r = reckonedOf(world), a = setAllowed(world), dx = end.point.x - r.x, dy = end.point.y - r.y, far = Maths.hypot(dx, dy);
  const against = -(a.east * dx + a.north * dy) / far / KNOT;
  if (far <= FAR_TO_GO || against < AGAINST) return null;
  // What she makes toward it at a speed through the water: all of it on a course she can lie, on a beat what she makes good.
  const off = Math.abs(norm180((Maths.atan2(dx, dy) * 180) / Math.PI - world.wind.meanDir)), { madeGoodTwa } = v.crew.weatherliness;
  const share = off < madeGoodTwa ? Maths.cos(rad(madeGoodTwa)) / Maths.cos(rad(off)) : 1;
  return { stems: (kn) => kn * share > against + HOLDS_MARGIN };
}

/** He says, once a night, that he can do nothing against it, and what would serve: more sail, or the turn of it. `keep`: the place he cannot keep her off (keep-off.ts). */
export function stemsUs(world: World, data: { keep?: string } = {}): GameEvent[] {
  const v = ours(world);
  Object.assign((world.tideSet ??= {}), { stemTold: true, stemAt: world.t });
  const plans = recommendSail(world), now = plans.plans.find((p) => p.preset === presetSet(v.ship, v.cls)), best = plans.plans.find((p) => p.preset === plans.preset);
  return [{ t: world.t, type: "SetStemsUs", significance: 1, data: { ...data, turns: tideRun(world, reckonedOf(world)) >= 0 ? "high" : "low", ...(now && best && best.area > now.area ? { more: true } : {}) } }];
}

/** Told once when it is worth it, and once more when it has turned. */
function told(world: World, w: SetWatch, found: Current, by: Means): GameEvent[] {
  const kn = knots(found), deg = toward(found);
  if (kn < SET_WORTH_TELLING) return [];
  const turned = !!w.told && Maths.cos(rad(deg - w.told.toward)) < 0;
  if (w.told && !turned) return [];
  w.told = { t: world.t, toward: deg };
  return [{ t: world.t, type: "SetNoticed", significance: 1, data: { kn, toward: deg, by, ...(turned ? { turned: true } : {}) } }];
}

/** How far she lies from where he reckons her (m): his error, which his way is laid out by. */
const outNow = (world: World): Pt => { const me = ours(world).ship, r = reckonedOf(world); return { x: me.x - r.x, y: me.y - r.y }; };

/**
 * His way to a place is laid by his reckoning as it stands now: what it is out by is noted, so that `layByReckoning` moves the way only by what changes
 * after. A level puts his reckoning out as it opens, after the last step: noted a step late, the whole of it was put on the first way he laid a second time.
 */
export function wayLaid(world: World): void {
  if (world.tideSet) world.tideSet.off = outNow(world);
}

/**
 * Each step, while he makes for a place in the orders on such a coast. The place lies where he reckons it to, so a set he
 * does not know carries the water he steers for along with her, and a fix that mends his reckoning mends his course: the
 * route, laid when the order was given, is kept to his reckoning. And the stream he has found he allows for: he keeps the
 * place on its bearing and lays her head up into it. Not in a chase, for she he chases is set too.
 */
export function layByReckoning(world: World): void {
  const me = ours(world), spec = me.order?.status === "active" ? me.order.spec : null, w = (world.tideSet ??= {});
  const off = outNow(world), dx = off.x - (w.off?.x ?? off.x), dy = off.y - (w.off?.y ?? off.y);
  w.off = off;
  delete me.crew.allowFor;
  if (spec?.kind !== "make-for" || !orderedPlace(world, spec.target)) return;
  const by = (p: Pt): Pt => ({ x: p.x + dx, y: p.y + dy }), route = me.crew.route;
  if (route && (dx || dy)) {
    route.legs = route.legs.map((l) => (l.kind === "reach" ? { ...l, point: by(l.point), ...(l.from ? { from: by(l.from) } : {}) } : l));
    if (me.order!.end) me.order!.end = by(me.order!.end);
  }
  if (knowsTheSet(world)) me.crew.allowFor = setAllowed(world);
}

/** "about half a knot", "near a knot", "over a knot": a rate as he would say it, from the quarter knot. */
export function rateWords(kn: number): string {
  const q = Math.round(kn * 4), whole = Math.floor(q / 4), part = q % 4;
  if (part === 3) return `near ${knotsWords(whole + 1).replace(/^one knot$/, "a knot")}`;
  return `${part === 1 && whole ? `over ${knotsWords(whole)}` : `about ${knotsWords(q / 4)}`}`.replace("one knot", "a knot").replace(/one and (.*) knots$/, "a knot and $1");
}

/** "to the eastward": the eight points a stream is spoken of by. */
export const setTowards = (deg: number): string => `to the ${compassWords(Math.round(norm360(deg) / 45) * 45)}ward`;

/** "How is the tide setting?" on a coast whose streams no directions give: what he has found, and how it should go on; or that he cannot say. */
export function tideSetAnswer(world: World): string {
  const k = world.tideSet?.known;
  if (!k) return "The directions say nothing of how it sets along this shore, sir, and I can't say myself till I've something that stands still to judge it by: the land, or the lead, or our own anchor.";
  const now = setAllowed(world), kn = knots(now), turns = tideRun(world, reckonedOf(world)) >= 0 ? "high" : "low";
  if (kn < 0.25) return "It's near slack, sir, by what I've seen of it.";
  return `By what I've seen of it, it sets ${setTowards(toward(now))}, sir, ${rateWords(kn)}. It should turn at ${turns} water, or somewhat after.`;
}

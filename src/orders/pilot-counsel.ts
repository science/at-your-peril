/**
 * What the pilot says of his own accord (T219; the user, 2026-12-25: "he will notice if we off course or too close to land in
 * useful ways"), as findings raised by the officers who notice (officers.ts), so that their rules keep him from nagging:
 * each matter is said once while it stands. They are remarks, with nothing to answer: he advises, and the captain orders.
 *
 * - `pilot-chart`: that he has pencilled what he knows on the chart, once.
 * - `pilots-ground`: she draws near ground he has pencilled, long before it is a danger.
 * - `set-off-course`: the stream sets her a point and more off the course the captain steers, and what to steer to make it good.
 * - `tide-against`: the stream is about to turn against her as she makes for a place; or the top of the tide is coming, with
 *   people still to be landed or taken off, and the beach about to grow.
 *
 * Shoal water on the bow, her setting down on the land, and the water about to leave her are the master's findings
 * (pilotage.ts), spoken by the pilot when he is aboard: one voice for one matter (`PILOTS_MATTERS`, findings.ts). So too that
 * she will not lie hove to in the stream, or gains nothing against it (tide-set.ts).
 *
 * He judges all of it from where the master reckons her, as the captain would see it on the chart, and never from the truth.
 * The figures marked ESTIMATE are decided here.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360, POINT } from "../core/angles.ts";
import { headingToMake } from "../core/relative.ts";
import { nearestOnSegment } from "../core/shapes.ts";
import { CABLE, KNOT, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { waterEdge } from "../coast/beach.ts";
import { tideHeight, worldPoint } from "../coast/coast.ts";
import type { PilotNote } from "../coast/pilot-notes.ts";
import type { Current } from "../sea/effects.ts";
import { channelChecks, channelStage } from "./channel.ts";
import { bringingUpOutside, meansToLieOut } from "./channel-lie-outside.ts";
import { doubtMargin, doubtOf, reckonedOf } from "./dead-reckoning.ts";
import { noticed } from "./findings.ts";
import { friendsGone } from "./lanterns.ts";
import { orderedPlace } from "./level-orders.ts";
import { pilotSet } from "./pilot-aboard.ts";
import { masterTides } from "./pilotage.ts";
import type { Seen } from "./officers.ts";
import { nightsWork } from "./surf-counsel.ts";
import { ours, type World } from "./world.ts";

type Pt = { x: number; y: number };

/** How often he looks (s). */
const LOOK = 10;
/** He speaks of ground he has pencilled when she is within this of it (m), and half the doubt of her place more. ESTIMATE. */
const NEAR_GROUND = 4 * CABLE;
/** Less than this toward it (m/s) and she is not closing it. */
const CLOSING = 0.25 * KNOT;
/** A stream under this (kn) is no matter to the course (ESTIMATE; the master's own figure, tide-set.ts). */
const SET_LEAST = 0.5;
/** The course made good this far off the one steered (deg), he says so. ESTIMATE. */
const OFF_COURSE = POINT;
/** He looks this far ahead for the stream's turning (s), and speaks when it is this near. ESTIMATES. */
const TURN_WITHIN = 2400, TURN_STEP = 300;
/** The top of the tide this near (s), and she this near the beach (m), he speaks of the sand. ESTIMATES. */
const TOP_WITHIN = 2700, OFF_THE_BEACH = 3 * NAUTICAL_MILE;
/** He gives the sand laid bare in this long after high water (s): the council's figures, "by nine it is a hundred". */
const SAND_IN = 3 * 3600;
/** Less sand than this in the time (m) is not worth his breath. */
const SAND_LEAST = 80;
const FATHOM = 1.8288;

const rate = (c: Current) => Maths.hypot(c.east, c.north) / KNOT;
const towards = (c: Current) => norm360((Maths.atan2(c.east, c.north) * 180) / Math.PI);
const along = (c: Current, deg: number) => (c.east * Maths.sin((deg * Math.PI) / 180) + c.north * Maths.cos((deg * Math.PI) / 180)) / KNOT;

/** The nearest point of one of his notes to a point (world's plane). */
export function nearestOf(world: World, n: PilotNote, p: Pt): Pt {
  const [a, b] = n.at.map((q) => worldPoint(world, q));
  return b ? nearestOnSegment(p, a!, b) : a!;
}

function chartPencilled(world: World): Seen | null {
  const notes = world.pilot!.notes;
  if (!notes.length || world.pilot!.charted) return null;
  const count = (k: PilotNote["kind"]) => String(notes.filter((n) => n.kind === k).length);
  return noticed("pilot-chart", { grace: 60, matter: "his notes", proposal: null, facts: { cove: notes.some((n) => n.kind === "ledge") ? "yes" : "no", mended: world.coast!.pencilled ? "yes" : "no", put: count("rock"), gone: count("no-rock") } });
}

/** Ground he has pencilled that she is closing: the nearest, by the reckoning. */
function nearHisGround(world: World): Seen | null {
  const v = ours(world), at = reckonedOf(world), s = v.ship, set = pilotSet(world, at), h = (s.heading * Math.PI) / 180;
  if (v.crew.moored) return null;
  const over = { x: s.u * Maths.sin(h) + s.v * Maths.cos(h) + set.east, y: s.u * Maths.cos(h) - s.v * Maths.sin(h) + set.north };
  let best: { n: PilotNote; d: number; to: Pt } | null = null;
  for (const n of world.pilot!.notes) {
    if (n.least === undefined) continue;
    const to = nearestOf(world, n, at), d = Maths.hypot(to.x - at.x, to.y - at.y);
    if (d > NEAR_GROUND + doubtMargin(world) || (best && d >= best.d)) continue;
    if (d > CABLE && (over.x * (to.x - at.x) + over.y * (to.y - at.y)) / d < CLOSING) continue;
    best = { n, d, to };
  }
  if (!best) return null;
  const { n, d, to } = best, covered = -(n.least ?? 0) < tideHeight(world, world.t, to);
  return noticed("pilots-ground", {
    grace: 0, matter: n.id, proposal: null,
    facts: { name: n.name, kind: n.kind, nm: (d / NAUTICAL_MILE).toFixed(2), bearing: String(Math.round(norm360((Maths.atan2(to.x - at.x, to.y - at.y) * 180) / Math.PI))), fathoms: String(Math.round(((n.least ?? 0) / FATHOM) * 4) / 4), covered: covered ? "yes" : "no" },
  });
}

/** The set as it takes her off the course the captain steers. */
function setOff(world: World): Seen | null {
  const v = ours(world), set = pilotSet(world, reckonedOf(world)), kn = rate(set);
  if (v.crew.moored || v.comingTo || kn < SET_LEAST) return null;
  const facts = { kn: String(Math.round(kn * 4) / 4), toward: String(Math.round(towards(set))) }, tide = along(set, 90) >= 0 ? "east" : "west";
  // The captain's own course by compass: making for a place the master lays her up into the stream himself.
  const helm = v.crew.helm.order, spec = v.order?.status === "active" ? v.order.spec : null;
  if (helm.kind !== "course" || v.crew.route || (v.crew.manoeuvre && !v.crew.manoeuvre.done) || (spec && spec.kind !== "steer")) return null;
  const u = v.ship.u;
  if (u < KNOT) return null;
  const h = (helm.heading * Math.PI) / 180, good = towards({ east: u * Maths.sin(h) + set.east, north: u * Maths.cos(h) + set.north });
  if (Math.abs(norm180(good - helm.heading)) < OFF_COURSE) return null;
  // Laid into it for his channel, by the captain or the master: she goes down the line, which is what he would have.
  if (world.channel && Math.abs(norm180(good - world.channel.line)) < OFF_COURSE) return null;
  // The stream across her course faster than she goes, no heading makes it good.
  const steer = Math.abs(set.east * Maths.cos(h) - set.north * Maths.sin(h)) >= u ? null : headingToMake(helm.heading, u, set);
  const wind = world.wind.meanDir + world.wind.veer, lies = steer !== null && Math.abs(norm180(wind - steer)) >= v.crew.weatherliness.closeHauledTwa;
  return noticed("set-off-course", { grace: 60, matter: `${Math.round(helm.heading)}|${tide}`, proposal: null, facts: { ...facts, course: String(Math.round(helm.heading)), good: String(Math.round(good)), ...(lies ? { steer: String(Math.round(steer!)) } : {}) } });
}

/** The stream turning against her before she can be where she is making for. */
function turningAgainst(world: World): Seen | null {
  const v = ours(world), spec = v.order?.status === "active" ? v.order.spec : null, place = spec?.kind === "make-for" ? orderedPlace(world, spec.target) : null;
  if (!place) return null;
  const at = reckonedOf(world), to = norm360((Maths.atan2(place.x - at.x, place.y - at.y) * 180) / Math.PI), far = Maths.hypot(place.x - at.x, place.y - at.y);
  const way = Math.max(1, toKnots(v.ship.u) + along(pilotSet(world, at), to)) * KNOT;
  if (along(pilotSet(world, at), to) < -SET_LEAST / 2) return null; // against her already
  for (let s = TURN_STEP; s <= TURN_WITHIN && s < far / way; s += TURN_STEP) {
    if (along(pilotSet(world, at, world.t + s), to) > -SET_LEAST / 2) continue;
    // At its strength in the hours after.
    const full = [1, 2, 3].map((k) => pilotSet(world, at, world.t + s + k * 3600)).sort((a, b) => along(a, to) - along(b, to))[0]!;
    if (along(full, to) > -SET_LEAST) return null;
    return noticed("tide-against", { grace: 0, matter: `${place.id}|${along(full, 90) >= 0 ? "east" : "west"}`, proposal: null, facts: { seconds: String(s), place: place.name, kn: String(Math.round(rate(full) * 4) / 4), toward: String(Math.round(towards(full))), pull: String(Math.round(far / way)) } });
  }
  return null;
}

/** The top of the tide near, and people still to be put on the beach or taken off it. */
function beachGrowing(world: World): Seen | null {
  const work = nightsWork(world), place = work && world.shorePlaces?.find((p) => p.id === work.place), tides = masterTides(world);
  if (friendsGone(world)) return null; // nobody is there to be put in to: "I'd put them in before the most of it goes" was said at a quarter to five of the men gone at half past seven (2026-12-30)
  if (!work || !place || !tides || tides.high - world.t > TOP_WITHIN || tides.high > tides.low) return null;
  const at = reckonedOf(world);
  if (Maths.hypot(place.x - at.x, place.y - at.y) > OFF_THE_BEACH) return null;
  const a = ((place.seaward ?? 0) * Math.PI) / 180, sea = { x: place.x + 2500 * Maths.sin(a), y: place.y + 2500 * Maths.cos(a) };
  const top = waterEdge(world, sea, place, tides.high) ?? place, later = waterEdge(world, sea, place, tides.high + SAND_IN);
  const sand = later ? Maths.hypot(later.x - top.x, later.y - top.y) : 0;
  if (sand < SAND_LEAST) return null;
  return noticed("tide-against", { grace: 0, matter: "the beach", proposal: null, facts: { sand: String(Math.round(sand / FATHOM / 10) * 10), high: String(Math.round(tides.high)), by: String(Math.round(tides.high + SAND_IN)), off: work.how === "take-off" ? "yes" : "no" } });
}

/** All he would say now, our ship afloat on his coast. */
export function pilotChecks(world: World): Seen[] {
  const p = world.pilot;
  if (!p || !world.coast || ours(world).ship.aground) return [];
  if (p.seen && world.t - p.seen.at < LOOK) return p.seen.found;
  // Shoal water on the bow, or the land under her lee, is said by itself: not the same ground twice over.
  const danger = ours(world).pilotSeen?.seen.some((f) => f.kind === "shoal-water" || f.kind === "setting-down");
  const stageIn = channelStage(world) === "line" || channelStage(world) === "pool"; // on the line the marks say it better
  const found = [chartPencilled(world), danger ? null : nearHisGround(world), stageIn ? null : setOff(world), turningAgainst(world) ?? beachGrowing(world),
    // Not on a night when she cannot be taken in: he would have her stand in for the bar, or off from it (the-night-joined.md, J1).
    // Nor of the marks or the bar to a captain who lies outside by his own word, or is being brought to an anchor there; nor whether to weigh, with the first lieutenant's question open.
    ...channelChecks(world).filter((f) => !(meansToLieOut(world) || bringingUpOutside(world)) && (f.kind !== "bar-water" || world.officers.inquiry?.kind !== "lie-outside"))].filter((f): f is Seen => f !== null);
  p.seen = { at: world.t, found };
  return found;
}

/** What "what does the pilot say?" is answered from: each thing he knows now. Null with no pilot. */
export interface PilotNow {
  place?: { name: string; bearing: number; nm: number };
  doubt: number;
  set: { kn: number; toward: number; turns?: number };
  ground?: { name: string; bearing: number; nm: number };
}

/** How far ahead he can say when the stream will turn (s): a tide and a little. */
const TURNS_IN = 7 * 3600;

export function pilotNow(world: World): PilotNow | null {
  const p = world.pilot;
  if (!p) return null;
  const at = reckonedOf(world), bear = (q: Pt) => ({ bearing: norm360((Maths.atan2(q.x - at.x, q.y - at.y) * 180) / Math.PI), nm: Maths.hypot(q.x - at.x, q.y - at.y) / NAUTICAL_MILE });
  const place = world.shorePlaces?.[0] ?? world.levelOrders?.places?.[0], set = pilotSet(world, at), way = towards(set);
  let turns: number | undefined;
  for (let s = 600; s <= TURNS_IN && turns === undefined; s += 600) if (along(pilotSet(world, at, world.t + s), way) < 0) turns = world.t + s;
  const near = p.notes.filter((n) => n.least !== undefined).map((n) => ({ name: n.name, ...bear(nearestOf(world, n, at)) })).sort((a, b) => a.nm - b.nm)[0];
  return {
    ...(place ? { place: { name: place.name, ...bear(place) } } : {}), doubt: doubtOf(world),
    set: { kn: rate(set), toward: way, ...(turns !== undefined ? { turns } : {}) },
    ...(near && near.nm <= 2 ? { ground: near } : {}),
  };
}

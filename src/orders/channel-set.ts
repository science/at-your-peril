/**
 * Lying hove to off the pilot's entry, she is set to leeward of it (T267; docs/design/the-pilots-channel.md, "She will not lie there"). The user, 2026-12-28, hove to at ten past three
 * with the water half an hour off: in forty minutes the flood and the wind had her half a mile to the eastward, where she could no longer fetch the entry, and nobody aboard had said so.
 *
 * The master speaks of it, by his reckoning, the stream as the pilot has told him of it, and her drift by the log line; not by where she truly is:
 * - `sets`, the first time while she can still fetch the entry on one board, in good time: he would fill, and stand off on the tack that wins to windward, till the pilot calls her in;
 * - `sets` again, once she cannot fetch it (a level worse): how long the beat is, and how long there is to begin it in. He would make for the entry;
 * - `late`: she can no longer be at the entry in time to be taken in by the light. The boats must do it, and he would anchor her outside.
 * It is the pilot's call to go in as well (`bar-water`), so he does not speak within a few minutes of that. The figures marked ESTIMATE are decided here.
 */
import * as Maths from "../core/maths.ts";
import { byTheLine } from "../coast/pilots-bay.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import { fetches, IN_HAND_BEATING, IN_HAND_FOR_IT, inFor, marksSeen, marksUntil, calledFrom, outsideTheBar, channelStage, sailsSet, standsOut, timeTo, toTheBar, barWater, POOL_TAKES } from "./channel.ts";
import { ENTRY, entryUnlaid } from "./channel-entry.ts";
import { bringingUpOutside, meansToLieOut } from "./channel-lie-outside.ts";
import { driftByLog, reckonedOf } from "./dead-reckoning.ts";
import { noticed } from "./findings.ts";
import { letsHerLie } from "./keep-off.ts";
import { orderedPlace } from "./level-orders.ts";
import type { Seen } from "./officers.ts";
import { pilotSet } from "./pilot-aboard.ts";
import { sweepsOut } from "./sweeps.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** He looks this far ahead (s): told then, the captain has some minutes to look about him before it costs him a second board. ESTIMATE. */
const AHEAD = 480;
/** Less than this across the line (kn) is not worth the captain's ear. ESTIMATE. */
const SETS_HER = 0.4;
/** The pilot's call so near (s), standing off would only be to be put about again: he would make for the entry at once. ESTIMATE. */
const CALLED_SOON = 300;
/** So long after the pilot's own question (s) he does not put another of the same thing. ESTIMATE. */
const PILOT_SPOKE = 300;
/** Lying with no sail on her, she has less way than this (kn). */
const NO_WAY = 1;

/** She lies to off the entry, waiting: hove to, or under no canvas with little way. */
function liesTo(world: World): boolean {
  const v = ours(world), m = v.crew.manoeuvre;
  if (v.crew.moored || v.ship.aground || v.comingTo || (m && !m.done)) return false;
  return m?.kind === "heave-to" || (!sailsSet(v) && !sweepsOut(v) && v.ship.u < NO_WAY * KNOT);
}

/** What carries her as she lies (m/s): the stream as the pilot has it, and her drift as the log line shows it. */
function carried(world: World): { east: number; north: number } {
  const s = pilotSet(world, reckonedOf(world)), d = driftByLog(world);
  return { east: s.east + d.east, north: s.north + d.north };
}

export interface SetOff {
  how: "sets" | "gone" | "late";
  /** The way she is carried (deg true) and how fast (kn). */
  toward: number; kn: number;
  /** In how long (s) she will not fetch the entry on one board; nothing, once she does not. */
  fetchesFor: number;
  /** How long she would be in coming to the entry from here (s); Infinity, not at all. */
  back: number;
  /** How long he may yet put it off (s): each minute she lies is a minute gone and another to win back. */
  within: number;
  proposal: OrderSpec;
}

/** Whether she lies off the entry, to be taken in by it yet, and is carried to leeward of the line; the way she goes, or null. */
export function setWhileLying(world: World): { toward: number; kn: number; east: number; north: number } | null {
  const c = world.channel;
  if (!c || c.over || !world.pilot || !liesTo(world) || channelStage(world) !== "offing" || !outsideTheBar(world) || entryUnlaid(world) || !marksSeen(world) || !inFor(world)) return null;
  if (meansToLieOut(world) || bringingUpOutside(world) || ours(world).boats.work || letsHerLie(world)) return null;
  const at = reckonedOf(world), d = carried(world), wind = ((world.wind.meanDir + 180) * Math.PI) / 180;
  const across = (p: { east: number; north: number }) => byTheLine({ x: at.x + p.east, y: at.y + p.north }).off - byTheLine(at).off;
  const lee = Math.sign(across({ east: Maths.sin(wind), north: Maths.cos(wind) }));
  if (across(d) * lee < SETS_HER * KNOT) return null;
  return { toward: norm360((Maths.atan2(d.east, d.north) * 180) / Math.PI), kn: Maths.hypot(d.east, d.north) / KNOT, east: d.east, north: d.north };
}

/** What he makes of it: null while she may lie where she is for some while yet. */
export function setToLeeward(world: World): SetOff | null {
  const d = setWhileLying(world);
  if (!d) return null;
  const entry = orderedPlace(world, ENTRY)!, one = fetches(world, entry), at = reckonedOf(world);
  // Not to be fetched on one board with enough in hand, it is two that he counts.
  const back = timeTo(world, entry, !one && fetches(world, entry, at, IN_HAND_BEATING) ? IN_HAND_FOR_IT : IN_HAND_BEATING), spare = marksUntil(world) - POOL_TAKES - world.t - back;
  const base = { toward: d.toward, kn: d.kn, back, within: Math.max(0, spare / 2) };
  if (spare < 0) return { ...base, how: "late", fetchesFor: 0, proposal: { kind: "anchor", deck: { kind: "anchor", what: "come-to", outside: true } } };
  const goIn: OrderSpec = { kind: "make-for", target: ENTRY, name: entry.name };
  if (!one) return { ...base, how: "gone", fetchesFor: 0, proposal: goIn };
  for (let s = 60; s <= AHEAD; s += 60) {
    if (fetches(world, entry, { x: at.x + d.east * s, y: at.y + d.north * s })) continue;
    const bar = barWater(world), soon = !bar || world.t >= calledFrom(world, bar, entry) - CALLED_SOON;
    return { ...base, how: "sets", fetchesFor: s, proposal: soon ? goIn : { kind: "full-and-by", tack: standsOut(world) } };
  }
  return null;
}

/**
 * What a yes to standing off is: hove to on the other tack she has no way on her to stay with, and wearing round she lost a cable and more to leeward (T267, his own run: 232 m to 473).
 * So she is filled on the tack she lies on, and put about when she has gathered way.
 */
export function standOffOrders(world: World, spec: OrderSpec): OrderSpec[] {
  const v = ours(world), lies = norm180(world.wind.meanDir + world.wind.veer - v.ship.heading) >= 0 ? "starboard" : "larboard";
  return spec.kind === "full-and-by" && v.crew.manoeuvre?.kind === "heave-to" && spec.tack !== lies ? [{ kind: "full-and-by", tack: lies }, spec] : [spec];
}

/** Under way, and so far off that she cannot be at the entry before the marks are gone: `bare`, though all goes well with her, for one who is making for it already. */
export function tooFarForLight(world: World, bare = false): boolean {
  const entry = orderedPlace(world, ENTRY);
  return !!entry && marksSeen(world) && marksUntil(world) - world.t < timeTo(world, entry, bare ? 0 : fetches(world, entry) ? IN_HAND_FOR_IT : IN_HAND_BEATING);
}

/** The master's word of it. */
export function setChecks(world: World): Seen[] {
  const m = world.officers.memory["bar-water|open"];
  if (!world.channel || (m && world.t - m.at < PILOT_SPOKE)) return [];
  const s = setToLeeward(world);
  if (!s) return [];
  const facts: Record<string, string> = {
    how: s.how, toward: String(Math.round(s.toward)), kn: String(Math.round(s.kn * 4) / 4), within: String(Math.floor(s.within / 60)),
    ...(s.fetchesFor ? { fetches: String(s.fetchesFor / 60) } : {}), ...(s.back < Infinity ? { back: String(Math.ceil(s.back / 60)) } : {}),
    ...(s.proposal.kind === "full-and-by" && s.proposal.tack ? { tack: s.proposal.tack } : {}),
  };
  return [noticed("set-to-leeward", { grace: 60, matter: s.how === "late" ? "late" : "sets", level: s.how === "gone" ? 1 : 0, facts, proposal: s.proposal })];
}

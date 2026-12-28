/**
 * The pilot's channel (docs/design/the-pilots-channel.md, PC2; `World.channel`, set by the level `pilots-channel` alone): the
 * stages of the evening, the hours there is water on the bar, and what the pilot says in it. He goes by the marks as he sees
 * them from the deck, so here, and only here, he knows where she is by the truth and not by the reckoning; and in the dark,
 * when they cannot be seen, he says nothing of the line.
 *
 * In his own channel the chart's shoals are no news to him: shoal water on the bow, and her setting down on it, are not said
 * while she is in it or standing for it with water on the bar. What he says in their place:
 * - `off-the-line`: the marks have opened, and which way to go to close them. He leaves the captain to see it first;
 * - `pool-near`: she nears the pool with sail still on her, and would part her cable or run through it;
 * - `bar-water`: she stands for the bar before there is water on it, or lies off when it is time to go in, or lies inside with the water going.
 * The figures marked ESTIMATE are decided here.
 */
import { angleBetween, byTheLine, onTheLine, PILOTS_POOL, type Landmark } from "../coast/pilots-bay.ts";
import { aboutWords } from "../core/words.ts";
import { tideHeight } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { orderedPlace } from "./level-orders.ts";
import { ENTRY, entryUnlaid } from "./channel-entry.ts";
import { isSet } from "../ship/ship.ts";
import { onDeck } from "./cabin.ts";
import { lightNow, momentOf } from "./clarity.ts";
import { luxAt } from "../weather/light.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { draughtOf } from "./lighten.ts";
import type { Sights } from "./marks.ts";
import type { DeckIntent } from "./directive.ts";
import { noticed, ofKind, type FindingKind } from "./findings.ts";
import type { Seen } from "./officers.ts";
import { boatName } from "./boats.ts";
import { sweepsOut } from "./sweeps.ts";
import { tackleOf } from "./anchors.ts";
import { beatTo } from "../core/beating.ts";
import { headingToMake } from "../core/relative.ts";
import { tableSpeed } from "./objectives.ts";
import { pilotSet } from "./pilot-aboard.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { ours, type Vessel, type World } from "./world.ts";

export interface Channel {
  /** The line in (deg true). */
  line: number;
  marks: readonly Landmark[];
  bar: { dries: number; along: number };
  /** What the captain has measured of the marks (marks.ts). */
  sights?: Sights;
  /** He has asked whether to let go the anchor short of the pool: not asked again. */
  shortAsked?: true;
  /** When the pilot last found that she could not win back to the line before the sand: it is not taken back in a moment (backToLine). */
  tooLate?: number;
  /** The course (deg) the pilot has given since the marks went with the light. */
  dark?: number;
  /** He has given another since. */
  darkAgain?: true;
  /** Where the pilot last had her by the marks, in the channel (m along the line and to the east of it). */
  lastSeen?: { along: number; off: number };
  /** The master has asked whether to pull her to the line before sail is set (to-the-line.ts): not again tonight. */
  lineAsked?: true;
  /** The clock has not run yet: the captain is over his chart, before she sails (channel-plan.ts). */
  planning?: true;
  /** The master has shown how the entry is laid off: the first lieutenant does not send him to be shown again. */
  shown?: true;
  /** The line in has been ruled by the master (channel-entry.ts); a captain at the page rules it for himself, and the page knows it. */
  lineRuled?: true;
  /** The jolly boat, once she has been sent (channel-lead.ts). */
  guide?: Guide;
}

/** The jolly boat with the pilot and a dark lantern: what she is about, where she is (m), when she is lowered (game time), and a hail made and not yet answered. */
export interface Guide {
  stage: "alongside" | "lowering" | "going" | "lying" | "leading" | "coming";
  want: "lie" | "lead";
  x: number;
  y: number;
  ready?: number;
  waits?: true;
}

export type ChannelStage = "offing" | "line" | "pool";

/** This far to seaward of the pool (m) she is out, and clear of the sands. */
export const OUT = -2100;
/** She is on the line's ground from here to seaward of the bar to the head of the pool (m along it), so far to either side (m). */
const MOUTH = -1950, POOL_FROM = -170, HEAD = 300, WIDE = 150;
/** Standing for it, from this far out (m). */
const APPROACH = -3000;
/**
 * The marks open by so much ground (m), he speaks of it: sooner to the east, the lee bank, that she does not come off, and later to the west, from which the wind
 * blows her clear (the user, 2026-12-27). ESTIMATES: about half the water she has on each side at half past four.
 */
const OPEN = { east: 22, west: 34 };
/** So far to the west of the line (m) is the side to be on. ESTIMATE. */
const WEST_SIDE = [4, OPEN.west] as const;
export function onWestSide(world: World): boolean {
  const { along, off } = byTheLine(ours(world).ship);
  return !!world.channel && along >= MOUTH && -off >= WEST_SIDE[0] && -off < WEST_SIDE[1];
}
/** She is so far off the line that he speaks of it: what the master says of the marks agrees with him (marks.ts). */
export function opened(world: World): boolean {
  const { along, off } = byTheLine(ours(world).ship);
  return !!world.channel && along >= MOUTH && (off >= OPEN.east || -off >= OPEN.west);
}
/** So far off it (m), the sand is close, and he speaks again though he has spoken of the marks. ESTIMATE, with `FLOATS` at the bar. */
const SAND_BY = 55;
/** Water on the bar so soon (s), he would not have her fill and stand off from it, if she will be so long (s) drifting on to the sand after that. ESTIMATES. */
const SOON = 600, TO_GATHER_WAY = 60;
/** She drifts by the entry, with the water due before there is any harm in it. The pilot has told him to take the way off her. */
export function waterSoon(world: World, ashoreIn: number): boolean {
  const bar = world.channel ? barWater(world) : null, wait = bar ? bar.from - world.t : 0;
  return wait > 0 && wait <= SOON && channelStage(world) === "offing" && marksSeen(world) && ashoreIn > wait + TO_GATHER_WAY;
}
/** Standing out over the sands' edge, her head within so much of the way out (deg), and so near the line (m). ESTIMATES. */
const OUTWARD = 60, EDGE = 900;
/** She is standing out from the sands, the water deepening before her: ground that dries is no news if it floats her now (the second newcomer: asked to heave to on it). */
export function standsOutOver(world: World): boolean {
  const c = world.channel, me = ours(world).ship, { along, off } = byTheLine(me);
  return !!c && along >= APPROACH && along <= HEAD && Math.abs(off) <= EDGE && Math.abs(norm180(me.heading - c.line - 180)) < OUTWARD;
}

/**
 * The pool so near (m), and so much way on her (m/s): she would run through it. ESTIMATES: four cables, three and a half knots. More than the master's three, from which she
 * brings up well enough: told at three to have the sail off her, she drifted short of the pool till the light went (a newcomer's play, 2026-12-28).
 */
const POOL_NEAR = 750, TOO_MUCH_WAY = 1.8;
/** The less way she has, the nearer (s of her way): told at four cables with three knots and a half on, she died at the foot of the pool. ESTIMATE, by five evenings (2026-12-28). */
const POOL_AT = 290;
/** He wants this much under her keel on the bar (m). ESTIMATE: a foot. */
const TO_SPARE = 0.3;
/** He speaks of the bar's shutting when it is this near (s). ESTIMATE. */
const SHUTS_WITHIN = 2700;
/** This much wind across the channel sets a ship with no anchor down on to its side (m/s). ESTIMATE. */
const SETS_HER = 1.5;
/** The marks are made out on the land down to this light (lux; the sun six degrees down gives about three). ESTIMATE. */
const MARKS_LUX = 4;

/** Anchored short of this along the line (m) and more than so far to the east of it, she swings on to the east bank, as the wind is (measured 2026-12-28: she drops thirty-five metres down the wind). */
const BERTH_FROM = -120, BERTH_EAST = 15;

/** Where she is in the evening's work, by where she lies; null with no channel. */
export function channelStage(world: World): ChannelStage | null {
  if (!world.channel) return null;
  const { along, off } = byTheLine(ours(world).ship);
  if (along >= POOL_FROM && along <= HEAD && Math.abs(off) <= WIDE + 50) return "pool";
  return along >= MOUTH && along < POOL_FROM && Math.abs(off) <= WIDE ? "line" : "offing";
}

/** At anchor in his channel, or in the pool: the course out (deg true). Null anywhere else. */
export function wayOut(world: World): number | null {
  const stage = channelStage(world);
  return stage === "line" || stage === "pool" ? norm360(world.channel!.line + 180) : null;
}

/** So far outside the bar (m along the line), and so wide of it, the way to sea is the pilot's yet. */
const TO_SEA = 1600, TO_SEA_WIDE = 800;
/** "Stand out to sea" in the pilot's channel or not long out of it: the line's own course out, whatever the chart shows where he reckons her (deg true). Null further off. */
export function seaByTheLine(world: World): number | null {
  if (!world.channel) return null;
  const { along, off } = byTheLine(ours(world).ship);
  return along <= HEAD && along >= MOUTH - TO_SEA && Math.abs(off) <= TO_SEA_WIDE ? norm360(world.channel.line + 180) : null;
}

/** In the channel, or so near its mouth that a minute on the wrong course puts her on the sands. */
export function byTheSands(world: World): boolean {
  if (!world.channel) return false;
  const { along, off } = byTheLine(ours(world).ship);
  return along >= MOUTH - 500 && along <= HEAD && Math.abs(off) <= 600;
}

/** The pilot is in the jolly boat, and not to be asked. */
export const pilotAway = (world: World): boolean => (world.channel?.guide?.stage ?? "alongside") !== "alongside";
/** The jolly boat shows her light, and the friends theirs. */
export const lightsOut = (world: World): boolean => { const g = world.channel?.guide; return g?.stage === "lying" || g?.stage === "leading"; };

/** The marks on the land can be made out. */
export const marksSeen = (world: World): boolean => lightNow(world) >= MARKS_LUX;

/** The chart is on deck: with the pilot aboard in his channel it is kept by the binnacle, and the captain need not go below to it (the user, 2026-12-26). */
export const chartOnDeck = (world: World): boolean => !!world.channel && !!world.pilot && onDeck(world);

/** Any sail set. */
export const sailsSet = (v: Vessel): boolean => Object.values(v.ship.sails).some(isSet);

/** In at the mouth or past it, but wide of the line: on the sand soon, on either hand, and only the marks will help her. */
function wideOfIt(world: World): boolean {
  const { along, off } = byTheLine(ours(world).ship);
  return !!world.channel && along >= MOUTH && along < POOL_FROM && Math.abs(off) > WIDE && Math.abs(off) <= 2 * WIDE;
}

/** Under sail she could come so little (deg) to windward of the way out, that a set to leeward could not be won back. ESTIMATE, between two winds measured (scripts/channel-nights.ts,
 * out under sail): with 11 in hand one in three went on the sand, with 22 none in six. */
const IN_HAND = 18;
/** The way out wants the sweeps: she has them, and under sail could lie hardly any higher than the channel runs. Judged by the wind of the night and not of the moment: it wanders seven
 * degrees either way, the measure above has that in it, and by it he changed from sail to sweeps and back (2026-12-28). */
export function sweepsServe(world: World): boolean {
  const c = world.channel, v = ours(world);
  return !!c && !!v.cls.sweeps && Math.abs(norm180(world.wind.meanDir - (c.line + 180))) - v.crew.weatherliness.closeHauledTwa < IN_HAND;
}

/** The hours there is water on the bar for her, on the tide nearest now (game time, s); null with no channel, or if there never is. */
export function barWater(world: World): { from: number; until: number } | null {
  const c = world.channel;
  if (!c) return null;
  const top = onTheLine(c.bar.along), wants = c.bar.dries + draughtOf(ours(world)) + TO_SPARE, on = (t: number) => tideHeight(world, t, top) >= wants;
  let t = world.t;
  if (!on(t)) for (const end = t + 13 * 3600; !on(t); t += 60) if (t > end) return null;
  let from = t, until = t;
  while (on(from - 60)) from -= 60;
  while (on(until + 60)) until += 60;
  return { from, until };
}

/** The middle of those hours, near the top of the tide: before it she is going in, and after it coming out. */
const barTop = (world: World): number => { const b = barWater(world); return b ? (b.from + b.until) / 2 : 0; };

/** The matters of the chart's ground that are none of his in the channel. */
const HIS_GROUND: ReadonlySet<FindingKind> = new Set<FindingKind>(["shoal-water", "setting-down", "shoaling-fast", "less-than-chart"]);
/** Whether a finding of the ground is no news on the channel's own ground (pilotage.ts). */
export function knownGround(world: World, kind: FindingKind): boolean {
  if (!world.channel || !HIS_GROUND.has(kind)) return false;
  const { along, off } = byTheLine(ours(world).ship);
  if (channelStage(world) !== "offing") return true;
  const bar = barWater(world);
  const conned = pilotConsIn(world);
  return (conned || wideOfIt(world) || (along >= APPROACH && along < MOUTH && Math.abs(off) <= 2 * WIDE)) && !!bar && (world.t >= bar.from || (conned && !standsOnEarly(world, bar)));
}

/** Her head this far (deg) from the way out at her anchor, she is to be turned; the sweeps hold her within three points of it. ESTIMATE. */
const TO_TURN = 45;
/** He lets her finish swinging to her anchor before he speaks of it (s). ESTIMATE. */
const SWUNG = 180;

/**
 * The master's, at anchor in the pool (PC6): to have her head turned out by the sweeps while there is time, so that she is pointing
 * down the channel when the anchor leaves the ground. None once she has been ordered round, or while she weighs or slips.
 */
export function turnChecks(world: World): Seen[] {
  const c = world.channel, v = ours(world);
  if (!c || !v.crew.moored || !v.cls.sweeps || v.ship.aground || channelStage(world) !== "pool") return [];
  if ((v.anchors ?? []).some((a) => a.work?.kind === "heave" || a.work?.kind === "slip")) return [];
  const out = norm360(c.line + 180), wide = (h: number) => Math.abs(norm180(h - out)) > TO_TURN, helm = v.crew.helm.order, manned = sweepsOut(v);
  if (!wide(v.ship.heading) || (manned && helm.kind === "course" && !wide(helm.heading))) return [];
  return [noticed("turn-her-out", {
    grace: SWUNG, matter: manned ? "manned" : "in", facts: { out: String(out) },
    proposal: manned ? { kind: "steer", heading: out } : { kind: "sweeps", work: "out", turn: out },
  })];
}

/** The paces he would take her in at, the slowest first (kn): the measures are in the-pilots-channel.md, "How fast to take her in". */
const PACES = [3, 4];
/** So much over it (kn) and he speaks. ESTIMATE. */
const TOO_FAST = 0.75;
/** He speaks from here on the way in (m along the line) till she is nearly up with the bar, so near the line (m), and with her head within so much of it (deg). ESTIMATES. */
const PACE_FROM = -2950, PACE_TO = -2000, PACE_WIDE = 350, HEADED_IN = 45;
/** The marks are wanted to within this of the pool (m), and this much light is kept in hand (s). ESTIMATES. */
const MARKS_TO = -300, LIGHT_IN_HAND = 180;

/** When the marks can no longer be made out (game time, s), looked for over the next two hours; Infinity if not by then. */
export function marksUntil(world: World): number {
  for (let ahead = 0; ahead <= 7200; ahead += 60) if (luxAt(world.origin, momentOf(world) + ahead * 1000, world.overcast) < MARKS_LUX) return world.t + ahead;
  return Infinity;
}

/** Her way over the ground this far (deg) from the line on the side she is on, wide of it already, she is leaving it: beating up to the entry by order; and else more, for close-hauled to windward of it she makes 22 or so, and only he can bring her down to it (evening 83). ESTIMATES. */
const GOING_WIDER = 10, LEAVING = 25;
/**
 * She is at the entry, or in the channel by it, and standing in with the marks in sight: the pilot has the way in. There is no more to be told of making for the entry, and the
 * ground rises where he takes her (played as told, 2026-12-28: at every step in, the master had her put about for the lead, and the pilot had her stand in again).
 */
export function pilotConsIn(world: World): boolean {
  const v = ours(world), c = world.channel;
  if (!c || !marksSeen(world) || v.crew.moored || v.ship.aground || v.ship.u < 0.5) return false;
  const { along, off } = byTheLine(v.ship);
  // Wide of the line and going wider, he has not the conning of her: by her way over the ground, for her head allows for the stream (evening 31, 2026-12-28).
  const g = groundVelocity(v.ship, streamAt(world, v.ship)), made = (Math.atan2(g.east, g.north) * 180) / Math.PI;
  // Ordered across to the line, she is only not come round to it yet.
  const helm = v.crew.helm.order, comes = helm.kind === "course" && norm180(c.line - helm.heading) * Math.sign(off) < 0;
  if (Math.abs(off) > WIDE && !comes && norm180(c.line - made) * Math.sign(off) > (entryOrdered(v) ? GOING_WIDER : LEAVING)) return false;
  return along >= PACE_FROM && along <= HEAD && Math.abs(off) <= (along >= EARLY_FROM ? 4 * WIDE : PACE_WIDE) && Math.abs(norm180(v.ship.heading - c.line)) <= HEADED_IN && world.t < barTop(world);
}

/** With no figure in the master's table for her full and by (kn), and what she loses in stays on each time of going about (s). ESTIMATES. */
const BEATS_AT = 4, IN_STAYS = 150;
/**
 * How long she will be in coming to a place from where he reckons her (s), by the wind, the set and the master's table: straight, if she can lie it, else in two boards.
 * (He had her come straight back at five knots and a half, whatever the wind. Beating back against the stream she was three times as long, and the light went: ten evenings of
 * twelve played as told, 2026-12-28.)
 */
export function timeTo(world: World, to: { x: number; y: number }): number {
  const v = ours(world), at = reckonedOf(world), d = { x: to.x - at.x, y: to.y - at.y }, far = Math.hypot(d.x, d.y);
  if (far < 1) return 0;
  const { closeHauledTwa, madeGoodTwa } = v.crew.weatherliness, wind = norm360(world.wind.meanDir), kn = Math.max(1, tableSpeed(v.cls, "plain sail", world.wind.meanSpeed / KNOT, closeHauledTwa) ?? BEATS_AT);
  const s = pilotSet(world, at), set = { toward: norm360((Math.atan2(s.east, s.north) * 180) / Math.PI), kn: Math.hypot(s.east, s.north) / KNOT };
  const r = beatTo({ wind, made: madeGoodTwa, kn, tack: norm180(wind - v.ship.heading) >= 0 ? "starboard" : "larboard", set }, d), way = r.ways[0];
  // To go about at all, if her head is the other way.
  const turn = Math.abs(norm180(v.ship.heading - (Math.atan2(d.x, d.y) * 180) / Math.PI)) > 90 ? IN_STAYS : 0;
  if (way) return way.reduce((sum, b) => sum + b.minutes * 60 + IN_STAYS, 0);
  if (!r.lies) return Infinity;
  const twa = Math.min(135, Math.max(closeHauledTwa, Math.abs(norm180((Math.atan2(d.x, d.y) * 180) / Math.PI - wind)))), free = Math.max(kn, tableSpeed(v.cls, "plain sail", world.wind.meanSpeed / KNOT, twa) ?? kn) * KNOT;
  const ux = d.x / far, uy = d.y / far, across = s.east * uy - s.north * ux, along = Math.sqrt(Math.max(0, free ** 2 - across ** 2)) + s.east * ux + s.north * uy;
  return far / Math.max(0.5 * KNOT, along) + turn;
}

/**
 * It is time to stand in for the entry, to be there with the water: she lies off, by nobody's order bound for it, and the marks can be seen. Told to stand off till
 * there was water, a captain did, and nobody told him when there was (a newcomer's play, 2026-12-27: he stood on till the light was gone).
 */
function standsInNow(world: World, bar: { from: number; until: number }): boolean {
  const v = ours(world), c = world.channel!, to = orderedPlace(world, ENTRY), at = reckonedOf(world);
  // Standing in by the marks already, or being put about, or the order given and waiting its turn: there is nothing to ask.
  if (pilotConsIn(world) || (v.crew.manoeuvre && !v.crew.manoeuvre.done && v.crew.manoeuvre.kind !== "heave-to")) return false;
  if (v.queue?.specs.some((x) => x.kind === "make-for" && x.target === ENTRY)) return false;
  if (channelStage(world) !== "offing" || world.t >= bar.until || !to || entryUnlaid(world) || v.ship.aground || !marksSeen(world)) return false;
  if (v.crew.moored) return world.t < marksUntil(world) - WEIGHING && !tackleOf(v).some((a) => a.work) && world.t >= bar.from - toTheBar(world, to) - WEIGHING;
  if (v.order?.status === "active" && v.order.spec.kind === "make-for" && v.order.spec.target === ENTRY) return false;
  if (gainsRoom(world)) return false;
  const far = Math.hypot(to.x - at.x, to.y - at.y);
  if (byTheLine(at).along > MOUTH || (far < 2 * CABLE && v.ship.u >= 0.5 && Math.abs(norm180(v.ship.heading - c.line)) < HEADED_IN)) return false;
  return world.t >= bar.from - toTheBar(world, to);
}

/** How long she will be to the bar by way of the entry (s): down the line she has the wind free. */
const toTheBar = (world: World, entry: { x: number; y: number }): number => timeTo(world, entry) + (BAR_FROM - byTheLine(entry).along) / (4 * KNOT);

/** At anchor outside, her anchor is to be got first (s). ESTIMATE. */
const WEIGHING = 15 * 60;
/** At anchor outside, it is time to weigh for the entry. */
export const weighsNow = (world: World): boolean => { const bar = barWater(world); return !!bar && !!ours(world).crew.moored && standsInNow(world, bar); };
/** So near the entry (m), with no water on the bar when she would be there, she must stand off for it: further off she is beating up to it yet. ESTIMATE. */
const OFF_THE_ENTRY = 6 * CABLE;
/** So much too early (s), standing in, he stands on: turned back for it and called in again a minute later, she was put about four times (played as told, 2026-12-28). ESTIMATE. */
const NO_MATTER = 480;
/** Off the entry too early for the bar: the hour there is water (game s), and whether she is standing off already by order; null if she may stand in, or is a long way off. */
export function tooEarly(world: World): { from: number; off: boolean } | null {
  const v = ours(world), bar = barWater(world), to = orderedPlace(world, ENTRY), at = reckonedOf(world);
  if (!bar || !to || channelStage(world) !== "offing") return null;
  const far = Math.hypot(to.x - at.x, to.y - at.y);
  const off = v.order?.status === "active" && v.order.spec.kind !== "make-for" && Math.abs(norm180(v.ship.heading - world.channel!.line)) > 90;
  if (off) return world.t < bar.from - toTheBar(world, to) ? { from: bar.from, off } : null;
  return (far <= OFF_THE_ENTRY && world.t < bar.from - toTheBar(world, to) - NO_MATTER) || standsOnEarly(world, bar) ? { from: bar.from, off } : null;
}

/** The pilot has said lately that she will not win back to the line before the sand, and she stands on yet: whether or not he has the conning of her still (evening 81). */
export const mustGoRound = (world: World): boolean => { const c = world.channel; return !!c && c.tooLate !== undefined && world.t - c.tooLate < TAKEN_BACK && marksSeen(world) && Math.abs(norm180(ours(world).ship.heading - c.line)) < 90; };

/** To be to windward of the line and about again (s), over what the way to the bar takes. ESTIMATE. */
const ROOM_TAKES = 300;
/**
 * She stands out from the entry to leeward of the line, and there is light enough to win to windward of it first: called in again from there, she came to leeward of
 * it every time (evening 81).
 */
export function gainsRoom(world: World): boolean {
  const v = ours(world), c = world.channel, to = orderedPlace(world, ENTRY);
  if (!c || !to || channelStage(world) !== "offing" || !marksSeen(world) || v.crew.moored || v.ship.u < 0.5 || Math.abs(norm180(v.ship.heading - c.line)) < 90) return false;
  const { along, off } = byTheLine(v.ship);
  return off > 0 && along < MOUTH && along >= APPROACH && world.t < marksUntil(world) - toTheBar(world, to) - ROOM_TAKES;
}

/**
 * At the entry but wide of the line, standing in, and by nobody's order bound for it still: the marks are open and only the pilot can say how to bring them in one. He
 * said nothing till she was at the mouth, and the captain was told to make for the entry where she was already (played as told, 2026-12-28).
 */
function atTheEntry(world: World): boolean {
  const { along } = byTheLine(ours(world).ship), o = ours(world).order;
  return along >= EARLY_FROM && along < MOUTH && pilotConsIn(world) && !(o?.status === "active" && o.spec.kind === "make-for") && world.t >= (barWater(world)?.from ?? Infinity) - EARLY_BY * 2;
}

/** The order in hand is to make for the entry. */
export const entryOrdered = (v: Vessel): boolean => v.order?.status === "active" && v.order.spec.kind === "make-for" && v.order.spec.target === ENTRY;

/** So far from the entry (m) he keeps her off and on for the water. */
const OFF_AND_ON = 2 * NAUTICAL_MILE;
/**
 * Off the entry under way, the marks in sight: the pilot has her stand off and on till there is water, and goes about in time. The master, who judges by the shore under her lee,
 * had her anchored there: half an hour to weigh again, and the light gone (three evenings of twelve, 2026-12-28). A shoal ahead he speaks of as ever.
 * Making for the entry by order she is so with little way on her too: just gone about, she had half a knot, and he asked to anchor (evening 31).
 */
export function offAndOn(world: World): boolean {
  const v = ours(world), c = world.channel;
  if (!c || channelStage(world) !== "offing" || entryUnlaid(world) || !marksSeen(world) || (v.ship.u < KNOT && !entryOrdered(v)) || world.t >= marksUntil(world)) return false;
  const { along, off } = byTheLine(v.ship), mouth = byTheLine(onTheLine(-2100)).along;
  return Math.hypot(along - mouth, off) <= OFF_AND_ON;
}

/** The master is taking her up to the entry by order: the ground rises on the way there, as the chart says it does. `early`, whether or not there will be water when she comes to it. */
export const boundForEntry = (world: World, early = false): boolean => entryOrdered(ours(world)) && offAndOn(world) && (early || !tooEarly(world));

/** He looks for this from here on the way in (m along the line), and so much early (s) is no matter. ESTIMATES. */
const EARLY_FROM = -2500, EARLY_BY = 120;
/** She stands in for the bar, and will be on it before there is water: once she has been told of the hour in the offing, she was conned over it all the same (a newcomer's play, 2026-12-28). */
function standsOnEarly(world: World, bar: { from: number }): boolean {
  const me = ours(world), { along, off } = byTheLine(me.ship);
  if (along < EARLY_FROM || along > BAR_TO || Math.abs(off) > 4 * WIDE || me.ship.u < 0.5 || me.crew.moored || me.ship.aground) return false;
  if (Math.abs(norm180(me.ship.heading - world.channel!.line)) > HEADED_IN) return false;
  // By the three knots the master asks for, and not by the way she has on now: turned back for two minutes, she lost a quarter of an hour of the light (2026-12-28).
  return world.t + Math.max(0, BAR_FROM - along) / Math.min(me.ship.u, PACES[0]! * KNOT) + EARLY_BY < bar.from;
}

/** On a board that will come so near the entry (m), he has fetched it. ESTIMATE. */
const FETCHES = 60;
/**
 * The master is making for the entry by the captain's order, and this board will not fetch it. At three knots she makes hardly anything to windward against the
 * stream: asked then, and told yes, he was still beating up to it when the light went (a newcomer's play, 2026-12-27: there at 16:04 at her own speed, and at three knots not by 17:05).
 */
function beatingUp(world: World): boolean {
  const v = ours(world), o = v.order, at = reckonedOf(world);
  if (o?.status !== "active" || o.spec.kind !== "make-for") return false;
  const to = orderedPlace(world, o.spec.target), h = (v.ship.heading * Math.PI) / 180;
  if (!to) return false;
  // Where she would pass it at the pace he is to ask for, the stream setting her all the way: by her head alone she fetched it, and at three knots she did not (2026-12-28).
  const s = pilotSet(world, at), kn = PACES[0]! * KNOT, vx = kn * Math.sin(h) + s.east, vy = kn * Math.cos(h) + s.north;
  return Math.abs((to.x - at.x) * vy - (to.y - at.y) * vx) / Math.hypot(vx, vy) > FETCHES;
}

/**
 * The master's, as she heads down into the channel under a press of sail (the user, 2026-12-26: "I was struggling ... to figure out how far to run into the
 * channel"): to ease her to three knots, or to four if at three the light would be gone before the pool. With no time for that he says so: she must go as she is.
 */
export function paceChecks(world: World): Seen[] {
  const c = world.channel, v = ours(world);
  // Eased for the channel and sent out again to come at it afresh, she wants her way back: at three knots she stood out and in till the light went (evening 81).
  const eased = v.sailOrder?.spec.kind === "keep-speed" && v.sailOrder.status === "active" && v.sailOrder.spec.kn <= PACES[1]!;
  if (c && eased && !v.crew.moored && !v.ship.aground && marksSeen(world) && world.t < barTop(world) && channelStage(world) === "offing"
    && byTheLine(v.ship).along >= APPROACH && Math.abs(norm180(v.ship.heading - c.line)) > 90) {
    return [noticed("channel-pace", { grace: 0, matter: "out", proposal: { kind: "make-sail", preset: "plain sail" }, facts: { out: "yes", now: String(Math.round(v.ship.u / KNOT)) } })];
  }
  if (!c || v.crew.moored || v.ship.aground || !marksSeen(world) || world.t >= barTop(world) || !sailsSet(v) || v.sailOrder?.spec.kind === "keep-speed") return [];
  const { along, off } = byTheLine(v.ship), now = v.ship.u / KNOT;
  if (along < PACE_FROM || along > PACE_TO || Math.abs(off) > PACE_WIDE || Math.abs(norm180(v.ship.heading - c.line)) > HEADED_IN || now < PACES[0]! + TOO_FAST) return [];
  // Being put about, she is not going in; nor is she before there is water on the bar when she comes to it (played as told, 2026-12-28).
  if (beatingUp(world) || (v.crew.manoeuvre && !v.crew.manoeuvre.done) || (barWater(world)?.from ?? 0) > world.t + Math.max(0, BAR_FROM - along) / (PACES[0]! * KNOT)) return [];
  const light = marksUntil(world), kn = PACES.find((k) => world.t + (MARKS_TO - along) / (k * KNOT) + LIGHT_IN_HAND <= light);
  // No time to go slower: he says why she must run on as she is (a captain playing from the page, 2026-12-28: he ran in at six knots and was never told).
  if (kn === undefined && world.t < light && now >= PACES[1]! + TOO_FAST) return [noticed("channel-pace", { grace: 0, matter: "haste", proposal: null, facts: { haste: "yes", now: String(Math.round(now)) } })];
  if (kn === undefined || now < kn + TOO_FAST) return [];
  return [noticed("channel-pace", { grace: 0, matter: "in", proposal: { kind: "keep-speed", kn }, facts: { kn: String(kn), now: String(Math.round(now)), ...(kn > PACES[0]! ? { light: "yes" } : {}) } })];
}

/** He speaks of the bar from where the ground first rises to it till she is well over it (m along the line). */
export const BAR_FROM = -1750;
const BAR_TO = -1200;
/** How far on the pool is (m), and the spire's angle from the mill (deg) here and there: the captain's own measure of it. */
function toThePool(world: World): Record<string, string> {
  const me = ours(world).ship;
  return { m: String(Math.round(-byTheLine(me).along)), now: String(Math.round(angleBetween("spire", "mill", me))), want: String(Math.round(angleBetween("spire", "mill", PILOTS_POOL))) };
}

/**
 * The anchor ordered down in the channel, going in, short of the pool (the user's game, 2026-12-27: let go on the bar, eight cables short, and she would have
 * sat down there till morning): the pilot asks first, if he can see the marks. Once: ordered again, or answered yes, it is let go. Whether he asked.
 */
export function asksShortOfPool(world: World, order: Extract<DeckIntent, { kind: "anchor" }>): boolean {
  const c = world.channel, o = world.officers;
  if (!c || c.shortAsked || !o.enabled || pilotAway(world) || (order.what !== "let-go" && order.what !== "come-to")) return false;
  if (channelStage(world) !== "line" || !marksSeen(world) || world.t >= barTop(world) || ours(world).ship.aground || ours(world).crew.moored) return false;
  c.shortAsked = true;
  const { along } = byTheLine(ours(world).ship);
  o.inquiry = { ...ofKind("short-of-pool"), facts: { ...toThePool(world), ...(along >= BAR_FROM && along <= BAR_TO ? { bar: "yes" } : {}) }, proposal: { kind: "anchor", deck: order }, at: world.t, matter: "short of the pool", offered: true };
  return true;
}

/**
 * The anchor ordered up in the channel with a boat of ours still away (the user's game, 2026-12-27: weighed to be ready for the cutter, she drifted a cable toward the
 * east bank before the boat was up with her, and nobody had said so): the boat, and the side the wind will set her to; null when there is nothing to say.
 */
export function weighedEarly(world: World): { boat: string; side: "east" | "west" } | null {
  const c = world.channel, stage = channelStage(world);
  if (!c || pilotAway(world) || !world.officers.enabled || (stage !== "line" && stage !== "pool") || sweepsOut(ours(world))) return null;
  const boat = world.ships.slice(1).find((v) => v.officer?.kind === "boat");
  if (!boat || ours(world).boatRope) return null;
  const across = Math.sin(((world.wind.meanDir + world.wind.veer - c.line) * Math.PI) / 180) * world.wind.meanSpeed;
  return Math.abs(across) < SETS_HER ? null : { boat: boatName(ours(world).cls, boat.id), side: across > 0 ? "east" : "west" };
}

/** How long there is water on the bar yet, in words: "about an hour and a half"; null before there is any, or after. */
export function barLeft(world: World): string | null {
  const b = barWater(world);
  return b && world.t >= b.from && world.t < b.until ? aboutWords(b.until - world.t) : null;
}

/** He would have her stand in to the line at this angle to it; a course that closes it by less than `CLOSES` runs beside it (deg). ESTIMATES. */
const STAND_IN = 30, CLOSES = 6;
/** How far across the line (deg) he will have her steer to be back on it in time, the least first. ESTIMATES. */
const ACROSS = [STAND_IN, 45, 60];
/** The channel's floor and what of its side she floats over (m to either side), at the bar. ESTIMATE. */
const FLOATS = 70;
/** Within so much of floating water (m) and closing the line, he does not tell her that she is too late for it: she was within two metres, and won it (the second newcomer). ESTIMATE. */
const AS_GOOD_AS = 10;
/** She runs on so far (m) before a new course tells. ESTIMATE. */
const TURNS = 100;

/** "She'll not win back" stands so long after it was last true (s). ESTIMATE. */
const TAKEN_BACK = 60;

/** How she comes back to the line: the course (deg), as near the wind as she lies if that is less, and how far across the line that is; and whether, outside the bar, the stream lets her do it before the sand. */
function backToLine(world: World, along: number, off: number): { steer: number; across: number; late: boolean } {
  const c = world.channel!, v = ours(world), side = Math.sign(off), from = world.wind.meanDir + world.wind.veer, least = v.crew.weatherliness.closeHauledTwa;
  const s = streamAt(world, v.ship), ship = Math.max(1, v.ship.u), rad = (d: number) => (d * Math.PI) / 180;
  const by = (across: number) => {
    const wanted = c.line + side * across, twa = norm180(from - wanted), steer = norm360(Math.abs(twa) < least ? from - (Math.sign(twa) || 1) * least : wanted);
    if (along >= c.bar.along || Math.abs(off) <= FLOATS) return { steer: Math.round(steer), across, late: false };
    // Over the ground, by the line: how fast she closes it, and how far in she has gone by the time she is on water that floats her, with more room to turn the more she goes across.
    const vx = ship * Math.sin(rad(steer)) + s.east, vy = ship * Math.cos(rad(steer)) + s.north;
    const inward = vx * Math.sin(rad(c.line)) + vy * Math.cos(rad(c.line)), east = -vx * Math.cos(rad(c.line)) + vy * Math.sin(rad(c.line)), closing = -side * east;
    return { steer: Math.round(steer), across, late: closing <= 0 || Math.abs(off) > FLOATS + AS_GOOD_AS && along + (inward * (Math.abs(off) - FLOATS)) / closing > c.bar.along - (TURNS * across) / STAND_IN };
  };
  // Thirty degrees across it if that will do; else more, with the wind free for it, before he calls it too late (evening 71, 2026-12-28).
  return ACROSS.map(by).find((b) => !b.late) ?? by(STAND_IN);
}

/** With the wind abeam she makes so much leeway (deg). ESTIMATE: two to four in the plays. */
const LEEWAY = 3;
/** The course (deg) that takes her along a track by the line, the set allowed for and the leeway: without it she was let down on to the lee bank by half points (evening 79). */
function steerAlong(world: World, track: number, set: { east: number; north: number }): number {
  return norm360(headingToMake(track, ours(world).ship.u, set) + Math.sign(norm180(world.wind.meanDir - track)) * LEEWAY);
}

/** She will be on the line within so long (s), at an angle to it of more than so much (deg): he says so, for she is so long answering her helm. ESTIMATES. */
const ON_IT_IN = 30, SLANT = 8;
/** She closes the line at a slant and will run across it: the course that keeps her on it once she is there, the set allowed for. Null while there is time, or when she is steered along it. */
function crossing(world: World, off: number): number | null {
  const c = world.channel!, v = ours(world), s = streamAt(world, v.ship), rad = (d: number) => (d * Math.PI) / 180, h = rad(v.ship.heading);
  const vx = v.ship.u * Math.sin(h) + v.ship.v * Math.cos(h) + s.east, vy = v.ship.u * Math.cos(h) - v.ship.v * Math.sin(h) + s.north;
  const eastward = -vx * Math.cos(rad(c.line)) + vy * Math.sin(rad(c.line)), closing = -Math.sign(off) * eastward, over = Math.hypot(vx, vy);
  if (closing <= 0 || over < 0.5 || Math.abs(off) / closing > ON_IT_IN || Math.asin(Math.min(1, closing / over)) < rad(SLANT)) return null;
  const steer = steerAlong(world, c.line, s), helm = v.crew.helm.order;
  return helm.kind === "course" && Math.abs(norm180(helm.heading - steer)) < CLOSES ? null : steer;
}

/** With the marks gone he gives the course to the half point (deg), by the stream so far on (m), and again as that alters. ESTIMATE. */
const HALF_POINT = 5.625, DARK_AHEAD = 250;

/** Lost to one side of the line, she is brought back to it by the head of the channel, and by no more than this (deg). ESTIMATE. */
const BACK_AT_MOST = 10;
/** With the marks gone, her track to the pool from where he last had her by them (deg). */
function toThePoolFrom(world: World): number {
  const c = world.channel!, last = c.lastSeen;
  if (!last || last.along >= POOL_FROM - 100) return c.line;
  const back = (Math.atan2(last.off, POOL_FROM - last.along) * 180) / Math.PI;
  return c.line + Math.max(-BACK_AT_MOST, Math.min(BACK_AT_MOST, back));
}

/** What he would say of the line and the bar now. */
export function channelChecks(world: World): Seen[] {
  if (!world.channel) return [];
  const stage = channelStage(world), { along, off } = byTheLine(ours(world).ship), out: Seen[] = [];
  // Wherever he has the conning of her inside the mouth he speaks, for the master leaves the ground to him there (knownGround).
  const his = along >= MOUTH && along < POOL_FROM && pilotConsIn(world);
  if ((stage === "line" || his || wideOfIt(world) || atTheEntry(world)) && marksSeen(world) && !ours(world).crew.moored && Math.abs(off) >= (off > 0 ? OPEN.east : OPEN.west)) {
    const go = off > 0 ? "right" : "left", near = along >= MOUTH && Math.abs(off) >= SAND_BY;
    const c = world.channel, back = backToLine(world, along, off), helm = ours(world).crew.helm.order;
    // What the stream lets her do is near run on either side of it, and he does not say one thing and then the other in the same minute (a newcomer's play, 2026-12-27).
    if (back.late) c.tooLate = world.t;
    else if (c.tooLate !== undefined && world.t - c.tooLate < TAKEN_BACK && Math.abs(off) > FLOATS && along < c.bar.along) back.late = true;
    // Steered as he would have her, or as near it, she needs no telling.
    const doing = !back.late && helm.kind === "course" && Math.abs(norm180(helm.heading - c.line)) < 90
      && (norm180(helm.heading - c.line) * Math.sign(off) >= back.across - CLOSES || Math.abs(norm180(helm.heading - back.steer)) < CLOSES);
    // Told to stand out, and a course ordered that still takes her in, he says it again. A course ordered that runs beside the line, or from it, is told of again: the line's own course does not bring her to it.
    const away = !back.late && helm.kind === "course" && norm180(helm.heading - world.channel.line) * Math.sign(off) < CLOSES ? helm.heading : null;
    const about = ours(world).crew.manoeuvre, turning = !!about && !about.done && (about.kind === "tack" || about.kind === "wear")
      // Put about and standing out, as he told her to: he does not call her back to the marks before she is clear (the second newcomer: told both within a minute).
      || (Math.abs(norm180(ours(world).ship.heading - c.line)) > 90 && !(helm.kind === "course" && Math.abs(norm180(helm.heading - c.line)) <= 90));
    if (!doing && !turning) out.push(noticed("off-the-line", { grace: 0, matter: `${go}${back.late ? `:late${helm.kind === "course" && Math.abs(norm180(helm.heading - world.channel.line)) < 90 ? `:${Math.round(helm.heading)}` : ""}` : `${away !== null ? ":away" : ""}${near ? ":sand" : ""}`}`, proposal: null,
      facts: { go, toward: off > 0 ? "west" : "east", steer: String(back.steer), ...(back.late ? { late: "yes" } : {}), ...(away !== null ? { away: String(Math.round(away)) } : {}), ...(near ? { near: "yes" } : {}) } }));
  }
  if (stage === "line" && marksSeen(world)) world.channel.lastSeen = { along, off };
  // The light gone with her in the channel: the last course he gave was for the marks, and the set eases as she goes on. Held so, she went on the bank (the second newcomer, two games in eight).
  if (stage === "line" && !marksSeen(world) && world.t < barTop(world) && !ours(world).crew.moored && !ours(world).ship.aground && ours(world).ship.u > 0.5 && Math.abs(norm180(ours(world).ship.heading - world.channel.line)) < 90) {
    const s = streamAt(world, onTheLine(Math.min(along + DARK_AHEAD, POOL_FROM))), want = steerAlong(world, toThePoolFrom(world), s), c = world.channel;
    // The course he gave stands till another is well nearer the mark: it chopped between two half points.
    const again = c.dark !== undefined && Math.abs(norm180(want - c.dark)) > HALF_POINT * 0.75;
    if (c.dark === undefined || again) c.dark = Math.round(want / HALF_POINT) * HALF_POINT;
    if (again) c.darkAgain = true;
    const steer = c.dark;
    out.push(noticed("off-the-line", { grace: 0, matter: `dark:${steer}`, proposal: null, facts: { dark: "yes", ...(c.darkAgain ? { again: "yes" } : {}), steer: String(steer), m: String(Math.round(-along)) } }));
  }
  const bar = barWater(world), me = ours(world);
  const keep = (stage === "line" || atTheEntry(world)) && marksSeen(world) && !ours(world).crew.moored && !ours(world).ship.aground ? crossing(world, off) : null;
  if (keep !== null) out.push(noticed("coming-in-one", { grace: 0, matter: off > 0 ? "from the east" : "from the west", proposal: null, facts: { steer: String(Math.round(keep)) } }));
  if (stage === "line" && world.t < barTop(world) && along >= -Math.min(POOL_NEAR, POOL_AT * ours(world).ship.u) && ours(world).ship.u > TOO_MUCH_WAY && sailsSet(ours(world))) {
    out.push(noticed("pool-near", { grace: 0, matter: "in", proposal: null, facts: { m: String(Math.round(-along)) } }));
  }
  // At the foot of the pool and to the east of the line she would swing on to the bank: while she has way to carry her further up, he holds his tongue.
  const foul = along < BERTH_FROM && off > BERTH_EAST && me.ship.u > 0.4;
  if (stage === "pool" && !foul && world.t < barTop(world) && !me.crew.moored && !me.ship.aground && !(me.anchors ?? []).some((a) => a.work)) {
    // With another's question open he tells it, and does not ask: a question would wait behind the other while she ran through (`stepOfficers`).
    const way = me.ship.u > TOO_MUCH_WAY && sailsSet(me), told = !!world.officers.inquiry && world.officers.inquiry.kind !== "pool-near";
    out.push(noticed("pool-near", { grace: 0, matter: "there", facts: { there: "yes", ...(way ? { way: "yes" } : {}), ...(told ? { told: "yes" } : {}) }, proposal: way || told ? null : { kind: "anchor", deck: { kind: "anchor", what: "let-go" } } }));
  }
  if (bar && world.t >= bar.from && stage === "line" && along >= BAR_FROM && along <= BAR_TO && marksSeen(world) && world.t < barTop(world) && !ours(world).crew.moored && !ours(world).ship.aground && me.ship.u > 0 && Math.abs(norm180(me.ship.heading - world.channel.line)) < 90) {
    out.push(noticed("on-the-bar", { grace: 0, matter: "in", proposal: null, facts: toThePool(world) }));
  }
  if (bar && standsOnEarly(world, bar)) out.push(noticed("bar-water", { grace: 0, matter: "early", proposal: null, facts: { early: String(Math.round(bar.from)) } }));
  if (bar && stage === "offing" && along >= APPROACH && along < MOUTH && Math.abs(off) <= 4 * WIDE && world.t < bar.from && ours(world).ship.u > 0.5) {
    out.push(noticed("bar-water", { grace: 0, matter: "wants", proposal: null, facts: { from: String(Math.round(bar.from)) } }));
  }
  if (bar && me.crew.moored && standsInNow(world, bar)) {
    out.push(noticed("bar-water", { grace: 0, matter: "weigh", facts: { open: String(Math.round(bar.from)), light: String(Math.round(marksUntil(world))), weigh: "yes" }, proposal: { kind: "anchor", deck: { kind: "anchor", what: "weigh" } } }));
  } else if (bar && standsInNow(world, bar)) {
    out.push(noticed("bar-water", { grace: 0, matter: "open", facts: { open: String(Math.round(bar.from)), light: String(Math.round(marksUntil(world))), ...(world.t >= bar.from ? { now: "yes" } : {}) }, proposal: { kind: "make-for", target: ENTRY, name: orderedPlace(world, ENTRY)!.name } }));
  }
  if (bar && stage !== "offing" && world.t >= bar.from && bar.until - world.t <= SHUTS_WITHIN) {
    out.push(noticed("bar-water", { grace: 0, matter: "going", proposal: null, facts: { until: String(Math.round(bar.until)) } }));
  }
  return out;
}

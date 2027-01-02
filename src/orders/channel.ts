/**
 * The pilot's channel (docs/design/the-pilots-channel.md, PC2; `World.channel`, set by the level `pilots-channel` alone): the
 * stages of the evening, the hours there is water on the bar, and what the pilot says in it. He goes by the marks as they are
 * seen from the deck (channel-sight.ts, T257): how far open, how they draw, and the spire's angle. He knows neither the stream
 * under her nor where she truly is; in the dark he has the compass, the log, and how the marks stood when he lost them.
 * The level's own stages (`channelStage`) go by the truth, as do the matters listed in the-pilots-channel.md, "What the pilot knows".
 *
 * In his own channel the chart's shoals are no news to him: shoal water on the bow, and her setting down on it, are not said
 * while she is in it or standing for it with water on the bar. What he says in their place:
 * - `off-the-line`: the marks have opened, and which way to go to close them. He leaves the captain to see it first;
 * - `pool-near`: she nears the pool with sail still on her, and would part her cable or run through it;
 * - `bar-water`: she stands for the bar before there is water on it, or lies off when it is time to go in, or lies inside with the water going.
 * The figures marked ESTIMATE are decided here.
 */
import { besideHer } from "./boat-at-work.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import * as Maths from "../core/maths.ts";
import { angleBetween, byTheLine, onTheLine, PILOTS_ENTRY, PILOTS_POOL, type Landmark } from "../coast/pilots-bay.ts";
import { aboutTime } from "../core/clock.ts";
import { aboutWords, listWords } from "../core/words.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { orderedPlace } from "./level-orders.ts";
import { ENTRY, ENTRY_ANGLE, entryUnlaid } from "./channel-entry.ts";
import { isSet } from "../ship/ship.ts";
import { onDeck } from "./cabin.ts";
import { lightNow, momentOf } from "./clarity.ts";
import { crossesBy, MARKS_LUX, marksAsSeen, marksSeen, showsAs, steered, steeredFor, steeredSinceOpen, watched, watchMarks, type MarksSeen, type Watched } from "./channel-sight.ts";
import { lightsShow, luxAt } from "../weather/light.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { draughtOf } from "./lighten.ts";
import type { Sights } from "./marks.ts";
import type { ShutNight } from "./shut-in.ts";
import type { SandVerdict } from "./channel-sand.ts";
import type { DeckIntent } from "./directive.ts";
import { noticed, ofKind, type FindingKind } from "./findings.ts";
import type { Seen } from "./officers.ts";
import { boatName, boatVessel } from "./boats.ts";
import { sweepsOut, underSweeps } from "./sweeps.ts";
import { couldLie } from "./fuller.ts";
import { comesUp, tackleOf } from "./anchors.ts";
import { comesToRest } from "./round-up.ts";
import { beatTo } from "../core/beating.ts";
import { tableSpeed } from "./objectives.ts";
import { pilotSet } from "./pilot-aboard.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { ours, type Vessel, type World } from "./world.ts";

export { marksSeen } from "./channel-sight.ts";

export interface Channel {
  /** The line in (deg true). */
  line: number;
  marks: readonly Landmark[];
  bar: { dries: number; along: number };
  /** This night's clouds, by a number: when the gaps in them come over the land (rock-glimpse.ts). */
  clouds?: number;
  /** What the captain has measured of the marks (marks.ts). */
  sights?: Sights;
  /** He has asked whether to let go the anchor short of the pool: not asked again. */
  /** Near the pool, her way gone and no anchor down: since when (s). */
  stillSince?: number;
  shortAsked?: true;
  /** When she last headed in for the land: a speed ordered before that was for the way in. */
  inward?: number;
  /** When the pilot last found that she could not win back to the line before the sand: it is not taken back in a moment (backToLine). */
  tooLate?: number;
  /** What he has watched of the marks lately (channel-sight.ts). */
  watched?: Watched;
  /** The course that holds the marks in one, as he has found it: so many points to the west of the line. */
  lean?: number;
  /** He has it from how the marks drew, and not only from the course she came in on. */
  leanSeen?: true;
  /** When he last found that it wanted another point. */
  leaned?: number;
  /** How the marks stood when he last saw them, and how far she has run by the log since he lost them (m), to when. */
  lost?: { open: number; on: number; run: number; t: number };
  /** The course (deg) the pilot gave when the marks went with the light. */
  dark?: number;
  /** The master has asked whether to pull her to the line before sail is set (to-the-line.ts): not again tonight. */
  lineAsked?: true;
  /** The captain lies outside the sands and leaves it to the boats, or anchors there only to wait for the water (channel-lie-outside.ts); not said, neither. */
  outside?: "lies" | "waits";
  /** What the captain has been told of the water at the beach, and the four yet to go (beach-water.ts). */
  waterTold?: "little" | "told";
  /** The orders as they stood when he chose to lie outside: put back if he changes his mind. */
  aimsWere?: string[];
  /** The night is over, stood out to sea from: there is nothing more to be done in it. */
  over?: true;
  /** And the ship lost upon the sands with it. */
  wrecked?: true;
  /** The master has asked whether to lie farther out, where she floats at low water: not again tonight. */
  driesAsked?: true;
  /** The boats have been ordered ready on the first lieutenant's word (boats-ready.ts): not offered again tonight, whatever is done with them. */
  boatsAsked?: true;
  /** The clock has not run yet: the captain is over his chart, before she sails (channel-plan.ts). */
  planning?: true;
  /** The master has shown how the entry is laid off: the first lieutenant does not send him to be shown again. */
  shown?: true;
  /** The line in has been ruled by the master (channel-entry.ts); a captain at the page rules it for himself, and the page knows it. */
  lineRuled?: true;
  /** She has been inside the bar (overTheBar). */
  been?: true;
  /** What the pilot has made of the sand she is on (channel-sand.ts). */
  sand?: SandVerdict;
  /** Shut in over low water: the night of it (shut-in.ts). */
  night?: ShutNight;
  /** She was there when the day broke, on the sand or afloat inside the bar, and the whole of that shore saw her: the coast is warned (shut-in.ts). */
  seen?: true | "afloat";
  /** The jolly boat, once she has been sent (channel-lead.ts). */
  guide?: Guide;
  /** A lantern for the white rock (rock-light.ts): asked for when, the boats that have it with them, and from when it burns; told when it was first seen. */
  rock?: { asked: number; with: string[]; burns?: number; seen?: true };
}

/** The jolly boat with one of the master's mates and a dark lantern: what she is about, where she is (m), when she is lowered (game time), and a hail made and not yet answered. */
export interface Guide {
  stage: "alongside" | "lowering" | "going" | "lying" | "leading" | "coming";
  want: "lie" | "lead";
  x: number;
  y: number;
  ready?: number;
  waits?: true;
  /** Called back, and waiting where she is for water over the sands between her and the ship. */
  home?: true;
}

export type ChannelStage = "offing" | "line" | "pool";

/** This far to seaward of the pool (m) she is out, and clear of the sands. */
export const OUT = -2100;
/**
 * And this far (m) nobody aboard doubts it: two cables more, run by the log since the last of the shoal water. Nothing is put to the captain of lying to for his boats before it: he was
 * asked at the very place that the rule has for being out, which nobody could know from the deck (the user, 2026-12-29: "too precisely ... only if the captain doesn't do it, and we are well clear").
 */
export const WELL_OUT = OUT - 2 * CABLE;
/** She is on the line's ground from here to seaward of the bar to the head of the pool (m along it), so far to either side (m). */
const MOUTH = -1950, POOL_FROM = -170, HEAD = 300, WIDE = 150;
/** Standing for it, from this far out (m). */
const APPROACH = -3000;
/**
 * The marks open by so much (in breadths of the white rock, as he sees it), he speaks of it: sooner to the east, the lee bank, that she does not come off, and later to
 * the west, from which the wind blows her clear (the user, 2026-12-27). ESTIMATES: about half the water she has on each side of the bar at half past four.
 */
const OPEN = { east: 0.25, west: 0.36 };
/** The rock so little open to the left, she is on the side to be on. ESTIMATE. */
const WEST_SIDE = [0.05, OPEN.west] as const;
export function onWestSide(world: World): boolean {
  const s = marksAsSeen(world);
  return !!s && s.on >= MOUTH && -s.open >= WEST_SIDE[0] && -s.open < WEST_SIDE[1];
}
const isOpen = (s: MarksSeen): boolean => s.open >= OPEN.east || -s.open >= OPEN.west;
/** The marks are so far open that he speaks of it: what the master says of them agrees with him (marks.ts). */
export function opened(world: World): boolean {
  const s = marksAsSeen(world);
  return !!s && s.on >= EARLY_FROM && isOpen(s);
}
/** So far open, the sand is close, and he speaks again though he has spoken of the marks. ESTIMATE, with `FLOATS` at the bar. */
const SAND_BY = 0.6;
export function sandClose(world: World): boolean {
  const s = marksAsSeen(world);
  return !!s && s.on >= MOUTH && Math.abs(s.open) >= SAND_BY;
}
/** Further open than the channel is wide, and so far that no pilot would take her in by them (breadths). ESTIMATES. */
const WIDE_OPEN = 1.8, TOO_WIDE = 7;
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
 * The pool so near (m), and so much way on her (m/s): she would run through it. ESTIMATES: the distance, and three and a half knots. More than the master's three, from which she
 * brings up well enough: told at three to have the sail off her, she drifted short of the pool till the light went (a newcomer's play, 2026-12-28). A little over three cables since T284: at four, obeyed, she lost her way
 * a few degrees short of the pool on twelve of thirteen evenings and had to set sail again; at this on none, and she lay in the pool on all thirteen.
 */
const POOL_NEAR = 600, TOO_MUCH_WAY = 1.8;
/** As near the pool as an eye can judge it (m): from here he says that it is near, and no more till she is through it (the user, 2026-12-29). ESTIMATE. */
const NEARLY_IN = 3 * CABLE;
/** The less way she has, the nearer (s of her way): told at four cables with three knots and a half on, she died at the foot of the pool. ESTIMATE, by five evenings (2026-12-28). */
const POOL_AT = 290;
/** He wants this much under her keel on the bar (m). ESTIMATE: a foot. */
const TO_SPARE = 0.3;
/** He speaks of the bar's shutting when it is this near (s). ESTIMATE. */
const SHUTS_WITHIN = 2700;
/** This much wind across the channel sets a ship with no anchor down on to its side (m/s). ESTIMATE. */
const SETS_HER = 1.5;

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

/** The jolly boat is away to show her light, at the bar or ahead of the ship: she has that errand, and is to be had for no other. The pilot stays aboard (the user, 2026-12-29). */
export const guideAway = (world: World): boolean => (world.channel?.guide?.stage ?? "alongside") !== "alongside";
/** The jolly boat shows her light, at the bar or ahead of us. */
export const boatsLight = (world: World): boolean => { const g = world.channel?.guide; return g?.stage === "lying" || g?.stage === "leading"; };
/** A lantern set on the white rock at the captain's asking (rock-light.ts), burning since then (game time). */
export const rockLit = (world: World): boolean => { const r = world.channel?.rock; return r?.burns !== undefined && world.t >= r.burns && lightsShow(lightNow(world)); };
/** There is a light to go out by. */
export const lightsOut = (world: World): boolean => boatsLight(world) || rockLit(world);

/** The chart is on deck: with the pilot aboard in his channel it is kept by the binnacle, and the captain need not go below to it (the user, 2026-12-26). */
export const chartOnDeck = (world: World): boolean => !!world.channel && !!world.pilot && onDeck(world);

/** Any sail set. */
export const sailsSet = (v: Vessel): boolean => Object.values(v.ship.sails).some(isSet);

/** In at the mouth or past it, but the marks wide open: on the sand soon, on either hand, and only they will help her. */
function wideOfIt(s: MarksSeen | null): boolean {
  return !!s && s.on >= MOUTH && s.on < POOL_FROM && Math.abs(s.open) > WIDE_OPEN && Math.abs(s.open) <= 2 * WIDE_OPEN;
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
export const barWater = (world: World): { from: number; until: number } | null => onBarFor(world, draughtOf(ours(world)) + TO_SPARE);

/** The hours with so much water on the bar (m): this tide's, or, if it has run off, the next one's. */
function onBarFor(world: World, deep: number): { from: number; until: number } | null {
  const c = world.channel;
  if (!c) return null;
  const top = onTheLine(c.bar.along), wants = c.bar.dries + deep, on = (t: number) => tideHeight(world, t, top) >= wants;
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
const HIS_GROUND: ReadonlySet<FindingKind> = new Set<FindingKind>(["shoal-water", "setting-down", "shoaling-fast", "less-than-chart", "lee-shore"]);
/** Whether a finding of the ground is no news on the channel's own ground (pilotage.ts). */
export function knownGround(world: World, kind: FindingKind): boolean {
  if (!world.channel || !HIS_GROUND.has(kind)) return false;
  // Standing in, the ground under her lee is the bank that the marks keep her from; standing out, he says it if she is losing ground to it.
  if (kind === "lee-shore") return channelStage(world) !== "offing" && Math.abs(norm180(ours(world).ship.heading - world.channel.line)) <= 90;
  if (channelStage(world) !== "offing") return true;
  const bar = barWater(world), s = marksAsSeen(world);
  if (!bar) return false;
  // Outward bound she has come over it, and the marks may be gone.
  if (!s) return world.t >= bar.from && standsOutOver(world);
  const conned = pilotAnswers(world);
  return (conned || wideOfIt(s) || (s.on >= APPROACH && s.on < MOUTH && Math.abs(s.open) <= 2 * WIDE_OPEN)) && (world.t >= bar.from || (conned && !standsOnEarly(world, bar)));
}

/** Her head this far (deg) from the way out at her anchor, she is to be turned; the sweeps hold her within three points of it. ESTIMATE. */
export const TO_TURN = 45;
/** The sweeps manned, and her head ordered to the way out. */
export function headOrderedOut(world: World): boolean {
  const v = ours(world), helm = v.crew.helm.order;
  return !!world.channel && sweepsOut(v) && helm.kind === "course" && Math.abs(norm180(helm.heading - norm360(world.channel.line + 180))) <= TO_TURN;
}

/** The paces he would take her in at, the slowest first (kn): the measures are in the-pilots-channel.md, "How fast to take her in". */
const PACES = [3, 4];
/** So much over it (kn) and he speaks. ESTIMATE. */
const TOO_FAST = 0.75;
/** He speaks from here on the way in (m along the line) till she is nearly up with the bar, the marks no more open (breadths), and with her head within so much of it (deg). ESTIMATES. */
const PACE_FROM = -2950, PACE_TO = -2000, PACE_OPEN = 3.5, HEADED_IN = 45;
/** The marks are wanted to within this of the pool (m), and this much light is kept in hand (s). ESTIMATES. */
const MARKS_TO = -300, LIGHT_IN_HAND = 180;

/** When the marks can no longer be made out (game time, s), looked for over the next two hours; Infinity if not by then. */
export function marksUntil(world: World): number {
  for (let ahead = 0; ahead <= 7200; ahead += 60) if (luxAt(world.origin, momentOf(world) + ahead * 1000, world.overcast) < MARKS_LUX) return world.t + ahead;
  return Infinity;
}

/** The marks drawing further open, as if she went this far (deg) from the line, and wide open already, she is leaving it: beating up to the entry by order; and else more, for close-hauled to windward of it she makes 22 or so, and only he can bring her down to it (evening 83). ESTIMATES. */
const GOING_WIDER = 10, LEAVING = 25;
/**
 * She is at the entry, or in the channel by it, and standing in with the marks in sight: the pilot has the way in. There is no more to be told of making for the entry, and the
 * ground rises where he takes her (played as told, 2026-12-28: at every step in, the master had her put about for the lead, and the pilot had her stand in again).
 */
export function pilotConsIn(world: World): boolean {
  const v = ours(world), c = world.channel;
  if (!c || !marksSeen(world) || v.crew.moored || v.ship.aground || v.ship.u < 0.5) return false;
  const s = marksAsSeen(world)!, side = Math.sign(s.open);
  // Wide of the line and going wider, by the marks as they draw, he has not the conning of her: her head allows for the stream (evening 31, 2026-12-28).
  // Ordered across to the line, she is only not come round to it yet.
  const helm = v.crew.helm.order, comes = helm.kind === "course" && norm180(helm.heading - c.line) * side > 0;
  if (Math.abs(s.open) > WIDE_OPEN && !comes && -crossesBy(world, s) * side > (entryOrdered(v) ? GOING_WIDER : LEAVING)) return false;
  return s.on >= PACE_FROM && s.on <= HEAD && Math.abs(s.open) <= (s.on >= EARLY_FROM ? TOO_WIDE : PACE_OPEN) && Math.abs(norm180(v.ship.heading - c.line)) <= HEADED_IN && world.t < barTop(world);
}

/** The ground is the pilot's to speak of, standing in: the marks near one, or so far in that he says how to bring them so. Else the master has the lead to go by, and speaks (T257: neither did). */
export function pilotAnswers(world: World): boolean {
  const s = marksAsSeen(world);
  return !!s && pilotConsIn(world) && (Math.abs(s.open) <= WIDE_OPEN || s.on >= MOUTH || atTheEntry(world));
}

/** The boards to a place `d` (m) from `at`, by the wind, the master's table and the set as the pilot has it: what she beats at (kn), and that set (m/s). `hand`, so much (deg) lower than she should lie. */
function boardsTo(world: World, at: { x: number; y: number }, d: { x: number; y: number }, hand = 0) {
  const v = ours(world), { closeHauledTwa, madeGoodTwa } = v.crew.weatherliness, wind = norm360(world.wind.meanDir), kn = Math.max(1, tableSpeed(v.cls, "plain sail", world.wind.meanSpeed / KNOT, closeHauledTwa) ?? BEATS_AT);
  const s = pilotSet(world, at), set = { toward: norm360((Maths.atan2(s.east, s.north) * 180) / Math.PI), kn: Maths.hypot(s.east, s.north) / KNOT };
  return { r: beatTo({ wind, made: madeGoodTwa + hand, kn, tack: norm180(wind - v.ship.heading) >= 0 ? "starboard" : "larboard", set }, d), kn, s };
}
/**
 * She may be headed, or sag, by so much (deg) on a board to the entry: he counts on no more. ESTIMATE, by the user's evening (T267): filled where by the table she would just fetch it, she came
 * down a cable and a half to leeward of it, six degrees below what she should have made.
 */
export const IN_HAND_FOR_IT = 5;
/** And so much (deg) in reckoning how long she will be in beating up to it: measured on the same evening, filled at 15:24, 15:30 and 15:36, she was 21, 30 and 33 minutes, and by this 24, 31 and 38. */
export const IN_HAND_BEATING = 2;
/** She can come to it on the one board with something in hand, from where he reckons her, or from another place. */
export function fetches(world: World, to: { x: number; y: number }, at: { x: number; y: number } = reckonedOf(world), hand = IN_HAND_FOR_IT): boolean {
  const d = { x: to.x - at.x, y: to.y - at.y };
  return Maths.hypot(d.x, d.y) < 1 || boardsTo(world, at, d, hand).r.lies;
}

/** With no figure in the master's table for her full and by (kn), and what she loses in stays on each time of going about (s). ESTIMATES. */
const BEATS_AT = 4, IN_STAYS = 150;
/**
 * How long she will be in coming to a place from where he reckons her (s), by the wind, the set and the master's table: straight, if she can lie it, else in two boards.
 * (He had her come straight back at five knots and a half, whatever the wind. Beating back against the stream she was three times as long, and the light went: ten evenings of
 * twelve played as told, 2026-12-28.)
 */
export function timeTo(world: World, to: { x: number; y: number }, hand = 0): number {
  const v = ours(world), at = reckonedOf(world), d = { x: to.x - at.x, y: to.y - at.y }, far = Maths.hypot(d.x, d.y);
  if (far < 1) return 0;
  const { closeHauledTwa } = v.crew.weatherliness, wind = norm360(world.wind.meanDir), { r, kn, s } = boardsTo(world, at, d, hand), way = r.ways[0];
  // To go about at all, if her head is the other way.
  const turn = Math.abs(norm180(v.ship.heading - (Maths.atan2(d.x, d.y) * 180) / Math.PI)) > 90 ? IN_STAYS : 0;
  if (way) return way.reduce((sum, b) => sum + b.minutes * 60 + IN_STAYS, 0);
  if (!r.lies) return Infinity;
  const twa = Math.min(135, Math.max(closeHauledTwa, Math.abs(norm180((Maths.atan2(d.x, d.y) * 180) / Math.PI - wind)))), free = Math.max(kn, tableSpeed(v.cls, "plain sail", world.wind.meanSpeed / KNOT, twa) ?? kn) * KNOT;
  const ux = d.x / far, uy = d.y / far, across = s.east * uy - s.north * ux, along = Math.sqrt(Math.max(0, free ** 2 - across ** 2)) + s.east * ux + s.north * uy;
  return far / Math.max(0.5 * KNOT, along) + turn;
}

/**
 * It is time to stand in for the entry, to be there with the water: she lies off, by nobody's order bound for it, and the marks can be seen. Told to stand off till
 * there was water, a captain did, and nobody told him when there was (a newcomer's play, 2026-12-27: he stood on till the light was gone).
 */
function standsInNow(world: World, bar: { from: number; until: number }): boolean {
  const v = ours(world), c = world.channel!, to = orderedPlace(world, ENTRY), at = reckonedOf(world);
  // Got out in the morning after a night on the sand, she is not to go in again, though the marks can be seen and there are men on the beach: he asked for it, and a yes put her back on the bank (2026-12-30).
  if (c.night?.sat) return false;
  // Standing in by the marks already, or being put about, or the order given and waiting its turn: there is nothing to ask.
  if (pilotConsIn(world) || (v.crew.manoeuvre && !v.crew.manoeuvre.done && v.crew.manoeuvre.kind !== "heave-to")) return false;
  if (v.queue?.specs.some((x) => x.kind === "make-for" && x.target === ENTRY)) return false;
  if (channelStage(world) !== "offing" || world.t >= bar.until || !to || entryUnlaid(world) || v.ship.aground || !marksSeen(world)) return false;
  if (v.crew.moored) return world.t < marksUntil(world) - WEIGHING && !tackleOf(v).some((a) => a.work) && world.t >= calledFrom(world, bar, to) - WEIGHING;
  if (v.order?.status === "active" && v.order.spec.kind === "make-for" && v.order.spec.target === ENTRY) return false;
  if (gainsRoom(world)) return false;
  // From where he has said himself that she will not win back to the line he does not call her in, though there is no light left to work up in: he asked for it, and
  // had her put about again for the marks, four times in a quarter of an hour (the page, 2026-12-30).
  if (!v.crew.moored && c.tooLate !== undefined && tooWideYet(world)) return false;
  const far = Maths.hypot(to.x - at.x, to.y - at.y);
  if (byTheLine(at).along > MOUTH || (far < 2 * CABLE && v.ship.u >= 0.5 && Math.abs(norm180(v.ship.heading - c.line)) < HEADED_IN)) return false;
  // And called off once already, near as she is: he asked to stand in, and the first lieutenant said in the same minute that she had not the light for it (2026-12-30).
  // Too late for the light, and more than a mile off, his question goes: it stood open beside the first lieutenant's "she's too far off", and a yes did the one or the other (played on the page, 2026-12-29).
  return world.t >= calledFrom(world, bar, to) && ((far < NAUTICAL_MILE && c.tooLate === undefined) || world.t + timeTo(world, to) <= marksUntil(world));
}

/**
 * The hour the captain has been told of water on the bar, by which she is called in for it: the quarter that is named, or the water itself if that is later. By the minute of the water she
 * was called at 15:26 for thirteen minutes' sailing and "a quarter to four" (the user, 2026-12-29: "we'd arrive too soon if I leave now").
 */
export const namedFrom = (bar: { from: number }): number => Math.max(bar.from, aboutTime(bar.from));
/** When she is called in for it (s): to be there by that hour; or the water come before it, at once. */
export const calledFrom = (world: World, bar: { from: number }, entry: { x: number; y: number }): number => Math.min(bar.from, namedFrom(bar) - toTheBar(world, entry));
/** Within a mile of the entry, and standing straight in she would be at the bar before that hour: nobody asks him to go yet. From further off he is to bring her nearer. */
export function beforeItsTime(world: World): boolean {
  const bar = barWater(world), to = orderedPlace(world, ENTRY), at = reckonedOf(world);
  return !!bar && !!to && Maths.hypot(to.x - at.x, to.y - at.y) < NAUTICAL_MILE && world.t < calledFrom(world, bar, to);
}
/** She has no way on her to go in with till she is filled: hove to, or lying to. */
const noWayOn = (v: Vessel): boolean => v.crew.manoeuvre?.kind === "heave-to" || v.ship.u < KNOT;

/** How long she will be to the bar by way of the entry (s): down the line she has the wind free. */
export const toTheBar = (world: World, entry: { x: number; y: number }): number => timeTo(world, entry) + (BAR_FROM - byTheLine(entry).along) / (4 * KNOT);

/** From the entry to her anchor in the pool (s), with something for the marks not coming in one the first time. ESTIMATE, by nine evenings from the same place (T267): 22 to 48 minutes. */
export const POOL_TAKES = 1800;
/** The passengers are aboard yet: she is to be taken in. */
export const inFor = (world: World): boolean => !world.shoreParties?.some((p) => p.kind === "passengers" && p.where !== "ship");
/** The tack that takes her out from the sands, close-hauled. */
export const standsOut = (world: World): "larboard" | "starboard" => {
  const wind = world.wind.meanDir + world.wind.veer, close = ours(world).crew.weatherliness.closeHauledTwa;
  return Math.abs(norm180(wind + close - world.channel!.line)) > Math.abs(norm180(wind - close - world.channel!.line)) ? "larboard" : "starboard";
};
/** Ordered to stand off full and by on that tack, whether or not she is round on it yet. */
function standsOffByOrder(world: World): boolean {
  const v = ours(world), h = v.crew.helm.order, o = v.order, tack = standsOut(world);
  // Filled, and to be put about as soon as she has way on her.
  if (v.queue?.specs.some((x) => x.kind === "full-and-by" && x.tack === tack)) return true;
  if (o?.status === "active" && o.spec.kind !== "make-sail") return o.spec.kind === "full-and-by" && o.spec.tack === tack;
  return h.kind === "wind" && !!h.full && (h.twa > 0 ? "starboard" : "larboard") === tack;
}
/** He has her stand on so much longer than the water needs (s), to come to the entry from the westward. ESTIMATE, by his run and seeds 1 to 3: till she was over the line, whenever that was, cost seed 1 nineteen minutes and gained her nothing. */
const STANDS_ON = 150;
/**
 * Standing off so, she is to leeward of the line yet by the marks: called in from there she came to the entry half a cable and more to leeward of it, for she loses ground in stays and the
 * master's reckoning is out by as much, and had to go round again (T267).
 */
function winsUp(world: World, entry: { x: number; y: number }): boolean {
  const bar = barWater(world);
  return !!bar && !ours(world).ship.aground && standsOffByOrder(world) && (marksAsSeen(world)?.open ?? 0) > 0 && world.t + toTheBar(world, entry) < bar.from + STANDS_ON;
}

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
  const far = Maths.hypot(to.x - at.x, to.y - at.y);
  // Ordered so, and the order done as soon as she was full and by, she stands off by it still (played as told, 2026-12-28: he had her stand in again, and the pilot put her about).
  const h = v.crew.helm.order, byOrder = v.order?.status === "active" ? v.order.spec.kind !== "make-for" : h.kind === "wind" && !!h.full;
  const off = (byOrder && Math.abs(norm180(v.ship.heading - world.channel!.line)) > 90) || (!v.crew.moored && standsOffByOrder(world));
  if (off) return world.t < calledFrom(world, bar, to) ? { from: bar.from, off } : null;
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
  if (!c || !to || channelStage(world) !== "offing" || !marksSeen(world) || v.crew.moored) return false;
  if (winsUp(world, to)) return true;
  if (v.ship.u < 0.5 || Math.abs(norm180(v.ship.heading - c.line)) < 90) return false;
  const s = marksAsSeen(world)!;
  return s.open > 0 && s.on < MOUTH && s.on >= APPROACH && world.t < marksUntil(world) - toTheBar(world, to) - ROOM_TAKES;
}

/**
 * At the entry but wide of the line, standing in with the water there by the time she is at the bar (evening 241: he waited for the hour itself, and the master had her put about for the lead), and by nobody's order bound for it still: the marks are open and only the pilot can say how to bring them in one. He
 * said nothing till she was at the mouth, and the captain was told to make for the entry where she was already (played as told, 2026-12-28).
 */
function atTheEntry(world: World): boolean {
  const s = marksAsSeen(world), o = ours(world).order, bar = barWater(world);
  return !!s && !!bar && s.on >= EARLY_FROM && s.on < MOUTH && pilotConsIn(world) && !(o?.status === "active" && o.spec.kind === "make-for") && (world.t >= bar.from - EARLY_BY * 2 || !standsOnEarly(world, bar));
}

/** As near the entry as an eye can judge it from the water, with nothing there to be seen (m). ESTIMATE. */
const NEARLY = 4 * CABLE;
/** Standing in, she is somewhere near the entry: he says so, and leaves the finding of it to the sextant and the marks (the user, 2026-12-29). */
function nearEntry(world: World): boolean {
  const me = ours(world), c = world.channel!, p = PILOTS_ENTRY;
  return marksSeen(world) && inFor(world) && channelStage(world) === "offing" && byTheLine(me.ship).along < MOUTH && Maths.hypot(p.x - me.ship.x, p.y - me.ship.y) < NEARLY
    && !me.crew.moored && !me.ship.aground && me.ship.u >= 0.5 && Math.abs(norm180(me.ship.heading - c.line)) < 90 && world.t < marksUntil(world) && !tooEarly(world);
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
  return Maths.hypot(along - mouth, off) <= OFF_AND_ON;
}

/** She is to seaward of the bar: outside, though it may be in the mouth of the channel. */
export const outsideTheBar = (world: World): boolean => !!world.channel && (channelStage(world) === "offing" || byTheLine(ours(world).ship).along < BAR_FROM);

/** How far ahead of her upon the line one of our boats steers among the sands (m). */
export const BOAT_AHEAD = 100;
/**
 * Where a boat inside the bar steers for, bound for a place outside it: along the pilot's line, till she is over it; null for any other passage. Routed as on an open coast (`shoalRoute`)
 * she had no way once the bar would be dry within two hours, though she would be over it in half an hour, and went round and round in the pool till the ebb left her there.
 */
export function outByLine(world: World, from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number } | null {
  if (!world.channel) return null;
  // Always ahead of her: held at the bar's outer edge it came abeam of her there, and she pulled to and fro after it for an hour (2026-12-30).
  const a = byTheLine(from).along, b = byTheLine(to).along;
  return a > BAR_FROM && b < BAR_FROM ? onTheLine(Math.max(b, a - BOAT_AHEAD)) : null;
}

/**
 * Under way among the pilot's sands: the channel is a hundred yards wide, and there is no lying to in it for a boat. She is not asked to till she is clear of them: a yes to
 * that put her on the bank three evenings of four (scripts/channel-smart-way.ts, 2026-12-28).
 */
export function noRoomToLieTo(world: World): boolean {
  const v = ours(world);
  if (!world.channel || v.crew.moored || v.ship.aground) return false;
  const { along, off } = byTheLine(v.ship);
  return along > OUT && along <= HEAD && Math.abs(off) <= EDGE;
}

/** The master is taking her up to the entry by order: the ground rises on the way there, as the chart says it does. `early`, whether or not there will be water when she comes to it. */
export const boundForEntry = (world: World, early = false): boolean => entryOrdered(ours(world)) && offAndOn(world) && (early || !tooEarly(world));

/** He looks for this from here on the way in (m along the line), and so much early (s) is no matter. ESTIMATES. */
const EARLY_FROM = -2600, EARLY_BY = 120;
/** She stands in for the bar, and will be on it before there is water: once she has been told of the hour in the offing, she was conned over it all the same (a newcomer's play, 2026-12-28). */
function standsOnEarly(world: World, bar: { from: number }): boolean {
  const me = ours(world), s = marksAsSeen(world);
  if (!s || s.on < EARLY_FROM || s.on > BAR_TO || Math.abs(s.open) > TOO_WIDE || me.ship.u < 0.5 || me.crew.moored || me.ship.aground) return false;
  if (Math.abs(norm180(me.ship.heading - world.channel!.line)) > HEADED_IN) return false;
  // By the three knots the master asks for, and not by the way she has on now: turned back for two minutes, she lost a quarter of an hour of the light (2026-12-28).
  return world.t + Math.max(0, BAR_FROM - s.on) / Math.min(me.ship.u, PACES[0]! * KNOT) + EARLY_BY < bar.from;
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
  const s = pilotSet(world, at), kn = PACES[0]! * KNOT, vx = kn * Maths.sin(h) + s.east, vy = kn * Maths.cos(h) + s.north;
  return Math.abs((to.x - at.x) * vy - (to.y - at.y) * vx) / Maths.hypot(vx, vy) > FETCHES;
}

/**
 * The master's, as she heads down into the channel under a press of sail (the user, 2026-12-26: "I was struggling ... to figure out how far to run into the
 * channel"): to ease her to three knots, or to four if at three the light would be gone before the pool. With no time for that he says so: she must go as she is.
 */
export function paceChecks(world: World): Seen[] {
  const c = world.channel, v = ours(world);
  // Eased for the channel and sent out again to come at it afresh, she wants her way back: at three knots she stood out and in till the light went (evening 81).
  // Eased by the captain as she stood out, or while he waits for the water, she is as he wants her (the user's UAT, 2026-12-28).
  if (c && Math.abs(norm180(v.ship.heading - c.line)) <= 90) c.inward = world.t;
  const eased = v.sailOrder?.spec.kind === "keep-speed" && v.sailOrder.status === "active" && v.sailOrder.spec.kn <= PACES[1]! && v.sailOrder.issuedAt <= (c?.inward ?? -Infinity) && !tooEarly(world);
  // In stays she is told of nothing that would take the hands from it (evening 229: stopped in the wind's eye).
  const turning = !!v.crew.manoeuvre && !v.crew.manoeuvre.done;
  if (c && eased && !turning && !v.crew.moored && !v.ship.aground && marksSeen(world) && world.t < barTop(world) && channelStage(world) === "offing"
    && marksAsSeen(world)!.on >= APPROACH && Math.abs(norm180(v.ship.heading - c.line)) > 90) {
    return [noticed("channel-pace", { grace: 0, matter: "out", proposal: { kind: "make-sail", preset: "plain sail" }, facts: { out: "yes", now: String(Math.round(v.ship.u / KNOT)) } })];
  }
  if (!c || v.crew.moored || v.ship.aground || !marksSeen(world) || world.t >= barTop(world) || !sailsSet(v) || v.sailOrder?.spec.kind === "keep-speed") return [];
  const { on: along, open } = marksAsSeen(world)!, now = v.ship.u / KNOT;
  if (along < PACE_FROM || along > PACE_TO || Math.abs(open) > PACE_OPEN || Math.abs(norm180(v.ship.heading - c.line)) > HEADED_IN || now < PACES[0]! + TOO_FAST) return [];
  // Being put about, she is not going in; nor is she before there is water on the bar when she comes to it (played as told, 2026-12-28).
  if (beatingUp(world) || turning || (barWater(world)?.from ?? 0) > world.t + Math.max(0, BAR_FROM - along) / (PACES[0]! * KNOT)) return [];
  const light = marksUntil(world), kn = PACES.find((k) => world.t + (MARKS_TO - along) / (k * KNOT) + LIGHT_IN_HAND <= light);
  // No time to go slower: he says why she must run on as she is (a captain playing from the page, 2026-12-28: he ran in at six knots and was never told).
  if (kn === undefined && world.t < light && now >= PACES[1]! + TOO_FAST) return [noticed("channel-pace", { grace: 0, matter: "haste", proposal: null, facts: { haste: "yes", now: String(Math.round(now)) } })];
  if (kn === undefined || now < kn + TOO_FAST) return [];
  return [noticed("channel-pace", { grace: 0, matter: "in", proposal: { kind: "keep-speed", kn }, facts: { kn: String(kn), now: String(Math.round(now)), ...(kn > PACES[0]! ? { light: "yes" } : {}) } })];
}

/** He speaks of the bar from where the ground first rises to it till she is well over it (m along the line). */
export const BAR_FROM = -1750;
const BAR_TO = -1200;
/** How far on the pool is by the spire's angle (m), and that angle (deg) here and there: the captain's own measure of it. */
function toThePool(s: MarksSeen): Record<string, string> {
  return { m: String(Math.round(-s.on)), now: String(s.spire), want: String(Math.round(angleBetween("spire", "mill", PILOTS_POOL))) };
}

/**
 * The anchor ordered down in the channel, going in, short of the pool (the user's game, 2026-12-27: let go on the bar, eight cables short, and she would have
 * sat down there till morning): the pilot asks first, if he can see the marks. Once: ordered again, or answered yes, it is let go. Whether he asked.
 */
export function asksShortOfPool(world: World, order: Extract<DeckIntent, { kind: "anchor" }>): boolean {
  const c = world.channel, o = world.officers;
  if (!c || c.shortAsked || !o.enabled || (order.what !== "let-go" && order.what !== "come-to" && order.what !== "moor")) return false;
  if (channelStage(world) !== "line" || !marksSeen(world) || world.t >= barTop(world) || ours(world).ship.aground || ours(world).crew.moored) return false;
  // Brought to by the helm with the way she has, she comes to rest in the pool (round-up.ts, T273).
  if (order.what !== "let-go" && comesUp(world, ours(world)) && byTheLine(comesToRest(world, ours(world))).along >= POOL_FROM) return false;
  c.shortAsked = true;
  const s = marksAsSeen(world)!;
  o.inquiry = { ...ofKind("short-of-pool"), facts: { ...toThePool(s), ...(s.on >= BAR_FROM && s.on <= BAR_TO ? { bar: "yes" } : {}) }, proposal: { kind: "anchor", deck: order }, at: world.t, matter: "short of the pool", offered: true };
  return true;
}

/** The order that her boats are named in, as the captain speaks of them: the launch last. */
const NAMED_IN = ["first-cutter", "jolly-boat", "launch"];
/**
 * The anchor ordered up in the channel with a boat of ours still away (the user's game, 2026-12-27: weighed to be ready for the cutter, she drifted a cable toward the
 * east bank before the boat was up with her, and nobody had said so): every boat of ours that is away, and the side the wind will set her to; null when there is nothing to say. One
 * made fast to her on either side, held there at her work, or in tow of her, is back; and one that is away is away, whoever else lies alongside (berths.ts).
 * `boat`: their names in words, "cutter and the launch".
 */
export function weighedEarly(world: World): { boats: string[]; boat: string; side: "east" | "west" } | null {
  const c = world.channel, stage = channelStage(world);
  if (!c || guideAway(world) || !world.officers.enabled || (stage !== "line" && stage !== "pool") || sweepsOut(ours(world))) return null;
  const me = ours(world), away = Object.keys(me.boats.boats).filter((id) => {
    const v = boatVessel(world, id), o = boatOfficerOf(v);
    return !!v && !besideHer(me, v) && !(o?.duty === "in-tow" && o.towedBy === me.id);
  }).sort((a, b) => NAMED_IN.indexOf(a) - NAMED_IN.indexOf(b));
  if (!away.length) return null;
  const boats = away.map((id) => boatName(me.cls, id)), boat = listWords(boats.map((n, i) => (i ? `the ${n}` : n)));
  const across = Maths.sin(((world.wind.meanDir + world.wind.veer - c.line) * Math.PI) / 180) * world.wind.meanSpeed;
  return Math.abs(across) < SETS_HER ? null : { boats, boat, side: across > 0 ? "east" : "west" };
}

/** How long there is water on the bar yet, in words: "about an hour and a half"; null before there is any, or after. */
export function barLeft(world: World): string | null {
  const b = barWater(world);
  return b && world.t >= b.from && world.t < b.until ? aboutWords(b.until - world.t) : null;
}

/** A course that closes the line by less than this runs beside it (deg). ESTIMATE. */
const CLOSES = 6;
const POINT = 11.25;
/** How far to either side of the course that holds them he will have her steer to bring the marks in one (points), the least first: two while the rock is less than its own breadth from the mill, and else three or more. ESTIMATES. */
const ACROSS = [2, 3, 4, 5], A_LITTLE = 1;
/** The marks no further open than this at the bar (breadths), she is over water that floats her: the channel's floor, and what of its side has water on it. ESTIMATE. */
const FLOATS = 0.85;
/** So little more than he can bear (breadths), and closing, he does not tell her that she is too late for it: she was within two metres, and won it (the second newcomer). ESTIMATE. */
const AS_GOOD_AS = 0.1;
/** She runs on so far (m) before a new course tells. ESTIMATE. */
const TURNS = 100;
/** To windward she wins about this share of what her head promises, with her leeway and whatever tide there is: any seaman's allowance. ESTIMATE. */
const WINS_UP = 0.5;
/** Steered across it for so long (s), the marks should be closing by more than so much (deg). ESTIMATES. */
const SHOULD_TELL = 45, HARDLY = 2;

/** "She'll not win back" stands so long after it was last true (s). ESTIMATE. */
const TAKEN_BACK = 60;

/** Steered across the line for a while, and the marks are no nearer one: he sees that the course does not serve. */
const doesNotServe = (world: World, s: MarksSeen): boolean => {
  const h = steered(world), side = Math.sign(s.open);
  return h !== null && steeredFor(world) >= SHOULD_TELL && Math.abs(norm180(h - world.channel!.line)) < 90 && crossesBy(world, s) * side < HARDLY;
};

/** How she comes back to the line: the course by the whole point (deg), as near the wind as she lies if that is less, and how far across the line that is; and whether, outside the bar, the marks are too wide open for it. */
function backToLine(world: World, s: MarksSeen, asked = false): { steer: number; across: number; late: boolean } {
  const c = world.channel!, v = ours(world), side = Math.sign(s.open), from = world.wind.meanDir + world.wind.veer, least = v.crew.weatherliness.closeHauledTwa, base = holds(world);
  // `asked`: if she were turned in now, whatever she is steering.
  const helm = steered(world), fails = !asked && doesNotServe(world, s), now = helm !== null ? (norm180(helm - base) * side) / POINT : 0;
  const by = (points: number) => {
    let k = points;
    while (k > 1 && Math.abs(norm180(from - (base + side * k * POINT))) < least) k--;
    const steer = norm360(base + side * k * POINT), across = k * POINT, near = c.bar.along - s.on, up = norm180(from - c.line) * side > 0;
    // As near the wind as she lies may be less than the one point: he counts on no more than that (evening 229: the master said that she would not lie the course he had named).
    const lies = Math.max(0, across - (up ? Math.max(0, least - Math.abs(norm180(from - steer))) : 0));
    if (c.bar.along <= s.on || Math.abs(s.open) <= FLOATS) return { steer, across, late: false };
    // He bears them the less open the nearer she is to the bar; and steered as well across as she can lie for a while, and no nearer one, she will not do it.
    const bears = FLOATS + showsAs(Math.max(0, near - (TURNS * k) / 3) * Maths.tan((lies * Math.PI) / 180) * (up ? WINS_UP : 1), s.on);
    return { steer, across, late: Math.abs(s.open) > bears + AS_GOOD_AS || (fails && now > k - 0.5) };
  };
  // As little across it as will do; else more, with the wind free for it, before he calls it too late (evening 71, 2026-12-28).
  const fewest = Math.abs(s.open) < A_LITTLE ? ACROSS[0]! : ACROSS[1]!, tries = ACROSS.filter((k) => k >= fewest && (!fails || k > now + 0.5));
  return (tries.length ? tries : [ACROSS[ACROSS.length - 1]!]).map(by).find((b) => !b.late) ?? by(fewest);
}

/** The marks are still wider open than she could bring together before the bar, if she were turned in for them now. */
function tooWideYet(world: World): boolean {
  const s = marksAsSeen(world);
  return !!s && backToLine(world, s, true).late;
}

/** The course that holds the marks in one, by the whole point: what she came in on, and a point more for each time it has let them open. */
const holds = (world: World): number => norm360(world.channel!.line + (world.channel!.lean ?? 0) * POINT);
/** Brought in on a course so near the line's (points), it is the master's allowance for the set, and he goes on with it. */
const CAME_IN = 1.5, MOST_LEAN = 2;
/** Steady on her course so long (s), and her head within so much of it (deg), how the marks draw is the set and not her turning. ESTIMATES. */
const SETTLED = 60, STEADY = 4;
/** With less way than this (m/s) she slides as much as she sails, and he learns nothing of the set by her course. ESTIMATE. */
const LEARNS_AT = 1;
/** What he has found he keeps, till it is out by so much of a point: he names whole points, and does not change his mind with every look. ESTIMATE. */
const KEEPS_IT = 0.7;
/**
 * He finds the course that holds them in one: by how they draw with her steady on any course, for what she goes across the line more or less than her head promises is the set and her leeway.
 * Till he has seen it he takes up the course she came in on, if it is the line's own or to the westward of it, up into the set, as the master lays her; the user's own slant in from the west was
 * taken for it once, with the marks closing on it, and he would have had her on the east bank (T269). And seeing the marks open though she is steered as he said, he finds that it wants a point more.
 */
function learnTheSet(world: World, s: MarksSeen): void {
  const c = world.channel!, h = steered(world);
  if (h === null || s.on < EARLY_FROM || s.on > POOL_FROM) return;
  const points = norm180(h - c.line) / POINT, head = ours(world).ship.heading;
  if (watched(world) && ours(world).ship.u >= LEARNS_AT && steeredFor(world) >= SETTLED && Math.abs(norm180(head - h)) <= STEADY) {
    // As a speed across the line, which is hers whatever way she has: found while she was slow and kept as an angle, it had her two points up into it at four knots, and through the line unwarned.
    const u = Math.max(0.5, ours(world).ship.u), rad = Math.PI / 180, set = u * (Maths.sin(norm180(head - c.line) * rad) - Maths.sin(crossesBy(world, s) * rad));
    const wants = Math.max(-MOST_LEAN, Math.min(MOST_LEAN, Maths.asin(Math.max(-1, Math.min(1, set / u))) / rad / POINT));
    if (c.lean === undefined || Math.abs(wants - c.lean) > KEEPS_IT) { c.lean = Math.round(wants); c.leaned = world.t; }
    c.leanSeen = true;
    return;
  }
  if (c.lean === undefined) { if (points > -0.5 && points <= CAME_IN) c.lean = Math.round(points); return; }
  const since = c.watched!.helm!.since;
  if (!isOpen(s) || Math.abs(norm180(h - holds(world))) > CLOSES || (c.leaned ?? -1) >= since || steeredFor(world) < SHOULD_TELL || crossesBy(world, s) * s.open > 0) return;
  c.lean = Math.max(-MOST_LEAN, Math.min(MOST_LEAN, c.lean + Math.sign(s.open))); c.leaned = world.t;
}

/** Closing, they are to be in one within so long (s) once she is over water that floats her on either hand. ESTIMATE. */
const IN_GOOD_TIME = 120;
/** How long till the marks are in one, she going so (s), or no more than so far open (breadths); Infinity if they do not close. */
function inOneIn(world: World, s: MarksSeen, slant: number, but = 0): number {
  const across = ours(world).ship.u * Maths.sin((slant * Math.PI) / 180);
  return across <= 0 ? Infinity : Math.max(0, Math.abs(s.open) - but) / showsAs(across, s.on);
}
/** Her head so far across towards the line (deg), the helm but now altered, and the sand not near: he looks how they draw before he speaks. ESTIMATE. */
const WELL_ACROSS = 15;
/** He sees them closing, and soon enough: at the bar she will be where there is water for her, and where there is so already they will be in one within two minutes. The helm but now altered, he goes by the course that holds them. */
function closing(world: World, s: MarksSeen): boolean {
  const u = ours(world).ship.u, h = steered(world), side = Math.sign(s.open);
  if (u < 0.5 || h === null || Math.abs(norm180(h - world.channel!.line)) > 90) return false;
  if (!watched(world) && s.on < MOUTH && norm180(h - world.channel!.line) * side >= WELL_ACROSS) return true;
  const slant = watched(world) ? crossesBy(world, s) * side : norm180(h - holds(world)) * side, toBar = (world.channel!.bar.along - s.on) / u;
  if (slant < HARDLY) return false;
  return toBar > 0 && inOneIn(world, s, slant, FLOATS) <= toBar || (Math.abs(s.open) <= FLOATS && inOneIn(world, s, slant) <= IN_GOOD_TIME);
}

/** The marks will be in one within so long (s), and so much more for each degree she is to turn, with her head more than so much (deg) from the course that holds them so: he says so, for she is so long answering her helm. ESTIMATES. */
const ON_IT_IN = 20, TURNING = 0.6, SLANT = 8;
/** The marks are closing at a slant and she will run across: the course that holds them in one. Null while there is time, or when she is steered so. */
function crossing(world: World, s: MarksSeen): number | null {
  const v = ours(world), slant = crossesBy(world, s) * Math.sign(s.open), steer = holds(world), helm = v.crew.helm.order;
  if (slant <= 0 || v.ship.u < 0.5 || Math.abs(norm180(v.ship.heading - steer)) < SLANT) return null;
  if (inOneIn(world, s, slant) > ON_IT_IN + TURNING * Math.abs(norm180(v.ship.heading - steer))) return null;
  return helm.kind === "course" && Math.abs(norm180(helm.heading - steer)) < CLOSES ? null : steer;
}

/** The marks lost so long ago (s), what he last saw of them is no guide. ESTIMATE. */
const STALE = 45 * 60;
/** In the dark, going in: how far in she should be by the log, from where he last had the marks (m from the pool); null if he had them nowhere in the channel. */
function byTheLog(world: World): number | null {
  const l = world.channel?.lost;
  return l && l.on >= MOUTH && Math.abs(l.open) <= WIDE_OPEN && world.t - l.t < STALE ? l.on + l.run : null;
}
/** She is in the pool as far as anybody aboard can tell: by the marks, or with them gone by the log. */
export const knownInPool = (world: World): boolean => channelStage(world) === "pool" && marksSeen(world) || !marksSeen(world) && (byTheLog(world) ?? -Infinity) >= POOL_FROM;

/** Within so much of the angle he gives for the pool (deg) she is there; and with no more way than this (m/s) she will come no farther up to it. ESTIMATES. */
const IS_THERE = 2, WAY_OFF = 0.4;
/** Her way gone near the pool and no anchor down, he says it again so often (s). */
const SAID_AGAIN = 300;
/**
 * She is somewhere near the pool, the marks in sight and the anchor not let go: the captain has the reading and the moment (T270), and nobody tells him that she is there ("the master notices
 * that we're in the pool - this again is too easy", the user, 2026-12-29).
 */
export function nearPool(world: World): boolean {
  const s = marksAsSeen(world), me = ours(world);
  // Too fast to be brought up there, she is told of it sooner, to have the sail off her.
  const sooner = me.ship.u > TOO_MUCH_WAY && sailsSet(me) ? Math.min(POOL_NEAR, POOL_AT * me.ship.u) : 0;
  return !!s && s.on >= -Math.max(NEARLY_IN, sooner) && channelStage(world) !== "offing" && world.t < barTop(world) && !me.crew.moored && !me.ship.aground && !(me.anchors ?? []).some((a) => a.work || a.where === "down");
}
/** Near it, and through the middle by so much: there is no time to look for it longer. */
export const isThroughPool = (world: World): boolean => nearPool(world) && throughPool(marksAsSeen(world)!);
const throughPool = (s: MarksSeen): boolean => s.spire - Number(toThePool(s).want) > IS_THERE;

/** At anchor among the sands, and the hour for the friends' light not come: they show it once the sun is down (ferry.ts, watchForHer). */
export const inPoolTillDark = (world: World): boolean => { const l = world.lanterns?.[0]; return !!world.channel && !!l && l.answered === undefined && world.t < l.from && !!ours(world).crew.moored && channelStage(world) !== "offing"; };

/** Nearer the wind than she will lie: full and by on that tack is what he has to call for (T284: he called for south by west, and the master said that she'd not lie it). As the master judges it (`takeNearest`). */
function byWind(world: World, steer: number): { by?: string } {
  const v = ours(world), off = norm180(world.wind.meanDir + world.wind.veer - steer);
  return Math.abs(off) < couldLie(v) && !underSweeps(v) ? { by: off > 0 ? "starboard" : "larboard" } : {};
}

/** She is held by an anchor on the ground: one that she rides to, or one laid out to haul on. */
export const ridesToAny = (v: Vessel): boolean => !!v.crew.moored || (v.anchors ?? []).some((a) => a.where === "down");

/** So much water by the lead on the way out (fathoms), got so lately (s), is outside the bar: there is less all the way from the pool. By the casts of six nights (2027-01-01). ESTIMATES. */
const DEEP_OUT = 5, FRESH_CAST = 90;
/**
 * She is over the bar on her way out, and clear of it: by the lead, which has deepened, with the log to say that it is not some hole inside; or with no cast to be had, by the log alone, and
 * then not before she is so far out that the log may be wrong by two cables. He told of the bar on the way in, and nobody told of it on the way out (a night's play, 2027-01-01).
 */
function overTheBar(world: World): { by: "lead" | "log"; fathoms?: number } | null {
  const c = world.channel!, me = ours(world);
  if (channelStage(world) !== "offing" && !me.ship.aground) c.been = true;
  if (!c.been || ridesToAny(me) || me.ship.aground || me.ship.u < WAY_OFF || Math.abs(norm180(me.ship.heading - c.line)) < 90) return null;
  const at = byTheLine(reckonedOf(world)).along, cast = me.sounded && world.t - me.sounded.t <= FRESH_CAST ? me.sounded : undefined;
  if (cast) return at <= BAR_FROM && (cast.fathoms ?? Infinity) >= DEEP_OUT ? { by: "lead", ...(cast.fathoms !== null ? { fathoms: cast.fathoms } : {}) } : null;
  return at <= WELL_OUT ? { by: "log" } : null;
}

/** What he would say of the line and the bar now. */
export function channelChecks(world: World): Seen[] {
  if (!world.channel) return [];
  const c = world.channel, me = ours(world), stage = channelStage(world), s = marksAsSeen(world), out: Seen[] = [], 
    // The morning's water after a night shut in is to go out by: he asked to let go the anchor again, ten minutes after she had weighed under fire (T284).
    goingIn = world.t < barTop(world) && !(c?.night && world.t > c.night.low);
  // Riding to any anchor she can steer no course: the stream anchor or a kedge laid out to haul her off holds her as a bower does (T284).
  const rides = ridesToAny(me), under = !rides && !me.ship.aground;
  if (s) { c.lost = { open: s.open, on: s.on, run: 0, t: world.t }; delete c.dark; }
  watchMarks(world, s, !!s && isOpen(s));
  if (s) learnTheSet(world, s);
  // Wherever he has the conning of her inside the mouth he speaks, for the master leaves the ground to him there (knownGround).
  const inside = !!s && s.on >= MOUTH && s.on < POOL_FROM && (Math.abs(s.open) <= 2 * WIDE_OPEN || pilotConsIn(world));
  if (s && (inside || atTheEntry(world)) && !rides && isOpen(s)) {
    const go = s.open > 0 ? "right" : "left", near = s.on >= MOUTH && Math.abs(s.open) >= SAND_BY, side = Math.sign(s.open);
    const back = backToLine(world, s), helm = me.crew.helm.order, course = steered(world);
    // How they stand is near run on either side of it, and he does not say one thing and then the other in the same minute (a newcomer's play, 2026-12-27).
    if (back.late) c.tooLate = world.t;
    else if (c.tooLate !== undefined && world.t - c.tooLate < TAKEN_BACK && Math.abs(s.open) > FLOATS && s.on < c.bar.along) back.late = true;
    // Steered as he would have her, or as near it, she needs no telling: unless he sees that it does not bring them together.
    const doing = !back.late && course !== null && Math.abs(norm180(course - c.line)) < 90
      && (norm180(course - holds(world)) * side >= back.across - CLOSES || Math.abs(norm180(course - back.steer)) < CLOSES
        // As near it as she will lie, and it serves.
        || (byWind(world, back.steer).by !== undefined && helm.kind === "wind" && !!helm.full && (helm.twa > 0 ? "starboard" : "larboard") === byWind(world, back.steer).by && !doesNotServe(world, s)));
    // Told to stand out, and a course ordered that still takes her in, he says it again. A course ordered that runs beside the line, or from it, is told of again: the line's own course does not bring her to it.
    // Nor of one that had held them till now, and lets them open.
    const away = !back.late && course !== null && steeredSinceOpen(world) && (norm180(course - holds(world)) * side < CLOSES || doesNotServe(world, s)) ? course : null;
    const about = me.crew.manoeuvre, turning = !!about && !about.done && (about.kind === "tack" || about.kind === "wear")
      // Put about and standing out, as he told her to: he does not call her back to the marks before she is clear (the second newcomer: told both within a minute).
      || (Math.abs(norm180(me.ship.heading - c.line)) > 90 && !(helm.kind === "course" && Math.abs(norm180(helm.heading - c.line)) <= 90));
    // And closing in good time they want nothing of him, whatever she steers (T269).
    if (!doing && !turning && !closing(world, s)) out.push(noticed("off-the-line", { grace: 0, matter: `${go}${back.late ? `:late${helm.kind === "course" && Math.abs(norm180(helm.heading - c.line)) < 90 ? `:${Math.round(helm.heading)}` : ""}` : `${away !== null ? ":away" : ""}${near ? ":sand" : ""}`}`, proposal: null,
      facts: { go, toward: s.open > 0 ? "west" : "east", steer: String(Math.round(back.steer)), ...byWind(world, back.steer), ...(back.late ? { late: "yes" } : {}), ...(away !== null ? { away: String(Math.round(away)) } : {}), ...(near ? { near: "yes" } : {}) } }));
  }
  // The light gone with her in the channel: the line by the compass, how the marks stood when he lost them, and the lead. He gives it once, and has no other to give.
  if (!s && c.lost && under) { c.lost.run += me.ship.u * Maths.cos(((me.ship.heading - c.line) * Math.PI) / 180) * Math.min(60, world.t - c.lost.t); c.lost.t = world.t; }
  const run = s ? s.on : byTheLog(world);
  if (!s && run !== null && run < POOL_FROM && goingIn && under && me.ship.u > 0.5 && Math.abs(norm180(me.ship.heading - c.line)) < 90) {
    const l = c.lost!, steer = (c.dark ??= norm360(holds(world) + (isOpen({ ...l, spire: 0 }) ? Math.sign(l.open) * POINT : 0)));
    out.push(noticed("off-the-line", { grace: 0, matter: "dark", proposal: null, facts: { dark: "yes", steer: String(Math.round(steer)), m: String(Math.round(-l.on)), ...(isOpen({ ...l, spire: 0 }) ? { go: l.open > 0 ? "right" : "left" } : {}) } }));
  }
  if (nearEntry(world)) out.push(noticed("near-entry", { grace: 0, matter: "near", proposal: null, facts: { deg: String(ENTRY_ANGLE) } }));
  const bar = barWater(world);
  const keep = s && (inside || atTheEntry(world)) && under ? crossing(world, s) : null;
  if (keep !== null) out.push(noticed("coming-in-one", { grace: 0, matter: s!.open > 0 ? "from the east" : "from the west", proposal: null, facts: { steer: String(Math.round(keep)), ...byWind(world, keep) } }));
  const fast = me.ship.u > TOO_MUCH_WAY && sailsSet(me);
  // Being rounded up, or brought to an anchor: the master has it in hand, and asks for the anchor himself when her way is off (round-up.ts, T273).
  const inHand = !!me.comingTo || !!me.roundedUp || (me.order?.spec.kind === "round-up" && me.order.status === "active");
  if (inHand) { /* nothing of the pool from the pilot */ }
  else if (s && !(rides && !me.crew.moored) && nearPool(world)) {
    // That it is near, once, and how it is found. Then nothing till she is through it with way on her, or her way is gone.
    const how = throughPool(s) && me.ship.u > WAY_OFF ? "past" : me.ship.u <= WAY_OFF ? "stopped" : "near", { now, want } = toThePool(s) as { now: string; want: string };
    if (how === "stopped") c.stillSince ??= world.t; else delete c.stillSince;
    // Lying so she drifts for the bank, and he says it again.
    const again = how === "stopped" ? Math.floor((world.t - c.stillSince!) / SAID_AGAIN) : 0;
    out.push(noticed("pool-near", { grace: 0, matter: again ? `${how}:${again}` : how, proposal: null, facts: { [how]: "yes", want, ...(how === "past" ? { now } : {}), ...(how === "near" && fast ? { way: "yes" } : {}) } }));
  } else if (!s && run !== null && under && goingIn) {
    // The light gone: no angle to be read, and the log is all that anybody has.
    if (run < POOL_FROM && run >= -Math.min(POOL_NEAR, POOL_AT * me.ship.u) && fast) out.push(noticed("pool-near", { grace: 0, matter: "in", proposal: null, facts: { m: String(Math.round(-run)), log: "yes" } }));
    else if (knownInPool(world) && !(me.anchors ?? []).some((a) => a.work)) {
      // With another's question open he tells it, and does not ask: a question would wait behind the other while she ran through (`stepOfficers`).
      const told = !!world.officers.inquiry && world.officers.inquiry.kind !== "pool-near";
      out.push(noticed("pool-near", { grace: 0, matter: "there", facts: { there: "yes", log: "yes", ...(fast ? { way: "yes" } : {}), ...(told ? { told: "yes" } : {}) }, proposal: fast || told ? null : { kind: "anchor", deck: { kind: "anchor", what: "let-go" } } }));
    }
  }
  if (bar && s && inside && world.t >= bar.from && s.on >= BAR_FROM && s.on <= BAR_TO && goingIn && under && me.ship.u > 0 && Math.abs(norm180(me.ship.heading - world.channel.line)) < 90) {
    const { m, want } = toThePool(s) as { m: string; want: string };
    out.push(noticed("on-the-bar", { grace: 0, matter: "in", proposal: null, facts: { m, want } }));
  }
  const over = overTheBar(world);
  if (over) out.push(noticed("on-the-bar", { grace: 0, matter: "out", proposal: null, facts: { out: over.by, ...(over.fathoms !== undefined ? { fathoms: String(over.fathoms) } : {}) } }));
  if (bar && !rides && standsOnEarly(world, bar)) out.push(noticed("bar-water", { grace: 0, matter: "early", proposal: null, facts: { early: String(Math.round(bar.from)) } }));
  if (bar && stage === "offing" && s && s.on >= APPROACH && s.on < MOUTH && Math.abs(s.open) <= TOO_WIDE && world.t < bar.from && ours(world).ship.u > 0.5
    // Not of one who will come to the bar with the water: he had called her in for that himself, and twelve minutes after had her stand off again (T267).
    && !(entryOrdered(ours(world)) && world.t + (BAR_FROM - s.on) / ours(world).ship.u >= bar.from)) {
    out.push(noticed("bar-water", { grace: 0, matter: "wants", proposal: null, facts: { from: String(Math.round(bar.from)) } }));
  }
  if (bar && me.crew.moored && standsInNow(world, bar)) {
    out.push(noticed("bar-water", { grace: 0, matter: "weigh", facts: { open: String(Math.round(bar.from)), light: String(Math.round(marksUntil(world))), weigh: "yes" }, proposal: { kind: "anchor", deck: { kind: "anchor", what: "weigh" } } }));
  } else if (bar && !rides && standsInNow(world, bar)) {
    out.push(noticed("bar-water", { grace: 0, matter: "open", facts: { open: String(Math.round(bar.from)), light: String(Math.round(marksUntil(world))), ...(world.t >= bar.from ? { now: "yes" } : { back: String(Math.max(1, Math.ceil(toTheBar(world, orderedPlace(world, ENTRY)!) / 60))), wet: String(Math.max(1, Math.ceil((namedFrom(bar) - world.t) / 60))), ...(noWayOn(me) ? { lies: "yes" } : {}) }) }, proposal: { kind: "make-for", target: ENTRY, name: orderedPlace(world, ENTRY)!.name } }));
  }
  if (bar && stage !== "offing" && world.t >= bar.from && bar.until - world.t <= SHUTS_WITHIN) {
    out.push(noticed("bar-water", { grace: 0, matter: "going", proposal: null, facts: { until: String(Math.round(bar.until)) } }));
  }
  return out;
}

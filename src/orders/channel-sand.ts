/**
 * What goes wrong in the pilot's channel (docs/design/the-pilots-channel.md, PC8): she touches, or the bar shuts with her inside.
 *
 * The ground does what the ground does everywhere (ground.ts); here is what is to be made of it, and all of it was measured before
 * it was written:
 * - **The tide making, on the bank to windward,** she lifts and blows clear by herself.
 * - **On the bank to leeward** she lifts too, but the wind walks her up it as the water rises. An anchor laid out across the channel and hove on
 *   brings her off, if she touched early enough; neither the sweeps nor her sails do.
 * - **The tide going, or too near its top to give her what she wants,** nothing brings her off tonight, and nobody is to say that anything will.
 *
 * The morning tide rises no higher than the evening's (she is neaped, if she went on at the top of it), so what it costs to get her off is
 * worked from the water she wants at the top of it. The figures marked ESTIMATE are decided here.
 */
import * as Maths from "../core/maths.ts";
import { byTheLine, onTheLine } from "../coast/pilots-bay.ts";
import { depthAt, tideHeight, tideTurns } from "../coast/coast.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { BAR_FROM, barWater, channelStage, OUT, ridesToAny, sailsSet, WELL_OUT, guideAway } from "./channel.ts";
import { noticed, type FindingKind } from "./findings.ts";
import { atFerry, flatDries, GETTING_OUT, soldiersOf, tooLateForFour } from "./ferry.ts";
import { errandBoat, onErrand } from "./landing.ts";
import { aimAbout } from "./kept.ts";
import { tableSpeed } from "./objectives.ts";
import { turningToWeigh } from "./turn-first.ts";
import { pilotSet } from "./pilot-aboard.ts";
import { KNOT } from "../core/units.ts";
import { friendsGone } from "./lanterns.ts";
import { gunServed } from "./field-gun.ts";
import { boatName, shoreBoat } from "./boats.ts";
import { whereSeen } from "./boat-officer.ts";
import { awayAtFerry, sternLanterns } from "./stern-lanterns.ts";
import { draughtOf, riseOf, waterAboard } from "./lighten.ts";
import type { Seen } from "./officers.ts";
import { ours, type World } from "./world.ts";

export interface OnSand {
  /** The bank she is on, and the way to the deep water from it (deg true). */
  side: "east" | "west";
  clear: number;
  /** The wind blows her on to it. */
  lee: boolean;
  /** Tonight's tide has yet to rise as much as she wants, and when it will have (game time, s): not known till she has done running up the sand. */
  lifts: boolean;
  at?: number;
  /** She lacks as much as the top of the tide will give her, within the pilot's reckoning: she may lift then, or not. */
  near?: true;
}

/** What the pilot has made of the sand she is on (`Channel.sand`), which everybody goes by: since when she has been on it, but for a lift or two; when she was last seen on it; and what he said before, if it has come out otherwise. */
export interface SandVerdict { since: number; last: number; says: "lifts" | "near" | "stays"; was?: "lifts" | "near" }

/** How far ahead a tide is looked for (s): a tide and a little. */
const A_TIDE = 13 * 3600;
/** The wind so nearly along the bank blows her neither on nor off (the cosine). ESTIMATE. */
const ALONG = 0.2;
/** The pilot looks at it so long before he speaks, and the first lieutenant tries it so long before he gives the tide up (s). ESTIMATES. */
const PILOT_LOOKS = 20, GIVES_UP = 120;
/** Slower than this (m/s) she has done running up it, and what she wants can be told; and the master's allowance over what she lacks (m; master-asks.ts). */
const STOPPED = 0.1, SPARE = 0.1;
/** The friends go home, and with them the last cause to wait before seeing to the ship (s after 08:00): ten o'clock. ESTIMATE. */
const TOO_LATE = 14 * 3600;

/** What he once said is taken back only for so much (m): twice what he allows himself. */
const MIND_CHANGED = 2 * SPARE;
/**
 * Whether tonight's tide will lift her, by how much more it will rise than she wants (m; null, it has done making). She works in the sand as she lies, and what she wants near the top of the tide
 * is now a hand's breadth less than it will give her and now a hand's breadth more: he said in one minute that she'd lift, and that she was there for the night (T284). So he has three things
 * to say, the middle one that it will be a near thing, and he does not go from one to another for a hand's breadth.
 */
function verdict(world: World, over: number | null): SandVerdict["says"] {
  const was = world.channel!.sand, same = was && world.t - was.last < LETS_DOWN ? was.says : undefined;
  if (over === null) return "stays";
  if (same === "stays") return over >= MIND_CHANGED ? "lifts" : "stays";
  if (same === "near") return over >= MIND_CHANGED ? "lifts" : over < -MIND_CHANGED ? "stays" : "near";
  if (same === "lifts") return over < -SPARE ? "stays" : "lifts";
  return over >= SPARE ? "lifts" : over >= 0 ? "near" : "stays";
}
/** In the morning, with her bowers dug in and the hands heaving, she wants so much the less (m). */
const hoveUpon = (world: World): number => { const n = world.channel!.night; return n && world.t > n.low && n.readied?.includes("bowers") ? BOWERS : 0; };

/** From so long (s) before the low water it is the morning's tide that he speaks of: told as the tide turned, it was told again a minute after, as the morning's (T284). */
const ABOUT_LOW = 1200;
/** What he has to say of it, for telling once: of this grounding, and of this tide; and that she stays, when he had said otherwise, is a thing by itself (T284: the morning's tide failed her, and he had said "she stays" the evening before). */
const sandMatter = (world: World, says: SandVerdict["says"], s: { since: number; was?: string }): string =>
  `${says}|${Math.round(s.since)}${world.channel?.night && world.t > world.channel.night.low - ABOUT_LOW ? "|morning" : ""}${says === "stays" && s.was ? "|after" : ""}`;

/** Kept as he finds it, once she has done running up the sand. */
function keepVerdict(world: World, sand: OnSand | null): void {
  const c = world.channel;
  if (!c || !sand) return;
  const says = !sand.lifts ? "stays" as const : sand.near ? "near" as const : "lifts" as const, was = c.sand && world.t - c.sand.last < LETS_DOWN ? c.sand : undefined;
  // Only what he has told: she is still working up the sand as he looks at it.
  const told = (x: "lifts" | "near") => !!world.officers.memory[`on-the-sand|${sandMatter(world, x, was!)}`];
  const changed = was && was.says !== says && was.says !== "stays" && told(was.says) ? was.says : was?.was;
  c.sand = { since: was?.since ?? world.t, last: world.t, says, ...(changed && says === "stays" ? { was: changed } : {}) };
}

/** Only just on it (m), as her heel comes round on to the bank at anchor; and the water her anchor must lie in, over what she draws (m), for heaving in to bring her off to it. ESTIMATES. */
const JUST_ON = 0.15, CLEAR_AT_ANCHOR = 0.8;
/**
 * Riding to her anchor she has swung on to the bank with the tide past making, and only just: hove in at once, she may come off to her anchor (anchored a hundred yards past the
 * middle of the pool, 2026-12-30: "she'll not come off this tide whatever you do", and she came off by the capstan). Ten minutes later it seldom serves (measured).
 */
export function mayHeaveOff(world: World): boolean {
  const v = ours(world), a = v.ship.aground, down = (v.anchors ?? []).find((x) => x.where === "down" && x.at);
  if (!world.channel || !a || !v.crew.moored || !down?.at || a.lacking > JUST_ON) return false;
  const depth = depthAt(world, down.at);
  return depth >= draughtOf(v) + CLEAR_AT_ANCHOR && (down.out ?? 0) > 3 * depth && down.work?.kind !== "heave";
}

/** How she lies on the sand of the channel; null when she is afloat, or there is no channel. */
export function onSand(world: World): OnSand | null {
  const c = world.channel, v = ours(world), a = v.ship.aground;
  if (!c || !a) return null;
  const side = byTheLine(v.ship).off >= 0 ? "east" as const : "west" as const, clear = norm360(c.line + (side === "east" ? 90 : -90));
  const lee = Maths.cos(((world.wind.meanDir - clear) * Math.PI) / 180) > ALONG;
  const high = tideTurns(world, world.t, A_TIDE).find((x) => x.kind === "high"), low = tideTurns(world, world.t, A_TIDE).find((x) => x.kind === "low");
  const now = tideHeight(world, world.t, v.ship);
  // The tide is making if its top comes before its bottom.
  const making = !!high && !(low && low.t < high.t), says = verdict(world, making ? high.height - now - a.lacking + hoveUpon(world) : null);
  if (!high || says === "stays") return { side, clear, lee, lifts: false };
  if (says === "near") return { side, clear, lee, lifts: true, near: true, at: high.t };
  if (Maths.hypot(v.ship.u, v.ship.v) > STOPPED) return { side, clear, lee, lifts: true };
  let t = world.t;
  while (t < high.t && tideHeight(world, t, v.ship) - now < a.lacking + SPARE) t += 60;
  return { side, clear, lee, lifts: true, at: t };
}

/** Within so much of the way out (deg), with so much way on her (m/s), she is going out; and so much under her keel is enough to go over with (m), though he would not start with it. ESTIMATES. */
const GOING_OUT = 60, HAS_WAY = 0.5, SCRAPES_BY = 0.05;
/** How long (s) she will be in getting down to the bar at the way she has, helped or hindered by the set as the pilot has it; and so much way (m/s) through the water she would want to be there in `left` (s). */
function downToBar(world: World, left: number): { secs: number; wants: number } {
  const c = world.channel!, v = ours(world).ship, out = ((c.line + 180) * Math.PI) / 180, far = Math.max(0, byTheLine(v).along - c.bar.along), s = pilotSet(world, v);
  const set = s.east * Maths.sin(out) + s.north * Maths.cos(out), way = v.u * Maths.cos((v.heading * Math.PI) / 180 - out) + set;
  return { secs: far / Math.max(0.05, way), wants: far / Math.max(1, left) - set };
}
/** Water enough at the bar at an hour to float her over, though not what he would start with. */
const scrapesBy = (world: World, t: number): boolean => { const c = world.channel!; return tideHeight(world, t, onTheLine(c.bar.along)) >= c.bar.dries + draughtOf(ours(world)) + SCRAPES_BY; };

export interface RunForBar {
  /** Till she is down to it at the way she has, and till it shuts (s). */
  secs: number; left: number;
  /** In time; after his hour, and with water enough yet; or too late, as she goes. */
  how: "in time" | "just" | "late";
  /** Her way through the water, what she would want to be there in time, and what the master's table gives her under plain sail on the way out (kn). */
  kn: number; wants: number; best: number;
  sails: boolean; pool: boolean;
}
/** Under way for the bar with water on it yet: whether she will be over it before it shuts, by her speed, the set as the pilot has it and the tide (T284: he gave the minutes left, and not whether she could be there in them). Null, she is not going down to it. */
export function runForBar(world: World): RunForBar | null {
  const c = world.channel, v = ours(world), bar = barWater(world), stage = channelStage(world), out = c ? norm360(c.line + 180) : 0;
  if (!c || !bar || !(stage === "pool" || stage === "line") || ridesToAny(v) || v.ship.aground || world.t < bar.from || world.t >= bar.until || !landingDone(world)) return null;
  // Sail being set, or the master pulling her up to the line to set it: her way now is nothing to go by.
  if (v.sailOrder?.status === "active" || aimAbout(world, "line")) return null;
  if (byTheLine(v.ship).along <= c.bar.along || Math.abs(norm180(v.ship.heading - out)) > GOING_OUT) return null;
  const left = bar.until - world.t, { secs, wants } = downToBar(world, left);
  return {
    secs, left, how: secs <= left ? "in time" : scrapesBy(world, world.t + secs) ? "just" : "late", kn: v.ship.u / KNOT, wants: wants / KNOT,
    best: tableSpeed(v.cls, "plain sail", world.wind.meanSpeed / KNOT, Math.abs(norm180(world.wind.meanDir - out))) ?? 0, sails: sailsSet(v), pool: stage === "pool",
  };
}

/**
 * The hour he gave for the bar is gone by, and she is coming down to it under way: he kept a foot in hand, and there is water to float her over yet when she gets there. Given
 * up for the night here, she was let sit down on the sand with the sea two cables ahead of her (played as told, 2026-12-28).
 */
function clearsYet(world: World): boolean {
  const c = world.channel!, v = ours(world);
  if (v.crew.moored || v.ship.aground || v.ship.u < HAS_WAY || Math.abs(norm180(v.ship.heading - c.line - 180)) > GOING_OUT) return false;
  return scrapesBy(world, world.t + downToBar(world, 1).secs);
}

/** The bar has shut with her inside it, tonight's tide being done; null with no channel, before the tide, and outside or to seaward of it, where she may go when she likes, or going out over it yet. */
export function shutIn(world: World): { opens: number } | null {
  const stage = channelStage(world), bar = barWater(world);
  return stage && stage !== "offing" && bar && bar.from > world.t && (stage === "pool" || byTheLine(ours(world).ship).along >= BAR_FROM) && !clearsYet(world) ? { opens: bar.from } : null;
}

/** The passengers' part of the night is over: landed and the boat back, or too late for it. */
const landingDone = (world: World): boolean => (!!world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore") && !onErrand(world, "land")) || (friendsGone(world) && !onErrand(world, "land")) || world.t >= TOO_LATE;

/** So much of the time for getting out he lets go by for a boat to be sent down to light the bar (s). ESTIMATE. */
const LIGHT_AWAITED = 600;

/**
 * It is time to weigh, if she is to be out over the bar on this tide: the first lieutenant asks, with the jolly boat gone down to the bar with her light, for then the captain means to go.
 * Not with a boat of ours at the beach: that is the captain's own choice, and he has been told what it costs (ferry.ts). But if the boats are to meet her outside, it is asked,
 * for they are not what she waits for.
 */
function timeToWeigh(world: World): Seen[] {
  if (world.channel?.night?.sat) return morningWater(world);
  const v = ours(world), bar = barWater(world), f = soldiersOf(world)?.ferried, meet = !!f?.outside;
  // With no boat gone down to light the bar he waits so long for one to be sent, and then asks all the same.
  if (!bar || !v.crew.moored || channelStage(world) !== "pool" || (!guideAway(world) && !meet && bar.until - world.t > GETTING_OUT - LIGHT_AWAITED) || !landingDone(world) || v.anchors?.some((a) => a.work)) return [];
  if (!meet && (atFerry(f) || f?.emptied !== undefined || onErrand(world, "take-off")) || world.t < bar.from || world.t >= bar.until || bar.until - world.t > GETTING_OUT) return [];
  if (tooLateToWeigh(world)) return [noticed("time-to-weigh", { grace: 0, matter: "late", facts: { until: String(Math.round(bar.until)), late: "yes" }, proposal: null })];
  if (turningToWeigh(world)) return []; // ordered already: she is weighed as soon as her head is round, and a yes weighed her there and then
  return [noticed("time-to-weigh", { grace: 0, facts: { until: String(Math.round(bar.until)), ...whyNow(world) }, proposal: { kind: "anchor", deck: { kind: "anchor", what: "weigh" } } })];
}

/** The anchor weighed and the ship down to the bar, at the best (s): with less than this left of its water she'll not be over it (T284: "It's time we were away. Shall we weigh?", with a minute left). ESTIMATE: five minutes at the capstan and fourteen cables at six knots, less the dozen minutes that the foot he keeps in hand is worth (a newcomer's play, 2026-12-30: she went over it some minutes after his hour). */
const AT_THE_BEST = 420;
/** At anchor in the pool with too little of the bar's water left to get down to it. */
export function tooLateToWeigh(world: World): boolean {
  const bar = barWater(world);
  return !!bar && !!ours(world).crew.moored && channelStage(world) === "pool" && world.t >= bar.from && world.t < bar.until && bar.until - world.t < AT_THE_BEST && !ours(world).anchors?.some((a) => a.work);
}
/** Within so much of her line of keel (deg), the beach is ahead or astern of her. */
const ALONG_KEEL = 45;
/** Why she must not be shut in, told with the first asking and not again (the user, 2026-12-29): when the sand will be dry about her, and how the beach lies from her as she lies. */
function whyNow(world: World): Record<string, string> {
  const v = ours(world), low = tideTurns(world, world.t, A_TIDE).find((x) => x.kind === "low");
  if (world.officers.memory["time-to-weigh|"] || !low) return {};
  let t = world.t;
  while (t < low.t && depthAt(world, v.ship, t) > 0) t += 300;
  const rel = Math.abs(norm180(world.channel!.line - v.ship.heading));
  return depthAt(world, v.ship, t) > 0 ? {} : { dry: String(Math.round(t)), beach: rel < ALONG_KEEL ? "off our bow" : rel > 180 - ALONG_KEEL ? "astern of us" : "where hardly a gun of ours would reach it" };
}

/** She is so long from the pool to the bar (s), the anchor up: he asks so much before there is water on it. ESTIMATE. */
export const TO_THE_BAR = 900;
/** The night gone by on the sand, and the morning's water coming: he does not wait to be asked. */
function morningWater(world: World): Seen[] {
  const v = ours(world), bar = barWater(world);
  if (!bar || v.ship.aground || !v.crew.moored || turningToWeigh(world) || v.anchors?.some((a) => a.work) || world.t < bar.from - TO_THE_BAR || world.t >= bar.until || channelStage(world) === "offing") return [];
  const gun: Record<string, string> = gunServed(world) ? { gun: "yes" } : {}, from: Record<string, string> = world.t < bar.from ? { from: String(Math.round(bar.from)) } : {};
  return [noticed("time-to-weigh", { grace: 0, matter: "morning", facts: { until: String(Math.round(bar.until)), morning: "yes", ...from, ...gun }, proposal: { kind: "anchor", deck: { kind: "anchor", what: "weigh" } } })];
}

/** Far enough to seaward to be clear of the sands by the pilot's line, and yet a bank is close: she is setting down on one, or has little under her. Nobody says then that she is clear. */
const CLOSE_ABOARD: ReadonlySet<FindingKind> = new Set<FindingKind>(["setting-down", "shoal-water", "shoaling-fast", "little-under", "losing-water"]);
export const sandCloseAboard = (world: World): boolean => world.officers.findings.some((f) => CLOSE_ABOARD.has(f.kind));

/**
 * Clear of the sands with a boat of ours still to come out after her: the first lieutenant asks to lie to, once, for he knows which are out, and that they look for her where she
 * was last seen. It was said only to a captain who asked what to do, and a ship that ran on was missed in the dark by her own cutter (2026-12-28).
 */
function boatsToCome(world: World): Seen[] {
  const v = ours(world), m = v.crew.manoeuvre?.kind;
  if (!world.channel || v.crew.moored || v.ship.aground || byTheLine(v.ship).along > WELL_OUT || sandCloseAboard(world) || v.ship.u < HAS_WAY || m === "heave-to" || v.stopping || !landingDone(world)) return [];
  const boat = errandBoat(world), out = [...(boat ? [`the ${boatName(v.cls, boat.id)}`] : []), ...(guideAway(world) ? ["the jolly boat"] : []), ...awayAtFerry(soldiersOf(world)?.ferried).map((id) => `the ${boatName(v.cls, id)}`)];
  if (!out.length) return [];
  const seen = boat && whereSeen(world, boat);
  return [noticed("boats-to-come", {
    grace: 0, matter: "clear", proposal: { kind: "heave-to" },
    facts: { boats: [out.slice(0, -1).join(", "), out.at(-1)!].filter(Boolean).join(" and "), ...(out.length > 1 ? { both: "yes" } : {}), ...(seen?.where === "unseen" ? { unseen: "yes" } : {}), ...(sternLanterns(world) ? { lanterns: "yes" } : {}) },
  })];
}

/** Taking the ground again within so long (s) is the same matter to him. ESTIMATE. */
const LETS_DOWN = 600;

/** A boat sent in with the four now would find too little water on the flat, and bring them back. */
const fourTooLate = (world: World): boolean => { const four = world.shoreParties?.find((p) => p.kind === "passengers"); return !!four && tooLateForFour(world, shoreBoat(world), four.count); };

/** What the pilot says of the sand she is on, and the first lieutenant's question when the tide is lost. */
export function sandChecks(world: World): Seen[] {
  const sand = onSand(world), out: Seen[] = [...timeToWeigh(world), ...boatsToCome(world)];
  if (sand && (!sand.lifts || sand.at !== undefined) && Maths.hypot(ours(world).ship.u, ours(world).ship.v) <= STOPPED) {
    keepVerdict(world, sand);
    out.push(noticed("on-the-sand", {
      // Each time she takes the ground is a new matter: on it a second time, he said nothing of it (a newcomer's play, 2026-12-28); but not each time that the flood lifts her and lets her down again upon the same bank.
      grace: PILOT_LOOKS, proposal: null, matter: sandMatter(world, world.channel!.sand!.says, world.channel!.sand!),
      facts: { ...(sand.near ? { near: "yes" } : {}), ...(!sand.lifts && world.channel!.sand!.was ? { was: world.channel!.sand!.was } : {}), ...(sand.at !== undefined ? { at: String(Math.round(sand.at)), in: String(Math.round(sand.at - world.t)) } : {}), ...(world.channel?.night && world.t > world.channel.night.low ? { morning: "yes" } : {}), ...(!sand.lifts && mayHeaveOff(world) ? { heave: "yes" } : {}), ...(ours(world).crew.moored ? { moored: "yes" } : sand.lee ? { lee: "yes" } : {}), toward: sand.side === "east" ? "west" : "east" },
    }));
  }
  const shut = shutIn(world);
  // Shut in with the four aboard yet (a captain playing from the page, 2026-12-28: nobody told him): it is told, and the landing goes on.
  if (shut && !sand && !landingDone(world)) out.push(noticed("tide-lost", { grace: GIVES_UP, matter: "yet", facts: { yet: "yes", ...(world.t >= flatDries(world) ? { dry: "yes" } : fourTooLate(world) ? { late: "yes" } : {}) }, proposal: null }));
  // While she may be hove off, or the hands are at it, it is not given up.
  const heaving = !!sand && (mayHeaveOff(world) || (!shut && (ours(world).anchors ?? []).some((a) => a.where === "down" && a.work?.kind === "heave")));
  if (((sand && !sand.lifts) || shut) && !heaving && landingDone(world) && !world.channel!.night?.readied && !world.channel!.night?.sat) {
    out.push(noticed("tide-lost", { grace: GIVES_UP, matter: "night", facts: { ...(sand && !ours(world).crew.moored ? { sand: "yes" } : sand ? { sits: "yes" } : {}) }, proposal: { kind: "morning-tide" } }));
  }
  return out;
}

export type Means = "water" | "bowers" | "dig" | "guns";
export interface Morning {
  /** The water she wants yet at the top of the morning tide (m): less than nothing, and the tide floats her by itself. */
  wants: number;
  means: Means[];
  /** When she comes off (game time, s); null, not on that tide. */
  off: number | null;
  low: number;
  /** When the water leaves her and she sits down (game time, s): null, she is on the ground already. And when she has lain over. */
  down: number | null;
  over: number;
}
/** She lies over when the water about her is down to this part of her draught; and the hands are so long about making her ready (s). ESTIMATES. */
const LAIN = 0.6, READIED = 1800;
/** When there is no more than this part of her draught left where she lies, on this ebb: now, if there is no more already. */
function leftWith(world: World, part: number, low: number): number {
  const v = ours(world), water = draughtOf(v) * part;
  let t = world.t;
  while (t < low && depthAt(world, v.ship, t) > water) t += 60;
  return t;
}
/**
 * What each does for her, in metres of water: both bowers dug in and every hand at the capstan; the sand dug from under her at low water by
 * her whole company. Her water started is by her waterplane (lighten.ts). ESTIMATES: a bower alone brought her off some three inches short.
 */
const BOWERS = 0.1, DUG = 0.35;
/** The tide should float her clear by so much (m). ESTIMATE. */
const CLEAR = 0.05;

/** The morning tide for her where she lies now: what must be done to have her off on it, the cheapest first, and when she comes off. */
export function morningTide(world: World): Morning {
  const v = ours(world), turns = tideTurns(world, world.t, 2 * A_TIDE), low = turns.find((x) => x.kind === "low")!, high = turns.find((x) => x.kind === "high" && x.t > low.t)!;
  const now = tideHeight(world, world.t, v.ship), lacks = v.ship.aground?.lacking;
  // Afloat in the pool: the bar is what she waits for.
  const down = lacks !== undefined ? null : leftWith(world, 1, low.t), over = Math.max(world.t + READIED, leftWith(world, LAIN, low.t));
  if (lacks === undefined) return { down, over, wants: -1, means: [], off: barWater(world)!.from, low: low.t };
  const wants = lacks + now - high.height + CLEAR, means: Means[] = [];
  let left = wants;
  for (const [what, gain] of [["water", riseOf(v.cls, waterAboard(v.cls))], ["bowers", BOWERS], ["dig", DUG]] as const) {
    // The bowers are carried out with whatever else is done: it is they that move her.
    if (left <= 0 && !(what === "bowers" && means.length)) continue;
    means.push(what);
    left -= gain;
  }
  if (left > 0) return { down, over, wants, means, off: null, low: low.t };
  const enough = high.height + left;
  let t = low.t;
  while (t < high.t && tideHeight(world, t, v.ship) < enough) t += 60;
  // Floated in the pool before there is water on the bar, she waits for that.
  const bar = barWater(world);
  return { down, over, wants, means, off: Math.max(t, bar && bar.from > world.t ? bar.from : 0), low: low.t };
}

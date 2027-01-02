/**
 * The corvette gone ahead of her fleet (docs/design/level-3-the-fight.md): what our own officers see of it and say, the fight settled and the prize to be taken and
 * sailed off with, and how the day ends. They read nothing of a French captain's mind: that she is signalling somebody is a guess, from her flags and her guns.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { bearingTo, rangeTo, relativeBearing } from "../core/relative.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { GUNS_AT } from "./boarding-guns.ts";
import { LEADS, partyLost, wholeCost, type Band, type Cost } from "./boarding.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { prizeCrewFor } from "./boats.ts";
import { captainOf } from "./captain.ts";
import { beginOpen } from "./laying-on.ts";
import { knownOf } from "./known.ts";
import { pastHer, type Picket } from "./picket.ts";
import { fleetKnown, fleetMiddle, GUNSHOT, offFleet, TOO_NEAR, watchFleet } from "./picket-fleet.ts";
import { comingIn, friendName, judged, minutesOff, nextStage, toldOfComing, watchComing, type Coming } from "./picket-friend.ts";
import { gapBetween } from "./solids.ts";
import { rulingsOf } from "./rulings.ts";
import { portSill } from "./stages.ts";
import { GLASS, hoistsFlying, legible } from "./signals.ts";
import { seeing, vesselTarget } from "./clarity.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

export { minutesOff } from "./picket-friend.ts";
/** How it came out. `away`: she is ours, and clear of the frigate; `left`: she struck and was not taken; `retaken`; `by`: she got past us; `taken`: we are. */
export type PicketEnd = "away" | "left" | "retaken" | "by" | "taken";
export interface PicketWatch {
  /** What has been said, and when. */
  told: Partial<Record<"counsel" | "signal" | "by" | "friend" | "made" | "flags" | "ours" | "back" | "leaving", number>>;
  next: number;
  /** The fight, once it is settled: how, what it cost, how long it took; and whether the ships were fast, so that our people were in her. */
  fought?: { how: "carried" | "struck" | "parted" | "lost"; cost: Cost; minutes: number; fast: boolean; t: number; /** Officers of ours struck down at the head of their people in her: no prize is given to one of them. */ fell?: string[] };
  /** Our people go through her and take her over: when they have. */
  possess?: number;
  taken?: number;
  /** How many of our people are in her. */
  men?: number;
  /** And who has her. */
  officer?: string;
  /** The frigate has her, and not only her own people. */
  theirs?: boolean;
  /** The corvette's own flags were near enough to be read, so that the same three are known again. */
  read?: true;
  /** The frigate coming on, as it is judged and told (picket-friend.ts). */
  coming?: Coming;
  /** Since when the frigate has been out of sight of us and the prize, and they of her. */
  clear?: number;
  /** Since when a struck vessel nobody has taken has had the frigate by her. */
  under?: number;
  over?: { how: PicketEnd; t: number; /** The fleet has him, and neither the corvette nor the frigate. */ fleet?: true };
}

const LOOK_S = 10;
/** People over there already, she is ours so long after she strikes (s): her arms taken from her and somebody at the wheel. And so many are left in her. ESTIMATES. */
const SECURED_S = 300, PRIZE_MEN = 20;
/** From here the two may come to close quarters (m): well inside the distance at which an open-sea fight is given up (boarding-guns.ts). */
const MEETS = NAUTICAL_MILE;
/** She is by us, and he has been told so, and for so long he has not gained on her (s): he has let her go. ESTIMATE. */
const LET_GO_S = 600;
/** She is away from us at this, past us (m); and the prize away with us when the frigate has been out of sight so long (s). ESTIMATES. */
const GONE = 2.5 * NAUTICAL_MILE, OUT_OF_SIGHT_S = 1200;
/** Her flags are made out at this from our deck with a glass (m). ESTIMATE, as in signals.ts for a large flag. */
const FLAGS = 4 * NAUTICAL_MILE;

/** Who takes her over: Mr Lisle, unless he was struck down in her. */
const prizeOfficer = (w: PicketWatch): string => (w.fought?.fell?.includes(LEADS.first) ? "a master's mate" : LEADS.first);
const shipOf = (w: World, id: string): Vessel | undefined => w.ships.find((v) => v.id === id);
const inSight = (w: World, v: Vessel): boolean => { const k = knownOf(ours(w), v.id); return !!k && (k.deck || k.masthead); };
/** The course to be rid of the frigate by: away from her and toward home, as near as two brigs can lie to the wind, and never closer to it (deg true). */
export function prizeCourse(world: World): number {
  const me = ours(world), friend = shipOf(world, world.picket!.frigate), close = me.crew.weatherliness.closeHauledTwa + 4, wind = world.wind.meanDir, HOME = 33;
  const away = friend ? norm360(relativeBearing(me.ship, friend.ship) + me.ship.heading + 180) : HOME;
  // Half way between home and straight away from her, and a whole point at a time, as it would be ordered.
  const want = norm360(HOME + Math.max(-60, Math.min(60, norm180(away - HOME))) / 2), off = norm180(want - wind), h = Math.abs(off) >= close ? want : norm360(wind + (off < 0 ? -close : close));
  const points = [Math.floor(h / 11.25), Math.ceil(h / 11.25)].map((k) => norm360(k * 11.25)).filter((x) => Math.abs(norm180(x - wind)) >= close - 2);
  return points.sort((a, b) => Math.abs(norm180(a - h)) - Math.abs(norm180(b - h)))[0] ?? Math.round(h);
}
export function watchPicket(world: World, p: Picket): GameEvent[] {
  const w = (p.watch ??= { told: {}, next: world.t }), out: GameEvent[] = [], me = ours(world), her = shipOf(world, p.her)!, friend = shipOf(world, p.frigate);
  if (w.over) return out;
  const tell = (who: string, significance: 1 | 2 | 3, data: Record<string, unknown>): void => { out.push({ t: world.t, type: "Picket", significance, data: { who, ...data } }); };
  const finish = (how: PicketEnd): void => { w.over = { how, t: world.t }; tell("first-lieutenant", 3, { what: "over", how, stop: true }); };
  const cv = world.convoy?.vessels.find((x) => x.id === her.id), b = world.handToHand;
  // Near enough for either to think of laying the other aboard: the open-sea fight (laying-on.ts). The ships parted again, it is put by till the next time.
  if (!b && !w.fought && cv?.state === undefined && captainOf(her) && rangeTo(me.ship, her.ship) < MEETS) beginOpen(world, her.id, { careful: captainOf(her)!.temperament === "careful" });
  if (b?.ended?.how === "parted" && b.ended.t < world.t) delete world.handToHand;
  // The fight settled: what it cost is kept, and the two are ordinary ships again. Put by a step late, for the words that tell of it read it.
  else if (b?.ended && b.ended.t < world.t) {
    const down = { ...b.open?.down, ...partyLost(b).leaders }, fell = (Object.keys(down) as Band[]).map((k) => LEADS[k]);
    w.fought = { how: b.ended.how, cost: wholeCost(world, b), minutes: Math.max(1, Math.round((b.ended.t - (p.action ?? b.ended.t)) / 60)), fast: b.guns === undefined && gapBetween(me, her) < GUNS_AT, t: world.t, ...(fell.length ? { fell } : {}) };
    delete world.handToHand;
    if (b.ended.how === "carried" || b.ended.how === "struck") {
      rulingsOf(her).beaten ??= { t: world.t, why: "men" };
      her.officer = null;
      if (w.fought.fast) w.possess = world.t + SECURED_S;
    }
    if (b.ended.how === "lost") { finish("taken"); return out; }
  }
  if (me.rulings?.beaten || world.convoy?.ended === "taken") { finish("taken"); return out; }
  if (w.possess !== undefined && world.t >= w.possess && cv?.state === "struck") {
    delete w.possess; w.men = PRIZE_MEN;
    // The lashings and grapnels are let go, and she is pushed clear.
    if (world.holds) { world.holds.list = []; world.holds.work = []; }
    out.push({ t: world.t, type: "PrizeBoarded", significance: 0, data: { vessel: her.id, men: PRIZE_MEN, officer: prizeOfficer(w), fromShip: true } });
  }
  if (world.t + 1e-9 < w.next) return out;
  w.next = world.t + LOOK_S;
  const told = w.told, once = (k: keyof PicketWatch["told"]): boolean => { if (told[k] !== undefined) return false; told[k] = world.t; return true; };
  const range = rangeTo(me.ship, her.ship), sees = inSight(world, her), free = cv?.state === undefined && !her.rulings?.beaten, past = pastHer(her.ship, me.ship, p.to) > 0;
  const hers = free ? (told.by !== undefined && p.mood === "running" ? "gone" : "fights") : cv?.state === "taken" ? "ours" : "struck";
  const at = (v: Vessel) => ({ ...(v === friend ? { name: friendName(world) } : {}), rel: relativeBearing(me.ship, v.ship), nm: rangeTo(me.ship, v.ship) / NAUTICAL_MILE });
  if (free && sees) {
    if (range < FLAGS && p.signal !== undefined && p.guns.left < 5 && once("signal")) tell("first-lieutenant", 3, { what: "signals", ...at(her), to: p.to, stop: true });
    else if (told.counsel === undefined && knownOf(me, her.id)!.kind !== undefined && range < FLAGS * 1.2 && once("counsel")) tell("first-lieutenant", 3, { what: "counsel", rig: knownOf(me, her.id)!.made?.rig !== undefined ? "brig" : null, ...at(her), heading: her.ship.heading, to: p.to, stop: true });
    if (past && range > 8 * CABLE && p.mood === "running" && once("by")) tell("first-lieutenant", 3, { what: "past", ...at(her), fought: p.action !== undefined, stop: true });
  }
  if (sees && !w.read && hoistsFlying(her, world.t).some((h) => h.kind === "signal") && legible(world, her, me, GLASS).ok) w.read = true;
  const stage = friend && inSight(world, friend) ? nextStage(world, friend, told) : null;
  if (stage === "sail" && once("friend")) tell("lookout", 3, { what: "friend", ...at(friend!), stop: true });
  else if (friend && inSight(world, friend) && (p.friend.mood !== "standing" || stage === "made")) {
    if (p.friend.mood === "back") { delete w.coming; if (told.friend !== undefined && once("back")) tell("master", 2, { what: "friend-back", ...at(friend), stop: true }); }
    else {
      const c = (w.coming ??= { seen: [], told: [] }), mark = watchComing(world, friend, c), mins = comingIn(world, friend);
      const say = (what: string, more: Record<string, unknown> = {}): void => { tell("master", 3, { what, ...at(friend), mins, hers, ...more, stop: true }); toldOfComing(c, mins); };
      if (stage === "made" && once("made")) { told.friend ??= world.t; say("friend-made", { ...(knownOf(me, friend.id)!.made?.rig === undefined ? { endOn: true } : {}), hullDown: seeing(world, me, "deck", vesselTarget(friend)).hidden >= portSill(friend.cls) }); }
      else if ((stage === "flags" || stage === "flags-end-on") && once("flags")) tell("first-lieutenant", 3, { what: "friend-flags", ...at(friend), endOn: stage === "flags-end-on", same: !!w.read && told.signal !== undefined, stop: true });
      // No time is given while nobody has spoken of her, or while she is a far sail and has not been watched long enough to judge how she comes.
      else if (mark !== null && (told.made !== undefined || (told.friend !== undefined && judged(world, c)))) if (mark === "level") say("friend-level"); else { say("friend-in", { mark }); c.told.push(mark); }
    }
  } else if (w.coming) w.coming.seen = []; // out of sight: judged afresh when she is seen again
  // The fleet, by what can be seen of it from here (picket-fleet.ts); the frigate first, while she is in sight and nobody has spoken of her.
  const frigate = friend && inSight(world, friend) && p.friend.mood !== "back" ? friend : null, mid = fleetMiddle(world), sight = mid && watchFleet(world, !!friend && seeing(world, me, "masthead", vesselTarget(friend)).clarity > 0 && told.friend === undefined && told.made === undefined);
  if (mid && sight) {
    const to = norm360(bearingTo(me.ship, mid)), off = { to, rel: relativeBearing(me.ship, mid), ...(frigate && Math.abs(norm180(bearingTo(me.ship, frigate.ship) - to)) < 34 ? { beyond: friendName(world) } : {}) };
    if (sight.what === "sails") tell("lookout", 3, { what: "fleet", ...off, stop: true });
    else if (sight.what === "ships") tell("lookout", 3, { what: "fleet-ships", aloft: "Mr Hext", ...off, stop: true });
    else { tell("lookout", 3, { what: "line", aloft: "Mr Hext", count: sight.count, course: p.fleet!.course, stop: true }); if (Math.abs(norm180(to - world.wind.meanDir)) > 112) tell("master", 2, { what: "line-off", ...(frigate ? { mins: minutesOff(world, frigate), name: friendName(world) } : {}) }); }
  }
  if (fleetKnown(world) !== null) {
    const off = offFleet(world);
    if (off.line < GUNSHOT) { finish("taken"); w.over!.fleet = true; return out; }
    if (off.any < TOO_NEAR && p.fleet!.told.near === undefined) { p.fleet!.told.near = world.t; tell("master", 3, { what: "fleet-near", stop: true }); }
  }
  if (cv?.state === "taken") {
    if (w.taken === undefined) { w.taken = world.t; w.men ??= prizeCrewFor(her.cls); w.officer = prizeOfficer(w); }
    if (world.t - w.taken >= 30 && once("ours")) tell("first-lieutenant", 3, { what: "ours", wind: world.wind.meanDir, kn: toKnots(world.wind.meanSpeed), friend: friend && inSight(world, friend) ? at(friend) : null, stop: true });
    // Away with her: the frigate has gone back, or has been out of sight of both for so long.
    const hid = friend ? [me, her].every((x) => { const k = knownOf(friend, x.id); return !k || (!k.deck && !k.masthead); }) : true;
    if (!hid || (friend && inSight(world, friend))) delete w.clear; else w.clear ??= world.t;
    if ((p.friend.mood === "back" && rangeTo(friend!.ship, her.ship) > GONE) || (w.clear !== undefined && world.t - Math.max(w.clear, w.taken) >= OUT_OF_SIGHT_S)) finish("away");
  } else if (w.taken !== undefined && cv?.retakenBy) {
    if (!friend || rangeTo(me.ship, friend.ship) > GONE || p.friend.mood === "back") finish("retaken");
  } else if (cv?.state === "struck") {
    // Struck, and nobody in her: the frigate beside her, or left behind, she is French again.
    if (friend && rangeTo(friend.ship, her.ship) < 3 * CABLE && range > 3 * CABLE) { w.under ??= world.t; if (world.t - w.under > 120) { w.theirs = true; finish("left"); return out; } } else delete w.under;
    const sent = world.ships.some((v) => { const o = boatOfficerOf(v); return o?.duty === "possessing" && o.prize === her.id && rangeTo(v.ship, her.ship) < range; });
    if (range > NAUTICAL_MILE && !sent && once("leaving")) tell("first-lieutenant", 3, { what: "leaving", ...at(her), stop: true });
    if (range > GONE + NAUTICAL_MILE) finish("left");
  } else if (free && ((range > GONE && (past ? world.t - (told.by ?? world.t) > LET_GO_S && minutesOff(world, her) === null : p.action !== undefined && p.mood === "running")) || (!sees && world.t - (knownOf(me, her.id)?.lostAt ?? world.t) > OUT_OF_SIGHT_S))) finish("by");
  return out;
}

/**
 * The escorts together (tickets.md, T71; docs/design/the-escorts-together.md): two escorts fighting as consorts under
 * the commodore's orders, given before the action as a commodore gave his consort written orders before sailing
 * (docs/references/escorts-together.md). The game since T72; `--escorts as-now` runs none of it.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { closingRate, rangeTo, relativeBearing } from "../core/relative.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { GATHER_ON } from "./convoy.ts";
import type { Captain, Look } from "./captain.ts";
import type { RuleFacts } from "./captain-rules.ts";
import { clarity, vesselTarget } from "./clarity.ts";
import { spokenName } from "./known.ts";
import { sightOf } from "./sight.ts";
import { GLASS, haulDown, hoistsFlying, hoistsOf, inSight, legible, makeHoist, NOTICE_TIME, READ_TIME, type Hoist } from "./signals.ts";
import { CLOSE, rakeOf, reachOf, sideBearing, type ShipSeen } from "./tactics.ts";
import type { GameEvent } from "./types.ts";
import { weatherlier, windwardWords } from "./windward-fight.ts";
import { ours, rngOf, type Vessel, type World } from "./world.ts";

/** His captain, if a coded captain commands her (captain.ts's `captainOf`, kept here to keep this module below it). */
const captainOf = (v: Vessel | undefined): Captain | null => (v?.officer?.kind === "captain" ? v.officer : null);

/**
 * The commodore's orders, given at the start: the commodore (the brig the convoy gathers on) holds the enemy's
 * broadside, and the other escort rakes her. Each captain knows his part and his consort's name, nothing more. A world
 * with no convoy, or without two escorts under a commodore, is left as it is. Returns whether the orders were given.
 */
/** How the level's escorts fight (T72): together under the commodore's orders, or each alone as before ("as-now", kept in the world only where there are two escorts to fight so). */
export function setEscorts(world: World, mode: "as-now" | "coordinated"): void {
  if (mode === "coordinated") { giveConsortOrders(world); return; }
  if ((world.convoy?.vessels.filter((x) => x.role === "escort").length ?? 0) >= 2) world.escorts = "as-now";
}

export function giveConsortOrders(world: World): boolean {
  const escorts = world.convoy?.vessels.filter((x) => x.role === "escort").map((x) => world.ships.find((v) => v.id === x.id)) ?? [];
  const brig = escorts.find((v) => v?.id === GATHER_ON), other = escorts.find((v) => v && v.id !== GATHER_ON);
  const hold = captainOf(brig), rake = captainOf(other);
  if (!hold || !rake) return false;
  hold.consort = { role: "hold", with: other!.id };
  rake.consort = { role: "rake", with: brig!.id };
  world.escorts = "coordinated";
  return true;
}

/**
 * Her broadside threatens a ship (T71): within THREAT_SHARE of her carronades' reach (or half her long guns' if she has
 * none), and either in her broadside's arc or ahead of her within BOW_ON, where a turn of the helm brings it to bear.
 * ESTIMATES: half as far again as her carronades reach gives the raker time to haul off before they tell.
 */
export const THREAT_SHARE = 1.5, BOW_ON = 30;
export function threatens(her: ShipSeen, at: { x: number; y: number }): boolean {
  const reach = reachOf(her.cls), threat = reach.carronade > 0 ? THREAT_SHARE * reach.carronade : 0.5 * reach.long;
  if (rangeTo(her, at) > threat) return false;
  return sideBearing(her, at) !== null || Math.abs(relativeBearing(her, at)) <= BOW_ON;
}

/** His consort, while she fights: not beaten, struck or gone. */
export function consortOf(l: Pick<Look, "world" | "c">): Vessel | null {
  const id = l.c.consort?.with, mate = id ? l.world.ships.find((v) => v.id === id) : undefined;
  return mate && !mate.rulings?.beaten ? mate : null;
}

/**
 * The facts of the commodore's orders as he sees them (`RuleFacts.consort`): his part; whether her broadside threatens
 * him; and his consort, by his own sight of her (null, not seen, threatens nothing he knows of). Nothing when he has
 * no orders, or his consort no longer fights: then he fights alone, as now.
 */
export function consortFacts(l: Look): RuleFacts["consort"] {
  const role = l.c.consort?.role, mate = consortOf(l);
  if (!role || !mate || l.c.consort?.recalled) return undefined;
  const seen = sightOf(l.world, l.v, mate);
  const pressed = role === "rake" && !!seen && seen.lost === undefined && closesOn(l.her, seen);
  return { role, onMe: threatens(l.her, l.me), onConsort: !!seen && threatens(l.her, seen), ...(pressed ? { pressed: true } : {}) };
}

/** She presses a ship to board or rake her (T171): close aboard, or in a raking position within her carronades' reach (her long guns' half, if she has none). */
export function closesOn(her: ShipSeen, at: ShipSeen): boolean {
  const range = rangeTo(her, at), reach = reachOf(her.cls);
  return range <= CLOSE || (range <= (reach.carronade || reach.long / 2) && rakeOf(her, at) !== null);
}

/**
 * The raker's station (T71): on her quarter, this far from her bow (deg), on the side away from the holder, outside her
 * broadside's arc (45 degrees either side of her beam), so that she must choose which broadside to fight and the
 * holder's shot does not carry towards the raker (*Seagull*, 1808: "a position on each quarter"). ESTIMATE.
 */
export const QUARTER = 150;
/** The holder this near ahead or astern of her (deg): he is on neither side, and the raker keeps the quarter she has. */
const ENDWAYS = 20;

/**
 * One quarter counts as the weather one when it lies this much more to windward than the other, as the sine of the angle
 * between the enemy's course and the wind (T171): the wind more than about twenty degrees off her bow or stern. ESTIMATE.
 */
const WEATHER_LEAD = 0.35;

/**
 * The weather quarter, for a raker closer-winded than the enemy (T171): from there she can always come down or haul off.
 * With neither quarter to windward of the other, as below. Otherwise the beam of hers the raker keeps: her quarter away from the holder as the raker sees him; else the one she has, or the side she is on. */
export function quarterBeam(l: Look, held: number | undefined): number {
  if (weatherlier(l)) {
    const wind = Maths.sin((norm180(l.f.wind.from - l.her.heading) * Math.PI) / 180);
    if (Math.abs(wind) >= WEATHER_LEAD) return wind > 0 ? QUARTER : -QUARTER;
    if (held !== undefined) return held;
  }
  const mate = consortOf(l), seen = mate ? sightOf(l.world, l.v, mate) : null;
  const rel = seen ? relativeBearing(l.her, seen) : null;
  if (rel === null || Math.abs(rel) < ENDWAYS || Math.abs(rel) > 180 - ENDWAYS) return held ?? (l.f.myAspect >= 0 ? QUARTER : -QUARTER);
  return rel >= 0 ? -QUARTER : QUARTER;
}

/** The raker keeps within this of the holder (m): in sight of him, and of the convoy he guards (Regs 1790, "Of Convoys"). ESTIMATE. */
export const LEASH = 2 * NAUTICAL_MILE;

/** Where the raker steers back to, when she is further than `limit` from the holder as she last saw him; else null. */
export function leash(l: Look, limit = LEASH): { x: number; y: number } | null {
  const mate = consortOf(l), seen = mate ? sightOf(l.world, l.v, mate) : null;
  return seen && rangeTo(l.me, seen) > limit ? { x: seen.x, y: seen.y } : null;
}

/** The holder supports the raker while he lies within this of the enemy (m), the range he means to hold: further off, she fights alone (T205). ESTIMATE. */
export const SUPPORTED = 4 * CABLE;

/**
 * Where the raker, hunted, draws the fight (T205; the user, 2026-12-22: "she should try to maneuver so that she is not alone
 * in a running fight - she will want to bring vigilante into the fight before she is done"): the holder, as she sees him,
 * when the enemy's broadside threatens her and he is too far off to support her; else null, and she hauls off as before.
 */
export function holderToJoin(l: Pick<Look, "world" | "c" | "v" | "her">): { x: number; y: number } | null {
  if (!raking(l) || !threatens(l.her, l.v.ship)) return null;
  const mate = consortOf(l), seen = mate ? sightOf(l.world, l.v, mate) : null;
  return seen && seen.lost === undefined && rangeTo(l.her, seen) > SUPPORTED ? { x: seen.x, y: seen.y } : null;
}

/**
 * Whether the holder makes all the sail he can carry to come up with the raker (T205): he sees the enemy's broadside
 * threaten her, and he is himself out of the enemy's reach and his own. Within it he keeps his fighting sail.
 */
export function comesUp(l: Pick<Look, "world" | "c" | "v" | "her">): boolean {
  if (l.c.consort?.role !== "hold") return false;
  const mate = consortOf(l), seen = mate ? sightOf(l.world, l.v, mate) : null;
  return !!seen && seen.lost === undefined && threatens(l.her, seen) && outOfReach(l);
}
/** He is out of the enemy's long guns' reach, and she of his. */
export const outOfReach = (l: Pick<Look, "v" | "her">): boolean => rangeTo(l.her, l.v.ship) > Math.max(reachOf(l.her.cls).long, reachOf(l.v.cls).long);

/** Whether he fights as the raker under the commodore's orders now: his part, and his consort still fighting. */
export const raking = (l: Pick<Look, "world" | "c">): boolean => l.c.consort?.role === "rake" && !l.c.consort.recalled && !!consortOf(l);
/** Whether he is the raker, recalled by the holder's signal: he keeps within UNDER_LEE of the holder. */
export const recalled = (l: Pick<Look, "world" | "c">): boolean => l.c.consort?.role === "rake" && !!l.c.consort.recalled && !!consortOf(l);
/** Recalled, the raker keeps this near the holder (m): under his guns. ESTIMATE. */
export const UNDER_LEE = 2 * CABLE;

/**
 * The commodore's signals to his consort (T71, E5), in the French book as the game has it (its numbers the game's own,
 * as our small book's are: signals.md, section 7): "close the commodore", and "take your station" in the action.
 */
export const CONSORT_SIGNAL = { recall: 21, station: 22 } as const;
/** He recalls the raker when the enemy's broadside has been on her this long, as he sees them; and sends her back once she has lain clear this long (s). ESTIMATES. */
export const RECALL_S = 120, RESUME_S = 300;
/** The same signal of the commodore's is told again by our officer of the watch only after this (s; T81, 11). */
const CONSORT_TOLD_S = 300;
/** A signal comes down once answered this long (s), as ours to the prizes. */
const DOWN_AFTER = 20;
/** Her signal midshipman looks again this soon (s) when he could not make it out. */
const LOOK_AGAIN = 15;

/** The holder hoists a signal to his consort, hauling down any still flying to her; null if he has none. */
export function signalConsort(world: World, holder: Vessel, kind: keyof typeof CONSORT_SIGNAL): Hoist | null {
  const k = captainOf(holder)?.consort, mate = k ? world.ships.find((v) => v.id === k.with) : undefined;
  if (!k || !mate) return null;
  for (const h of hoistsOf(holder)) if (h.kind === "consort" && h.down === undefined) haulDown(world, h);
  k.signalled = kind;
  delete k.since;
  return makeHoist(world, holder, { kind: "consort", number: CONSORT_SIGNAL[kind], to: [mate.id] });
}

/** One step of the consorts' signals, under the commodore's orders only: the holder's watch on the raker, the raker's on his flags, and ours on his flags. */
export function stepConsorts(world: World): GameEvent[] {
  if (world.escorts !== "coordinated") return [];
  for (const v of world.ships) {
    const c = captainOf(v);
    if (!c?.consort || !c.fighting || v.rulings?.beaten) continue;
    const mate = consortOf({ world, c });
    if (!mate) continue;
    if (c.consort.role === "hold") holderWatch(world, v, c, mate);
    else rakerWatch(world, v, c, mate);
  }
  return [...ourWatch(world), ...(world.forecast ? [] : watchRelief(world))];
}

/**
 * Our officer of the watch reports each of the commodore's signals to his consort once, when our glass would see it
 * (T72): by the sight rules the consort's own lookout notices it by (`inSight`, GLASS). Seen, not read: a French
 * signal book is not ours. Significance 0, so no auto-pause stops for it. No dice are drawn: what we see changes
 * nothing in the fight.
 */
function ourWatch(world: World): GameEvent[] {
  const us = ours(world), cv = world.convoy;
  if (!cv) return [];
  const out: GameEvent[] = [];
  for (const v of world.ships) {
    if (captainOf(v)?.consort?.role !== "hold") continue;
    for (const h of hoistsFlying(v, world.t)) {
      const key = `${v.id}:${h.serial}`;
      if (h.kind !== "consort" || cv.consortSeen?.includes(key) || !inSight(world, v, us, GLASS)) continue;
      (cv.consortSeen ??= []).push(key);
      // The same signal again within five minutes is not told again (T81, 11: eight in 26 minutes in uat-14).
      const last = cv.consortTold?.[v.id];
      if (last && last.number === h.number && world.t < last.t + CONSORT_TOLD_S) continue;
      (cv.consortTold ??= {})[v.id] = { t: world.t, ...(h.number !== undefined ? { number: h.number } : {}) };
      const to = world.ships.find((x) => x.id === h.to?.[0]);
      out.push({ t: world.t, type: "ConsortSignalSeen", significance: 0, data: { vessel: v.id, name: v.ship.name, ...(to ? { escort: to.ship.name } : {}) } });
    }
  }
  return out;
}

/** The holder recalls the raker when the enemy's broadside has lain on her RECALL_S (not while he presses a beaten sloop), and sends her back to her station when she has lain clear, or under his lee, RESUME_S. */
function holderWatch(world: World, v: Vessel, c: Captain, mate: Vessel): void {
  const k = c.consort!, enemy = world.ships.find((x) => x.id === c.enemy);
  const her = enemy ? sightOf(world, v, enemy) : null, seen = sightOf(world, v, mate);
  const threatened = !!her && !!seen && threatens(her, seen);
  // Pressing a sloop he takes for beaten (press.ts), he does not call the raker off her: that is both their duty. Recalled,
  // she is sent back once she has lain clear, or close under his guns, where her broadside bears on them both.
  const near = !!seen && rangeTo(v.ship, seen) <= 1.5 * UNDER_LEE;
  const waiting = k.signalled === "recall" ? !threatened || near : threatened && !c.pressing;
  if (!waiting) delete k.since;
  else if (world.t - (k.since ??= world.t) >= (k.signalled === "recall" ? RESUME_S : RECALL_S)) signalConsort(world, v, k.signalled === "recall" ? "station" : "recall");
  // Answered, it comes down.
  for (const h of hoistsOf(v)) {
    if (h.kind !== "consort" || h.down !== undefined) continue;
    const a = hoistsOf(mate).find((x) => x.answers?.serial === h.serial && x.answers.vessel === v.id);
    if (a && a.up <= world.t - DOWN_AFTER) { haulDown(world, h); haulDown(world, a); }
  }
}

/** The raker's watch on the holder's flags: noticed, read with the glass when legible, answered, and obeyed. */
function rakerWatch(world: World, v: Vessel, c: Captain, holder: Vessel): void {
  const k = c.consort!;
  const h = hoistsFlying(holder, world.t).filter((x) => x.kind === "consort" && x.to?.includes(v.id) && !k.answered?.includes(x.serial)).at(-1);
  if (!h) { delete k.reading; return; }
  if (k.reading?.serial !== h.serial) {
    if (!inSight(world, holder, v, GLASS)) return;
    const dice = rngOf(world, v);
    k.reading = { serial: h.serial, lookAt: world.t + Math.round(dice.range(NOTICE_TIME[0], NOTICE_TIME[1])) + Math.round(dice.range(READ_TIME[0], READ_TIME[1])) };
    return;
  }
  if (world.t < k.reading.lookAt) return;
  if (!legible(world, holder, v, GLASS).ok) { k.reading.lookAt = world.t + LOOK_AGAIN; return; }
  makeHoist(world, v, { kind: "answer", answers: h });
  (k.answered ??= []).push(h.serial);
  delete k.reading;
  k.recalled = h.number === CONSORT_SIGNAL.recall;
}

/** Whether the raker comes down now to draw the enemy off her consort, pressed (T171): standing to rake her, by the raker's own sight of them. */
function comesDown(world: World, v: Vessel, c: Captain, mate: Vessel): boolean {
  if (c.consort?.role !== "rake" || c.consort.recalled || c.pressing || c.boarding || c.plan?.kind !== "rake") return false;
  const enemy = world.ships.find((x) => x.id === c.enemy), her = enemy ? sightOf(world, v, enemy) : null, seen = sightOf(world, v, mate);
  return !!her && !!seen && seen.lost === undefined && closesOn(her, seen);
}

/** Her coming down is not told again within this (s; T171, 4). ESTIMATE. */
export const RELIEF_AGAIN_S = 1800;
/** Closing us at this and more (kn), anyone on our deck can see she stands down towards us. ESTIMATE. */
const COMING_KN = 1;

/**
 * The first lieutenant sees the raker come down on us while we press her consort (T171, 4): once for each time she does
 * it, when she can be seen from our deck to be closing us, and not again within RELIEF_AGAIN_S. Said only, and no fast run
 * stopped for it, when the captain has been asked of her raking us already and holds on (T261).
 */
function watchRelief(world: World): GameEvent[] {
  const out: GameEvent[] = [], us = ours(world);
  for (const v of world.ships) {
    const c = captainOf(v), k = c?.consort;
    if (!c || k?.role !== "rake") continue;
    const mate = v.rulings?.beaten ? null : consortOf({ world, c });
    if (!mate || !comesDown(world, v, c, mate)) { if (k.down) delete k.down.now; continue; }
    if (k.down?.now || (k.down?.told !== undefined && world.t - k.down.told < RELIEF_AGAIN_S)) continue;
    const me = sightOf(world, us, us), her = sightOf(world, us, v);
    if (!me || !her || her.lost !== undefined || closingRate(me, her) < COMING_KN * KNOT) continue;
    if (spokenName(world, v.id) === null || clarity(world, us, "deck", vesselTarget(v)) <= 0) continue;
    k.down = { now: true, told: world.t };
    out.push({ t: world.t, type: "EscortComesDown", significance: us.quarters?.rakes?.[v.id] === "asked" ? 1 : 2, data: { vessel: v.id, name: v.ship.name, consort: spokenName(world, mate.id) } });
  }
  return out;
}

/** The god view's words for an escort under the commodore's orders (T71, E6): her part as she plays it, and the holder's signal flying to the raker. */
export function consortWords(world: World, v: Vessel): { doing?: string; signal?: string } {
  const c = captainOf(v), k = c?.consort;
  const windward = c ? windwardWords(world, v, c) : null;
  if (windward) return { doing: windward };
  if (!c || !k) return {};
  const mate = consortOf({ world, c }), mateName = world.ships.find((x) => x.id === k.with)?.ship.name ?? k.with;
  const enemy = world.ships.find((x) => x.id === c.enemy), her = enemy ? sightOf(world, v, enemy) : null;
  const doing = !mate ? `fights alone: the ${mateName} is beaten`
    : k.role === "rake" && k.recalled ? "recalled: closing the commodore"
    : k.role === "rake" && comesDown(world, v, c, mate) ? `comes down to draw her off the ${mateName}`
    : k.role === "rake" && her && holderToJoin({ world, c, v, her }) ? `hunted: hauls off towards the ${mateName}`
    : k.role === "rake" && her && threatens(her, { x: v.ship.x, y: v.ship.y }) ? "commodore's orders: hauls off, her broadside bears"
    : k.role === "rake" ? `commodore's orders: rakes her from her quarter${c.plan?.beam === undefined ? "" : c.plan.beam > 0 ? " (starboard)" : " (larboard)"}`
    : her && comesUp({ world, c, v, her }) ? `commodore's orders: makes all sail to come up with the ${mateName}`
    : her && (() => { const seen = sightOf(world, v, mate); return !!seen && threatens(her, seen); })() ? `commodore's orders: closes to draw her broadside off the ${mateName}`
    : "commodore's orders: holds her broadside at long shot";
  const h = hoistsOf(v).filter((x) => x.kind === "consort" && x.down === undefined).at(-1);
  const answered = h && mate && hoistsOf(mate).some((a) => a.answers?.serial === h.serial && a.answers.vessel === v.id && a.up <= world.t);
  const signal = h ? `to the ${mateName}: ${h.number === CONSORT_SIGNAL.recall ? "close the commodore" : "take your station"}${answered ? " (answered)" : ""}` : undefined;
  return { doing, ...(signal ? { signal } : {}) };
}

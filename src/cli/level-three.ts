/**
 * Level 3 as one piece (docs/design/level-3-joined.md; a prototype, started by name, `level-three`): the morning of the fight (picket-level.ts), and then the road home
 * with the news (news-level.ts, news-flow.ts). Here is what the one hands to the other, by what really happened in it.
 */
import { toLatLon } from "../core/geo.ts";
import { toKnots } from "../core/units.ts";
import { sparesOf } from "../crew/bending.ts";
import type { Aloft, AfterThePicket } from "../exercise/news.ts";
import { LEADS } from "../orders/boarding.ts";
import { fleetKnown, OF_THE_LINE } from "../orders/picket-fleet.ts";
import { wellFeet } from "../orders/water.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import { speedLeft } from "../present/sailing-frame.ts";

export const LEVEL_THREE = "level-three";
/** So much in the well (feet), a foot and more over what is always in it, is a thing that he would be told of. */
const WET = 2.5;

/** The road home is before him: every end of the morning but two. Taken, he has no road; and let by, with nobody hailed to the southward, he has no news. */
export function goesOn(world: World): boolean {
  const w = world.picket?.watch, how = w?.over?.how;
  return !!how && how !== "taken" && (how !== "by" || fleetKnown(world) !== null);
}

/**
 * How a vessel is aloft when the decks are cleared. The sails shot away from spars that stand are bent again from the sail room while it has one of each (`sparesOf`),
 * which the boatswain sees to before anybody sleeps; the prize has nobody to do it. A sail shot through stays as it is, and so does a mast.
 */
function aloftOf(v: Vessel, bends: boolean): Aloft {
  const { cls, ship } = v, out: Aloft = { sails: {}, gone: [], away: [] };
  for (const s of cls.sections) if (ship.sectionsLost[s.id] && !cls.sections.some((x) => x.mast === s.mast && x.level < s.level && ship.sectionsLost[x.id])) out.gone.push(s.id);
  for (const spec of cls.sails) {
    const s = ship.sails[spec.id]!, fell = !!ship.sectionsLost[spec.section];
    if (fell || ((s.lost || s.split) && !(bends && sparesOf(cls, ship, spec.id) >= 1))) { out.sails[spec.id] = { lost: true }; if (!fell) out.away.push(spec.id); }
    else if (!s.lost && !s.split && s.holes) out.sails[spec.id] = { holes: s.holes };
  }
  return out;
}
/** The share of her speed left to her so. */
function leftWith(v: Vessel, aloft: Aloft, kn: number): number {
  const sails = Object.fromEntries(Object.entries(v.ship.sails).map(([id, s]) => [id, { ...s, lost: false, split: false, holes: 0, ...aloft.sails[id] }]));
  return speedLeft({ ...v, ship: { ...v.ship, sails } }, kn);
}

/** What came of the morning, for the road home. Only where the road goes on (`goesOn`). */
export function afterTheMorning(world: World): AfterThePicket {
  const p = world.picket!, w = p.watch!, me = ours(world), her = world.ships.find((v) => v.id === p.her)!, r = me.rulings, c = w.fought?.cost, s = me.soldiers, kn = toKnots(world.wind.meanSpeed);
  const how = w.over!.how as Exclude<NonNullable<AfterThePicket["how"]>, never>, aloft = aloftOf(me, true), hers = aloftOf(her, false), fell = w.fought?.fell?.includes(LEADS.first), by = w.officer ?? LEADS.first;
  return {
    hurt: leftWith(me, aloft, kn) < 0.99, aloft, ...(wellFeet(me) >= WET ? { well: wellFeet(me) } : {}),
    hermine: how === "away" ? { papers: true, by, men: w.men!, left: leftWith(her, hers, kn), aloft: hers } : null,
    counted: { line: OF_THE_LINE, course: "to the westward" },
    killed: Math.max(c?.killed ?? 0, r?.killed ?? 0), wounded: Math.max(c?.wounded ?? 0, r?.wounded ?? 0),
    soldiers: s ? s.began - s.killed - s.taken : 0, ...(s?.wounded ? { soldiersHurt: s.wounded } : {}), ...(s?.killed ? { soldiersKilled: s.killed } : {}), ...(s?.led === false ? { kergoat: true as const } : {}),
    how, over: world.t / 3600 - 16, where: toLatLon(world.origin, me.ship), wind: world.wind.meanDir, ...(w.told.made !== undefined ? { frigate: p.friend.mood === "back" ? "back" as const : "lost" as const } : {}),
    ...(how === "retaken" && by === LEADS.first ? { lisle: "taken" as const, prisoners: w.men! } : fell ? { lisle: "hurt" as const } : {}),
    ...(world.wounded ? { captain: true as const } : {}),
    ...(fleetKnown(world) === "line" ? { hailed: "counted" as const } : fleetKnown(world) ? { hailed: "sail" as const } : {}),
  };
}

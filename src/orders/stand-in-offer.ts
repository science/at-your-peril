/**
 * The master's offer at the start of a night off the cove (docs/review/where-the-night-goes.md, remedy 1). The user's five
 * games spent their first hour finding out how to be off the cove by the hour of the light, which is the master's trade: he
 * says where it bears, whether the wind serves, the time he would want for it and when the light is due, and asks to make
 * for it. "No", or an order of the captain's for the helm, leaves her to the captain, and he does not ask again.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { eveningHour } from "../core/clock.ts";
import { CABLE, KNOT } from "../core/units.ts";
import { presetSet } from "../ship/ship.ts";
import { tackleOf } from "./anchors.ts";
import { bearingWords } from "./bearing-words.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { noticed } from "./findings.ts";
import { judgeSail } from "./judgement.ts";
import { orderedPlace, standInPoint } from "./level-orders.ts";
import type { Seen } from "./officers.ts";
import { sailedTo } from "./pilotage.ts";
import { ours, type World } from "./world.ts";

/** He offers as the night opens, with the land sighted (one stop, and not two), and lets it drop if it is not answered in this long (s, ESTIMATE). */
const DROPPED = 1200;
/** Nearer his place than this (m), she is there, and he offers to keep her there: three cables. */
const THERE = 3 * CABLE;
/** Off the place so long after the hour (s) is near enough to it. ESTIMATE. */
export const LATE_BY = 900;
/** Each time she is put about she loses this (s, ESTIMATE); on a beat of so few miles he counts on two. */
const ABOUT = 300;

/** The time he would want to be off the place (s), under the sail she carries and the wind as it is; and whether it is foul. The stream he does not know of yet. */
export function passageTo(world: World, place: { x: number; y: number }): { seconds: number; far: number; foul: boolean } {
  const v = ours(world), r = reckonedOf(world), to = standInPoint(world, place, 0), dx = to.x - r.x, dy = to.y - r.y, far = Maths.hypot(dx, dy);
  const { closeHauledTwa, madeGoodTwa } = v.crew.weatherliness, windKn = world.wind.meanSpeed / KNOT;
  const off = Math.abs(norm180((Maths.atan2(dx, dy) * 180) / Math.PI - world.wind.meanDir)), foul = off < madeGoodTwa;
  const judged = judgeSail(v.cls, { windKn, twa: Math.max(off, closeHauledTwa), closeHauledTwa }), set = presetSet(v.ship, v.cls);
  const plan = judged.plans.find((p) => p.preset === set) ?? judged.plans.find((p) => p.preset === judged.preset);
  // The table's speed is at the top of the wind's force; in less wind she goes slower, near enough as the wind.
  const kn = Math.max(1, (plan?.speedKn ?? judged.speedKn) * Math.min(1, windKn / judged.designKn));
  const run = sailedTo(v, world.wind.meanDir, to, r);
  return { seconds: run / (kn * KNOT) + (foul ? 2 * ABOUT : 0), far, foul };
}

/** He works the way in out afresh so often (s): it takes many times as long as all the rest of a step, and changes slowly. */
const WORKED_OUT = 120;
/** The way to the place of the night's work, kept from step to step (stepLevelOrders). Nothing else may keep it: asked for between steps it would be another figure in a replay. */
export function keepPassage(world: World): void {
  const lo = world.levelOrders, sv = world.service, place = sv && !sv.ended ? world.shorePlaces?.find((p) => p.id === sv.place) : undefined;
  if (lo && place && !(lo.made && world.t - lo.made.t < WORKED_OUT)) lo.made = { t: world.t, seconds: passageTo(world, place).seconds };
}
/** How long she would be in getting there (s), as he last made it. */
export function passageNow(world: World, place: { x: number; y: number }): number {
  return world.levelOrders?.made?.seconds ?? passageTo(world, place).seconds;
}

/** At the start of the landing or the pickup, their light not yet due and no order given her: shall he make for the cove? */
export function standInChecks(world: World): Seen[] {
  const lo = world.levelOrders, light = world.lanterns?.[0], me = ours(world);
  if (!lo || !world.service || world.service.ended || lo.sent || !light || world.t >= light.from) return [];
  const place = orderedPlace(world, world.service.place);
  if (!place || !["landing", "pickup", "pickup-bay"].includes(lo.id)) return [];
  lo.began ??= world.t;
  if (world.t > lo.began + DROPPED || me.crew.moored || tackleOf(me).some((a) => a.where === "down")) return [];
  // What he makes of it is worked out once, as he asks: the matter is the place, and not the minute.
  const p = (lo.passage ??= passageTo(world, place));
  const facts = { name: place.name, bears: bearingWords(world, reckonedOf(world), place), seconds: String(Math.round(p.seconds)), due: eveningHour(light.from).hour, ...(p.far < THERE ? { there: "yes" } : p.foul ? { foul: "yes" } : {}) };
  return [noticed("stand-in-offered", { due: lo.began, facts, matter: `making for ${place.name}`, proposal: { kind: "make-for", target: place.id, name: place.name } })];
}

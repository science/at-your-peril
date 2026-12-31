/**
 * Lightening her (docs/design/the-coast.md, "Decided here" 6 and 7; CS5): her water started, the casks
 * staved and pumped over the side, and her guns hove overboard. Every tonne out of her raises her by
 * her waterplane, so a ship aground lacks less water by it (orders/ground.ts). The work takes time, and
 * the tide does not wait for it.
 *
 * ESTIMATES, until a source is found: the water she carries (a gallon a man a day for 73 days); the time
 * to stave the casks before the pumps draw; two chain pumps at a ton a minute each; a gun hove over by
 * each of two parties every three minutes. Guns thrown over are written as stores expended of necessity
 * (T75's expended.ts), for the letter and the next refit.
 */
import * as Maths from "../core/maths.ts";
import { RHO_SEA } from "../core/units.ts";
import { gunMass, type GunSpec } from "../ship/guns.ts";
import type { ShipClass } from "../ship/types.ts";
import { ensureGuns, gunsOf } from "./guns.ts";
import { expend } from "./expended.ts";
import type { GameEvent, Vessel, World } from "./world.ts";

/** An imperial gallon of water (kg). */
const GALLON_KG = 4.546;
/** The days of water she is reckoned to carry (ESTIMATE: two to three months on Channel service). */
const WATER_DAYS = 73;
/** Staving and starting the casks in the hold before the pumps draw (s, ESTIMATE). */
const STAVE_S = 600;
/** Her pumps clearing the started water (kg/s: two chain pumps at a ton a minute each, ESTIMATE). */
const PUMP_KG_S = 2000 / 60;
/** One gun unshipped and hove over the side by each of her two parties (s, ESTIMATE). */
const GUN_S = 180, GUN_PARTIES = 2;

/** What she has put out of her: water pumped (kg), and the guns gone or going over the side. */
export interface Lightening {
  water?: { from: number; out: number; done?: boolean };
  /** `what`: the circumstance when they were ordered over, for the stores expended. */
  guns?: { going: string[]; over: string[]; next: number; told: number; what: string };
  /** The sand dug from about her at low water, so deep (m), where she lay (shut-in.ts). */
  dug?: { deep: number; x: number; y: number };
}

/** The water she carries (kg), by her company. */
export function waterAboard(cls: ShipClass): number {
  return cls.complement * GALLON_KG * WATER_DAYS;
}

/** How far (m) taking `kg` out of her raises her, by her waterplane (three quarters of her length by her beam). */
export function riseOf(cls: ShipClass, kg: number): number {
  return kg / (RHO_SEA * 0.75 * cls.hull.lwl * cls.hull.beam);
}

/** All she has put out of her so far (kg). */
export function lightenedKg(v: Vessel): number {
  const l = v.lightened;
  if (!l) return 0;
  const guns = (l.guns?.over ?? []).reduce((sum, id) => sum + gunMass(specOf(v, id)), 0);
  return (l.water?.out ?? 0) + guns;
}

/** Her draught now (m), lightened. */
export function draughtOf(v: Vessel): number {
  return v.cls.hull.draught - riseOf(v.cls, lightenedKg(v));
}

/** She is out of the hole that was dug for her when she has gone so far (m). ESTIMATE. */
const HOLE = 25;
/** The water she has beyond what the ground gives her where she lies (m): the sand was dug from about her. */
export function dugUnder(v: Vessel): number {
  const d = v.lightened?.dug;
  return d && Maths.hypot(v.ship.x - d.x, v.ship.y - d.y) < HOLE ? d.deep : 0;
}

/** Start her water: false if it is started already. */
export function startWater(world: World, v: Vessel): boolean {
  const l = (v.lightened ??= {});
  if (l.water) return false;
  l.water = { from: world.t + STAVE_S, out: 0 };
  return true;
}

/**
 * Heave `count` of her guns over the side, the heaviest first and those still aboard: the ids going.
 * Asked again, more go after them.
 */
export function gunsOverboard(world: World, v: Vessel, count: number): string[] {
  const l = (v.lightened ??= {});
  const gone = new Set([...(l.guns?.going ?? []), ...(l.guns?.over ?? [])]);
  const aboard = (v.cls.armament ?? []).filter((g) => !gone.has(g.id) && !gunsOf(v).state[g.id]?.overboard);
  const going = [...aboard].sort((a, b) => gunMass(b) - gunMass(a) || a.id.localeCompare(b.id)).slice(0, Math.max(0, count)).map((g) => g.id);
  if (!going.length) return [];
  const what = `thrown overboard to lighten her${v.ship.aground ? ", aground" : ""}`;
  if (l.guns && l.guns.going.length) { l.guns.going.push(...going); l.guns.what = what; }
  else l.guns = { going, over: l.guns?.over ?? [], next: world.t + GUN_S / GUN_PARTIES, told: l.guns?.over.length ?? 0, what };
  return going;
}

/** One step of the work: water pumped out, guns over the side; what the first lieutenant reports done. */
export function stepLightening(world: World, v: Vessel, dt: number): GameEvent[] {
  const l = v.lightened;
  if (!l) return [];
  const events: GameEvent[] = [];
  const w = l.water;
  if (w && !w.done && world.t >= w.from) {
    w.out = Math.min(waterAboard(v.cls), w.out + PUMP_KG_S * dt);
    if (w.out >= waterAboard(v.cls)) {
      w.done = true;
      events.push({ t: world.t, type: "WaterStarted", significance: 2, data: { tons: Math.round(w.out / 1016) } });
    }
  }
  const g = l.guns;
  if (g && g.going.length && world.t >= g.next) {
    const id = g.going.shift()!;
    g.over.push(id);
    const st = ensureGuns(v).state[id]!;
    st.overboard = true; st.dismounted = true;
    st.stage = "secured"; st.want = "secured"; st.load = false; st.busy = null; st.loaded = null;
    // Stores expended of necessity (T75's expended.ts): no charge, named in the letter, replaced at the next refit.
    expend(world, v, { kind: specOf(v, id).kind, count: 1, why: "necessity", what: g.what });
    g.next = world.t + GUN_S / GUN_PARTIES;
    if (!g.going.length) {
      events.push({ t: world.t, type: "GunsOverboard", significance: 2, data: { count: g.over.length - g.told } });
      g.told = g.over.length;
    }
  }
  return events;
}

function specOf(v: Vessel, id: string): GunSpec {
  return v.cls.armament!.find((g) => g.id === id)!;
}

/**
 * The battery's commander (docs/design/batteries.md, model 4; BA3): coded, with his own dice, seeing by the one rule of
 * sight from his lookout on the battery (`seeingFrom`).
 *
 * - **Alarmed** by a ship of war of the enemy's he sees standing in within two miles (the dark and the fog shorten
 *   what he sees); under French colours only within three cables, the period's ruse; or by shot striking the battery,
 *   falling within 15 m of it, or laid on it and falling anywhere, whatever her colours.
 * - **Manned** some minutes after the alarm: the guard calls the gunners from the guardhouse (two and a half minutes by
 *   day, five at night; ESTIMATES).
 * - **Fires** on the nearest enemy vessel of war he sees in his traverse and within a mile and a half (ESTIMATE: a
 *   24-pounder from a height, laid at about 4 degrees down), each gun reloading in about two minutes (ESTIMATE, against a
 *   ship's crew's minute and a half), slower with fewer men than full crews; not while his gunners are under cover.
 *
 * In a forecast (a copy of the world sailed ahead) he gives no new orders, as every commander (commander.ts, rule 3).
 */
import * as Maths from "../core/maths.ts";
import { alarmReached } from "./alarm.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { GUN_KINDS } from "../ship/guns.ts";
import { DAYLIGHT_LUX } from "../weather/light.ts";
import { batteryBears, canServe, fireBatteryGun, watchBatteryFalls, type Battery } from "./battery.ts";
import { lightNow, seeingFrom, vesselTarget } from "./clarity.ts";
import { colours, nationOf } from "./colours.ts";
import { heatedFor, tendFurnace } from "./furnace.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { seedFor, type Vessel, type World } from "./world.ts";

export const ALARM_RANGE = 2 * NAUTICAL_MILE;
export const FRENCH_CLOSE = 3 * CABLE;
export const MAN_S = { day: 150, night: 300 };
export const REACH = 1.5 * NAUTICAL_MILE;
export const RELOAD_S = 120;
/** His lookout's eye above the platform (m). */
const LOOKOUT = 1.7;

/** What alarmed him, and when. */
export interface Alarm {
  t: number;
  /** "roused": up before the day began, Erquy expecting us (T88's week passes it to the raid level). */
  why: "ship" | "fired-on" | "boats" | "party" | "coast" | "roused";
  /** The vessel that alarmed him, if one did. */
  by?: string;
}

/** The commander's own dice (kept with the umpires', by the battery's id). */
function diceOf(world: World, b: Battery): Rng {
  world.umpires ??= {};
  return (world.umpires[`battery-commander:${b.id}`] ??= new Rng(seedFor(world.rng, `battery-commander:${b.id}`)));
}

/** A vessel of war of the enemy's: armed, not a boat, and not French. */
function enemyOfWar(v: Vessel): boolean {
  return nationOf(v) !== "french" && !v.cls.boat && (v.cls.armament?.length ?? 0) > 0;
}

/** How well his lookout sees her now (0 to 1). */
const clearTo = (world: World, b: Battery, v: Vessel): number => seeingFrom(world, { x: b.x, y: b.y, eye: b.platform + LOOKOUT }, vesselTarget(v)).clarity;
/** Whether his lookout sees her now. */
export const batterySees = (world: World, b: Battery, v: Vessel): boolean => clearTo(world, b, v) > 0;
/** Seen as well as this, a field-piece is laid as by day. ESTIMATE. */
const PLAIN = 0.6;

/** Raise the alarm: the event for our deck to learn of (as smoke or drums, later), and the hour his guns are manned. */
export function raiseAlarm(world: World, b: Battery, why: Alarm["why"], by?: string): GameEvent {
  b.alarm = { t: world.t, why, ...(by ? { by } : {}) };
  b.mannedAt = world.t + (lightNow(world) < DAYLIGHT_LUX ? MAN_S.night : MAN_S.day);
  return { t: world.t, type: "BatteryAlarmed", significance: 0, data: { battery: b.id, name: b.name, why } };
}

/** One step of a battery's commander, after its strikes are ruled (`struck`: this step's shot events). */
export function commandBattery(world: World, b: Battery, struck: readonly GameEvent[]): GameEvent[] {
  if (world.forecast) return [];
  const t = world.t, out: GameEvent[] = [];
  // His gun captains correct their laying from where their last shot fell.
  watchBatteryFalls(world, b, diceOf(world, b), !b.field || lightNow(world) >= DAYLIGHT_LUX);
  b.hits = (b.hits ?? 0) + struck.filter((e) => e.type === "ShotStruck" && e.data?.by === b.id && e.data.part === "hull" && !world.ships.find((v) => v.id === e.data!.target)?.cls.boat).length; // a boat beside her is not her
  if (!b.alarm) {
    // Struck, or shot laid on him falling anywhere (the cliff below, the sea before him).
    const hit = struck.find((e) => (e.type === "BatteryStruck" && e.data?.target === b.id) || (e.type === "ShotFell" && e.data?.target === b.id));
    if (hit) out.push(raiseAlarm(world, b, "fired-on", String(hit.data!.by)));
    else for (const v of world.ships) {
      if (!enemyOfWar(v)) continue;
      const d = Maths.hypot(v.ship.x - b.x, v.ship.y - b.y);
      if (d > (colours(v) === "french" ? FRENCH_CLOSE : ALARM_RANGE) || !batterySees(world, b, v)) continue;
      out.push(raiseAlarm(world, b, "ship", v.id));
      break;
    }
    // The alarm come along the coast to his district's signal post (T88's alarm.ts).
    if (!b.alarm && alarmReached(world, b)) out.push(raiseAlarm(world, b, "coast"));
  }
  if (b.alarm) tendFurnace(world, b, diceOf(world, b));
  if (!b.alarm || t < b.mannedAt! || !canServe(b) || b.slackUntil! > t) return out;
  // The nearest enemy of war he sees in his traverse and reach.
  let target: Vessel | null = null, best = b.field?.reach ?? REACH;
  for (const v of world.ships) {
    if (!enemyOfWar(v)) continue;
    const d = Maths.hypot(v.ship.x - b.x, v.ship.y - b.y);
    if (d <= best && batteryBears(b, v.ship) && batterySees(world, b, v)) { target = v; best = d; }
  }
  if (!target) return out;
  const dice = diceOf(world, b);
  const served = b.guns.filter((g) => g.state === "served");
  const crews = served.reduce((n, g) => n + GUN_KINDS[g.kind]!.crew, 0);
  const slow = Math.max(1, crews / Math.max(1, b.gunners));
  // A field-piece in the dark: the worse she is seen, the longer he is about each round and the wider it goes.
  const f = b.field, dark = f ? 1 - Math.min(1, clearTo(world, b, target) / PLAIN) : 0;
  const reload = f ? f.reload.day + (f.reload.night - f.reload.day) * dark : RELOAD_S, wild = f ? 1 + (f.dark - 1) * dark : 1;
  for (const g of served) {
    if ((g.readyAt ?? 0) > t) continue;
    const heated = heatedFor(world, b, best);
    if (!fireBatteryGun(world, b, g.id, target.id, "round", dice, heated, wild)) continue;
    if (target === world.ships[0]) b.fired = t;
    g.readyAt = t + reload * slow * (0.85 + 0.3 * dice.next());
    if (b.opened === undefined) {
      b.opened = t;
      out.push({ t, type: "BatteryOpened", significance: 2, data: { battery: b.id, name: b.name, on: target.id, ...(b.field ? { field: true } : {}) } });
    }
    out.push({ t, type: "BatteryFired", significance: 0, data: { battery: b.id, gun: g.id, on: target.id, heated } });
  }
  return out;
}

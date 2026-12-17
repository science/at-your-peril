/**
 * The furnace and heated shot (docs/design/batteries.md, model 5; BA4).
 *
 * A battery with a furnace lights it when its commander is alarmed. Its first shot is hot after a time drawn on his
 * dice between 20 and 75 minutes (French Wikipedia, "Four à boulets": "entre vingt minutes et une heure et quart" by
 * the furnace's kind); from then every shot he fires at a ship within 1,000 m is heated (ESTIMATE: hot shot was fired
 * with a reduced charge at short range). Three men working it heat three balls a minute, more than two guns fire, so
 * the furnace never keeps them waiting.
 *
 * Its smoke is seen from the sea by day: once it is lit, when our deck sees a thing as tall as the battery's height and
 * twenty metres more, the officer of the watch reports it once (`FurnaceSmoke`). At night it shows nothing (the glow
 * is left for later).
 */
import type { Rng } from "../core/rng.ts";
import { DAYLIGHT_LUX } from "../weather/light.ts";
import type { Battery } from "./battery.ts";
import { lightNow, seeing } from "./clarity.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { ours, type World } from "./world.ts";

export const HEAT_S = { least: 20 * 60, most: 75 * 60 };
export const HOT_RANGE = 1000;
/** How far the furnace's smoke rises over the battery before it thins (m, ESTIMATE). */
const SMOKE_RISE = 20;

export interface Furnace {
  /** When it was lit, and when its first shot is hot. */
  litAt?: number;
  readyAt?: number;
  /** Our deck has reported its smoke. */
  smokeTold?: boolean;
}

/** Light the furnace once the battery is alarmed: its first shot hot after 20 to 75 minutes on the commander's dice. */
export function tendFurnace(world: World, b: Battery, dice: Rng): void {
  const f = b.furnace;
  if (!f || !b.alarm || f.litAt !== undefined) return;
  f.litAt = world.t;
  f.readyAt = world.t + HEAT_S.least + (HEAT_S.most - HEAT_S.least) * dice.next();
}

/** Whether a shot he fires now at a vessel `range` m off is heated. */
export function heatedFor(world: World, b: Battery, range: number): boolean {
  return b.furnace?.readyAt !== undefined && world.t >= b.furnace.readyAt && range <= HOT_RANGE;
}

/** What our deck sees of the furnaces lit: each one's smoke, by day, reported once. */
export function watchFurnaces(world: World): GameEvent[] {
  if (world.forecast || lightNow(world) < DAYLIGHT_LUX) return [];
  const out: GameEvent[] = [], me = ours(world);
  for (const b of world.batteries ?? []) {
    const f = b.furnace;
    if (!f || f.litAt === undefined || f.smokeTold) continue;
    const smoke = { id: `${b.id}:smoke`, x: b.x, y: b.y, height: b.platform + SMOKE_RISE };
    if (seeing(world, me, "deck", smoke).clarity <= 0) continue;
    f.smokeTold = true;
    out.push({ t: world.t, type: "FurnaceSmoke", significance: 1, data: { battery: b.id, name: b.name } });
  }
  return out;
}

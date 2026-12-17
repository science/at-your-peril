/**
 * The watch on the sky (docs/design/night-and-boats.md, model 3): the officer of the watch reports when the light
 * goes at the end of civil twilight, when day breaks at its start, and while it is dark, when the moon rises or
 * sets, with her bearing. Nothing is said by day, nor when a level begins: the sky as it is then is simply noted.
 */
import { skyPlace, horizonAltitude } from "../core/sky.ts";
import { DAYLIGHT_LUX } from "../weather/light.ts";
import { lightNow, momentOf } from "./clarity.ts";
import type { GameEvent, World } from "./world.ts";

/** What the watch last noted of the sky: whether it was dark, and whether the moon was up. */
export interface SkyWatch {
  dark: boolean;
  moonUp: boolean;
}

/** How often the moon is looked for while it is dark (s). */
const MOON_EVERY = 60;

function moonUp(world: World): { up: boolean; bearing: number } {
  const ms = momentOf(world);
  const p = skyPlace("moon", ms, world.origin);
  return { up: p.altitude > horizonAltitude("moon", ms), bearing: p.bearing };
}

/**
 * Notes the sky after a step, and says what has changed in it since the last. When the light goes with the moon
 * already up, the report says where she is; afterwards her rising and setting are reported as they come.
 */
export function watchTheSky(world: World): GameEvent[] {
  const dark = lightNow(world) < DAYLIGHT_LUX;
  const was = world.sky;
  if (!was) {
    world.sky = { dark, moonUp: dark && moonUp(world).up };
    return [];
  }
  const t = world.t;
  if (dark !== was.dark) {
    was.dark = dark;
    if (!dark) { was.moonUp = false; return [{ t, type: "DayBreaking", significance: 1, data: {} }]; }
    const m = moonUp(world);
    was.moonUp = m.up;
    return [{ t, type: "LightFailing", significance: 1, data: m.up ? { moon: m.bearing } : {} }];
  }
  if (!dark || Math.floor(t / MOON_EVERY) === Math.floor((t - 0.5) / MOON_EVERY)) return [];
  const m = moonUp(world);
  if (m.up === was.moonUp) return [];
  was.moonUp = m.up;
  return [{ t, type: m.up ? "MoonRose" : "MoonSet", significance: 1, data: { bearing: m.bearing } }];
}

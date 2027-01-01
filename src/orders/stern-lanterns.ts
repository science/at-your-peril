/** The two lanterns shown over the stern to the boats that are to meet the ship outside the bar (channel-meet.ts). */
import { ropeOf } from "./berths.ts";
import { lightsShow } from "../weather/light.ts";
import { boatName } from "./boats.ts";
import { lightNow } from "./clarity.ts";
import { shuttleOf, shuttles, soldiersOf, type Ferried } from "./ferry.ts";
import { errandBoat } from "./landing.ts";
import { ours, type World } from "./world.ts";

/** Of the jolly boat and the launch, those away from the side for the soldiers. */
export const awayAtFerry = (f: Ferried | undefined): string[] => shuttles(f).filter((id) => { const b = shuttleOf(f, id)!; return b.stage !== "emptying" && b.stage !== "lowering"; });

/** The boats that are at the beach, or on their way to it or from it: by name. */
export function boatsAway(world: World): string[] {
  const me = ours(world), f = soldiersOf(world)?.ferried, boat = errandBoat(world);
  return [...(boat && !ropeOf(me, boat.id) ? [boatName(me.cls, boat.id)] : []), ...awayAtFerry(f).map((id) => boatName(me.cls, id))];
}

/**
 * Two lanterns over the stern, hooded to seaward: the word to the boats that the ship goes out and they are to come after her, and what they find her by (the user, 2026-12-29:
 * "we'll show two lanterns at the stern ... to help you find us"). They are up in the dark for as long as a boat that is to meet her is away.
 */
export const sternLanterns = (world: World): boolean => !!soldiersOf(world)?.ferried?.outside && lightsShow(lightNow(world)) && boatsAway(world).length > 0;

/**
 * Her name read on her stern (T27; T156, the user's UAT, 2026-12-20): a ship's name and port were painted across her
 * stern, a man-of-war's in larger letters (docs/references/identifying-a-ship.md). Our officers read it with their
 * glass, and the captain with his, when she shows us her stern: within `STERN_SHOWN` of stern-on, a merchant's or
 * small craft's within `STERN_READ.merchant`, a man-of-war's within `STERN_READ.war`, and only while the air lets
 * enough of her through (`NAME_AIR`), so that fog, haze or failing light shorten the range. Close aboard
 * (`NAME_READ`) it is read from any side, as before, at night too if she is seen at all (lit).
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { CABLE } from "../core/units.ts";
import { characterOf } from "./character.ts";
import { seeing, vesselTarget } from "./clarity.ts";
import type { Vessel, World } from "./world.ts";

/** Close aboard, her name is read from any side (m; T27's rule kept for close aboard, T156). */
export const NAME_READ = CABLE;
/** Her stern is shown when we lie within this of dead astern of her (deg; T156). */
export const STERN_SHOWN = 60;
/**
 * By glass, her name on her stern is read within these (m; ESTIMATES, T156): four-inch letters, a glass of 8, a
 * rolling deck; a man-of-war's letters are larger.
 */
export const STERN_READ = { merchant: 3 * CABLE, war: 5 * CABLE };
/**
 * The letters are read only while the air between lets this much of her contrast through (0 to 1; ESTIMATE): fog,
 * haze and failing light shorten the range.
 */
export const NAME_AIR = 0.5;

/** How her name was read, if `from` can read it on `her` now from the deck: on her stern, or close aboard; null if not. */
export function nameReadable(world: World, from: Vessel, her: Vessel): "stern" | "close" | null {
  const s = seeing(world, from, "deck", vesselTarget(her));
  if (s.clarity <= 0) return null;
  const dx = from.ship.x - her.ship.x, dy = from.ship.y - her.ship.y, d = Maths.hypot(dx, dy);
  if (d <= NAME_READ) return "close";
  const toUs = (Maths.atan2(dx, dy) * 180) / Math.PI;
  if (Math.abs(norm180(toUs - (her.ship.heading + 180))) > STERN_SHOWN) return null;
  const role = world.convoy?.vessels.find((c) => c.id === her.id)?.role;
  const range = characterOf(her.cls, role) === "man-of-war" ? STERN_READ.war : STERN_READ.merchant;
  return d <= range && s.air >= NAME_AIR ? "stern" : null;
}

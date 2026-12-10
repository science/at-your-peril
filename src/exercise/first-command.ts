/**
 * The first command's fight (the-first-command.md, "The situation"): daybreak, the fog breaking up,
 * the Pelican steering north in light airs from the southward, and a scattered French convoy spread
 * over the sea before her. Laid out by design (the user's): the escorts together some three and a half
 * miles to the north-east, the gun-brig gathering the convoy with a merchant following her and the
 * armed lugger, her mainmast sprung in the gale, in company; two merchants lying to within two miles,
 * waiting to be found; a fourth sound and far off to the east, near a fog bank.
 *
 * Their belief, the merchants striking and being taken, and the end are the coded stand-in of
 * orders/convoy.ts. The escorts are commanded by the coded opposing captain (captain.ts), who waits
 * until his belief says the sloop is an enemy.
 */
import { NAUTICAL_MILE, knots } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { CHASSE_MAREE } from "../ship/classes/chasse-maree.ts";
import { GUN_BRIG } from "../ship/classes/gun-brig.ts";
import { LUGGER } from "../ship/classes/lugger.ts";
import type { ShipClass } from "../ship/types.ts";
import { createCaptain, drawCharacter } from "../orders/captain.ts";
import { seedFor } from "../orders/world.ts";
import { createConvoy, type ConvoyVessel } from "../orders/convoy.ts";
import { issuePowder } from "../orders/guns.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { addVessel, createWorld, ours, type World } from "../orders/world.ts";
import { scheduleWindChange } from "../weather/wind.ts";
import { showColours } from "../orders/colours.ts";

/** Light airs from the southward (force 2), freshening to a light breeze (force 3) over the morning. */
export const FIRST_COMMAND_WIND = { from: 200, kn: 6 };
const RISES_TO_KN = 9;
/** The old sea from the three days' south-easter, still running (m). */
const OLD_SEA = 1.6;
/** Daybreak to the evening fog (s): the day's end, when whatever is out of sight has escaped. */
export const DAY_LENGTH = 6 * 3600;

/** A point `nm` miles from the sloop on bearing `deg`: x east, y north (m). */
function at(deg: number, nm: number): { x: number; y: number } {
  const r = (deg * Math.PI) / 180;
  return { x: Math.round(Math.sin(r) * nm * NAUTICAL_MILE), y: Math.round(Math.cos(r) * nm * NAUTICAL_MILE) };
}

interface Berth { id: string; cls: ShipClass; name: string; bearing: number; nm: number; heading: number; preset: string; speedKn: number }

/** The French, laid out (the seed moves none of it yet: the plan's "the seed moves the details" is for E). */
export const FRENCH: readonly Berth[] = [
  { id: "vigilante", cls: GUN_BRIG, name: "Vigilante", bearing: 45, nm: 3.5, heading: 100, preset: "topsails", speedKn: 2 },
  { id: "furet", cls: LUGGER, name: "Furet", bearing: 41, nm: 3.6, heading: 100, preset: "fore lug and mizzen", speedKn: 2 },
  { id: "sainte-anne", cls: CHASSE_MAREE, name: "Sainte-Anne", bearing: 47, nm: 3.8, heading: 100, preset: "reefed lugs", speedKn: 2 },
  { id: "marie-jeanne", cls: CHASSE_MAREE, name: "Marie-Jeanne", bearing: 15, nm: 1.7, heading: 120, preset: "bare poles", speedKn: 0 },
  { id: "deux-freres", cls: CHASSE_MAREE, name: "Deux Frères", bearing: 68, nm: 1.9, heading: 120, preset: "bare poles", speedKn: 0 },
  { id: "jeune-adele", cls: CHASSE_MAREE, name: "Jeune Adèle", bearing: 78, nm: 5.5, heading: 95, preset: "plain sail", speedKn: 3 },
];

/** The fog bank the merchants run for: east-north-east, eight miles off. */
export const FOG_BANK = at(70, 8);

export function createFirstCommand(seed = 1): World {
  const wind = FIRST_COMMAND_WIND;
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "all plain sail", heading: 0, speedKn: 2.5, wind, seed, waveHeight: OLD_SEA,
    weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", wind.kn),
  });
  issueOrder(world, { kind: "steer", heading: 0 });
  scheduleWindChange(world.wind, { at: 1800, over: 7200, toSpeed: knots(RISES_TO_KN) });
  issuePowder(world, 8, false); // shot and powder for eight rounds a gun: a cruising sloop's ready issue (ESTIMATE)
  const vessels: ConvoyVessel[] = [];
  for (const b of FRENCH) {
    const p = at(b.bearing, b.nm);
    const v = addVessel(world, { id: b.id, cls: b.cls, name: b.name, preset: b.preset, heading: b.heading, speedKn: b.speedKn, x: p.x, y: p.y,
      weatherliness: estimateWeatherliness(b.cls, b.cls.sailLadder[0]!, wind.kn) });
    v.nation = "french";
    showColours(v, "own");
    issueOrder(world, { kind: "steer", heading: b.heading }, v);
    const escort = b.cls === GUN_BRIG || b.cls === LUGGER;
    if (escort) {
      const character = drawCharacter(new Rng(seedFor(world.rng, `${b.id}:character`)));
      v.officer = createCaptain(ours(world).id, { temperament: b.cls === GUN_BRIG ? "eager" : "careful", believes: "unknown", fighting: false, character });
    }
    vessels.push(escort ? { id: b.id, role: "escort", believes: "friend" }
      : { id: b.id, role: "merchant", believes: "friend", state: b.id === "sainte-anne" ? "in-company" : b.speedKn === 0 ? "lying-to" : "running",
        ...(b.id === "sainte-anne" ? { follows: "vigilante" } : {}) });
  }
  // The lugger's mainmast sprung in the gale: she cannot set her main lug or its topsail (the plan's pushback 2).
  const furet = world.ships.find((v) => v.id === "furet")!;
  for (const id of ["main-lug", "main-lug-topsail"]) if (furet.ship.sails[id]) furet.ship.sails[id]!.lost = true;
  world.convoy = createConvoy(vessels, FOG_BANK, DAY_LENGTH);
  world.officers = createOfficers(world);
  return world;
}

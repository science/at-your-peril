/**
 * Storm canvas (docs/design/balance-and-spares.md, C8; the user's answer to Q5, 2026-12-11).
 *
 * A ship carried one suit of storm sails, of the stoutest canvas, small and roped all round, bent in a gale
 * in place of the ordinary sails on the same stays and gaff: storm staysails on the fore topmast and main
 * stays and a storm mizzen in place of the spanker in a ship; a storm jib, a fore storm staysail and a main
 * trysail in place of the boom mainsail in a brig (Steel, *Elements and Practice of Rigging and Seamanship*,
 * 1794; Lever, *The Young Sea Officer's Sheet Anchor*, 1808). Here a storm sail is not a sail of its own: it
 * is the ordinary sail's place with storm canvas bent in it (`SailState.storm`), spreading less canvas
 * (STORM_AREA) and far less likely to split or to strain its spar (STORM_HAZARD). The plans that set those
 * places ("storm staysails") set the storm canvas when it is bent. Luggers and boats have none: they reef.
 */
import type { SailSpec, ShipClass } from "./types.ts";

/** The share of the ordinary sail's canvas a storm sail spreads in its place (ESTIMATES from Steel's dimensions). */
export const STORM_AREA = { staysail: 0.6, jib: 0.6, trysail: 0.45 } as const;

/** The storm sail's hazard of splitting, as a share of the ordinary sail's at the same strain (ESTIMATE: the heaviest canvas, roped all round). */
export const STORM_HAZARD = 0.05;

/** The places that take storm canvas, in order: none in a vessel without square sails. */
export function stormPlaces(cls: ShipClass): string[] {
  if (!cls.sails.some((s) => s.kind === "square")) return [];
  const ship = cls.sails.some((s) => s.mast === "mizzen");
  const ids = ship ? ["fore-topmast-staysail", "main-staysail", "spanker"] : ["jib", "fore-topmast-staysail", "spanker"];
  return ids.filter((id) => cls.sails.some((s) => s.id === id));
}

/** Which kind of storm sail stands in a place. */
function stormKind(spec: SailSpec): keyof typeof STORM_AREA {
  return spec.trim === "spanker" ? "trysail" : spec.id === "jib" ? "jib" : "staysail";
}

/** The storm sail's share of the ordinary sail's canvas. */
export const stormArea = (spec: SailSpec): number => STORM_AREA[stormKind(spec)];

/** The storm sail's name, in a ship with a mizzen or without. */
export function stormName(spec: SailSpec, cls: ShipClass): string {
  if (spec.trim === "spanker") return cls.sails.some((s) => s.mast === "mizzen") ? "storm mizzen" : "main trysail";
  if (spec.id === "jib") return "storm jib";
  return spec.id === "main-staysail" ? "main storm staysail" : "fore storm staysail";
}

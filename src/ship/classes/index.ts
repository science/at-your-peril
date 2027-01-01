/**
 * Every class of vessel that sails by her own rig. Each has her tables made before she is put into
 * service (docs/design/the-con.md, K2): `npx tsx src/trials/sail-table.ts` makes them for every
 * class listed here, and test/trials/sail-table.test.ts fails for one that has none or a stale one.
 * A new class is added here.
 */
import type { ShipClass } from "../types.ts";
import { ALBATROSS } from "./albatross.ts";
import { APOLLO } from "./apollo.ts";
import { BRIG_CORVETTE } from "./brig-corvette.ts";
import { CHASSE_MAREE } from "./chasse-maree.ts";
import { CUTTER } from "./cutter.ts";
import { GUN_BRIG } from "./gun-brig.ts";
import { LUGGER } from "./lugger.ts";
import { THAMES } from "./thames.ts";

export const SHIP_CLASSES: readonly ShipClass[] = [APOLLO, CUTTER, THAMES, ALBATROSS, LUGGER, CHASSE_MAREE, GUN_BRIG, BRIG_CORVETTE];

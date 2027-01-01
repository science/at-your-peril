/** The generated sail tables, by class id (src/trials/sail-table.ts writes this file: do not edit). */
import type { SailTable } from "../sail-table.ts";
import { TABLE as ALBATROSS_TABLE } from "./albatross.ts";
import { TABLE as APOLLO_TABLE } from "./apollo.ts";
import { TABLE as BRIG_CORVETTE_TABLE } from "./brig-corvette.ts";
import { TABLE as CHASSE_MAREE_TABLE } from "./chasse-maree.ts";
import { TABLE as CUTTER_TABLE } from "./cutter.ts";
import { TABLE as GUN_BRIG_TABLE } from "./gun-brig.ts";
import { TABLE as LUGGER_TABLE } from "./lugger.ts";
import { TABLE as THAMES_TABLE } from "./thames.ts";

export const SAIL_TABLES: Record<string, SailTable> = { [ALBATROSS_TABLE.cls]: ALBATROSS_TABLE, [APOLLO_TABLE.cls]: APOLLO_TABLE, [BRIG_CORVETTE_TABLE.cls]: BRIG_CORVETTE_TABLE, [CHASSE_MAREE_TABLE.cls]: CHASSE_MAREE_TABLE, [CUTTER_TABLE.cls]: CUTTER_TABLE, [GUN_BRIG_TABLE.cls]: GUN_BRIG_TABLE, [LUGGER_TABLE.cls]: LUGGER_TABLE, [THAMES_TABLE.cls]: THAMES_TABLE };

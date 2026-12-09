/** The generated sail tables, by class id (src/trials/sail-table.ts writes this file: do not edit). */
import type { SailTable } from "../sail-table.ts";
import { TABLE as ALBATROSS_TABLE } from "./albatross.ts";
import { TABLE as APOLLO_TABLE } from "./apollo.ts";
import { TABLE as CUTTER_TABLE } from "./cutter.ts";
import { TABLE as THAMES_TABLE } from "./thames.ts";

export const SAIL_TABLES: Record<string, SailTable> = { [ALBATROSS_TABLE.cls]: ALBATROSS_TABLE, [APOLLO_TABLE.cls]: APOLLO_TABLE, [CUTTER_TABLE.cls]: CUTTER_TABLE, [THAMES_TABLE.cls]: THAMES_TABLE };

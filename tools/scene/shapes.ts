/**
 * Every class's shape as the game has it (src/ship/shape.ts), written as JSON for Blender: the lugger of the week's
 * pictures is built from it (blender/shots/week.py, `lugger`).
 *   npx tsx tools/scene/shapes.ts tools/scene/raw/jersey/ship/shapes.json
 */
import { writeFileSync } from "node:fs";
import { shapeOf } from "../../src/ship/shape.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";

writeFileSync(process.argv[2]!, JSON.stringify(Object.fromEntries(SHIP_CLASSES.map((c) => [c.id, shapeOf(c)]))));

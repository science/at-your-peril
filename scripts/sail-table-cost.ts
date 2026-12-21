/**
 * What a sail table costs to regenerate, counted without sailing anything (docs/review/performance-survey.md).
 *
 *   npx tsx scripts/sail-table-cost.ts [class id...]
 *
 * For each class: the cells of the table of plans (force x point of sail x plan), the simulated seconds their trials
 * run for, the cells that get a ladder of spilled sails, the states of the sails those ladders try, and the least and
 * most simulated seconds the ladders can take (a state's trial runs 240 to 900 s, src/trials/spill.ts). The engine
 * steps at half a second, so the steps are twice the seconds.
 */
import { SHIP_CLASSES } from "../src/ship/classes/index.ts";
import { BEAUFORT } from "../src/weather/beaufort.ts";
import { TABLE_FORCES, TABLE_TWAS, ladderTasks, trialFor } from "../src/trials/sail-table.ts";
import { SAIL_TABLES } from "../src/trials/sail-tables/index.ts";
import { spillCombos } from "../src/trials/spill.ts";

const named = process.argv.slice(2);
const hours = (s: number) => `${(s / 3600).toFixed(1)} h`;
for (const cls of SHIP_CLASSES.filter((c) => !named.length || named.includes(c.id))) {
  const presets = Object.keys(cls.presets);
  let cellSeconds = 0, lightSeconds = 0;
  for (const force of TABLE_FORCES) {
    const s = (trialFor(BEAUFORT[force]!.maxKn).seconds ?? 900) * TABLE_TWAS.length * presets.length;
    cellSeconds += s;
    if (force <= 2) lightSeconds += s;
  }
  const t = SAIL_TABLES[cls.id];
  console.log(`${cls.id}: ${presets.length} plans, ${TABLE_FORCES.length * TABLE_TWAS.length * presets.length} cells, ${hours(cellSeconds)} simulated (${hours(lightSeconds)} of it forces 1 and 2)`);
  if (!t) { console.log("  no table yet: the ladders cannot be counted"); continue; }
  const tasks = ladderTasks(cls, t);
  const states = tasks.reduce((n, k) => n + spillCombos(cls, k.preset).length, 0);
  const byPlan = presets.map((p) => `${p} ${spillCombos(cls, p).length}`).join(", ");
  console.log(`  ladders: ${tasks.length} cells, ${states} states of the sails, ${hours(states * 240)} to ${hours(states * 900)} simulated`);
  console.log(`  states by plan: ${byPlan}`);
}

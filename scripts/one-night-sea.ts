/** Whether a boat can land all the evening of the pilot's channel's one night, whatever the dice (docs/design/the-night-joined.md, "One night"): npx tsx scripts/one-night-sea.ts 1,2,3 */
import { pilotsLevel } from "../src/cli/pilots-level.ts";
import { toKnots } from "../src/core/units.ts";
import { tooHardNow } from "../src/orders/surf-counsel.ts";
import { ours, stepWorld } from "../src/orders/world.ts";

for (const seed of (process.argv[2] ?? "1").split(",").map(Number)) {
  const w = pilotsLevel(seed); w.officers.enabled = false;
  let sea = 0, wind = 0, hard = false;
  // To nine o'clock, the ship kept where she began: it is the weather that is looked at.
  const at = { ...ours(w).ship };
  while (w.t < 13 * 3600) { stepWorld(w); Object.assign(ours(w).ship, { x: at.x, y: at.y }); sea = Math.max(sea, w.sea.waveHeight); wind = Math.max(wind, toKnots(w.wind.meanSpeed)); hard ||= tooHardNow(w); }
  console.log(`seed ${seed}: the highest sea ${sea.toFixed(2)} m, the most wind ${wind.toFixed(1)} knots, ${hard ? "TOO MUCH for a boat" : "fit for a boat throughout"}`);
}

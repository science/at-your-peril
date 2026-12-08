/**
 * Print a class's calibration report and a polar table.
 *   npm run trials [-- [class] <windKn> <preset>]
 * The class is `apollo` unless named (`cutter`, `thames`); the wind and the sail plan default to the
 * middle of the class's working range.
 */
import { CALIBRATIONS, report } from "./calibrate.ts";
import { bestUpwind, measurePolar } from "./sea-trials.ts";

/** The wind (knots) and sail plan each class's polar is drawn for when none is given. */
const DEFAULTS: Record<string, { windKn: number; preset: string }> = {
  apollo: { windKn: 19, preset: "plain sail" },
  cutter: { windKn: 13.5, preset: "both lugs" },
  thames: { windKn: 19, preset: "plain sail" },
};

const args = process.argv.slice(2);
const id = CALIBRATIONS[args[0] ?? ""] ? args.shift()! : "apollo";
const spec = CALIBRATIONS[id]!;
const cls = spec.cls;
const windKn = Number(args[0] ?? DEFAULTS[id]!.windKn);
const preset = args[1] ?? DEFAULTS[id]!.preset;
console.log(`${cls.name}\n\nCalibration:\n${report(cls, spec)}\n`);
const twas = [56.25, 61.875, 67.5, 73.125, 78.75, 90, 101.25, 112.5, 123.75, 135, 146.25, 157.5, 168.75, 180];
const rows = measurePolar(cls, { windKn, preset, twas });
console.log(`Polar: ${windKn} kn true wind, ${preset}`);
console.log("TWA(pts)  speed kn  leeway°  heel°  max spar stress");
for (const r of rows) {
  console.log(`${(r.twa / 11.25).toFixed(1).padStart(7)}  ${r.speedKn.toFixed(2).padStart(8)}  ${r.leewayDeg.toFixed(1).padStart(7)}  ${r.heelDeg.toFixed(1).padStart(5)}  ${r.maxStress.toFixed(2).padStart(6)}`);
}
const best = bestUpwind(rows);
console.log(`\nBest to windward: ${best.twa}° off the wind (${(best.twa / 11.25).toFixed(1)} points), made good ${best.madeGoodAngle.toFixed(1)}°, VMG ${best.vmgKn.toFixed(2)} kn`);

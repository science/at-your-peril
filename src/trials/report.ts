/**
 * Print a class's calibration report and a polar table.
 *   npm run trials [-- [class] <windKn> <preset>]
 * The class is `apollo` unless named (any class in service: `CALIBRATIONS`); the wind and the sail
 * plan default to her spec's polar, the middle of her working range.
 */
import { CALIBRATIONS, report } from "./calibrate.ts";
import { bestUpwind, measurePolar } from "./sea-trials.ts";

const args = process.argv.slice(2);
const id = CALIBRATIONS[args[0] ?? ""] ? args.shift()! : "apollo";
const spec = CALIBRATIONS[id]!;
const cls = spec.cls;
const windKn = Number(args[0] ?? spec.polar.windKn);
const preset = args[1] ?? spec.polar.preset;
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

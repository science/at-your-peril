/** Print the calibration report and a polar table.  npm run trials [-- <windKn> <preset>] */
import { APOLLO } from "../ship/classes/apollo.ts";
import { report } from "./calibrate.ts";
import { bestUpwind, measurePolar } from "./sea-trials.ts";

const windKn = Number(process.argv[2] ?? 19);
const preset = process.argv[3] ?? "plain sail";
console.log(`${APOLLO.name}\n\nCalibration:\n${report(APOLLO)}\n`);
const twas = [56.25, 61.875, 67.5, 73.125, 78.75, 90, 101.25, 112.5, 123.75, 135, 146.25, 157.5, 168.75, 180];
const rows = measurePolar(APOLLO, { windKn, preset, twas });
console.log(`Polar: ${windKn} kn true wind, ${preset}`);
console.log("TWA(pts)  speed kn  leeway°  heel°  max spar stress");
for (const r of rows) {
  console.log(`${(r.twa / 11.25).toFixed(1).padStart(7)}  ${r.speedKn.toFixed(2).padStart(8)}  ${r.leewayDeg.toFixed(1).padStart(7)}  ${r.heelDeg.toFixed(1).padStart(5)}  ${r.maxStress.toFixed(2).padStart(6)}`);
}
const best = bestUpwind(rows);
console.log(`\nBest to windward: ${best.twa}° off the wind (${(best.twa / 11.25).toFixed(1)} points), made good ${best.madeGoodAngle.toFixed(1)}°, VMG ${best.vmgKn.toFixed(2)} kn`);

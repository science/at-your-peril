/**
 * How the scripted officers fare with the cutter in the surf (docs/design/the-cutter-game.md), over many seeds in each sea:
 *   npx tsx scripts/cutter.ts [--seeds 60] [--sea heavy] [--officer careful] [-v]
 */
import { ashoreCount, startRun, stepRun, type Run } from "../src/exercise/cutter/run.ts";
import { officer, OFFICERS, type Officer } from "../src/exercise/cutter/players.ts";
import { reckon } from "../src/exercise/cutter/report.ts";
import { SEA_STATES, type SeaName } from "../src/exercise/cutter/seas.ts";

const args = process.argv.slice(2), arg = (n: string): string | undefined => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const seeds = Number(arg("--seeds") ?? 60), seas = arg("--sea") ? [arg("--sea") as SeaName] : (Object.keys(SEA_STATES) as SeaName[]), officers = arg("--officer") ? [arg("--officer") as Officer] : OFFICERS;

export function play(sea: SeaName, seed: number, kind: Officer): Run {
  const r = startRun(sea, seed), o = officer(kind, seed);
  while (!r.finish) stepRun(r, o(r));
  return r;
}

for (const sea of seas) {
  console.log(`\n${SEA_STATES[sea].words} (${sea}), ${seeds} runs each`);
  for (const kind of officers) {
    const all = Array.from({ length: seeds }, (_, i) => play(sea, i + 1, kind)), n = (f: (r: Run) => boolean): string => `${Math.round((100 * all.filter(f).length) / all.length)}%`.padStart(4);
    const mean = (f: (r: Run) => number): number => all.reduce((s, r) => s + f(r), 0) / all.length;
    console.log(`  ${kind.padEnd(24)} over ${n((r) => r.finish === "over" || r.finish === "lost on the rocks")}  landed all ${n((r) => ashoreCount(r) === 4 && r.finish === "off")}  dry ${n((r) => reckon(r).degree === "dry")}  bag lost ${n((r) => r.bag === "lost")}  hurt ${n((r) => r.hurt.length > 0)}  drowned ${mean((r) => r.drowned).toFixed(1)}  seen ${n((r) => r.seen !== null)}  struck ${n((r) => r.struck.length > 0)}  water ${mean((r) => r.worst.water).toFixed(0)}  ${mean((r) => r.t).toFixed(0)} s`);
    if (args.includes("-v")) for (const r of all.slice(0, 12)) console.log(`      seed ${r.seed}: ${r.finish}${r.boat.over ? ` (${r.boat.over} at ${r.boat.x.toFixed(0)} m, ${r.left ? "going out" : "coming in"})` : ""} ${reckon(r).degree}; ${reckon(r).cause}`);
  }
}

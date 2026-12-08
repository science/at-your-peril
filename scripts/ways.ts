/**
 * The normal way and the smart way of a trial, sailed by the master and set side by side
 * (docs/design/the-smart-way.md): par, the other way's time, and what it saves, at each seed.
 *
 *   ./scripts/test.sh ways                       every trial that has a smart way or a candidate
 *   ./scripts/test.sh ways hoy --seeds 1-8       one trial, at these seeds
 *
 * A trial's smart way is in `SMART_WAYS` (src/exercise/ways.ts) and is proved by
 * `test/exercise/ways.test.ts`. A candidate (`CANDIDATE_WAYS`) is a way tried that does not yet
 * beat par at every seed: run this before and after a change that might make it one.
 */
import { computePar } from "../src/exercise/par.ts";
import { createTrial } from "../src/exercise/trials.ts";
import { CANDIDATE_WAYS, sailBy, SMART_WAYS, type Way } from "../src/exercise/ways.ts";

/** "1-4" or "1,2,5" as a list of seeds. */
export function seedsOf(text: string): number[] {
  return text.split(",").flatMap((part) => {
    const [from, to] = part.split("-").map(Number);
    return to === undefined ? [from!] : Array.from({ length: to - from! + 1 }, (_, i) => from! + i);
  });
}

const minutes = (s: number | null) => (s === null ? "not finished" : `${(s / 60).toFixed(1)} min`);

/** One trial by one way against par, line by line. */
export function waysReport(trial: string, way: Way, seeds: number[], proved: boolean): string[] {
  const lines = [`${trial}: "${way.name}" (${proved ? "its smart way" : "a candidate"})`], saved: number[] = [];
  for (const seed of seeds) {
    const w = createTrial(trial, seed, { par: false });
    const par = computePar(w), other = sailBy(w, way);
    const saves = par.time !== null && other.time !== null ? par.time - other.time : null;
    if (saves !== null) saved.push(saves);
    lines.push(`  seed ${seed}: par ${minutes(par.time)}, this way ${minutes(other.time)}${saves === null ? "" : `, saves ${Math.round(saves)} s`}${other.touches ? `, touches ${other.touches}` : ""}`);
  }
  if (saved.length) lines.push(`  saves ${Math.round(Math.min(...saved))} to ${Math.round(Math.max(...saved))} s over ${saved.length} seed${saved.length === 1 ? "" : "s"}; ${saved.every((x) => x >= 60) ? "a minute or more at every one" : "not a minute at every one"}`);
  return lines;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), at = args.indexOf("--seeds");
  const seeds = seedsOf(at >= 0 ? args[at + 1] ?? "1" : "1-3");
  const named = args.filter((x, i) => !x.startsWith("--") && (at < 0 || i !== at + 1));
  const proved = Object.entries(SMART_WAYS).filter((e): e is [string, Way] => "begin" in e[1]);
  const all: [string, Way, boolean][] = [...proved.map(([t, w]): [string, Way, boolean] => [t, w, true]), ...Object.entries(CANDIDATE_WAYS).map(([t, w]): [string, Way, boolean] => [t, w, false])];
  const chosen = named.length ? all.filter(([t]) => named.includes(t)) : all;
  if (!chosen.length) { console.error(`no way for ${named.join(", ")}: the trials with one are ${[...new Set(all.map(([t]) => t))].join(", ")}`); process.exit(1); }
  for (const [trial, way, ok] of chosen) console.log(waysReport(trial, way, seeds, ok).join("\n"));
}

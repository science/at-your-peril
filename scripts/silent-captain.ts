/**
 * Every level left to run with a captain who answers nobody: no question answered, no order given but those the level is begun with. What his officers say then, how often,
 * and whether an open question keeps the rest of them silent. The other end of scripts/yes-man.ts.
 *
 *   npx tsx scripts/silent-captain.ts [level...] [--seeds 1-2] [--hours 6]
 *
 * For each game: each question and remark by its matter, how many times it was said, and the most times in half an hour.
 */
import { startLevel, type LevelOptions } from "../src/cli/game.ts";
import { execute } from "../src/cli/session.ts";
import { matterOf } from "../src/orders/officers.ts";
import type { FindingKind } from "../src/orders/findings.ts";
import { stepWorld, type GameEvent, type World } from "../src/orders/world.ts";
import { shipsTime } from "../src/present/text.ts";

/** One kind of matter as it was said: when, each time; `asked`, of those, as a question. */
export interface Told { matter: string; at: number[]; asked: number }

function note(told: Map<string, Told>, e: GameEvent): void {
  if (e.type !== "Inquiry" && e.type !== "Remark") return;
  const d = e.data as { kind: FindingKind; facts: Record<string, string> }, matter = matterOf(d), had = told.get(matter) ?? { matter, at: [], asked: 0 };
  had.at.push(e.t);
  if (e.type === "Inquiry") had.asked++;
  told.set(matter, had);
}

/** The world run on for so long (s) with nothing answered: what was said, the most often said first. */
export function silentFor(w: World, seconds: number): Told[] {
  const told = new Map<string, Told>(), until = w.t + seconds;
  while (w.t < until) for (const e of stepWorld(w)) note(told, e);
  return [...told.values()].sort((a, b) => b.at.length - a.at.length);
}

/** The most times one matter was said inside so long (s). */
export const mostWithin = (x: Told, seconds: number): number => Math.max(0, ...x.at.map((t) => x.at.filter((u) => u >= t && u < t + seconds).length));

const OPENINGS: Record<string, readonly string[]> = { "first-command": ["beat to quarters", "make for the strange sail"], "thick-weather": ["make for No. 1 buoy"] };

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), opt = (name: string, or: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1]! : or; };
  const [from, to] = opt("--seeds", "1-1").split("-").map(Number), hours = Number(opt("--hours", "6"));
  for (const level of args.length ? args : ["pilots-channel", "landing:28", "raid-night", "first-command"]) for (let seed = from!; seed <= (to ?? from!); seed++) {
    const [name, night] = level.split(":") as [string, string?];
    const r = startLevel(name, { seed, autoPause: "off", station: null, save: null, replay: null, damage: null, ...(night ? { night: Number(night) } : {}), par: false } as LevelOptions);
    if ("error" in r) { console.log(`${level}: ${r.error}`); continue; }
    for (const line of OPENINGS[level] ?? []) execute(r.session, line);
    const w = r.session.clock.world, told = silentFor(w, hours * 3600);
    console.log(`${level} ${seed}: ${told.reduce((n, x) => n + x.at.length, 0)} said in ${hours} h, ${told.length} matters; open at the end: ${w.officers.inquiry?.kind ?? "none"}`);
    for (const x of told) console.log(`    ${x.matter}: ${x.at.length}${x.asked ? ` (${x.asked} asked)` : ""}, most in half an hour ${mostWithin(x, 1800)}; ${x.at.slice(0, 12).map((t) => shipsTime(t).slice(0, 5)).join(" ")}`);
  }
}

/**
 * Every level played by a captain who says yes to his officers and does as he is told (plain-captain.ts), to find offers that undo each other:
 * "shall we heave to?", yes; "shall I fill and stand off?", yes; and so on by turns, for hours, or until she is on a rock.
 *
 *   npx tsx scripts/yes-man.ts [level...] [--seeds 1-6] [--jobs 3] [--turns 300] [--out folder]
 *
 * For each game: how it ended, what she struck, and
 * - a LOOP: two of his officers' offers (or an offer and what he is told to do) taken by turns, three times each within half an hour;
 * - a REPEAT: the same offer taken four times within half an hour, or the same order obeyed four times running.
 * `raid@sse3` or `pickup-bay:6@ese4` is a day of the career: that wind (its quarter and its force), and the Jersey pilot aboard.
 * A level is named as in src/cli/levels.ts; `landing:28` is the landing on the 28th, and `called-on-deck+engage` the level begun with orders of his own (`OPENINGS`). With none named, all of `PLAN` below. `--out` keeps
 * every line typed and printed, a file for each game.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { startLevel, type LevelOptions } from "../src/cli/game.ts";
import { execute } from "../src/cli/session.ts";
import { throughGate, grantedWorkers } from "../src/core/gate.ts";
import { inOrder, isWorker, serveTasks, shareTasks, WORKER_MB } from "../src/core/workers.ts";
import { norm180, parseCompass } from "../src/core/angles.ts";
import { COVE_FETCH } from "../src/cli/landing-level.ts";
import { forceToKnots } from "../src/weather/beaufort.ts";
import { windSea } from "../src/weather/sea-state.ts";
import { shipsTime } from "../src/present/text.ts";
import type { OrderSpec } from "../src/orders/types.ts";
import { ours, type GameEvent, type World } from "../src/orders/world.ts";
import { sortieOutcome } from "../src/orders/sortie-watch.ts";
import { doAsTold } from "./plain-captain.ts";

/** The levels in which there is something to be told: the free sailing and the working up board have no aim to ask after. */
export const PLAN: readonly string[] = [
  "landing:28", "landing:29", "landing:30", "pickup", "raid", "raid-night", "anchorage", "pilotage", "first-command", "thick-weather",
  "called-on-deck", "called-on-deck+engage", "boarders", "boarders-repel", "hand-to-hand", "cliff-path", "landing-patrol", "pickup-watched", "false-lights", "pilots-channel", "pickup-bay:6", "pickup-bay:7", "pickup-bay:8", "pickup-bay:9",
  "boat", "hoy", "sham-fight", "great-guns", "bring-to", "out-and-back", "out-and-back-tide", "windward-leeward", "triangle", "narrows",
];

/**
 * What he orders of his own accord as the level opens, where nobody would tell him: his orders give him the aim, and the least he
 * can do is to order it. All else is as he is told.
 */
const OPENINGS: Record<string, readonly string[]> = {
  "first-command": ["beat to quarters", "make for the strange sail"], "called-on-deck+engage": ["beat to quarters", "engage the Sentinelle"], "thick-weather": ["make for No. 1 buoy"],
};

/** Something he said yes to, or was told to do and did. */
export interface Taken { t: number; /** The offer's kind and its order, or the order told. */ key: string; /** What it does with her, to tell two offers of one thing from two that differ. */ does: string }
export interface Loop { from: number; to: number; keys: string[]; times: number }

/** The window looked at (s), and how many times each must be taken in it. */
const WITHIN = 1800, EACH = 3, SAME = 4;

/** Offers taken by turns: each pair that went to and fro, from first to last. */
export function loopsIn(taken: readonly Taken[]): Loop[] {
  const does = new Map(taken.map((x) => [x.key, x.does])), keys = [...does.keys()], out: Loop[] = [];
  keys.forEach((a, i) => keys.slice(i + 1).forEach((b) => {
    if (does.get(a) === does.get(b)) return;
    // Each time the one follows the other.
    const turns = taken.filter((x) => x.key === a || x.key === b).filter((x, n, all) => x.key !== all[n - 1]?.key);
    const inside = (n: number) => turns.slice(n, n + 2 * EACH).length === 2 * EACH && turns[n + 2 * EACH - 1]!.t - turns[n]!.t <= WITHIN;
    const first = turns.findIndex((_, n) => inside(n));
    if (first < 0) return;
    let last = first;
    for (let n = first; n < turns.length; n++) if (inside(n)) last = n + 2 * EACH - 1;
    out.push({ from: turns[first]!.t, to: turns[last]!.t, keys: [a, b], times: last - first + 1 });
  }));
  return out;
}

/** One offer taken again and again. */
export function repeatsIn(taken: readonly Taken[]): Loop[] {
  const out: Loop[] = [];
  for (const key of new Set(taken.map((x) => x.key))) {
    const mine = taken.filter((x) => x.key === key), hits = mine.flatMap((x, n) => (mine[n + SAME - 1] && mine[n + SAME - 1]!.t - x.t <= WITHIN ? [n] : []));
    if (hits.length) out.push({ from: mine[hits[0]!]!.t, to: mine[hits.at(-1)! + SAME - 1]!.t, keys: [key], times: hits.at(-1)! + SAME - hits[0]! });
  }
  return out;
}

export interface Task { level: string; seed: number; turns: number; out?: string }
export interface Played { level: string; seed: number; end: string; hours: number; struck: string[]; loops: Loop[]; repeats: Loop[]; unread: string[]; error?: string }

const clockAt = (t: number): string => shipsTime(t).slice(0, 5);
/** An order to steer, with the side it turns her to: starboard and then larboard, from one officer, undo each other as well. */
const doing = (w: World, p: OrderSpec): string => (p.kind === "steer" ? `steer to ${norm180(p.heading - ours(w).ship.heading) >= 0 ? "starboard" : "larboard"}` : p.kind);

/** How the game stands when he leaves it. */
function endOf(w: World, over: boolean): string {
  const r = w.exercise?.result;
  const how = [
    w.service?.ended, w.raidLevel?.ended, w.sortie ? JSON.stringify(sortieOutcome(w)) : w.convoy?.ended, w.nightFleet ? `led ${JSON.stringify(w.nightFleet.ended ?? null)}` : null,
    r ? (r.accomplished ? `accomplished in ${Math.round(r.total! / 60)} min, ${r.grade}` : `not accomplished: ${r.reason}`) : null,
  ].filter(Boolean);
  return `${how.join(", ") || "-"}${over ? "" : " (not over)"}`;
}

/** The options of a day of the career by its wind ("sse3"): the raid's, or a night's at the cove. */
function careerDay(level: string, said: string): Partial<LevelOptions> {
  const m = /^([nsew]+)(\d)$/i.exec(said), from = m && parseCompass(m[1]!.toUpperCase());
  if (!m || from === null) throw new Error(`no such wind: ${said}`);
  const wind = { from, kn: forceToKnots(Number(m[2])) };
  return level.startsWith("raid") ? { raid: { wind, waveHeight: windSea(wind.kn, from, COVE_FETCH), pilot: true, ship: "Pelican", orders: "service", day: 3 } } : { pickup: { wind }, cove: { pilot: true } };
}

export function playYes(k: Task): Played {
  const [named, day] = k.level.replace(/\+.*/, "").split("@") as [string, string?], [name, night] = named.split(":") as [string, string?];
  const r = startLevel(name, { seed: k.seed, autoPause: "normal", station: null, save: null, replay: null, damage: null, ...(night ? { night: Number(night) } : {}), ...(day ? careerDay(name, day) : {}), par: false } as LevelOptions);
  if ("error" in r) return { level: k.level, seed: k.seed, end: r.error, hours: 0, struck: [], loops: [], repeats: [], unread: [], error: r.error };
  const s = r.session, w = s.clock.world, began = w.t, taken: Taken[] = [], unread: string[] = [], struck: string[] = [], lines = [...r.lines];
  s.observers.push((_w, events: GameEvent[]) => {
    for (const e of events) {
      if (["Grounded", "Bilged", "BoatWrecked", "BoatSwamped", "BoatStove", "BoatFouled", "RuledBeaten"].includes(e.type)) struck.push(`${e.type} ${clockAt(e.t)}`);
      else if (e.type === "ContactStarted") struck.push(`touched ${String(e.data?.object)} ${clockAt(e.t)}`);
      else if (e.type === "SparCarriedAway" && (e.data?.vessel ?? ours(w).id) === ours(w).id) struck.push(`spar ${clockAt(e.t)}`);
    }
  });
  let error: string | undefined;
  /** Thrown to leave a trial that is done: its sea goes on for as long as he likes. */
  const done = new Error("done");
  try {
    const say = (line: string): string => {
      if (w.exercise?.result) throw done;
      const q = w.officers.inquiry, t = w.t;
      if (q && line === "yes") taken.push({ t, key: `${q.kind} > ${doing(w, q.proposal)}`, does: doing(w, q.proposal) });
      else if (!q && !/^next|^what do I|^carry on$/.test(line)) taken.push({ t, key: `told "${line}"`, does: line });
      const said = execute(s, line).join("\n");
      if (/don't understand|no question waiting|Beg pardon/.test(said)) unread.push(line);
      lines.push(`[${clockAt(t)}] > ${line}`, said);
      return said.replace(/\(\d+ minutes?\)/g, ""); // the time left, which is no order
    };
    for (const line of OPENINGS[k.level] ?? []) say(line);
    doAsTold(s, say, k.turns, true);
  } catch (e) { if (e !== done) { error = (e as Error).stack ?? String(e); lines.push(error); } }
  if (k.out) writeFileSync(join(k.out, `${k.level.replace(/[:@]/g, "-")}.${k.seed}.txt`), lines.join("\n"));
  return { level: k.level, seed: k.seed, end: endOf(w, s.dayEnded || !!w.exercise?.result), hours: (w.t - began) / 3600, struck, loops: loopsIn(taken), repeats: repeatsIn(taken), unread: [...new Set(unread)], ...(error ? { error: error.split("\n")[0]! } : {}) };
}

/** The game in lines. */
export function yesLines(p: Played): string[] {
  const span = (l: Loop) => `${(l.from / 3600).toFixed(2)} to ${(l.to / 3600).toFixed(2)} h`;
  const many = [...new Set(p.struck.map((x) => x.replace(/ \d\d:\d\d$/, "")))].map((x) => { const all = p.struck.filter((y) => y.startsWith(x)); return `${all[0]}${all.length > 1 ? ` (${all.length})` : ""}`; });
  return [
    `${p.level} ${p.seed}: ${p.end}, ${p.hours.toFixed(1)} h${many.length ? `; ${many.join(", ")}` : ""}${p.error ? `; THREW ${p.error}` : ""}${p.unread.length ? `; NOT READ: ${p.unread.join(" | ")}` : ""}`,
    ...p.loops.map((l) => `    LOOP ${l.keys.join("  /  ")}: ${l.times} by turns, ${span(l)}`),
    ...p.repeats.map((l) => `    REPEAT ${l.keys[0]}: ${l.times} times, ${span(l)}`),
  ];
}

const mine = import.meta.url === `file://${process.argv[1]}`;
if (mine && isWorker()) serveTasks(playYes);
else if (mine) {
  const args = process.argv.slice(2), opt = (name: string, or: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1]! : or; };
  const [from, to] = opt("--seeds", "1-6").split("-").map(Number), jobs = Number(opt("--jobs", "3")), turns = Number(opt("--turns", "300")), out = opt("--out", "");
  const levels = args.length ? args : PLAN, seeds = Array.from({ length: (to ?? from!) - from! + 1 }, (_, i) => from! + i);
  const tasks: Task[] = levels.flatMap((level) => seeds.map((seed) => ({ level, seed, turns, ...(out ? { out } : {}) })));
  await throughGate({ mb: 300, cores: 0, workers: [1, Math.min(jobs, tasks.length)], mbEach: WORKER_MB, background: true, label: `yes to every offer (${levels.length} levels)` });
  if (out) mkdirSync(out, { recursive: true });
  const all: Played[] = [];
  const put = inOrder<Played>(tasks.length, (_, p) => { all.push(p); console.log(yesLines(p).join("\n")); });
  await shareTasks<Task, Played>(fileURLToPath(import.meta.url), tasks, Math.min(jobs, grantedWorkers(jobs)), put);
  console.log(`= ${all.length} games: ${all.filter((p) => p.loops.length).length} with a loop, ${all.filter((p) => p.repeats.length).length} with a repeat, ${all.filter((p) => p.struck.some((x) => /^(Grounded|Bilged)/.test(x))).length} aground, ${all.filter((p) => p.error).length} threw`);
}

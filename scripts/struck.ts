/**
 * The killed and the wounded, measured (docs/design/real-damage.md, "A man is in one place"; T297): whole fights in real damage, seed by seed, and for each
 * ship her men struck against the company she began with, who struck, and how long it took.
 *
 *   npx tsx scripts/struck.ts [demo] [coded] [sham] [--seeds 1-20] [--jobs N] [--json file]
 *
 * - `demo`: the first command by the demo's orders (test/cli/ruse.ts): the Marie-Jeanne by the ruse, then the lugger, then the brig.
 * - `coded`: the first command with the sloop fought by the coded captain's rules, as the first lieutenant fights her when the captain is down
 *   (wounded.ts): our own colours, and the nearer escort first.
 * - `sham`: the sham fight with real shot, coded Apollo against coded Circe.
 * A fight ends when they have all struck, when the sloop is beaten (press.ts), or after LIMIT minutes. The games are shared among as many processes as the gate
 * has room for. No service is called.
 */
import { writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { startLevel } from "../src/cli/game.ts";
import { execute } from "../src/cli/session.ts";
import { grantedWorkers, throughGate } from "../src/core/gate.ts";
import { isWorker, serveTasks, shareTasks, WORKER_MB } from "../src/core/workers.ts";
import { engageOrders } from "../src/exercise/par.ts";
import { createTrial } from "../src/exercise/trials.ts";
import { captainOf, createCaptain } from "../src/orders/captain.ts";
import { sloopBeaten } from "../src/orders/press.ts";
import { menOut } from "../src/orders/rulings.ts";
import { ours, stepWorld, type World } from "../src/orders/world.ts";
import { engage, takeTheMarieJeanne } from "../test/cli/ruse.ts";
import { seedsOf } from "./ways.ts";

export const FIGHTS = ["demo", "coded", "sham"] as const;
export type FightName = (typeof FIGHTS)[number];
const LIMIT = 360;

export interface Side { complement: number; out: number; killed: number; wounded: number; guns: number; why: string | null; /** When she struck, in minutes from the first shot. */ at?: number }
export interface Fought { fight: FightName; seed: number; ended: "won" | "lost" | "unfinished"; minutes: number; firstShot: number | null; order: string[]; sides: Record<string, Side>; note?: string }

const beaten = (w: World, id: string) => !!w.ships.find((v) => v.id === id)?.rulings?.beaten;

/** Fight one of them to its end, `each` called with the world after every step (the property's test). */
export function fightOne(fight: FightName, seed: number, each?: (w: World) => void, limit = LIMIT): Fought {
  const foes = fight === "sham" ? ["circe"] : ["furet", "vigilante"], order: string[] = [];
  let w: World, note: string | undefined;
  const look = () => { each?.(w); for (const id of foes) if (beaten(w, id) && !order.includes(id)) order.push(id); };
  const over = () => foes.every((id) => beaten(w, id)) || (fight !== "sham" && (!!sloopBeaten(w) || !!w.convoy?.ended));
  if (fight === "sham") {
    w = createTrial("sham-fight", seed, { par: false });
    w.damage = "real";
    w.officers.enabled = false;
    engageOrders(w);
    while (!over() && w.t < limit * 60 && !w.exercise?.progress.finished) { stepWorld(w); engageOrders(w); look(); }
  } else {
    const r = startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null });
    if ("error" in r) throw new Error(r.error);
    const s = r.session, end = s.clock.world.t + limit * 60;
    w = s.clock.world;
    w.damage = "real";
    s.observers.push(look);
    if (fight === "demo") {
      const g = { s, log: [] as string[] };
      try { takeTheMarieJeanne(g); } catch (e) { note = (e as Error).message; }
      engage(g, "Furet", "a cable");
      engage(g, "Vigilante", "half a cable");
    } else {
      for (const line of ["hoist our colours", "beat to quarters"]) execute(s, line);
      s.observers.push(() => {
        const me = ours(w), c = captainOf(me);
        if (c && !beaten(w, c.enemy)) return;
        const near = foes.filter((id) => !beaten(w, id)).map((id) => w.ships.find((v) => v.id === id)!)
          .sort((a, b) => Math.hypot(a.ship.x - me.ship.x, a.ship.y - me.ship.y) - Math.hypot(b.ship.x - me.ship.x, b.ship.y - me.ship.y))[0];
        me.officer = near ? createCaptain(near.id, { temperament: "eager", believes: "smart" }) : null;
      });
      while (!over() && w.t < end) execute(s, "wait 1");
    }
  }
  const shots = w.ships.flatMap((v) => v.rulings?.log.map((x) => x.t) ?? []);
  const first = shots.reduce((x, y) => Math.min(x, y), Infinity);
  const sides = Object.fromEntries([ours(w).id, ...foes].map((id) => {
    const v = w.ships.find((x) => x.id === id)!, x = v.rulings;
    return [id, { complement: v.cls.complement, out: menOut(v), killed: x?.killed ?? 0, wounded: x?.wounded ?? 0, guns: x?.dismounted.length ?? 0, why: x?.beaten?.why ?? null, ...(x?.beaten ? { at: Math.round((x.beaten.t - first) / 6) / 10 } : {}) }];
  }));
  return {
    fight, seed, ended: foes.every((id) => beaten(w, id)) ? "won" : fight !== "sham" && (sloopBeaten(w) || w.convoy?.ended === "taken") ? "lost" : "unfinished",
    minutes: Math.round(w.t / 60), firstShot: shots.length ? Math.round(shots.reduce((a, b) => Math.min(a, b)) / 60) : null, order, sides, ...(note ? { note } : {}),
  };
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const f1 = (x: number) => (Number.isFinite(x) ? x.toFixed(1) : "-");

export function fightLine(g: Fought): string {
  const sides = Object.entries(g.sides).map(([id, s]) => `${id} ${s.killed}k ${s.wounded}w of ${s.complement}${s.out > s.complement ? " BEYOND HER COMPANY" : ""}, ${s.guns} guns${s.why ? `, struck (${s.why}) at ${s.at} min` : ""}`);
  return `  seed ${String(g.seed).padStart(2)}: ${g.ended.padEnd(10)} [${g.order.join(", ")}] ${g.minutes - (g.firstShot ?? g.minutes)} min of it; ${sides.join("; ")}${g.note ? ` (${g.note})` : ""}`;
}

export function fightsSummary(gs: Fought[]): string {
  const n = (e: Fought["ended"]) => gs.filter((g) => g.ended === e).length;
  const ids = Object.keys(gs[0]!.sides);
  const losses = ids.map((id) => `${id} ${f1(mean(gs.map((g) => g.sides[id]!.killed)))} killed, ${f1(mean(gs.map((g) => g.sides[id]!.wounded)))} wounded, ${f1(mean(gs.map((g) => g.sides[id]!.guns)))} guns`);
  return `  won ${n("won")}, lost ${n("lost")}, unfinished ${n("unfinished")} of ${gs.length}; ${f1(mean(gs.map((g) => g.minutes - (g.firstShot ?? g.minutes))))} min from the first shot on average; ${losses.join("; ")}`;
}

interface Task { fight: FightName; seed: number }
const play = (k: Task): Fought => fightOne(k.fight, k.seed);

if (import.meta.url === `file://${process.argv[1]}` && isWorker()) serveTasks(play);
else if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const opt = (name: string, dflt: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1]! : dflt; };
  const seeds = seedsOf(opt("--seeds", "1-20")), jobsAsked = Number(opt("--jobs", "0")), json = opt("--json", "");
  const fights = (args.length ? args : [...FIGHTS]) as FightName[];
  const tasks = fights.flatMap((fight) => seeds.map((seed) => ({ fight, seed })));
  const most = Math.max(1, Math.min(tasks.length, jobsAsked || availableParallelism() - 1));
  await throughGate({ mb: 400, cores: 0, workers: [1, most], mbEach: WORKER_MB, background: true, label: `men struck: ${fights.join(", ")}` });
  const got: Fought[] = [];
  await shareTasks<Task, Fought>(fileURLToPath(import.meta.url), tasks, grantedWorkers(most), (i, g) => { got[i] = g; });
  for (const [k, fight] of fights.entries()) {
    const gs = got.slice(k * seeds.length, (k + 1) * seeds.length);
    console.log(`${fight}:`);
    for (const g of gs) console.log(fightLine(g));
    console.log(fightsSummary(gs));
  }
  if (json) writeFileSync(json, JSON.stringify(got, null, 1));
}

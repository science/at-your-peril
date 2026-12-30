/**
 * What the rounds at the cove cost a captain who does as his officers say (docs/design/the-rounds-at-the-cove.md): the pickup played on a quiet coast, after a raid at Erquy,
 * and with soldiers quartered there, a night after a night until the four are fetched or the nights are gone.
 *
 *   npx tsx scripts/cove-rounds.ts [--levels pickup,pickup-bay] [--seeds 1-20] [--wind 200,7] [--jobs 4] [-v]
 */
import { fileURLToPath } from "node:url";
import { grantedWorkers, throughGate } from "../src/core/gate.ts";
import { inOrder, isWorker, serveTasks, shareTasks, WORKER_MB } from "../src/core/workers.ts";
import { startLevel } from "../src/cli/game.ts";
import { PICKUP_NIGHTS } from "../src/cli/landing-level.ts";
import { execute } from "../src/cli/session.ts";
import type { RoundsKept } from "../src/orders/cove-rounds.ts";
import { doAsTold } from "./plain-captain.ts";

const COASTS: Record<string, RoundsKept | undefined> = { "a quiet coast": undefined, "after a raid at Erquy, or on an alarmed coast": { why: "raid" }, "a raid, and soldiers quartered there": { why: "raid", many: true } };

interface Task { level: string; coast: string; seed: number; wind?: { from: number; kn: number } }
interface Nights { level: string; coast: string; seed: number; off: boolean; nights: number; ends: string[]; tries: number; shots: number; waited: number; passed: number; late: number; hours: number; error?: string }

function play(k: Task): Nights {
  const r: Nights = { level: k.level, coast: k.coast, seed: k.seed, off: false, nights: 0, ends: [], tries: 0, shots: 0, waited: 0, passed: 0, late: 0, hours: 0 }, rounds = COASTS[k.coast];
  try {
    for (const night of PICKUP_NIGHTS) {
      const g = startLevel(k.level, { seed: k.seed * 10 + night, autoPause: "normal", station: null, save: null, replay: null, damage: null, night, pickup: { ...(k.wind ? { wind: k.wind } : {}), ...(rounds ? { rounds } : {}) }, par: false } as Parameters<typeof startLevel>[1]);
      if ("error" in g) throw new Error(g.error);
      const s = g.session, w = s.clock.world, began = w.t;
      r.nights++;
      let seen: number | undefined, due = w.lanterns![0]!.from;
      s.observers.push((x, events) => {
        for (const e of events) {
          if (e.type === "LandingReported") { r.tries++; const m = e.data?.round as Record<string, unknown> | undefined; if (m?.waited) r.waited++; if (m?.passed) r.passed++; }
          if (e.type === "ShotsAtCove") r.shots++;
        }
        if (seen === undefined && x.lanterns![0]!.watch?.reported !== undefined) seen = x.t;
      });
      doAsTold(s, (line) => execute(s, line).join("\n"));
      if (night === 6 && seen !== undefined) r.late = (seen - due) / 60;
      r.hours += (w.t - began) / 3600;
      r.ends.push(w.service!.ended ?? "none");
      if (w.service!.ended === "taken-off") { r.off = true; break; }
      if (w.service!.ended !== "refused") break;
    }
  } catch (e) { r.error = String((e as Error).stack ?? e).split("\n").slice(0, 3).join(" "); }
  return r;
}

if (isWorker()) serveTasks(play);
else {
  const args = process.argv.slice(2), opt = (name: string, or: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1]! : or; };
  const levels = opt("--levels", "pickup,pickup-bay").split(","), [from, to] = opt("--seeds", "1-20").split("-").map(Number), jobs = Number(opt("--jobs", "4")), wind = opt("--wind", ""), loud = args.includes("-v");
  const blows = wind ? { wind: { from: Number(wind.split(",")[0]), kn: Number(wind.split(",")[1]) } } : {};
  const seeds = Array.from({ length: (to ?? from!) - from! + 1 }, (_, i) => from! + i);
  const tasks: Task[] = levels.flatMap((level) => Object.keys(COASTS).flatMap((coast) => seeds.map((seed) => ({ level, coast, seed, ...blows }))));
  await throughGate({ mb: 300, cores: 0, workers: [1, Math.min(jobs, tasks.length)], mbEach: WORKER_MB, background: true, label: `the rounds at the cove (${tasks.length} pickups)` });
  const all: Nights[] = [];
  const put = inOrder<Nights>(tasks.length, (_, n) => { all.push(n); if (loud || n.error || !n.off) console.log(JSON.stringify(n)); });
  await shareTasks<Task, Nights>(fileURLToPath(import.meta.url), tasks, Math.min(jobs, grantedWorkers(jobs)), put);
  const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);
  for (const level of levels) for (const coast of Object.keys(COASTS)) {
    const g = all.filter((n) => n.level === level && n.coast === coast), pc = (f: (n: Nights) => boolean) => Math.round((100 * g.filter(f).length) / g.length);
    console.log(`${level}, ${coast} (${g.length}): fetched in 100: ${pc((n) => n.off)}, on the first night ${pc((n) => n.off && n.nights === 1)}; the light late by ten minutes or more ${pc((n) => n.late >= 10)}, ${mean(g.map((n) => n.late)).toFixed(0)} min after its hour on average; the boat lay off for a round ${pc((n) => n.waited > 0)}, one went by her on the sand ${pc((n) => n.passed > 0)}, fired on ${pc((n) => n.shots > 0)}, sent a second time ${pc((n) => n.tries > 1)}; ${mean(g.map((n) => n.hours)).toFixed(1)} h`);
  }
}

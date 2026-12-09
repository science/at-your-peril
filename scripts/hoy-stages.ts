/**
 * The hoy's trial by the normal way and by the intercept, stage by stage
 * (docs/design/the-smart-way.md, "The close work"). The whole trial's time hides where it goes:
 * this splits it, in seconds from crossing the start line, into
 *
 *   near        first within 200 m of the hoy, and the frigate's speed then;
 *   close work  from there to the master's "Alongside";
 *   after       from "Alongside" to the finish: the grapnels thrown until two hold, the lines
 *               hauled taut, the boarders. Never under 105 s; the rest is the throws that miss.
 *
 * It also counts the times she touched the hoy before she was made fast, and the times the
 * grapnels parted or the men left off throwing.
 *
 *   ./scripts/test.sh stages                    seeds 1 to 8, both ways
 *   ./scripts/test.sh stages --seeds 1-16
 *   ./scripts/test.sh stages --seeds 3 -v       and where she lies from the hoy every ten seconds
 *
 * Run it before and after a change to `src/crew/alongside.ts`: a change there that looks better
 * on the whole trial's time at a few seeds has more than once been the grapnels' dice.
 */
import { toKnots } from "../src/core/units.ts";
import { normalWay, type Way } from "../src/exercise/par.ts";
import { createTrial } from "../src/exercise/trials.ts";
import { CANDIDATE_WAYS, SMART_WAYS } from "../src/exercise/ways.ts";
import { cloneWorld, ours, stepWorld } from "../src/orders/world.ts";
import { seedsOf } from "./ways.ts";

const NEAR = 200; // m

interface Stages { near: number | null; speedKn: number; alongside: number | null; finished: number | null; touched: number; parted: number }

function sail(seed: number, way: Way, label: string, verbose: boolean): Stages {
  const w = cloneWorld(createTrial("hoy", seed, { par: false }));
  const ex = w.exercise!;
  if (ex.kind !== "board") throw new Error("a boarding");
  w.officers.enabled = false;
  way.begin(w);
  const me = ours(w), hoy = () => w.objects.find((o) => o.id === ex.boarding.vessel)!;
  const out: Stages = { near: null, speedKn: 0, alongside: null, finished: null, touched: 0, parted: 0 };
  let fast = false;
  for (const end = w.t + 3 * 3600; w.t < end && out.finished === null;) {
    for (const e of stepWorld(w)) {
      if (e.type === "Alongside" && out.alongside === null) out.alongside = w.t - ex.progress.startT!;
      if (e.type === "Finished") out.finished = Number(e.data!.total);
      if (e.type === "Fast") fast = true;
      if (e.type === "ContactStarted" && !fast) out.touched++;
      if (e.type === "GrapnelsParted" || e.type === "GrapnelsGivenUp") out.parted++;
      if (verbose && /Grapnel|Alongside|Contact|Fast|Boarded/.test(e.type)) console.log(`    ${label} ${e.type} ${JSON.stringify(e.data ?? {}).slice(0, 110)}`);
    }
    if (out.finished === null) way.step?.(w);
    if (!ex.progress.started) continue;
    const h = hoy(), since = w.t - ex.progress.startT!;
    if (out.near === null && Math.hypot(h.x - me.ship.x, h.y - me.ship.y) < NEAR) { out.near = since; out.speedKn = toKnots(me.ship.u); }
    if (verbose && out.near !== null && Math.round(w.t * 2) % 20 === 0) {
      const H = (h.heading * Math.PI) / 180;
      const ahead = (me.ship.x - h.x) * Math.sin(H) + (me.ship.y - h.y) * Math.cos(H), abeam = (me.ship.x - h.x) * Math.cos(H) - (me.ship.y - h.y) * Math.sin(H);
      const task = me.crew.task?.kind === "alongside" ? me.crew.task : null;
      const trim = (["fore", "main", "mizzen", "head", "stay", "spanker"] as const).map((g) => (me.ship.trim[g].mode === "aback" ? "B" : me.ship.trim[g].mode[0])).join("");
      console.log(`    ${label} +${since.toFixed(0)} s: ${ahead.toFixed(0)} m ahead of her, ${abeam.toFixed(0)} m to her starboard, ${toKnots(me.ship.u).toFixed(2)} kn, head ${me.ship.heading.toFixed(0)} (hers ${h.heading.toFixed(0)}), helm ${me.ship.rudder.toFixed(0)}, ${task?.phase ?? "-"}, rung ${task?.keeper.rung ?? "-"}, sails ${trim}`);
    }
  }
  return out;
}

const closeWork = (s: Stages) => (s.near !== null && s.alongside !== null ? s.alongside - s.near : null);
const after = (s: Stages) => (s.alongside !== null && s.finished !== null ? s.finished - s.alongside : null);
const n = (x: number | null) => (x === null ? "-" : x.toFixed(0));
const line = (s: Stages) => `near ${n(s.near)} s at ${s.speedKn.toFixed(1)} kn, close work ${n(closeWork(s))} s, after ${n(after(s))} s, in all ${n(s.finished)} s${s.touched ? `, touched her ${s.touched}` : ""}${s.parted ? `, grapnels parted ${s.parted}` : ""}`;
const spread = (xs: (number | null)[]) => {
  const ys = xs.filter((x): x is number => x !== null);
  return ys.length ? `${Math.min(...ys).toFixed(0)} to ${Math.max(...ys).toFixed(0)} (mean ${(ys.reduce((a, b) => a + b, 0) / ys.length).toFixed(0)})` : "-";
};

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2), at = args.indexOf("--seeds");
  const seeds = seedsOf(at >= 0 ? args[at + 1]! : "1-8"), verbose = args.includes("-v");
  const intercept = (SMART_WAYS.hoy && "begin" in SMART_WAYS.hoy ? SMART_WAYS.hoy : CANDIDATE_WAYS.hoy) as Way;
  const normal: Stages[] = [], smart: Stages[] = [];
  for (const seed of seeds) {
    const a = sail(seed, normalWay(createTrial("hoy", seed, { par: false }).exercise!), "normal", verbose), b = sail(seed, intercept, "intercept", verbose);
    normal.push(a);
    smart.push(b);
    console.log(`seed ${seed}\n  the normal way: ${line(a)}\n  the intercept:  ${line(b)}${a.finished !== null && b.finished !== null ? `\n  it saves ${(a.finished - b.finished).toFixed(0)} s` : ""}`);
  }
  for (const [name, runs] of [["the normal way", normal], ["the intercept", smart]] as const) {
    console.log(`${name}: in all ${spread(runs.map((r) => r.finished))} s; close work ${spread(runs.map(closeWork))} s; after ${spread(runs.map(after))} s; touched her in ${runs.filter((r) => r.touched).length} of ${runs.length}`);
  }
  console.log(`the intercept saves ${spread(normal.map((a, i) => (a.finished !== null && smart[i]!.finished !== null ? a.finished - smart[i]!.finished! : null)))} s`);
}

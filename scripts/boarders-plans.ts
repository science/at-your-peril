/**
 * The level `boarders` by several plans, over many seeds (docs/design/boarding-while-fighting.md, B1): how each ends and what it costs. The fight alone is stepped, not the ships.
 *
 *   npx tsx scripts/boarders-plans.ts [--seeds 60]
 */
import { boardersLevel } from "../src/cli/boarders-level.ts";
import { bandState, boardingCost, callBand, grapeAt, keepFast, lieDown, musketsAt, overThere, recallAll, seenIn, sendBand, stepBoarding } from "../src/orders/boarding.ts";
import type { World } from "../src/orders/world.ts";

const i = process.argv.indexOf("--seeds"), seeds = i < 0 ? 60 : Number(process.argv[i + 1]);
/** What a captain does at each second, `s` since they were fast. */
type Plan = (w: World, s: number, kept: Record<string, number>) => void;
const ready = (w: World, id: "first" | "second") => ["ready", "back"].includes(bandState(w.handToHand!, id));
const once = (kept: Record<string, number>, key: string, s: number) => { if (kept[key] !== undefined) return false; kept[key] = s; return true; };
const softened = (w: World) => seenIn(w.handToHand!, { deck: "hers", place: "quarterdeck" }) <= 12;
const fast = (w: World) => { if (w.handToHand!.fight.lashings.length < 2) keepFast(w); };
const PLANS: Record<string, Plan> = {
  "at once": (w, s, k) => { if (once(k, "call", s)) callBand(w, "first"); if (ready(w, "first") && once(k, "go", s)) sendBand(w, "first"); fast(w); },
  "at once, the second after": (w, s, k) => { if (once(k, "call", s)) { callBand(w, "first"); callBand(w, "second"); } if (ready(w, "first") && once(k, "go", s)) sendBand(w, "first"); if (ready(w, "second") && k.go !== undefined && once(k, "go2", s)) sendBand(w, "second"); fast(w); },
  "after grape": (w, s, k) => { if (once(k, "grape", s)) { grapeAt(w, "quarterdeck"); musketsAt(w, "quarterdeck"); } if (s === 60) { callBand(w, "first"); lieDown(w, true); } if (ready(w, "first") && (softened(w) || s > 900) && once(k, "go", s)) sendBand(w, "first"); fast(w); },
  "after grape, both ends": (w, s, k) => {
    if (once(k, "grape", s)) { grapeAt(w, "quarterdeck"); musketsAt(w, "quarterdeck"); } if (s === 60) { callBand(w, "first"); callBand(w, "second"); lieDown(w, true); }
    if (ready(w, "first") && ready(w, "second") && (softened(w) || s > 900) && once(k, "go", s)) { sendBand(w, "first"); sendBand(w, "second", "forecastle"); } fast(w);
  },
  "called back after two minutes": (w, s, k) => { PLANS["at once"]!(w, s, k); if (k.go !== undefined && s === k.go + 120) recallAll(w); },
  "grape alone": (w, s, k) => { if (once(k, "grape", s)) { grapeAt(w, "quarterdeck"); musketsAt(w, "quarterdeck"); } fast(w); },
};
for (const [name, plan] of Object.entries(PLANS)) {
  const ends: Record<string, number> = {}; let killed = 0, down = 0, hers = 0, mins = 0, taken = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const w = boardersLevel(seed), kept: Record<string, number> = {}, t0 = w.t; let over = 0;
    for (let s = 0; s < 2400 && !w.handToHand!.ended; s++) { plan(w, s, kept); for (let j = 0; j < 2; j++) { w.t += 0.5; stepBoarding(w, 0.5); } over = Math.max(over, overThere(w.handToHand!.fight)); }
    const c = boardingCost(w.handToHand!), how = w.handToHand!.ended?.how ?? "going on"; ends[how] = (ends[how] ?? 0) + 1;
    killed += c.killed; down += c.killed + c.wounded; hers += c.hersDown; mins += (w.t - t0) / 60; taken += c.taken;
  }
  const av = (x: number) => (x / seeds).toFixed(0).padStart(3);
  console.log(`${name.padEnd(30)} ${Object.entries(ends).map(([k, v]) => `${k} ${Math.round((100 * v) / seeds)}`).join(", ").padEnd(40)} of 100; ours down ${av(down)} (killed ${av(killed)}, taken ${av(taken)}), hers down in all ${av(hers)}; ${av(mins)} min`);
}

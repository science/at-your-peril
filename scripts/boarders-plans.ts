/**
 * The level `boarders` by several plans, over many seeds (docs/design/boarding-while-fighting.md, B1): how each ends and what it costs. The fight alone is stepped, not the ships.
 *
 *   npx tsx scripts/boarders-plans.ts [--seeds 60] [--repel] [--only words]     --repel: the French brig boards us (B2); --only: the plans whose names have those words
 */
import { boardersLevel } from "../src/cli/boarders-level.ts";
import { bandState, boardingCost, callBand, grapeAt, keepFast, lieDown, musketsAt, overThere, post, pressedAt, recallAll, seenIn, sendBand, stepBoarding, toSend } from "../src/orders/boarding.ts";
import { partyBy } from "../src/orders/deck-fight.ts";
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
const lay = (w: World) => { for (const x of ["first", "second"] as const) { const p = partyBy(w.handToHand!.fight, x); if (p && w.handToHand!.closes) p.lying = true; } };
/** Whoever is to be had goes to the place where they are aboard us. */
const help = (w: World, s: number) => { const b = w.handToHand!, at = pressedAt(b); if (at && s % 10 === 0) for (const who of toSend(b, at).slice(0, 1)) post(w, who, at); };
const follow = (w: World, k: Record<string, number>, s: number) => { const b = w.handToHand!; if (b.attack?.beaten !== undefined && !pressedAt(b) && ready(w, "first") && once(k, "go", s)) { sendBand(w, "first"); if (ready(w, "second")) sendBand(w, "second"); } if (k.go !== undefined) fast(w); };
/** Where he sees them gather, told at SEEN_S; when he cannot see, as if they were all coming aft. */
const seen = (w: World) => { const b = w.handToHand!; return b.closes?.look === false ? "together" : b.attack!.plan; };
const REPEL: Record<string, Plan> = {
  "nothing": () => {},
  "pikes on the quarterdeck": (w, s, k) => { if (once(k, "call", s)) post(w, "first", "quarterdeck"); },
  "the same, and grape held": (w, s, k) => { if (once(k, "call", s)) { post(w, "first", "quarterdeck"); grapeAt(w, "waist"); } },
  // The two things the next plan does, each alone: which of them it is that keeps the ship.
  "grape held, and lying down": (w, s, k) => { REPEL["the same, and grape held"]!(w, s, k); lay(w); },
  "grape held, and help sent": (w, s, k) => { REPEL["the same, and grape held"]!(w, s, k); help(w, s); },
  "grape held, lying down, help": (w, s, k) => { REPEL["the same, and grape held"]!(w, s, k); lay(w); help(w, s); },
  "by where they gather": (w, s, k) => {
    if (once(k, "call", s)) callBand(w, "second");
    if (s === 65) { const forward = seen(w) === "forward"; post(w, "first", forward ? "waist" : "quarterdeck"); post(w, "second", seen(w) === "together" ? "quarterdeck" : "waist"); grapeAt(w, forward ? "forecastle" : "waist"); musketsAt(w, forward ? "forecastle" : "waist"); }
    lay(w); help(w, s);
  },
  "and following them back": (w, s, k) => { REPEL["by where they gather"]!(w, s, k); follow(w, k, s); },
};
const repel = process.argv.includes("--repel");
const o = process.argv.indexOf("--only"), only = o < 0 ? "" : process.argv[o + 1]!;
for (const [name, plan] of Object.entries(repel ? REPEL : PLANS)) {
  if (!name.includes(only)) continue;
  const ends: Record<string, number> = {}; let killed = 0, down = 0, hers = 0, mins = 0, taken = 0, beaten = 0, eager = 0, followed = 0;
  for (let seed = 1; seed <= seeds; seed++) {
    const w = boardersLevel(seed, repel ? { repel } : {}), kept: Record<string, number> = {}, t0 = w.t; let over = 0, broke = false, his = false, came = false;
    for (let s = 0; s < 2400 && !w.handToHand!.ended; s++) { plan(w, s, kept); for (let j = 0; j < 2; j++) { w.t += 0.5; came = stepBoarding(w, 0.5).some((e) => e.data?.what === "they-come") || came; }
      const f = w.handToHand!; broke ||= !!(partyBy(f.fight, "first")?.broken || partyBy(f.fight, "second")?.broken); his ||= f.follows !== undefined; over = Math.max(over, overThere(w.handToHand!.fight)); }
    if (broke) beaten++; if (his) eager++; if (broke && came) followed++;
    const c = boardingCost(w.handToHand!), how = w.handToHand!.ended?.how ?? "going on"; ends[how] = (ends[how] ?? 0) + 1;
    killed += c.killed; down += c.killed + c.wounded; hers += c.hersDown; mins += (w.t - t0) / 60; taken += c.taken;
  }
  const av = (x: number) => (x / seeds).toFixed(0).padStart(3);
  console.log(`${name.padEnd(30)} ${Object.entries(ends).map(([k, v]) => `${k} ${Math.round((100 * v) / seeds)}`).join(", ").padEnd(40)} of 100; ours down ${av(down)} (killed ${av(killed)}, taken ${av(taken)}), hers down in all ${av(hers)}; ${av(mins)} min${repel ? "" : `; a rush beaten in ${beaten}, ${eager} of them by an eager captain, and followed back in ${followed}`}`);
}

/**
 * The open-sea fight `hand-to-hand` by a few plans, over many seeds (docs/design/boarding-while-fighting.md, B6): who comes to be aboard whom, how each ends and what it costs.
 * "Each by his own judgement": a coded captain in either ship, who weighs boarding for himself (B7, boarding-mind.ts). `--without`: nobody thinks of it, and her captain
 * neither comes at us nor fears us. Last on each line, how long (s) her captain held each intention to board us, and what ended it. At the guns our
 * ship is fought by the coded captain's rules; on deck the first lieutenant does what he would advise. The whole world is stepped: some seconds a fight.
 *
 *   npx tsx scripts/hand-to-hand.ts [--seeds 20] [--from 1] [--only words] [--without]
 *       [--soldiers 60] [--her-soldiers 30] [--ordinary] [--shown]
 *
 * Soldiers (B8): ours are kept below till the ships are a cable apart and lie down till she is fast, or, at the guns, stand to the rail within half a musket shot; `--shown`
 * has them at the rail from the start; `--ordinary`, their nerve breaks as anybody's does.
 */
import { handToHandLevel, type SoldiersAboard } from "../src/cli/hand-to-hand-level.ts";
import { fighting, wholeCost } from "../src/orders/boarding.ts";
import { createMind } from "../src/orders/boarding-mind.ts";
import { captainOf, createCaptain } from "../src/orders/captain.ts";
import { fireAsTheyBear } from "../src/orders/firing.ts";
import { runOut } from "../src/orders/guns.ts";
import { lieutenantFights } from "../src/orders/laying-on.ts";
import { issueOrder } from "../src/orders/orders.ts";
import { menOut } from "../src/orders/rulings.ts";
import { placeSoldiers } from "../src/orders/soldiers.ts";
import { CABLE } from "../src/core/units.ts";
import { ours, stepWorld, type World } from "../src/orders/world.ts";

const arg = (name: string, or: string) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(arg("--seeds", "20")), from = Number(arg("--from", "1")), only = arg("--only", ""), without = process.argv.includes("--without"), JUDGE = "each by his own judgement";
const flag = (name: string) => process.argv.includes(name), soldiers = Number(arg("--soldiers", "0")), herSoldiers = Number(arg("--her-soldiers", "0"));
const aboard: SoldiersAboard = { soldiers, herSoldiers, ...(flag("--ordinary") ? { ordinary: true } : {}) };
/** Where our soldiers are till she is fast, when we mean to board. */
function place(w: World): void {
  const me = ours(w), v = w.ships[1]!, to = flag("--shown") ? "rail" as const : Math.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y) <= CABLE ? "lying" as const : "below" as const;
  if (me.soldiers && (me.soldiers.going?.to ?? me.soldiers.at) !== to && !(to === "below" && me.soldiers.at === "lying")) placeSoldiers(w, me, to);
}
/** "Run out the guns, and fire as they bear", unless it has been said. Till 2026-12-31 nobody said it when he boarded at once, and our guns were silent till the ships touched. */
function giveTheWord(w: World): void { if (!ours(w).guns?.fire) { runOut(w); fireAsTheyBear(w); } }
/** Whether he would lay her aboard now, at the guns. */
const PLANS: Record<string, (w: World) => boolean> = {
  "with the guns alone": () => false,
  [JUDGE]: () => false,
  "aboard at once": () => true,
  "aboard when a sixth of hers are down": (w) => menOut(w.ships[1]!) >= w.ships[1]!.cls.complement / 6,
  "aboard when a quarter of hers are down": (w) => menOut(w.ships[1]!) >= w.ships[1]!.cls.complement / 4,
};
const c0 = (w: World) => wholeCost(w, w.handToHand!);
for (const [name, boards] of Object.entries(PLANS)) if (name.includes(only)) {
  const ends: Record<string, number> = {}, mins: number[] = [];
  const told: Record<string, number> = {}, held: string[] = [];
  let seamen = 0, troops = 0, hers = 0, herTroops = 0, seamenKilled = 0, troopsKilled = 0;
  let theyCarried = 0, weCarried = 0, down = 0, weBoarded = 0, sheBoarded = 0, struckDown = 0, twice = 0;
  for (let seed = from; seed < from + seeds; seed++) {
    const w = handToHandLevel(seed, aboard), me = ours(w), v = w.ships[1]!, t0 = w.t;
    w.officers.enabled = false;
    if (without) delete captainOf(v)!.mind;
    const mind = name === JUDGE && !without ? createMind(0.8 + ((seed * 7919) % 41) / 100) : undefined;
    let last = false; // she boarded us this time
    let was = false, ordered = false, meant: number | undefined;
    while (!w.handToHand!.ended && w.t - t0 < 5 * 3600) {
      const b = w.handToHand!, now = fighting(w);
      if (now && !was) { last = !!b.repels; if (last) sheBoarded++; else weBoarded++; if (mind) mind.gave = w.t; if (b.open!.times === 2) twice++; }
      if (now) { if (!w.wounded) lieutenantFights(w, b, () => {}); ordered = false; }
      else if (!w.wounded) {
        if (boards(w)) { me.officer = null; giveTheWord(w); place(w); if (!ordered) { ordered = true; issueOrder(w, { kind: "lay-aboard", target: v.id, name: v.ship.name }); } }
        else if (!captainOf(me)) { me.officer = createCaptain(v.id); if (mind) { delete mind.comes; mind.gave ??= -1e9; captainOf(me)!.mind = mind; } }
      }
      if (!now && !w.wounded && flag("--shown")) place(w);
      was = now;
      for (const e of stepWorld(w)) if (e.type === "DeckFight" && ["means-to-board", "sheers-off", "shies", "waits", "he-cuts"].includes(String(e.data!.what))) {
        const what = String(e.data!.what);
        told[what] = (told[what] ?? 0) + 1;
        if (what === "means-to-board") meant = w.t; else if (what === "sheers-off" && meant !== undefined) { held.push(`${Math.round(w.t - meant)} ${e.data!.why}`); meant = undefined; }
      }
      if (meant !== undefined && (fighting(w) || w.handToHand!.ended)) { held.push(`${Math.round(w.t - meant)} ${fighting(w) ? "fast" : "the fight over"}`); meant = undefined; }
      const end = (w.handToHand as { ended?: { how: string } }).ended?.how;
      if (was && end === "carried") weCarried++;
      if (was && end === "lost" && last) theyCarried++;
    }
    seamen += c0(w).killed + c0(w).wounded; seamenKilled += c0(w).killed; hers += c0(w).hersDown;
    for (const [x, mine] of [[me, true], [v, false]] as const) if (x.soldiers) { const n = x.soldiers.killed + x.soldiers.wounded; if (mine) { troops += n; troopsKilled += x.soldiers.killed; } else herTroops += n; }
    const how = w.handToHand!.ended?.how ?? "going on", c = wholeCost(w, w.handToHand!);
    ends[how] = (ends[how] ?? 0) + 1; mins.push(Math.round((w.t - t0) / 60)); down += c.killed + c.wounded; if (w.wounded) struckDown++;
  }
  mins.sort((a, b) => a - b);
  console.log(`${name} (${seeds}): ${Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}; we laid her aboard ${weBoarded}, she us ${sheBoarded}, twice in ${twice}; carried by us ${weCarried}, by them ${theyCarried}, whoever began it; her captain: ${Object.entries(told).map(([k, n]) => `${k} ${n}`).join(", ") || "nothing"} (${held.join(", ")}); ours down ${Math.round(down / seeds)} (${Math.round(seamenKilled / seeds)} killed), hers ${Math.round(hers / seeds)}${soldiers ? `, our soldiers ${Math.round(troops / seeds)} (${Math.round(troopsKilled / seeds)} killed)` : ""}${herSoldiers ? `, her soldiers ${Math.round(herTroops / seeds)}` : ""}; captain struck ${struckDown}; ${mins[Math.floor(mins.length / 2)]} min in the middle, ${mins.at(-1)} at the longest`);
}

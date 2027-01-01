/**
 * The open-sea fight `hand-to-hand` by a few plans, over many seeds (docs/design/boarding-while-fighting.md, B6): who comes to be aboard whom, how each ends and what it costs.
 * "Each by his own judgement": a coded captain in either ship, who weighs boarding for himself (B7, boarding-mind.ts). `--without`: nobody thinks of it, and her captain
 * neither comes at us nor fears us. Last on each line, how long (s) her captain held each intention to board us, and what ended it. At the guns our
 * ship is fought by the coded captain's rules; on deck the first lieutenant does what he would advise. The whole world is stepped: some seconds a fight.
 *
 *   npx tsx scripts/hand-to-hand.ts [--seeds 20] [--from 1] [--only words] [--without] [--losses]
 *       [--soldiers 60] [--her-soldiers 30] [--ordinary] [--slower] [--shown] [--start cable|hidden|anchor|anchor-near|topmast]
 *
 * `--losses`: a line more for each fight, where our men fell (losses.ts).
 * Soldiers (B8): ours are kept below till the ships are a cable apart and lie down till she is fast, or, at the guns, stand to the rail within half a musket shot; `--shown`
 * has them at the rail from the start; `--ordinary`, their nerve breaks as anybody's does; `--slower`, they are a band slower to break
 * than ordinary men (the plan, "B8, measured further"). `--start`, four other beginnings (the same): `cable`, she is a cable off and not four; `hidden`, the same, and ours stay below till she is fast;
 * `anchor`, she lies to an anchor with her sails furled where she usually is, and her people have three minutes yet to clear for action (`anchor-near`: a cable off); `topmast`, she has lost one.
 */
import * as Maths from "../src/core/maths.ts";
import { toRad } from "../src/core/angles.ts";
import type { LatLon } from "../src/core/geo.ts";
import { BOTTOMS, depthAt, type Coast } from "../src/coast/coast.ts";
import { BAND_WIDTH } from "../src/crew/company.ts";
import { letGo, tackleOf } from "../src/orders/anchors.ts";
import { clearedForAction } from "../src/orders/quarters.ts";
import { lose } from "../src/orders/solids.ts";
import { handToHandLevel, type SoldiersAboard } from "../src/cli/hand-to-hand-level.ts";
import { fighting, wholeCost } from "../src/orders/boarding.ts";
import { createMind, factsFor, settle } from "../src/orders/boarding-mind.ts";
import { captainOf, createCaptain } from "../src/orders/captain.ts";
import { fireAsTheyBear, setGunTarget } from "../src/orders/firing.ts";
import { runOut } from "../src/orders/guns.ts";
import { lieutenantFights } from "../src/orders/laying-on.ts";
import { issueOrder } from "../src/orders/orders.ts";
import { menOut } from "../src/orders/rulings.ts";
import { placeSoldiers } from "../src/orders/soldiers.ts";
import { CABLE } from "../src/core/units.ts";
import { ours, stepWorld, type World } from "../src/orders/world.ts";
import { Losses } from "./losses.ts";

const arg = (name: string, or: string) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(arg("--seeds", "20")), from = Number(arg("--from", "1")), only = arg("--only", ""), without = process.argv.includes("--without"), JUDGE = "each by his own judgement";
const flag = (name: string) => process.argv.includes(name), soldiers = Number(arg("--soldiers", "0")), herSoldiers = Number(arg("--her-soldiers", "0"));
const aboard: SoldiersAboard = { soldiers, herSoldiers, ...(flag("--ordinary") ? { ordinary: true } : {}) };
/** A band above ordinary, on the game's own scale: they give way at half their number down, where ordinary men do at a third. */
const SLOWER = { quality: BAND_WIDTH, confidence: 0, belief: 0 };
const start = arg("--start", ""), UNREADY_S = 180;
/** A flat sandy bottom in eight fathoms, for her to lie to an anchor on. */
const flat = (origin: LatLon): Coast => ({ name: "a flat bottom", origin, cell: 1000, cols: 60, rows: 60, x0: -30000, y0: -30000, depth: new Int16Array(3600).fill(146), bottom: new Uint8Array(3600).fill(BOTTOMS.indexOf("sand")), dangers: [] });
/** The other beginnings: positions and states given by this script, and no rule of play. */
function begin(w: World, seed: number): void {
  const me = ours(w), v = w.ships[1]!, c = captainOf(v)!;
  if (["cable", "hidden", "anchor-near"].includes(start)) { const k = CABLE / Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y); v.ship.x = me.ship.x + k * (v.ship.x - me.ship.x); v.ship.y = me.ship.y + k * (v.ship.y - me.ship.y); }
  if (start === "topmast") lose(w, v, seed % 2 ? "fore-top" : "main-top");
  if (!start.startsWith("anchor")) return;
  w.coast = flat(w.origin!);
  Object.assign(v.ship, { heading: w.wind.meanDir, u: 0, v: 0, r: 0 });
  for (const s of Object.values(v.ship.sails)) s.stage = "furled";
  v.order = null; v.crew.task = null;
  tackleOf(v)[0]!.bent = true;
  const down = letGo(w, v, tackleOf(v)[0]!.id, 7 * depthAt(w, v.ship)); if (!down.ok) throw new Error(down.why);
  // She has been lying there: the anchor is out ahead of her, and her cable nearly straight.
  const a = tackleOf(v)[0]!, to = toRad(w.wind.meanDir); a.at = { x: a.at!.x + 0.9 * a.out * Maths.sin(to), y: a.at!.y + 0.9 * a.out * Maths.cos(to) }; a.bitten = true; a.dragging = false;
  v.quarters!.readyAt = w.t + UNREADY_S;
  // At anchor there is no sailing her by his rules: he serves his guns, and looks at us (`atAnchor`).
  c.fighting = false;
}
/** Her captain at anchor: the word to his guns when they are cleared, and whether he would let us come. He can't get away. */
function atAnchor(w: World): void {
  const v = w.ships[1]!, c = captainOf(v);
  if (!c?.mind) return;
  c.fighting = false; c.mind.stands = true;
  if (clearedForAction(w, v) && !v.guns?.fire) { setGunTarget(w, ours(w).id, v); runOut(w, undefined, v); fireAsTheyBear(w, v); }
  if (w.t % 10 === 0) settle(c.mind, factsFor(w, v, ours(w), c.mind, c.temperament === "careful"));
}
/** Where our soldiers are till she is fast, when we mean to board. */
function place(w: World): void {
  const me = ours(w), v = w.ships[1]!, to = start === "hidden" ? "below" as const : flag("--shown") ? "rail" as const : Math.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y) <= CABLE ? "lying" as const : "below" as const;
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
  const told: Record<string, number> = {}, held: string[] = [], before: [number, number, number, number][] = [];
  let unready = 0;
  let seamen = 0, troops = 0, hers = 0, herTroops = 0, seamenKilled = 0, troopsKilled = 0;
  let theyCarried = 0, weCarried = 0, down = 0, weBoarded = 0, sheBoarded = 0, struckDown = 0, twice = 0;
  for (let seed = from; seed < from + seeds; seed++) {
    const w = handToHandLevel(seed, aboard), me = ours(w), v = w.ships[1]!, t0 = w.t;
    w.officers.enabled = false;
    if (flag("--slower") && me.soldiers) { delete me.soldiers.stands; me.soldiers.temper = SLOWER; }
    begin(w, seed);
    if (without) delete captainOf(v)!.mind;
    const mind = name === JUDGE && !without ? createMind(0.8 + ((seed * 7919) % 41) / 100) : undefined;
    let last = false, touched = false; // she boarded us this time; they have touched
    const losses = new Losses(w, v.id);
    let was = false, ordered = false, meant: number | undefined;
    while (!w.handToHand!.ended && w.t - t0 < 5 * 3600) {
      const b = w.handToHand!, now = fighting(w);
      if (now && !touched) { touched = true; const s = me.soldiers; before.push([menOut(me), s ? s.killed + s.wounded : 0, menOut(v), (w.t - t0) / 60]); if (start.startsWith("anchor") && w.t - t0 < UNREADY_S) unready++; }
      if (start.startsWith("anchor") && !now) atAnchor(w);
      if (now && !was) { last = !!b.repels; if (last) sheBoarded++; else weBoarded++; if (mind) mind.gave = w.t; if (b.open!.times === 2) twice++; }
      if (now) { if (!w.wounded) lieutenantFights(w, b, () => {}); ordered = false; }
      else if (!w.wounded) {
        if (boards(w)) { me.officer = null; giveTheWord(w); place(w); if (!ordered) { ordered = true; issueOrder(w, { kind: "lay-aboard", target: v.id, name: v.ship.name }); } }
        else if (!captainOf(me)) { me.officer = createCaptain(v.id); if (mind) { delete mind.comes; mind.gave ??= -1e9; captainOf(me)!.mind = mind; } }
      }
      if (!now && !w.wounded && flag("--shown")) place(w);
      was = now;
      const events = stepWorld(w); losses.step(w, events);
      for (const e of events) if (e.type === "DeckFight" && ["means-to-board", "sheers-off", "shies", "waits", "he-cuts"].includes(String(e.data!.what))) {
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
    if (flag("--losses")) console.log(`seed ${seed} ${losses.line(w)}`);
    const how = w.handToHand!.ended?.how ?? "going on", c = wholeCost(w, w.handToHand!);
    ends[how] = (ends[how] ?? 0) + 1; mins.push(Math.round((w.t - t0) / 60)); down += c.killed + c.wounded; if (w.wounded) struckDown++;
  }
  mins.sort((a, b) => a - b);
  const mean = (i: number): string => (before.reduce((n, x) => n + x[i]!, 0) / Math.max(1, before.length)).toFixed(0);
  console.log(`${name} (${seeds}): ${Object.entries(ends).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(", ")}; we laid her aboard ${weBoarded}, she us ${sheBoarded}, twice in ${twice}; carried by us ${weCarried}, by them ${theyCarried}, whoever began it; her captain: ${Object.entries(told).map(([k, n]) => `${k} ${n}`).join(", ") || "nothing"} (${held.join(", ")}); ours down ${Math.round(down / seeds)} (${Math.round(seamenKilled / seeds)} killed), hers ${Math.round(hers / seeds)}${soldiers ? `, our soldiers ${Math.round(troops / seeds)} (${Math.round(troopsKilled / seeds)} killed)` : ""}${herSoldiers ? `, her soldiers ${Math.round(herTroops / seeds)}` : ""}; captain struck ${struckDown}; ${mins[Math.floor(mins.length / 2)]} min in the middle, ${mins.at(-1)} at the longest; alongside in ${before.length}, before it ours down ${mean(0)}, soldiers ${mean(1)}, hers ${mean(2)}, after ${mean(3)} min, within five in ${before.filter((x) => x[3] <= 5).length}${unready ? `; before she was cleared for action in ${unready}` : ""}`);
}
